// The fight of a siege: warriors and heroes against a camp, seen from above. No drawing, no clock and no Math.random.
// The same commands in the same steps always give the same result, also on a copy made with JSON, so the server can work it out again: see replay.
// Ways around walls: siege-path.js. Skills and ultimates: siege-skills.js. Rewards: siege-reward.js. Numbers: data/siege.js.
// A siege is plain data:
//   units: fighters. Those with cls are heroes. down: fallen or gone. target: the building they go for. hits: what they are hitting now
//   due: what still has to land: { in: seconds, ... }. A shot of the camp has at, a heal has mend, everything else is a blow of the army
//   still, more, less, slow of a building: see SIEGE_SKILLS in data/siege.js
//   items: what can still be thrown. zones: where something thrown works now, { kind, x, y, radius, left, all, next }. next: seconds until it heals again
//   levels: how many times as much HP and damage each level gives. wallLevel: of all walls
//   firsts: what fell first, { wall: { x, y, time }, building: { id, kind, x, y, time } }, each null until then
//   chant, verse, voice: of the Chanter, see chant.js. bell: null, or { to, by, x, y, radius, power, left, all } while it hangs over the building to
//     Events: { type: 'chant', id, x, y }, { type: 'beat', beats, x, y }, { type: 'rhythm', x, y }, { type: 'encore', from, to, skill, x, y, toX, toY },
//     { type: 'bell', target, x, y, radius } for each ring, { type: 'echo', target, damage, x, y }
//   log: every command that worked, with the step it came in. falls: how many buildings and walls are gone
// Until the first group is down, time stands still.
import { CLASSES } from '../data/classes.js';
import { BUILDINGS, LAND } from '../data/kingdom.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATES } from '../data/ultimates.js';
import { HALL_POWER, HEROES, LEVELS, RAID_ITEMS, SHOOTS, SIEGE, SIEGE_ULTIMATES, TOUGH, WARRIORS } from '../data/siege.js';
import { CHILL } from '../data/effects.js';
import { SPECIALS } from '../data/gear-lines.js';
import { bestChant, fadeChant, newChant, noChant } from './chant.js';
import { heroStats } from './levels.js';
import { canReach, farFrom, isClear, isOutside, keepIn, meetsWall, moveTo, nextStep, ownPlace } from './siege-path.js';
import { atHall, beatIn, bringPet, castSkill, castUltimate, chanterOf, chantFor, siegeSkill, siegeSkillsFor, sing, squadIsHurt, ultimateAt } from './siege-skills.js';

const { step: STEP } = SIEGE;
const NEARLY = 1e-9; // adding up many small steps is never exact
const MAX_EVENTS = 600;
const SPOTS = [[0, 0], [1, 0.3], [-1, 0.3], [0.5, -0.9], [-0.5, -0.9], [0, 1.1], [1.3, -0.6]]; // where each one of a group stands around the tap
const HERO_SPOTS = [[0.4, 1.1], [0.4, -1.1], [-0.6, 3], [-0.6, -3]]; // to the middle of the land and to the side: a wide row, so each can be seen
const SETTLE = 1.2; // seconds
const CROWD = 1.6; // how far a fighter in the second row reaches at a wall
const PARTS = [0.66, 0.33]; // a building cracks when its HP pass these

const emit = (siege, event) => {
  siege.events.push(event);
  if (siege.events.length > MAX_EVENTS) siege.events.shift();
};
export function takeSiegeEvents(siege) {
  const { events } = siege;
  siege.events = [];
  return events;
}

// Luck that is the same every time. The state of it is one whole number in the siege.
export function random(siege) {
  siege.luck = (siege.luck + 0x6D2B79F5) | 0;
  let t = Math.imul(siege.luck ^ (siege.luck >>> 15), 1 | siege.luck);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

// ---------- the start ----------

// camp: one of CAMPS, or homeCamp in siege-reward.js. levels: a table to go before LEVELS. wallLevel: without it the walls are as good as the hall.
// from: the id a building has in the kingdom.
// heroes: [{ cls, level, gear, skills }]. skills: a list of ids. What does not fit is replaced, see siegeSkillsFor. army: how many warriors of each kind, and the levels of the kingdom
// they follow from: { militia, slinger, ..., level, barracks, yard }, level: of the Lantern Hall. items: a list of what can be thrown, 'lantern' and 'horn'.
export function newSiege({ camp, heroes, army, items = [], seed }) {
  const thing = (id, x, y, hp) => ({ id, x, y, hp, maxHp: hp, fallen: false, still: 0, more: null, less: null, slow: null });
  const levels = structuredClone(camp.levels ?? LEVELS);
  const wallLevel = camp.wallLevel ?? hallLevel(camp);
  const toughness = (kind, level, table = levels.hp) => Math.round((TOUGH[kind] ?? TOUGH.other) * table[level - 1] * (camp.tough ?? 1));
  return {
    camp: camp.id, sharp: camp.sharp ?? 1, levels, wallLevel, firsts: { wall: null, building: null }, tick: 0, time: 0, left: SIEGE.time, rest: 0, luck: seed | 0, auto: true, falls: 0, share: 0, lanterns: 0, over: null, log: [], events: [], due: [], zones: [], ...noChant(), bell: null,
    items: Object.fromEntries(Object.keys(RAID_ITEMS).map((item) => [item, items.includes(item) ? 1 : 0])),
    units: [],
    buildings: camp.buildings.map(({ kind, x, y, level, from }, i) => ({
      ...thing(`b${i}`, x, y, toughness(kind, level)), kind, level, size: BUILDINGS.find((b) => b.id === kind).size, cd: 0, aim: null, ...(from ? { from } : {}),
    })),
    walls: camp.walls.map(([x, y], i) => thing(`w${i}`, x, y, Math.round(toughness('wall', wallLevel, levels.wall) * (camp.stone ?? 1)))),
    waiting: { ...Object.fromEntries(Object.keys(WARRIORS).map((kind) => [kind, Math.ceil((army[kind] ?? 0) / groupSize(kind, army.barracks))])), heroes: heroes.length },
    army: { ...army }, squad: heroes.map(({ cls, level, gear, skills }) => ({ cls, level, gear: structuredClone(gear), skills: siegeSkillsFor({ cls, level }, skills) })),
  };
}
const levelOf = (id, level = 1) => BUILDINGS.find((b) => b.id === id).levels[level - 1];
export const groupSize = (kind, barracks) => WARRIORS[kind].group + (WARRIORS[kind].grows ? levelOf('barracks', barracks).more : 0);
const hallLevel = ({ buildings }) => buildings.find(({ kind }) => kind === 'hall')?.level ?? 1;

function newHero({ cls, level, gear, skills }) {
  const { maxHp, atk, attackEvery, block, critChance, critPower, critHeal, critHealMost, healPerSecond, rage, drain, drainRage, ...more } = heroStats({ cls, level, gear });
  const { skills: stronger, boss, healed, healing, sooner, ult: fills, bleed, frost, breaker, echo } = more; // bonus lines on the gear, see gear-lines.js
  const { range, shot } = CLASSES[cls];
  return {
    cls, level, hp: maxHp, maxHp, atk, every: attackEvery, block, critChance, critPower, critHeal, critHealMost, healPerSecond, rage, drain, drainRage,
    range: shot ? range / SIEGE.place : SIEGE.reach, speed: HEROES.speed, skills: skills.map((id) => ({ id, left: 0, all: siegeSkill(id).cd * (1 - sooner) })), pause: 0, ult: ultimateAt({ cls, level }),
    stronger, boss, healed, healing, fills, bleed, frost, breaker, echo,
    room: healPerSecond, hot: null, sure: false, standFor: 0, standIn: 0,
  };
}
export function newWarrior(kind, { level = 1, yard }) {
  const { hp, atk, every, range, speed, through } = WARRIORS[kind];
  const power = HALL_POWER[level - 1] * levelOf('yard', yard).power;
  return { kind, hp: hp * power, maxHp: hp * power, atk: atk * power, every, range, speed, ...(through ? { through } : {}) };
}
function addUnit(siege, unit, x, y) {
  const full = { id: `u${siege.units.length}`, x, y, face: 0, act: 'idle', cd: 0, down: false, target: null, hits: null, guard: null, lures: 0, ...unit };
  siege.units.push(full);
  return full;
}

// ---------- commands. Each gives back whether it worked ----------

const did = (siege, command) => { siege.log.push({ tick: siege.tick, ...command }); return true; };
const heroOf = (siege, cls) => siege.units.find((unit) => unit.cls === cls && !unit.down);

// Where one of a group stands: this far from the tap, or less if something is in between, so nobody starts in a building or behind a wall.
function besideTap(siege, tapX, tapY, dx, dy) {
  const tap = { x: keepIn(tapX), y: keepIn(tapY) };
  for (const part of [1, 0.75, 0.5, 0.25]) {
    const at = [keepIn(tapX + dx * part), keepIn(tapY + dy * part)];
    if (isClear(siege, tap, ...at)) return at;
  }
  return [tap.x, tap.y];
}

// Also around what has fallen, so the places stay the same for the whole siege and nobody appears behind a broken wall. Never inside of a closed ring.
// The outermost row of places is always free to go in, or a building at the edge of the land would leave no room to tap.
const atRim = (x, y) => Math.min(x, y, LAND - x, LAND - y) <= 1;
export const mayDeploy = (siege, x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= LAND && y <= LAND
  && (atRim(x, y) || (![...siege.buildings, ...siege.walls].some((one) => farFrom(one, x, y) < SIEGE.free) && isOutside(siege, x, y)));

// what: a kind of warrior for a group, the class of one hero, or 'heroes' for everybody of the squad who is not there yet.
export const isWaiting = (siege, cls) => siege.squad.some((one) => one.cls === cls) && !siege.units.some((unit) => unit.cls === cls);
export function deploy(siege, what, x, y) {
  if (typeof what !== 'string') return false; // a log can hold anything
  if (isWaiting(siege, what)) {
    if (siege.over || !mayDeploy(siege, x, y)) return false;
    siege.waiting.heroes--;
    bringPet(siege, addUnit(siege, newHero(siege.squad.find((one) => one.cls === what)), ...besideTap(siege, x, y, 0, 0)));
    return did(siege, { do: 'deploy', what, x, y });
  }
  if (siege.over || !Object.hasOwn(siege.waiting, what) || !siege.waiting[what] || !mayDeploy(siege, x, y)) return false;
  if (what === 'heroes') {
    siege.waiting.heroes = 0;
    const [dx, dy] = [LAND / 2 - x, LAND / 2 - y];
    const long = Math.sqrt(dx * dx + dy * dy) || 1;
    const front = siege.squad.filter(({ cls }) => isWaiting(siege, cls)).sort((a, b) => !!CLASSES[a.cls].shot - !!CLASSES[b.cls].shot); // close-up heroes first
    front.forEach((one, i) => {
      const [ahead, side] = HERO_SPOTS[i % HERO_SPOTS.length];
      const hero = addUnit(siege, newHero(one), ...besideTap(siege, x, y, (dx * ahead - dy * side) / long, (dy * ahead + dx * side) / long));
      bringPet(siege, hero);
    });
  } else {
    siege.waiting[what]--;
    const sent = siege.units.filter((unit) => unit.kind === what && !unit.owner).length;
    for (const [sx, sy] of SPOTS.slice(0, Math.min(groupSize(what, siege.army.barracks), siege.army[what] - sent))) addUnit(siege, newWarrior(what, siege.army), ...besideTap(siege, x, y, sx, sy));
  }
  return did(siege, { do: 'deploy', what, x, y });
}

// n: which of the two
export function useSkill(siege, cls, n = 0) {
  const hero = heroOf(siege, cls);
  return !siege.over && !!hero && Number.isInteger(n) && castSkill(siege, hero, hero.skills[n], (event) => emit(siege, event)) && did(siege, { do: 'skill', cls, n });
}
export function useUltimate(siege, cls) {
  const hero = heroOf(siege, cls);
  return !siege.over && !!hero && castUltimate(siege, hero, (event) => emit(siege, event)) && did(siege, { do: 'ultimate', cls });
}
// Throws something on any place of the land, also into the camp. Only when somebody is there already.
export function useItem(siege, item, x, y) {
  if (typeof item !== 'string' || siege.over || !siege.units.length || !Object.hasOwn(siege.items, item) || !siege.items[item]) return false;
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > LAND || y > LAND) return false;
  siege.items[item]--;
  const { time, radius } = RAID_ITEMS[item];
  siege.zones.push({ kind: item, x, y, radius, left: time, all: time, next: 0 });
  emit(siege, { type: 'item', item, x, y, radius });
  return did(siege, { do: 'item', item, x, y });
}
export function setAuto(siege, on) {
  if (siege.over || siege.auto === !!on) return false;
  siege.auto = !!on;
  return did(siege, { do: 'auto', on: !!on });
}
export function leave(siege) {
  if (siege.over) return false;
  did(siege, { do: 'leave' });
  end(siege, 'left');
  return true;
}

// ---------- damage ----------

const end = (siege, why) => {
  siege.over = { why, lanterns: siege.lanterns, share: siege.share };
  emit(siege, { type: 'over', ...siege.over });
};

function falls(siege, one) {
  Object.assign(one, { hp: 0, fallen: true });
  siege.falls++;
  const { id, kind, x, y, from } = one;
  if (kind) siege.firsts.building ??= { id, kind, x, y, time: siege.time, ...(from ? { from } : {}) };
  else siege.firsts.wall ??= { x, y, time: siege.time };
  emit(siege, { type: 'crumble', id: one.id, x: one.x, y: one.y });
  const gone = siege.buildings.filter((b) => b.fallen);
  siege.share = gone.length / siege.buildings.length;
  const lanterns = [siege.share >= 0.5, gone.some((b) => b.kind === 'hall'), siege.share === 1].filter(Boolean).length;
  while (siege.lanterns < lanterns) emit(siege, { type: 'lantern', n: ++siege.lanterns });
}

function hurtBuilding(siege, one, damage, { crit = false, radius = 0 } = {}) {
  const amount = damage * (1 + (one.more?.part ?? 0));
  const before = one.hp / one.maxHp;
  one.hp -= amount;
  const { size = 1 } = one;
  emit(siege, { type: 'hit', id: one.id, amount: Math.round(amount), x: one.x + size / 2, y: one.y + size / 2, crit, radius });
  if (one.hp <= 0) return falls(siege, one);
  for (const part of PARTS) if (one.kind && before > part && one.hp / one.maxHp <= part) emit(siege, { type: 'crack', id: one.id, part, x: one.x, y: one.y });
}

function hurtUnit(siege, unit, damage, radius) {
  const { dodge = 0, stand } = unit.cls ? CLASSES[unit.cls] : {};
  if (dodge && random(siege) < dodge) return emit(siege, { type: 'hit', id: unit.id, amount: 0, x: unit.x, y: unit.y, crit: false, radius, dodged: true });
  const amount = damage * (1 - (unit.block ?? 0)) * (1 - (unit.guard?.amount ?? 0)) * (1 - chantFor(siege, unit).less);
  unit.hp -= amount;
  emit(siege, { type: 'hit', id: unit.id, amount: Math.round(amount), x: unit.x, y: unit.y, crit: false, radius });
  if (unit.hp > 0) return;
  if (unit.standFor > 0 || unit.hot?.noFall) unit.hp = 1;
  else if (stand && unit.standIn <= 0) Object.assign(unit, { hp: unit.maxHp * stand.heal, standFor: stand.time, standIn: stand.every });
  else falling(siege, unit);
}
function falling(siege, unit, leaves = false) {
  Object.assign(unit, { hp: 0, down: true, act: 'idle', hits: null });
  emit(siege, { type: 'fall', id: unit.id, x: unit.x, y: unit.y, leaves });
}
function heal(siege, unit, part) {
  const amount = Math.min(unit.maxHp - unit.hp, unit.maxHp * part * (1 + (unit.healed ?? 0)));
  if (unit.down || amount <= 0) return;
  unit.hp += amount;
  emit(siege, { type: 'heal', id: unit.id, amount: Math.round(amount), x: unit.x, y: unit.y });
}

// The damage of one hit. Rage, critical hits and healing by damage work as in the stages.
// learned: it comes from a skill or an ultimate. A wound hurts at once here, that of a Bleed line and that of a skill that cuts. plain: a ring of the bell, which has nothing of all that.
function strikeWith(siege, unit, power, { sure = false, learned = false, plain = false, cuts = 0 } = {}) {
  if (plain) return { damage: unit.atk * power, crit: false };
  const song = 1 + chantFor(siege, unit).more;
  if (!unit.cls) return { damage: unit.atk * power * song, crit: false };
  const missing = 1 - unit.hp / unit.maxHp;
  const crit = random(siege) < unit.critChance + (siege.voice > 0 ? SKILLS.secondVoice.luck : 0) || sure || unit.sure;
  unit.sure = false;
  const damage = unit.atk * power * (learned ? 1 + unit.stronger : 1) * (1 + (unit.rage + (unit.hot?.rage ?? 0)) * missing) * song * (crit ? unit.critPower : 1);
  const back = damage * (unit.drain + unit.drainRage * missing) + (crit ? Math.min(damage * unit.critHeal, unit.maxHp * unit.critHealMost) : 0);
  const healed = unit.down ? 0 : Math.max(0, Math.min(back * (1 + unit.healed) * (1 + unit.healing), unit.room * unit.maxHp, unit.maxHp - unit.hp));
  unit.hp += healed;
  unit.room -= healed / unit.maxHp;
  return { damage: damage * (1 + cuts + (crit ? unit.bleed : 0)), crit };
}
// What the lines of a hero do to a building on top: more damage to the Lantern Hall, and Frost makes it slower for a while.
function hitBuilding(siege, unit, one, damage, how) {
  if (unit.frost > 0 && !(one.chillRest > 0) && random(siege) < unit.frost) {
    const { time, rest } = SPECIALS.frost;
    if (!(one.slow?.part > CHILL.slower)) one.slow = { part: CHILL.slower, left: time };
    one.chillRest = time + rest;
  }
  hurtBuilding(siege, one, damage * (one.kind === 'hall' ? 1 + (unit.boss ?? 0) : 1), how);
}
// One hit on a building. During Second Voice a critical one is heard twice.
function strikeOn(siege, unit, one, { damage, crit }, radius = 0, plain = false) {
  if (plain) return hurtBuilding(siege, one, damage, { crit, radius });
  hitBuilding(siege, unit, one, damage, { crit, radius });
  if (!crit || !(siege.voice > 0) || one.fallen) return;
  const echo = damage * SKILLS.secondVoice.share;
  const { size = 1 } = one;
  emit(siege, { type: 'echo', target: one.id, damage: Math.round(echo), x: one.x + size / 2, y: one.y + size / 2 });
  hurtBuilding(siege, one, echo);
}

// ---------- what is on its way ----------

const upright = (list) => list.filter((one) => !one.fallen);
const byId = (list, id) => list[Number(id.slice(1))]; // nobody ever leaves a list

// How far a building is from the line that a hero runs or hits along: looked at every half place.
function onLine(one, from, to) {
  const long = Math.max(1, Math.ceil(Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 2));
  for (let i = 0; i <= long; i++) if (farFrom(one, from.x + ((to.x - from.x) * i) / long, from.y + ((to.y - from.y) * i) / long) <= 0.5) return true;
  return false;
}

function targetsOf(siege, { to, x, y, radius, line, from, spread, n }) {
  if (line) return upright([...siege.buildings, ...siege.walls]).filter((one) => onLine(one, from, line));
  if (radius) return upright([...siege.buildings, ...siege.walls]).filter((one) => farFrom(one, x, y) <= radius);
  const first = byId(to[0] === 'w' ? siege.walls : siege.buildings, to);
  if (!spread && !first.fallen) return [first];
  const near = upright(siege.buildings).map((one) => ({ one, far: farFrom(one, x, y) })).filter(({ far }) => far <= (spread ?? 2)).sort((a, b) => a.far - b.far);
  if (near.length) return [near[(n ?? 0) % near.length].one];
  return first.fallen ? [] : [first];
}

function land(siege, blow) {
  if (blow.mend) {
    for (const unit of siege.units) if (!unit.down && (blow.who ? blow.who.includes(unit.id) : true)) heal(siege, unit, blow.mend);
    return;
  }
  if (blow.at) { // a shot of the camp
    for (const unit of siege.units) {
      if (unit.down || (blow.splash ? (unit.x - blow.x) ** 2 + (unit.y - blow.y) ** 2 > blow.splash ** 2 : unit.id !== blow.at)) continue;
      hurtUnit(siege, unit, blow.damage, blow.splash ?? 0);
    }
    return;
  }
  const unit = byId(siege.units, blow.by);
  const targets = targetsOf(siege, blow);
  if (blow.ult) {
    const { x, y } = blow.spread && targets[0] ? targets[0] : blow;
    emit(siege, { type: 'ulthit', cls: unit.cls, id: blow.ult, x, y, radius: blow.radius, n: blow.n, last: blow.last });
  }
  if (blow.plain) emit(siege, { type: 'bell', target: blow.to, x: blow.x, y: blow.y, radius: blow.radius });
  if (blow.beat && targets.length) beatIn(siege, (event) => emit(siege, event));
  for (const one of targets) {
    const strike = strikeWith(siege, unit, blow.power, { sure: blow.crit, learned: blow.learned, plain: blow.plain, cuts: blow.cuts });
    if (blow.still) one.still = Math.max(one.still, blow.still);
    for (const what of ['more', 'less', 'slow']) if (blow[what] && !(one[what]?.part > blow[what].part)) one[what] = { ...blow[what] };
    strikeOn(siege, unit, one, strike, blow.radius, blow.plain);
  }
}

function runDue(siege) {
  const { due } = siege;
  siege.due = [];
  const now = [];
  for (const one of due) {
    one.in -= STEP;
    (one.in <= NEARLY ? now : siege.due).push(one);
  }
  for (const one of now) land(siege, one);
}

// ---------- what was thrown ----------

const isIn = (zone, unit) => (unit.x - zone.x) ** 2 + (unit.y - zone.y) ** 2 <= zone.radius ** 2;

function runZones(siege) {
  for (const zone of siege.zones) {
    const { heal: part, every } = RAID_ITEMS[zone.kind];
    zone.left -= STEP;
    if (!part) continue;
    if (zone.next <= NEARLY) {
      zone.next += every;
      for (const unit of siege.units) {
        const amount = Math.min(unit.maxHp - unit.hp, unit.maxHp * part);
        if (unit.down || amount <= 0 || !isIn(zone, unit)) continue;
        unit.hp += amount;
        emit(siege, { type: 'zoneheal', at: unit.id, x: unit.x, y: unit.y, amount: Math.round(amount) });
      }
    }
    zone.next -= STEP;
  }
  siege.zones = siege.zones.filter(({ left }) => left > NEARLY);
}
// How many times as fast a fighter walks and hits here.
const hasteOf = (siege, unit) => 1 + siege.zones.reduce((most, zone) => Math.max(most, isIn(zone, unit) ? RAID_ITEMS[zone.kind].faster ?? 0 : 0), 0);

// ---------- the camp ----------

const fade = (one, what) => { if (one[what] && (one[what].left -= STEP) <= NEARLY) one[what] = null; };

function aimOf(siege, tower, { range, splash }) {
  const [x, y] = [tower.x + tower.size / 2, tower.y + tower.size / 2];
  const far = (unit) => (unit.x - x) ** 2 + (unit.y - y) ** 2;
  const near = siege.units.filter((unit) => !unit.down && far(unit) <= range * range);
  if (!near.length) return null;
  const lure = near.find((unit) => unit.lures > 0);
  if (lure) return lure;
  const shields = near.filter((unit) => WARRIORS[unit.kind]?.towers);
  const pool = shields.length ? shields : near;
  if (splash) { // where most of them stand
    const crowd = pool.map((unit) => near.filter((other) => (other.x - unit.x) ** 2 + (other.y - unit.y) ** 2 <= splash * splash).length);
    return pool[crowd.indexOf(Math.max(...crowd))];
  }
  return pool.find((unit) => unit.id === tower.aim) ?? pool.reduce((a, b) => (far(b) < far(a) ? b : a)); // stays with one until it falls or is out of reach
}

function runBuilding(siege, one) {
  for (const what of ['more', 'less', 'slow']) fade(one, what);
  one.still = Math.max(0, one.still - STEP);
  if (one.chillRest > 0) one.chillRest -= STEP;
  const shoots = SHOOTS[one.kind];
  if (!shoots || one.fallen || one.still > 0) return;
  one.cd = Math.max(0, one.cd - STEP * (1 - (one.slow?.part ?? 0)));
  if (one.cd > NEARLY) return;
  const unit = aimOf(siege, one, shoots);
  one.aim = unit?.id ?? null;
  if (!unit) return;
  one.cd = shoots.every;
  const damage = shoots.atk * siege.sharp * siege.levels.atk[one.level - 1] * (1 - (one.less?.part ?? 0));
  siege.due.push({ in: shoots.fly, at: unit.id, x: unit.x, y: unit.y, damage, ...(shoots.splash ? { splash: shoots.splash } : {}) });
  emit(siege, { type: 'shot', from: one.id, to: unit.id, x: one.x + one.size / 2, y: one.y + one.size / 2, toX: unit.x, toY: unit.y, by: one.kind, time: shoots.fly });
}

// ---------- the army ----------

function chooseTarget(siege, unit) {
  const { towers, breaks } = WARRIORS[unit.kind] ?? {};
  const nearer = unit.cls ? HEROES.near : towers ? LAND * 2 : 0;
  const far = (one) => farFrom(one, unit.x, unit.y) - (SHOOTS[one.kind] ? nearer : 0);
  const all = upright(siege.buildings).map((one) => ({ one, far: far(one) })).sort((a, b) => a.far - b.far);
  const open = ({ one }) => canReach(siege, unit, one); // what stands behind other buildings comes later
  return (breaks && all.find((at) => open(at) && meetsWall(siege, unit, at.one)) || all.find(open))?.one ?? null;
}

// The one big blow of a wallbreaker, and then it is gone.
function blowUp(siege, unit, one) {
  const { breaks, blast } = WARRIORS[unit.kind];
  const [x, y] = [one.x + (one.size ?? 1) / 2, one.y + (one.size ?? 1) / 2];
  emit(siege, { type: 'wallbreak', x, y, by: unit.id });
  if (one.kind) hurtBuilding(siege, one, unit.atk);
  else for (const wall of upright(siege.walls)) if (farFrom(wall, x, y) <= blast) hurtBuilding(siege, wall, unit.atk * breaks);
  falling(siege, unit, true);
}

function attack(siege, unit, one) {
  const { size = 1 } = one;
  unit.act = 'attack';
  unit.hits = one.id;
  unit.face = Math.atan2(one.y + size / 2 - unit.y, one.x + size / 2 - unit.x); // only for the screen
  if (unit.cd > NEARLY) return;
  if (WARRIORS[unit.kind]?.breaks) return blowUp(siege, unit, one);
  unit.cd = unit.every / (1 + (unit.hot?.faster ?? 0) + chantFor(siege, unit).faster);
  const by = unit.cls ?? unit.kind;
  if (unit.range <= SIEGE.reach) return strikeOn(siege, unit, one, strikeWith(siege, unit, 1));
  const [toX, toY] = [one.x + size / 2, one.y + size / 2];
  siege.due.push({ in: 0.25, by: unit.id, from: { x: unit.x, y: unit.y }, to: one.id, x: toX, y: toY, radius: 0, power: 1 });
  emit(siege, { type: 'shot', from: unit.id, to: one.id, x: unit.x, y: unit.y, toX, toY, by, time: 0.25 });
}

function runUnit(siege, unit) {
  const haste = hasteOf(siege, unit);
  unit.cd = Math.max(0, unit.cd - STEP * haste);
  fade(unit, 'guard');
  unit.lures = Math.max(0, (unit.lures ?? 0) - STEP);
  if (unit.leaves !== undefined && (unit.leaves -= STEP) <= NEARLY) return falling(siege, unit, true);
  if (unit.cls) {
    fade(unit, 'hot');
    unit.standFor = Math.max(0, unit.standFor - STEP);
    unit.standIn = Math.max(0, unit.standIn - STEP);
    unit.room = Math.min(unit.healPerSecond, unit.room + unit.healPerSecond * STEP);
    for (const one of unit.skills) one.left = Math.max(0, one.left - STEP);
    unit.pause = Math.max(0, unit.pause - STEP);
    if (unit.ult.open) unit.ult.charge = Math.min(1, unit.ult.charge + (STEP / SIEGE_ULTIMATES.fill + (siege.verse > 0 && unit.cls !== 'chanter' ? STEP * ULTIMATES.lastVerse.verse.fills : 0)) * (1 + unit.fills));
  }
  let target = unit.target && byId(siege.buildings, unit.target);
  const { breaks } = WARRIORS[unit.kind] ?? {};
  if (!target || target.fallen || (breaks && unit.saw !== siege.falls)) { // a new gap changes where a wallbreaker is needed
    if (breaks) unit.saw = siege.falls;
    target = chooseTarget(siege, unit);
    unit.target = target?.id ?? null;
    unit.spot = target && !breaks ? ownPlace(siege, unit, target) : null;
    unit.settle = SETTLE;
  }
  unit.hits = null;
  unit.act = 'idle';
  if (!target) return;
  const { spot } = unit;
  const straight = !!spot && unit.settle > 0 && isClear(siege, unit, spot.x, spot.y);
  if (farFrom(target, unit.x, unit.y) <= unit.range) {
    unit.settle -= STEP; // in reach: a few more steps to the own place, but never for long
    if (!straight || (spot.x - unit.x) ** 2 + (spot.y - unit.y) ** 2 < 0.1) { unit.settle = 0; return attack(siege, unit, target); }
  }
  const { x, y, wall } = straight ? spot : nextStep(siege, unit, target);
  if (wall) { // who waits behind the others for a moment reaches past them
    const far = farFrom(wall, unit.x, unit.y);
    unit.held = far <= unit.range + CROWD ? (unit.held ?? 0) + STEP : 0;
    if (far <= unit.range || unit.held > 0.5) return attack(siege, unit, wall);
  } else unit.held = 0;
  const [dx, dy] = [x - unit.x, y - unit.y];
  const far = Math.sqrt(dx * dx + dy * dy);
  if (far < NEARLY) return;
  const go = Math.min(far, unit.speed * STEP * haste);
  unit.act = 'walk';
  unit.face = Math.atan2(dy, dx);
  moveTo(siege, unit, unit.x + (dx / far) * go, unit.y + (dy / far) * go);
}

// The chant goes on while the Chanter stands. With every new building to go for the Chanter begins what fits, on Manual only without Change of Tune.
function runChant(siege) {
  const { bell } = siege;
  if (bell && ((bell.left -= STEP) <= NEARLY || byId(bell.to[0] === 'w' ? siege.walls : siege.buildings, bell.to).fallen)) siege.bell = null;
  const chanter = chanterOf(siege);
  if (!chanter) return void Object.assign(siege, noChant());
  const starts = !siege.chant;
  if (starts) siege.chant = newChant(null);
  else fadeChant(siege, STEP);
  const same = chanter.target === chanter.sangAt;
  chanter.sangAt = chanter.target;
  if (!starts && (same || (!siege.auto && chanter.skills.some(({ id }) => id === 'changeOfTune')))) return;
  const id = bestChant(squadIsHurt(siege), atHall(siege, chanter));
  if (id !== siege.chant.id) sing(siege, id, (event) => emit(siege, event));
}

// Whoever stands too close to somebody else moves apart a little.
function spread(siege) {
  const up = siege.units.filter((unit) => !unit.down);
  for (let i = 0; i < up.length; i++) {
    for (let j = i + 1; j < up.length; j++) {
      const [a, b] = [up[i], up[j]];
      let [dx, dy] = [b.x - a.x, b.y - a.y];
      if (Math.abs(dx) >= SIEGE.apart || Math.abs(dy) >= SIEGE.apart) continue;
      let far = Math.sqrt(dx * dx + dy * dy);
      if (far >= SIEGE.apart) continue;
      if (far < 0.01) [dx, dy, far] = [i % 2 ? 1 : -1, j % 3 ? 1 : -1, 1.5]; // in the same place
      const push = ((SIEGE.apart - Math.min(far, SIEGE.apart)) * 0.22 + 0.005) / far;
      moveTo(siege, a, a.x - dx * push, a.y - dy * push);
      moveTo(siege, b, b.x + dx * push, b.y + dy * push);
    }
  }
}

// ---------- time ----------

function tick(siege) {
  siege.tick++;
  siege.time = siege.tick * STEP;
  siege.left = Math.max(0, SIEGE.time - siege.time);
  runDue(siege);
  runZones(siege);
  runChant(siege);
  for (const one of siege.buildings) runBuilding(siege, one);
  for (const unit of siege.units) if (!unit.down) runUnit(siege, unit);
  spread(siege);
  if (siege.auto) {
    const tell = (event) => emit(siege, event);
    for (const unit of siege.units) if (unit.cls) castUltimate(siege, unit, tell, true) || (unit.pause <= NEARLY && unit.skills.some((one) => castSkill(siege, unit, one, tell, true)));
  }
  if (siege.share === 1) end(siege, 'all');
  else if (!Object.values(siege.waiting).some(Boolean) && siege.units.every((unit) => unit.down || unit.owner)) end(siege, 'nobody'); // helpers alone do not go on
  else if (siege.left <= NEARLY) end(siege, 'time');
}

// Any number of seconds, worked out in steps that are always the same.
export function stepSiege(siege, dt) {
  if (siege.over || !siege.units.length || !(dt > 0)) return;
  siege.rest += Math.min(dt, SIEGE.time);
  while (siege.rest >= STEP - NEARLY && !siege.over) {
    siege.rest -= STEP;
    tick(siege);
  }
}

// Plays a siege again from its commands, to the end. What is not possible is left out, so a log from outside can be anything.
export function replay({ camp, heroes, army, items, seed, log }) {
  const siege = newSiege({ camp, heroes, army, items, seed });
  const last = Math.ceil(SIEGE.time / STEP);
  for (const command of Array.isArray(log) ? log : []) {
    if (!Number.isInteger(command?.tick) || command.tick < siege.tick || command.tick > last) continue;
    if (command.tick > siege.tick && !siege.units.length) continue; // before the first group time stands still
    while (siege.tick < command.tick && !siege.over) tick(siege);
    siege.events = [];
    if (command.do === 'deploy') deploy(siege, command.what, command.x, command.y);
    else if (command.do === 'skill') useSkill(siege, command.cls, command.n);
    else if (command.do === 'ultimate') useUltimate(siege, command.cls);
    else if (command.do === 'item') useItem(siege, command.item, command.x, command.y);
    else if (command.do === 'auto') setAuto(siege, command.on);
    else if (command.do === 'leave') leave(siege);
  }
  while (siege.units.length && !siege.over) tick(siege);
  return siege;
}
