// Can this save be true? Compares it with the one before and the time in between. It does not play the fights again.
// Every kind of gain has a budget that grows with time. RATES: how much of it a second gives, about twice what the best squad there can be
// earns (measured with everybody on level 55 and perfect gear). START: how much there is at first, for a full chest or a lucky moment.
import { CAMPS, SIEGE_AGAIN } from '../src/data/siege.js';
import { MONSTERS, BOSS_LEVELS, MAX_STAGE, STAGE_GROWTH } from '../src/data/monsters.js';
import { BUNDLE, WORKERS } from '../src/data/kingdom.js';
import { RAIDS, REWARD } from '../src/data/raids.js';
import { mostExp } from '../src/rules/chest.js';
import { goldFor, tierAt } from '../src/rules/gear.js';
import { GEAR } from '../src/data/gear.js';
import { OIL } from '../src/data/kindle.js';
import { firstClear, goodsBetween } from '../src/rules/stage-rewards.js';
import { packItem } from '../src/rules/gear-lines.js';
import { costBetween, lightBack, litOf } from '../src/rules/kindle.js';
import { KINDS, basePrice, dustFor, turnsOf } from '../src/rules/reroll.js';
import { GOODS, WORKING, buildingOf } from '../src/rules/kingdom.js';
import { expNeeded } from '../src/rules/levels.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';

// exp and gold: in the most that one monster gives on the furthest open stage. goods: in what the camps and the bundles give, see below.
export const RATES = { exp: 0.15, gold: 0.13, stages: 1 / 22, finds: 0.2, legends: 12 / 3600, wins: 1 / 20, lanterns: 1 / 8, goods: 1, dust: 0.05, oil: 1 / 10 };
export const START = { exp: 60, gold: 60, stages: 4, finds: 40, legends: 8, wins: 5, lanterns: 9, goods: 900, dust: 60, oil: 30 };
const LONGEST = 24 * 3600; // seconds that count at most, however long nobody was here
const SLACK = 30; // seconds: clocks and slow connections
const CLOCK = 300; // for buildings: the clock of the server may be set back a little
const lowest = (stage) => Math.floor(BOSS_LEVELS[stage - 1] * 0.55) - 2; // nobody beats that boss below this level

const sum = (list) => list.reduce((all, n) => all + n, 0);
const totalExp = ({ level, exp }) => exp + sum(Array.from({ length: level - 1 }, (_, i) => expNeeded(i + 1)));
const itemsOf = ({ bag, heroes }) => [...bag, ...Object.values(heroes).flatMap((hero) => Object.values(hero.gear))].filter(Boolean);
const topLevel = ({ heroes }) => Math.max(...Object.values(heroes).map((hero) => hero.level));
const mostGold = (stage) => Math.max(...Object.values(MONSTERS).map(({ gold }) => gold)) * (1 + (stage - 1) * STAGE_GROWTH.reward) + 1;
const levelOf = (id, level) => buildingOf(id).levels[level - 1];

// The budgets that belong to a save: { at, exp, gold, ... }. Anything that is not one gives a new start.
export function cleanBudget(raw) {
  if (typeof raw !== 'object' || raw === null || !Number.isFinite(raw.at)) return null;
  return Object.fromEntries(['at', ...Object.keys(RATES)].map((kind) => [kind, Number.isFinite(raw[kind]) ? raw[kind] : START[kind]]));
}

// What was built, who was hired, and what it cost. Gives back { cost, problem }. needed: seconds of work for each building. One after the
// other for each, and all together no more than the workers can do.
// quick: how long an upgrade takes at least, as a part of its time now.
function building(before, after, seconds, now, quick) {
  const cost = { wood: 0, stone: 0, gold: 0 };
  const pay = (level) => { for (const what of Object.keys(cost)) cost[what] += level[what]; };
  const [was, is] = [before.kingdom, after.kingdom];
  let all = 0;
  let problem = null;
  for (const { gold } of WORKERS.slice(was.workers, is.workers)) cost.gold += gold;
  for (const id of WORKING) {
    let needed = 0;
    const [went, work] = [was, is].map(({ works }) => works.find((one) => one.id === id));
    for (let level = was.levels[id] + 1; level <= is.levels[id]; level++) {
      if (went && level === was.levels[id] + 1) needed += Math.max(0, went.until - (now - seconds * 1000)) / 1000; // it was going on, and is paid
      else {
        needed += levelOf(id, level).seconds * quick;
        pay(levelOf(id, level));
      }
    }
    const goesOn = went && work && is.levels[id] === was.levels[id];
    if (goesOn && work.until < went.until - 1000) problem = 'an upgrade got faster';
    if (work && !goesOn) {
      const next = levelOf(id, is.levels[id] + 1);
      pay(next);
      needed += Math.max(0, next.seconds * quick - Math.max(0, work.until - now) / 1000);
    }
    if (needed > seconds + CLOCK) problem ??= 'built too fast';
    all += needed;
  }
  if (all > is.workers * (seconds + CLOCK)) problem ??= 'built too fast';
  return { cost, problem };
}

// How many times an hour of waiting can have started again, if this much of the last one was left.
const rounds = (wait, seconds) => (wait > seconds + SLACK ? 0 : 1 + Math.floor((seconds + SLACK - wait) / 3600));

// What raids and camps gave: at most this much gold, wood and stone, and so many items (prizes) up to that tier.
// Gives back { gold, goods, wins, lanterns, prizes, tier, problem }.
function raiding(before, after, seconds) {
  const out = { gold: 0, goods: 0, wins: 0, lanterns: 0, prizes: 0, tier: 0, problem: null };
  const take = (reward, times) => { out.gold += reward.gold * times; out.goods += Math.max(reward.wood, reward.stone) * times; };
  for (const [id, { levels }] of Object.entries(RAIDS)) {
    const [was, is] = [before.raids[id], after.raids[id]];
    let won = 0;
    let times = 0;
    levels.forEach((level, i) => {
      const wins = (is.wins[i + 1] ?? 0) - (was.wins[i + 1] ?? 0);
      if (wins <= 0) return;
      won = i + 1;
      times += wins;
      out.wins += wins;
      take(level, wins * REWARD.small);
      if (topLevel(after) < level.heroes * 0.55) out.problem = 'a raid far too early';
    });
    const full = Math.min(times, rounds(was.wait, seconds)); // so often the full reward, with an item
    if (full) take(levels[won - 1], full);
    out.prizes += full + (was.owed ? 1 : 0);
    for (const level of [full ? won : 0, was.owed]) if (level) out.tier = Math.max(out.tier, levels[level - 1].tier);
    if (is.owed && is.owed !== was.owed && !full) out.problem = 'an item nobody won';
    if (is.wait < was.wait - seconds - SLACK) out.problem = 'the hour of a raid went too fast';
  }
  const [was, is] = [before.kingdom.sieges, after.kingdom.sieges];
  for (const { id, level, reward } of CAMPS) {
    const fresh = (is.best[id] ?? 0) - (was.best[id] ?? 0);
    if (fresh <= 0) continue;
    out.lanterns += fresh;
    take(reward, fresh);
    if (topLevel(after) < level * 0.4) out.problem = 'a camp far too early';
  }
  const anew = rounds(was.wait, seconds); // so often the small rewards may have started again
  const again = Math.max(0, anew ? SIEGE_AGAIN.times * anew - was.again + is.again : is.again - was.again);
  const open = CAMPS.filter(({ id }) => is.best[id]);
  if (again && open.length) take(open.at(-1).reward, again * 3 * SIEGE_AGAIN.small);
  if (!anew && is.wait < was.wait - seconds - SLACK) out.problem = 'the hour of the camps went too fast';
  return out;
}

// Rerolls: what they cost. every: { was, is } for each item, was may be missing. Gives back { gold, dust, problem }.
function rerolls(every, older, isSigned) {
  const cost = { gold: 0, dust: 0, problem: null };
  const bare = ({ turns, sig, lit, ...item }) => packItem(item);
  for (const { was, is } of every) {
    if (is.turns && !isSigned(is)) cost.problem = 'a reroll nobody made here';
    if (was && !is.turns && (older ? was.rank !== is.rank : bare(was) !== bare(is))) cost.problem = 'an item changed by itself';
    const [old, now] = [was ? turnsOf(was) : [0, 0], turnsOf(is)];
    KINDS.forEach((kind, i) => {
      if (now[i] < old[i]) cost.problem = 'a reroll was taken back';
      const { gold, dust } = basePrice(is, kind);
      cost.gold += (now[i] - old[i]) * gold;
      cost.dust += (now[i] - old[i]) * dust;
    });
  }
  return cost;
}

// Lanterns: what they cost, and what came back for items that are gone. old: the items before, by number. have: the items now.
function lanterns(old, have) {
  const back = lightBack([...old.values()].filter(({ id }) => !have.some((item) => item.id === id)));
  const cost = { gold: -back.gold, oil: -back.oil, problem: null };
  for (const item of have) {
    const was = litOf(old.get(item.id));
    if (litOf(item) < was) cost.problem = 'a lantern went out';
    const { gold, oil } = costBetween(item, was, litOf(item));
    cost.gold += gold;
    cost.oil += oil;
  }
  return cost;
}

// Before 30 there were no accessories, so all in such a save are the gift that sanitise just gave. The browser may have found something since that save,
// and then its gift has other numbers. So the gift counts as new here, not as what was there.
function withoutGifts(was) {
  const gear = (worn) => Object.fromEntries(Object.entries(worn).map(([slot, item]) => [slot, item && GEAR[item.type].accessory ? null : item]));
  const heroes = Object.fromEntries(Object.entries(was.heroes).map(([cls, hero]) => [cls, { ...hero, gear: gear(hero.gear) }]));
  const gifts = itemsOf(was).length - itemsOf({ bag: was.bag, heroes }).length;
  return { ...was, heroes, nextItem: was.nextItem - gifts };
}

// The items of the first clears since then. Everything there is one more find, and one Legendary for each may be among them if the kind and the tier are right.
function firstItems(before, after, fresh) {
  const left = fresh.filter(({ rank }) => rank === 'legendary');
  for (let stage = before.cleared + 1; stage <= after.cleared; stage++) {
    const { slot, tier, odds } = firstClear(stage);
    const place = odds.legendary ? left.findIndex((item) => GEAR[item.type].slot === slot && item.tier === tier) : -1;
    if (place >= 0) left.splice(place, 1);
  }
  return { count: after.cleared - before.cleared, legends: left.length };
}

// last (was) and after: progress that sanitise made. budget: from the save before, or null. since: when that was saved, now: the time, in milliseconds.
// Gives back { budget, problem }. problem: null, or a few words for the owner about what cannot be true.
// version: of the save before. Before 28 upgrades took less time, some only 0.3 of what they take now, and one of those may have been started
// just before the update. Before 27 there were no bonus lines. Then the page may have given an item other lines than the server did, because an
// old piece of armor takes the family of whoever wears it. So only what it was already counts.
// isSigned(item): whether a reroll of the server made it, see rolls.js.
export function judge(last, after, budget, since, now, version = SAVE_VERSION, isSigned = () => true) {
  const older = version < 27;
  const was = version < 30 ? withoutGifts(last) : last;
  const sign = ({ id, type, tier, family }) => JSON.stringify(older ? [id, type, tier] : [id, type, tier, family]); // what a reroll never changes
  // Somebody who started fresh has less than before. Then everything counts from the beginning.
  // Then their items have the same numbers as other ones before.
  const known = new Map(itemsOf(was).map((item) => [item.id, sign(item)]));
  const less = after.cleared < was.cleared || after.nextItem < was.nextItem || after.kingdom.workers < was.kingdom.workers || WORKING.some((id) => after.kingdom.levels[id] < was.kingdom.levels[id])
    || itemsOf(after).some((item) => known.has(item.id) && known.get(item.id) !== sign(item));
  const before = less ? sanitise(undefined) : was;
  const from = budget?.at ?? since;
  const seconds = Math.max(0, (now - (Number.isFinite(from) ? from : now)) / 1000);
  const left = { at: now };
  for (const kind of Object.keys(RATES)) left[kind] = Math.min((budget?.[kind] ?? START[kind]) + Math.min(LONGEST, seconds) * RATES[kind], START[kind] + LONGEST * RATES[kind]);
  const problems = [];
  const spend = (kind, amount) => {
    left[kind] -= Math.max(0, amount);
    if (left[kind] < 0) problems.push(kind);
  };

  const open = Math.min(MAX_STAGE, after.cleared + 1);
  spend('stages', after.cleared - before.cleared);
  if (after.cleared > before.cleared && topLevel(after) < lowest(after.cleared)) problems.push('a boss far too early');

  // The first clears: every one is paid once.
  if (after.rewarded < before.rewarded) problems.push('a reward was taken back');
  if (after.rewarded > after.cleared) problems.push('a reward nobody won');
  const rewards = goodsBetween(before.rewarded, Math.min(after.rewarded, after.cleared));

  const heroes = Object.entries(before.heroes);
  spend('exp', Math.max(0, ...heroes.map(([cls, hero]) => (after.heroes[cls] ? totalExp(after.heroes[cls]) - totalExp(hero) : 0))) / mostExp(1, open));
  const top = Math.max(...heroes.map(([cls]) => after.heroes[cls]?.level ?? 1));
  if (Object.entries(after.heroes).some(([cls, hero]) => !before.heroes[cls] && hero.level > top)) problems.push('a new hero is too strong');

  const built = building(before, after, seconds, now, version < 28 ? 0.3 : 1);
  if (built.problem) problems.push(built.problem);
  const raids = raiding(before, after, seconds);
  if (raids.problem) problems.push(raids.problem);
  spend('wins', raids.wins);
  spend('lanterns', raids.lanterns);

  // Gear. What is new has a new number, and is not better than what drops there or was won in a raid.
  const old = new Map(itemsOf(before).map((item) => [item.id, item]));
  const have = itemsOf(after);
  const fresh = have.filter((item) => !old.has(item.id));
  if (fresh.some((item) => item.id < before.nextItem)) problems.push('an item came back');
  const prizes = fresh.filter(({ tier }) => tier > tierAt(open));
  if (prizes.length > raids.prizes || prizes.some(({ tier }) => tier > raids.tier)) problems.push('an item is too good');
  const finds = after.nextItem - before.nextItem;
  const firsts = firstItems(before, after, fresh);
  spend('finds', finds - firsts.count - (version < 30 ? have.filter(({ type }) => GEAR[type].accessory).length : 0));
  spend('legends', firsts.legends);

  const rolled = rerolls(have.map((is) => ({ is, was: old.get(is.id) })), older, isSigned);
  if (rolled.problem) problems.push(rolled.problem);
  // Glow dust only comes from items that are gone. What was found and dismantled since the last save counts as Rare here, and the budget pays for the better ones.
  const gone = (list) => list.filter(({ id }) => !have.some((item) => item.id === id));
  spend('dust', after.dust - before.dust + rolled.dust - dustFor(gone([...old.values()])) - Math.max(0, finds - fresh.length) * dustFor([{ rank: 'rare' }]));

  const lights = lanterns(old, have);
  if (lights.problem) problems.push(lights.problem);
  spend('oil', after.oil - before.oil + lights.oil - raids.prizes * OIL.raid - rewards.oil);

  // Gold, wood and stone: what is more now, and what was paid.
  const kept = new Set(have.map(({ id }) => id));
  const sold = goldFor([...old.values()].filter(({ id }) => !kept.has(id))) + Math.max(0, finds - fresh.length) * goldFor([{ tier: tierAt(open) }])
    + (raids.tier ? Math.max(0, raids.prizes - prizes.length) * goldFor([{ tier: raids.tier }]) : 0); // also what was found and sold since
  spend('gold', (after.gold - before.gold + built.cost.gold + rolled.gold + lights.gold - sold - raids.gold - rewards.gold) / mostGold(open));
  const goods = (kingdom, good) => kingdom.stock[good] + kingdom.camps[good];
  spend('goods', Math.max(...Object.keys(GOODS).map((good) => {
    const perSecond = 2 * (levelOf(GOODS[good], after.kingdom.levels[GOODS[good]]).perMinute / 60 + (BUNDLE.first + BUNDLE.each * open) / 45);
    return (goods(after.kingdom, good) - goods(before.kingdom, good) + built.cost[good] - raids.goods) / perSecond;
  })));
  return { budget: left, problem: problems.length ? problems.join(', ') : null };
}
