// Loading and saving. The game only talks to this file, so where saves live can change later.
// 1. Checking: anything odd in a save is replaced with a safe value. The server uses this part too.
// 2. createSaves: logs in, talks to the server and keeps a backup of each player in the browser.
import { CHEST } from './data/chest.js';
import { ACCESSORIES, GEAR, GEAR_SLOTS, RANKS, TIERS } from './data/gear.js';
import { CLASSES, SQUAD, STARTING_LINEUP } from './data/classes.js';
import { MAX_STAGE } from './data/monsters.js';
import { emptyChest, mostExp } from './rules/chest.js';
import { FILTERS, OVER, canWear, noGear, slotsFor, tierAt } from './rules/gear.js';
import { cleanGlow, cleanLines, cleanTurns, familyOf, isArmor, isFamily, ownFamily, packItem, unpackItem, withLines } from './rules/gear-lines.js';
import { RAIDS, REWARD } from './data/raids.js';
import { LANTERNS, OIL } from './data/kindle.js';
import { DUST_GIFT } from './data/reroll.js';
import { SKILLS } from './data/skills.js';
import { WORKERS } from './data/kingdom.js';
import { GOODS, WORKING, bagSize, buildingOf, campHolds, freshKingdom, mendLayout, nextOf, startLevel, storeHolds, wallsAllowed } from './rules/kingdom.js';
import { MAX_LEVEL, expNeeded } from './rules/levels.js';
import { mayJoin } from './rules/heroes.js';
import { freshRaids, openLevels } from './rules/raid.js';
import { cleanSieges } from './rules/siege-progress.js';
import { isTime } from './rules/stages.js';
import { SLOTS, canUse, equip, freshHero, freshProgress, growLineup, isValidLineup, replaceLostSkills, skillsOf, unlockSkills } from './rules/team.js';

// Raise this when the shape of a save changes, and make sure sanitise can read the old ones.
// 1: levels, skills, stage and gold. 2: also bag, nextItem and gear for each hero. 3: also cleared, best and began.
// 4: also manual for each hero, and autoAll, which is not used any more. 5: also chest and auto.
// 6: heroes who have not joined yet are not in it, and the others may be on the bench.
// 7: also the berserker and axes. The shape is the same, but an older page would throw both away.
// 8: the first skill of every class is a strong hit now, and not on the skill bar any more. An older page would put it back.
// 9: Hot Soup is Blood Feast now. An older page does not know it and would throw it away.
// 10: Pinning Shot and Frost Nap are learned earlier. An older page would throw them off the skill bar.
// 11: the rogue is there from the start. An older page would throw the rogue away before stage 1-10 is cleared.
// 12: also the witch and branches. An older page would throw both away.
// 13: also the kingdom, and up to 80 items in the bag. An older page would throw away the kingdom and half of a big bag.
// 14: also the Boss Gate and raids. An older page would throw both away, and put every building back to its first place.
// 15: also the hunter and crossbows. An older page would throw both away.
// 16: four heroes in the squad. An older page would throw the line-up away.
// 17: no gate, one more wall. An older page would miss the gate and put every building back to its first place.
// 18: four times the land, and a list of walls. An older page would put every building back to its first place.
// 19: also the skills of level 16. An older page would throw them off the skill bar.
// 20: the same for the skills of level 26.
// 21: also the monk and knuckles. An older page would throw both away.
// 22: heroes join earlier, the witch after 1-5. The shape is the same, but an older page would throw a hero away who is here before the old stage.
// 23: also the sieges of the kingdom. An older page would throw the lanterns away.
// 24: also levels for the Barracks, the Camp and the Training Yard, and the army that was chosen. An older page would throw them away.
// 25: also levels for the towers, the cannon and the walls, two more towers and a second cannon, and a free edge. An older page would throw them away.
// 26: also the Chanter and fans. An older page would throw both away.
// 27: also bonus lines on gear and families of armor. An older page would throw the lines away.
// 28: also workers in the kingdom, and a list of upgrades (works) instead of one (work). An older page would throw them away.
// 29: also glow lines, rerolls and glow dust. An older page would throw them away.
// 30: also lanterns on gear, lamp oil and accessories. An older page would throw them away.
// 31: also up to which stage the first clears are paid. An older page would throw that away, and they would be paid twice.
// An older save simply has none of the newer parts yet.
export const SAVE_VERSION = 31;
const CAME = { 16: 19, 26: 20 }; // the skills of this level came with this version
const RENUMBER = 1e12; // far more items than anyone can find. Numbers this big can run out, so then counting starts again
// Backups belong to one player, so one account never sees another account's backup in the same browser.
export const backupKey = (id) => `lantern-squad-backup-${id}`;
export const asideKey = (id) => `lantern-squad-aside-${id}`; // copies that lost, newest first
const MAX_ASIDE = 5;
const TIMEOUT = 5000;
const CALM = 10_000; // how often the server hears of a game in which nothing special happens
const AWAY_TIMEOUT = 50_000; // the server plays the fights of up to 8 hours
const LOGIN_TIMEOUT = 20_000; // checking a password is slow on purpose

export const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v, min, max, fallback) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;

export const looksLikeProgress = (v) => isObject(v) && Number.isFinite(v.stage) && isObject(v.heroes);

// now: the clock of the server in milliseconds. Leave it out where it is not known: then the time of an upgrade is not checked.
// version: of the save, if it can be an older one.
export function sanitise(raw, now = NaN, version = SAVE_VERSION) {
  const out = freshProgress();
  if (!isObject(raw)) return starterSet(out);
  out.stage = whole(raw.stage, 1, MAX_STAGE, 1);
  out.fight = whole(raw.fight, 0, 9, 0);
  out.gold = whole(raw.gold, 0, Number.MAX_SAFE_INTEGER, 0);
  out.dust = whole(raw.dust, 0, 1e9, version < 29 ? DUST_GIFT : 0);
  out.oil = whole(raw.oil, 0, 1e9, version < 30 ? OIL.gift : 0);
  out.repeat = raw.repeat === true;
  out.auto = raw.auto !== false;
  cleanTimes(raw, out);
  out.rewarded = version < 31 ? 0 : whole(raw.rewarded, 0, out.cleared, 0);
  // Somebody whose stage is not cleared cannot be here. Whoever is missing joins when the game starts, see rules/heroes.js.
  for (const cls of Object.keys(CLASSES)) {
    const saved = isObject(raw.heroes) && Object.hasOwn(raw.heroes, cls) ? raw.heroes[cls] : null;
    if (isObject(saved) && mayJoin(cls, out.cleared)) out.heroes[cls] = cleanHero(cls, saved, version);
  }
  if (isValidLineup(raw.lineup, Object.keys(out.heroes))) out.lineup = [...raw.lineup];
  else if (isValidLineup(raw.lineup, Object.keys(out.heroes), SQUAD - 1)) { // up to version 15 there were three
    welcomeLate(raw, out);
    out.lineup = growLineup(raw.lineup, out.heroes);
  }
  // Version 4 had "all auto", which went before the Manual marks. Whoever used it keeps a squad that does everything.
  if (raw.auto === undefined && raw.autoAll === true) for (const hero of Object.values(out.heroes)) hero.manual = [];
  out.kingdom = cleanKingdom(raw.kingdom, now, Array.isArray(raw.bag) ? raw.bag.length : 0); // before the bag, because the Storehouse says how big that is
  out.raids = cleanRaids(raw.raids, out.kingdom);
  cleanGear(raw, out);
  if (version < 30) giveAccessories(out);
  out.chest = cleanChest(raw.chest, out);
  return out;
}

// Up to version 10 the rogue could be missing. Like everybody who joins, the rogue comes one level under the weakest in the squad.
function welcomeLate(raw, { heroes }) {
  for (const cls of STARTING_LINEUP) {
    if (raw.lineup.includes(cls) || (isObject(raw.heroes) && isObject(raw.heroes[cls]))) continue;
    heroes[cls].level = Math.max(1, Math.min(...raw.lineup.map((one) => heroes[one].level)) - 1);
    unlockSkills(heroes[cls], 1);
  }
}

// Somebody without a kingdom gets a new one. Every part is checked by itself, so one odd number does not cost the rest.
// items: how many are in the bag. If the level of the Storehouse cannot be read, it is the lowest one with room for them, so nothing is lost.
function cleanKingdom(saved, now, items) {
  const out = freshKingdom();
  const levels = isObject(saved?.levels) ? saved.levels : {};
  for (const id of WORKING) out.levels[id] = whole(levels[id], startLevel(id), buildingOf(id).levels.length, startLevel(id));
  if (!(Number.isInteger(levels.store) && levels.store >= 1)) while (bagSize({ kingdom: out }) < items && out.levels.store < buildingOf('store').levels.length) out.levels.store++;
  // No building gets higher than the hall. If one is, the number of the hall is wrong: lowering the Storehouse could cost items.
  out.levels.hall = Math.max(...Object.values(out.levels));
  if (!isObject(saved)) return out;
  out.sieges = cleanSieges(saved.sieges, whole);
  for (const good of Object.keys(GOODS)) {
    out.stock[good] = whole(saved.stock?.[good], 0, storeHolds(out), 0);
    out.camps[good] = whole(saved.camps?.[good], 0, campHolds(out, good), 0);
  }
  const works = Array.isArray(saved.works) ? saved.works : [saved.work]; // up to version 27 there was one at most
  for (const one of works) {
    const work = cleanWork(one, out, now);
    if (work && !out.works.some(({ id }) => id === work.id)) out.works.push(work);
  }
  const most = WORKERS.filter(({ hall }) => hall <= out.levels.hall).length;
  out.workers = whole(saved.workers, 1, most, Math.min(most, Math.max(1, out.works.length))); // if the number cannot be read, those who are at work are there
  out.works.length = Math.min(out.works.length, out.workers);
  out.layout = mendLayout(saved.layout, wallsAllowed(Number.isInteger(levels.hall) ? out.levels : { hall: buildingOf('hall').levels.length })); // a lost level must not cost walls
  return out;
}

// Only levels that are open can have been won. A win without a good time still counts.
function cleanRaids(saved, kingdom) {
  const out = freshRaids();
  for (const id of Object.keys(RAIDS)) {
    const one = isObject(saved) && Object.hasOwn(saved, id) ? saved[id] : null;
    if (!isObject(one)) continue;
    const open = openLevels(kingdom, id);
    out[id].wait = whole(one.wait, 0, REWARD.every, 0);
    out[id].owed = whole(one.owed, 0, open, 0);
    for (let level = 1; level <= open; level++) {
      const wins = isObject(one.wins) && Object.hasOwn(one.wins, level) ? whole(one.wins[level], 0, 1e6, 0) : 0;
      if (!wins) continue;
      out[id].wins[level] = wins;
      if (isObject(one.best) && Object.hasOwn(one.best, level) && isTime(one.best[level])) out[id].best[level] = one.best[level];
    }
  }
  return out;
}

// An upgrade never takes longer than its full time from now. Without a good time it starts again, because it is paid already.
function cleanWork(work, { levels }, now) {
  if (!isObject(work) || !WORKING.includes(work.id)) return null;
  const next = nextOf({ levels }, work.id);
  if (!next || (work.id !== 'hall' && levels[work.id] >= levels.hall)) return null;
  const latest = Number.isFinite(now) ? Math.round(now) + next.seconds * 1000 : Number.MAX_SAFE_INTEGER;
  return { id: work.id, until: whole(work.until, 0, latest, latest) };
}

// The EXP can never be more than that many monsters give on the furthest open stage. Only a full gauge has a stage,
// and it is an open one. A full gauge without a good stage gets the stage the squad is on.
function cleanChest(saved, { stage, cleared }) {
  if (!isObject(saved)) return emptyChest();
  const count = whole(saved.count, 0, CHEST.full, 0);
  const open = Math.min(MAX_STAGE, cleared + 1);
  return {
    count, exp: whole(saved.exp, 0, mostExp(count, open), 0),
    stage: count < CHEST.full ? null : whole(saved.stage, 1, open, stage),
  };
}

// Without a number of its own, every stage before the current one counts as cleared.
function cleanTimes(raw, out) {
  out.cleared = whole(raw.cleared, out.stage - 1, MAX_STAGE, out.stage - 1);
  for (let stage = 1; stage <= out.cleared; stage++) {
    if (isObject(raw.best) && Object.hasOwn(raw.best, stage) && isTime(raw.best[stage])) out.best[stage] = raw.best[stage];
  }
  // Fight 1 always begins at 0. In the middle of a stage an odd or missing time is not known.
  if (out.fight > 0) out.began = isTime(raw.began) ? raw.began : null;
}

// Anything that is not a real item is dropped, and so is a second item with the same id.
// An item worn by the wrong hero, in the wrong slot or by somebody who has not joined goes to the bag, if there is room.
// Gear from before version 27 gets its lines here. Its own number decides which, so loading twice gives the same. Worn armor takes the family of
// whoever wears it, armor in the bag one of those who have joined. An item can also be a short text, see packed.
const realItem = (item) => isObject(item) && typeof item.type === 'string' && Object.hasOwn(GEAR, item.type) && typeof item.rank === 'string' && Object.hasOwn(RANKS, item.rank)
  && Number.isInteger(item.tier) && item.tier >= 1 && item.tier <= TIERS.length && Number.isSafeInteger(item.id) && item.id >= 1;
function withAllLines(item, { lines, glow, turns, sig, lit }) {
  const lanterns = whole(lit, 0, LANTERNS.most, 0);
  return Object.assign(item, { lines: cleanLines(item, lines), glow: cleanGlow(item, glow, lines) }, cleanTurns(turns, sig), lanterns && { lit: lanterns });
}
// One item by itself, or null. For the server, when somebody wants a reroll.
export function cleanItem(from) {
  if (!realItem(from) || (isArmor(from.type) && !isFamily(from.family))) return null;
  const { id, type, tier, rank, family } = from;
  return withAllLines({ id, type, tier, rank, ...(isArmor(type) && { family }) }, from);
}

// Somebody new: everybody wears simple Common gear, so nobody has to begin with bare hands.
function starterSet(out) {
  for (const [cls, hero] of Object.entries(out.heroes)) for (const slot of ['weapon', 'gloves', 'hat', 'shoes']) {
    const type = Object.keys(GEAR).find((one) => GEAR[one].slot === slot && canWear(cls, { type: one }));
    hero.gear[slot] = withLines({ id: out.nextItem++, type, tier: 1, rank: 'common' }, familyOf(cls) ?? undefined);
  }
  return out;
}
// Whoever got far before there were accessories gets the usual ones, one tier behind. Without them the monsters would be too strong all of a sudden.
function giveAccessories(out) {
  const count = ACCESSORIES.usual.find(({ cleared }) => out.cleared >= cleared)?.count ?? 0;
  const places = Object.keys(GEAR_SLOTS).filter((slot) => GEAR[typeIn(slot)].accessory).slice(0, count);
  for (const [cls, hero] of Object.entries(out.heroes)) for (const slot of places) {
    hero.gear[slot] ??= withLines({ id: out.nextItem++, type: typeIn(slot), tier: Math.max(1, tierAt(out.cleared) - 1), rank: 'rare' }, familyOf(cls) ?? undefined);
  }
}
const typeIn = (slot) => Object.keys(GEAR).find((type) => GEAR[type].slot === (GEAR_SLOTS[slot].like ?? slot));
function cleanGear(raw, out) {
  const seen = new Set();
  const came = new Map(); // with their lines, as they came. Only what is kept is worked out, see below
  const joined = Object.keys(out.heroes);
  const clean = (from, wearer) => {
    const item = typeof from === 'string' ? unpackItem(from) : from;
    if (!realItem(item) || seen.has(item.id)) return null;
    const { id, type, tier, rank } = item;
    seen.add(id);
    came.set(id, item);
    const good = { id, type, tier, rank };
    if (isArmor(type)) good.family = isFamily(item.family) ? item.family : familyOf(wearer) ?? ownFamily(good, joined);
    return good;
  };
  const misplaced = [];
  for (const cls of Object.keys(CLASSES)) {
    const hero = out.heroes[cls];
    if (hero) hero.gear = noGear();
    const worn = isObject(raw.heroes) && Object.hasOwn(raw.heroes, cls) ? raw.heroes[cls]?.gear : null;
    for (const slot of Object.keys(GEAR_SLOTS)) {
      const item = isObject(worn) ? clean(worn[slot], cls) : null;
      if (item && hero && slotsFor(item).includes(slot) && canWear(cls, item)) hero.gear[slot] = item;
      else if (item) misplaced.push(item);
    }
  }
  const bag = (Array.isArray(raw.bag) ? raw.bag : []).map((item) => clean(item)).filter(Boolean);
  out.bag = [...bag, ...misplaced].slice(0, bagSize(out) + OVER);
  const kept = [...out.bag, ...Object.values(out.heroes).flatMap((hero) => Object.values(hero.gear))].filter(Boolean);
  for (const item of kept) withAllLines(item, came.get(item.id));
  let next = kept.reduce((top, item) => Math.max(top, item.id), 0) + 1;
  if (next > RENUMBER) {
    kept.forEach((item, i) => { item.id = i + 1; });
    next = kept.length + 1;
  }
  out.nextItem = raw.nextItem <= RENUMBER ? whole(raw.nextItem, next, RENUMBER, next) : next;
  if (isObject(raw.filter)) out.filter = { upTo: typeof raw.filter.upTo === 'string' && Object.hasOwn(FILTERS, raw.filter.upTo) ? raw.filter.upTo : 'off', keep: raw.filter.keep !== false };
}

const newName = (id) => (id === 'hotSoup' ? 'bloodFeast' : id); // up to version 8

function cleanHero(cls, saved, version) {
  const hero = freshHero(cls);
  hero.level = whole(saved.level, 1, MAX_LEVEL, 1);
  hero.exp = hero.level >= MAX_LEVEL ? 0 : whole(saved.exp, 0, expNeeded(hero.level) - 1, 0);
  if (Array.isArray(saved.equipped)) {
    hero.equipped = Array(SLOTS).fill(null);
    for (let slot = 0; slot < SLOTS; slot++) {
      const id = newName(saved.equipped[slot]);
      if (typeof id === 'string' && canUse(hero, id) && !hero.equipped.includes(id)) hero.equipped[slot] = id;
    }
    replaceLostSkills(hero, saved.equipped.map(newName));
    // Whoever was above level 16 or 26 before there were skills for it gets the new one now, but only in a free place.
    for (const id of skillsOf(cls)) if (version < CAME[SKILLS[id].level]) equip(hero, id);
  }
  // Always in the same order, so the same settings are the same text.
  if (Array.isArray(saved.manual)) {
    const manual = saved.manual.map(newName);
    hero.manual = skillsOf(cls).filter((id) => canUse(hero, id) && manual.includes(id));
  }
  return hero;
}

// The same progress with every item as a short text. A full bag with all its lines would come close to what the server takes in one save.
export function packed(progress) {
  const heroes = Object.entries(progress.heroes).map(([cls, hero]) => [cls, { ...hero, gear: Object.fromEntries(Object.entries(hero.gear).map(([slot, item]) => [slot, item && packItem(item)])) }]);
  return { ...progress, bag: progress.bag.map(packItem), heroes: Object.fromEntries(heroes) };
}

// getStorage is a function because just touching localStorage can throw when it is blocked.
function store(getStorage, value, key) {
  try {
    getStorage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---------- choosing a copy ----------

const tidy = (progress, now, version) => JSON.stringify(sanitise(progress, now, version)); // same progress, same text

// Chooses between the server's save and this browser's backup.
// setAside: the backup lost, but holds something the server may not have.
export function chooseCopy(server, backup, now) {
  const useServer = (setAside) => ({ from: 'server', progress: server.progress, setAside });
  if (backup === null || backup === undefined) return useServer(false);
  if (!isObject(backup) || !(backup.version >= 1 && backup.version <= SAVE_VERSION) || !looksLikeProgress(backup.progress)) return useServer(true);
  if (tidy(backup.progress, now, backup.version) === tidy(server.progress, now)) return useServer(false);
  // The server only ever counts up. If this browser has seen a later save, the server went back to an older copy.
  // That may be damage or somebody restoring a copy on purpose, so ask: the player has to pick.
  if (backup.baseRevision > server.revision) return { from: 'backup', progress: sanitise(backup.progress, now, backup.version), setAside: false, ask: true };
  if (!backup.synced) {
    // If the same tab wrote the server's save, the backup follows on from it. The reply just got lost.
    const follows = isObject(server.writer) && server.writer.tab === backup.tab && backup.seq > server.writer.seq;
    if (follows || backup.baseRevision === server.revision) return { from: 'backup', progress: sanitise(backup.progress, now, backup.version), setAside: false };
  }
  return useServer(!backup.synced);
}

export class SaveError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

// onNote(text): something the player should know about saving; '' means all is well.
// clock: milliseconds that only ever go forward, so changing the clock of the device does nothing.
// pickBrowser({ name, server, browser }): the server went back to an older copy. True means use the browser's progress.
// onStopped(text): someone else is playing this player now. Stop the game, nothing more will be saved.
// packs: send saves packed, if the browser can.
// onExpired(backedUp): the log in has ended. Pause and ask to log in again. Until then only the browser backup is written.
export function createSaves({ getStorage, fetch, onNote = () => {}, onStopped = () => {}, onExpired = () => {}, pickBrowser = () => true, clock = () => performance.now(), packs = false }) {
  let session = null;
  let sentAt = -Infinity; // when the last save went out, on our own clock
  let energy = null; // { count, part }, as the server said last
  let ahead = NaN; // the clock of the server minus our own. Known from the first save that was loaded

  const readText = (key) => {
    try { return getStorage().getItem(key); } catch { return null; }
  };
  const read = (key) => {
    const text = readText(key);
    try { return JSON.parse(text); } catch { return text; }
  };

  // Packed, because a save is mostly the same words again and again. Without the tool for it, or if the page is closing, as it is.
  async function pack(text) {
    if (!packs || typeof CompressionStream === 'undefined') return null;
    try { return await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); } catch { return null; }
  }

  async function api(method, path, body, timeout = TIMEOUT, packed = null) {
    let response;
    let data;
    try {
      response = await fetch(path, {
        method,
        headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(packed ? { 'Content-Encoding': 'gzip' } : {}) },
        body: packed ?? (body && JSON.stringify(body)),
        cache: 'no-store',
        keepalive: method === 'PUT', // lets a save finish while the page is closing
        signal: AbortSignal.timeout(timeout),
      });
      data = await response.json();
    } catch {
      throw new SaveError('offline', 'The game server is not answering.');
    }
    if (!response.ok || !isObject(data)) throw new SaveError(data?.code ?? 'server', data?.message ?? 'The game server had a problem.');
    if (Number.isFinite(data.now)) ahead = data.now - clock(); // every answer about a save sets it again
    if (isObject(data.energy)) energy = data.energy;
    return data;
  }

  // What time it is on the server.
  const now = () => ahead + clock();

  // ---------- logging in and out ----------

  // Who is logged in on this browser: { id, name }, or null.
  async function me() {
    try {
      return await api('GET', '/api/me');
    } catch (error) {
      if (error.code === 'login') return null;
      throw error;
    }
  }

  // If the same player logs in again after the log in ended, the game can carry on where it was.
  async function enter(path, body) {
    const { id } = await api('POST', path, body, LOGIN_TIMEOUT);
    if (session?.expired && !session.stopped && session.id === id) session.expired = false;
    else session = null; // its backup stays in this browser
  }
  const logIn = (name, password) => enter('/api/login', { name, password });
  const signUp = (name, password, invite) => enter('/api/signup', { name, password, invite });

  // The old log in stops working just before the new one arrives, so no save may be on its way at that moment.
  async function changePassword(current, password) {
    const s = session;
    if (s) {
      s.held = true;
      await s.sending;
    }
    try {
      await api('POST', '/api/password', { current, password }, LOGIN_TIMEOUT);
    } finally {
      if (s) s.held = false;
    }
  }

  // Saves one last time (if there is a game to save) and logs out. Returns something to tell the player, or ''.
  // Returns null if it did not work and onStopped or onExpired has already said why.
  async function logOut(progress) {
    const s = progress ? session : null;
    if (s) {
      s.closing = true;
      await save(progress);
    }
    try {
      await api('POST', '/api/logout', {});
    } catch (error) {
      if (!s) throw error;
      s.closing = false;
      if (s.stopped) onStopped(s.stopped);
      else if (s.expired) onExpired(s.backedUp);
      else throw error;
      return null;
    }
    session = null;
    if (!s) return '';
    if (s.stopped) return s.stopped;
    if (s.savedSeq === s.seq) return '';
    return s.backedUp ? 'The latest progress did not reach the game server. It is kept in this browser and will be sent next time you log in here.'
      : 'The latest progress could not be saved.';
  }

  // A reroll: what the server says, see server/rolls.js. text: the item in its short form.
  const reroll = (text, wish) => api('POST', '/api/reroll', { player: session?.id, version: SAVE_VERSION, item: text, ...wish });

  // ---------- one player ----------

  function putAside(id, copy) {
    const before = read(asideKey(id));
    return store(getStorage, [copy, ...(Array.isArray(before) ? before : [])].slice(0, MAX_ASIDE), asideKey(id));
  }

  async function open() {
    const server = await api('GET', '/api/save');
    const { id } = server;
    // The page is newer than the server: files are replaced at once, but a running server keeps its old code.
    if (server.version < SAVE_VERSION) throw new SaveError('version', 'The game was updated, but the game server still runs the older version. The owner has to stop and start it once. Your progress is safe: try again after that.');
    if (server.version !== SAVE_VERSION) throw new SaveError('version', 'This page is from a different version of the game. Reload the page.');
    const backup = read(backupKey(id));
    let choice = chooseCopy(server, backup, now());
    const news = [];
    if (choice.ask) {
      if (await pickBrowser({ name: server.name, server: server.progress, browser: choice.progress })) {
        putAside(id, { ...backup, synced: true, baseRevision: server.revision, savedAt: server.savedAt, progress: server.progress });
      } else choice = { from: 'server', progress: server.progress, setAside: true };
    }
    const kept = !choice.setAside || putAside(id, backup);
    if (choice.setAside) {
      news.push(kept
        ? "This browser had a different copy of this player. The game server's save was used and the other copy was put aside."
        : "This browser has a different copy of this player, and its storage is full. The game server's save was used. The other copy was left where it is, so this browser cannot keep a backup of what you play now.");
    }
    if (choice.ask) news.push("This browser's copy was used, as you chose.");
    else if (choice.from === 'backup') news.push('This browser had newer progress than the game server, so that was used.');
    else if (server.recovered) news.push('The newest save file could not be read, so the copy before it was used.');
    // seq counts this tab's versions of the progress; savedSeq is the last one the server has.
    session = {
      id, name: server.name, tab: crypto.randomUUID(), base: server.revision, text: tidy(choice.progress, now()),
      seq: choice.from === 'backup' ? 1 : 0, savedSeq: 0, sendingSeq: 0, sending: null, stopped: '', expired: false, held: false, closing: false, trouble: false,
      found: readText(backupKey(id)), // the backup as it was before this tab
      keepFound: !kept, // it is the only copy of something, so never write over it
    };
    writeBackup(session); // also tells other tabs that this one has taken over
    const farmed = server.waiting > 0 ? await farmTheTime(session) : null;
    return { name: server.name, progress: JSON.parse(session.text), news: news.join(' '), farmed: farmed ?? server.report ?? null };
  }

  // The squad farmed while the game was closed: the server plays that now. First it has to know all that this browser knows.
  // If that does not work, the game still opens, and the time away stays for the next time.
  async function farmTheTime(s) {
    if (s.savedSeq !== s.seq) await (s.sending = send(s, s.seq, false));
    if (s.stopped) throw new SaveError('stopped', s.stopped);
    if (s.expired) throw new SaveError('login', 'Please log in.');
    if (s.savedSeq !== s.seq) return null; // it stays for the next time
    let answer;
    try {
      answer = await api('POST', '/api/away', { player: s.id, version: SAVE_VERSION, baseRevision: s.base }, AWAY_TIMEOUT);
    } catch (error) {
      if (['login', 'switched', 'version'].includes(error.code)) throw error;
      answer = await api('GET', '/api/save', null, AWAY_TIMEOUT); // it may have worked and only the answer got lost
      if (answer.id !== s.id) throw new SaveError('switched', 'Another account was logged in on this browser. Press Try again.');
      if (answer.revision === s.base) return null;
    }
    const { revision, progress, report } = answer;
    s.base = revision;
    s.text = tidy(progress, now());
    writeBackup(s);
    return report;
  }

  const backupOf = (s) => ({
    version: SAVE_VERSION, name: s.name, synced: s.savedSeq === s.seq, baseRevision: s.base, tab: s.tab, seq: s.seq,
    savedAt: new Date().toISOString(), progress: JSON.parse(s.text),
  });
  const writeBackup = (s) => { s.backedUp = !s.keepFound && store(getStorage, backupOf(s), backupKey(s.id)); };

  // Another tab in this browser shares the backup, so its mark there means it took over.
  // The backup found at the start does not count: it is still there when storage is too full to replace it.
  function takenOver(s) {
    const text = readText(backupKey(s.id));
    if (text === null || text === s.found) return false;
    const backup = read(backupKey(s.id));
    return isObject(backup) && backup.tab !== s.tab;
  }

  function stop(s, message) {
    if (s.stopped) return;
    s.stopped = message;
    // The backup stays, and the next time this player is opened here it is compared with the server again.
    if (s.savedSeq !== s.seq && (takenOver(s) || !s.backedUp)) putAside(s.id, backupOf(s));
    if (!s.closing && s === session) onStopped(message);
  }

  const ELSEWHERE = "This account's save was changed somewhere else, such as another tab or browser. This one stopped, so nothing newer is overwritten.";

  // Call as often as you like: it only writes when something changed or is still waiting to be sent.
  // calm: nothing special happened, so it is enough if the server hears of it every few seconds. This browser keeps it at once.
  // closing: the page may be gone in a moment, so there is no time to pack.
  function save(progress, { calm = false, closing = false } = {}) {
    const s = session;
    if (!s || s.stopped) return Promise.resolve();
    const text = tidy(progress, now());
    const changed = text !== s.text;
    if (changed) {
      s.text = text;
      s.seq++;
    }
    if (takenOver(s)) {
      stop(s, ELSEWHERE);
      return Promise.resolve();
    }
    if (changed) writeBackup(s);
    if (s.savedSeq === s.seq || s.expired || s.held) return Promise.resolve();
    if (calm && clock() - sentAt < CALM) return Promise.resolve();
    if (s.sendingSeq !== s.seq || (closing && s.packing > 0)) {
      sentAt = clock();
      s.sendingSeq = s.seq;
      s.sending = send(s, s.seq, closing);
    }
    return s.sending;
  }

  async function send(s, seq, closing) {
    try {
      const body = { player: s.id, version: SAVE_VERSION, tab: s.tab, seq, baseRevision: s.base, progress: packed(JSON.parse(s.text)) };
      let zipped = null;
      if (packs && !closing) {
        s.packing = (s.packing ?? 0) + 1;
        zipped = await pack(JSON.stringify(body));
        s.packing--;
      }
      const { revision } = await api('PUT', '/api/save', body, TIMEOUT, zipped);
      if (s.stopped) return;
      s.savedSeq = Math.max(s.savedSeq, seq);
      s.base = Math.max(s.base, revision);
      if (takenOver(s)) return stop(s, ELSEWHERE);
      writeBackup(s);
      if (s === session) onNote(s.trouble ? 'Connected again. Your progress is saved.' : '');
      s.trouble = false;
    } catch (error) {
      if (s.stopped) return;
      if (error.code === 'conflict') return stop(s, ELSEWHERE);
      if (error.code === 'login') return expire(s);
      if (error.code === 'impossible') { // put aside, here and by the server, and next time the save of the server counts
        putAside(s.id, backupOf(s));
        if (!takenOver(s)) store(getStorage, null, backupKey(s.id));
        return stop(s, error.message);
      }
      if (error.code === 'switched' || error.code === 'newer' || error.code === 'version') return stop(s, error.message);
      s.trouble = true;
      if (s !== session) return;
      const why = error.code === 'offline' ? 'The game server is not answering.' : `The game server could not save: ${error.message}`;
      onNote(s.backedUp
        ? `${why} Keep playing: your progress is kept in this browser and will be sent when the server is back.`
        : `${why} This browser is blocking backups too, so keep this page open until the server is back.`);
    } finally {
      if (s.sendingSeq === seq) s.sendingSeq = 0;
    }
  }

  function expire(s) {
    if (s.expired || s !== session) return;
    s.expired = true;
    s.trouble = true; // so the first save after logging in again says that all is well
    if (!s.closing) onExpired(s.backedUp);
  }

  // The page is about to load the save again. Keeps the progress in this browser without telling the server, whose last save says since when
  // nobody was here. Without room for that the server gets it. Gives back whether it is safe.
  async function keep(progress) {
    const s = session;
    if (!s || s.stopped) return true; // nothing of ours to keep
    const text = tidy(progress, now());
    if (text !== s.text) Object.assign(s, { text, seq: s.seq + 1 });
    if (s.savedSeq === s.seq || takenOver(s)) return true;
    writeBackup(s);
    if (s.backedUp) return true;
    await save(progress);
    return s.savedSeq === s.seq || s.stopped !== '';
  }

  // Whether the last save on the server is from this page, or somebody went on playing somewhere else.
  async function isNewest() {
    const { id, revision } = await api('GET', '/api/save');
    return !session || (id === session.id && revision <= session.base);
  }

  // Whether the game on the screen may carry on as it is, without loading it again.
  const isOpen = () => session !== null && !session.stopped && !session.expired;

  return { me, logIn, signUp, logOut, changePassword, open, save, isOpen, keep, isNewest, now, reroll, energy: () => energy };
}
