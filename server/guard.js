// Can this save be true? Compares it with the one before and the time in between. It does not play the fights again.
// Every kind of gain has a budget that grows with time. RATES: how much of it a second gives, about twice what the best squad there can be
// earns (measured with everybody on level 55 and perfect gear). START: how much there is at first, for a full chest or a lucky moment.
import { CAMPS, SIEGE_AGAIN } from '../src/data/siege.js';
import { MONSTERS, BOSS_LEVELS, MAX_STAGE, STAGE_GROWTH } from '../src/data/monsters.js';
import { BUNDLE } from '../src/data/kingdom.js';
import { RAIDS, REWARD } from '../src/data/raids.js';
import { mostExp } from '../src/rules/chest.js';
import { goldFor, tierAt } from '../src/rules/gear.js';
import { GOODS, WORKING, buildingOf } from '../src/rules/kingdom.js';
import { expNeeded } from '../src/rules/levels.js';
import { sanitise } from '../src/save.js';

// exp and gold: in the most that one monster gives on the furthest open stage. goods: in what the camps and the bundles give, see below.
export const RATES = { exp: 0.15, gold: 0.13, stages: 1 / 22, finds: 0.2, legends: 12 / 3600, wins: 1 / 20, lanterns: 1 / 8, goods: 1 };
export const START = { exp: 60, gold: 60, stages: 4, finds: 40, legends: 8, wins: 5, lanterns: 9, goods: 900 };
const LONGEST = 24 * 3600; // seconds that count at most, however long nobody was here
const SLACK = 30; // seconds: clocks and slow connections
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

// What was built, and what it cost. Gives back { cost, problem }.
function building(before, after, seconds, now) {
  const cost = { wood: 0, stone: 0, gold: 0 };
  const pay = (level) => { for (const what of Object.keys(cost)) cost[what] += level[what]; };
  const [was, is] = [before.kingdom, after.kingdom];
  let needed = 0;
  for (const id of WORKING) {
    for (let level = was.levels[id] + 1; level <= is.levels[id]; level++) {
      if (was.work?.id === id && level === was.levels[id] + 1) needed += Math.max(0, was.work.until - (now - seconds * 1000)) / 1000; // it was going on, and is paid
      else {
        needed += levelOf(id, level).seconds;
        pay(levelOf(id, level));
      }
    }
  }
  const { work } = is;
  const goesOn = was.work && work?.id === was.work.id && is.levels[work.id] === was.levels[work.id];
  if (goesOn && work.until < was.work.until - 1000) return { cost, problem: 'an upgrade got faster' };
  if (work && !goesOn) {
    const next = levelOf(work.id, is.levels[work.id] + 1);
    pay(next);
    needed += Math.max(0, next.seconds - Math.max(0, work.until - now) / 1000);
  }
  return { cost, problem: needed > seconds + SLACK ? 'built too fast' : null };
}

// What raids and camps gave: at most this much gold, wood and stone. Gives back { gold, goods, wins, lanterns, problem }.
function raiding(before, after, seconds) {
  const out = { gold: 0, goods: 0, wins: 0, lanterns: 0, problem: null };
  const take = (reward, times) => { out.gold += reward.gold * times; out.goods += Math.max(reward.wood, reward.stone) * times; };
  for (const [id, { levels }] of Object.entries(RAIDS)) {
    const [was, is] = [before.raids[id], after.raids[id]];
    let won = 0;
    levels.forEach((level, i) => {
      const wins = (is.wins[i + 1] ?? 0) - (was.wins[i + 1] ?? 0);
      if (wins <= 0) return;
      won = i + 1;
      out.wins += wins;
      take(level, wins * REWARD.small);
      if (topLevel(after) < level.heroes * 0.55) out.problem = 'a raid far too early';
    });
    if (won && is.wait > was.wait) take(levels[won - 1], 1); // the full reward, and the hour starts again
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
  const anew = was.wait <= seconds + SLACK; // the small rewards may have started again
  const again = Math.max(0, anew ? is.again : is.again - was.again);
  const open = CAMPS.filter(({ id }) => is.best[id]);
  if (again && open.length) take(open.at(-1).reward, again * 3 * SIEGE_AGAIN.small);
  if (!anew && is.wait < was.wait - seconds - SLACK) out.problem = 'the hour of the camps went too fast';
  return out;
}

// was and after: progress that sanitise made. budget: from the save before, or null. since: when that was saved, now: the time, in milliseconds.
// Gives back { budget, problem }. problem: null, or a few words for the owner about what cannot be true.
export function judge(was, after, budget, since, now) {
  // Somebody who started fresh has less than before. Then everything counts from the beginning.
  const less = after.cleared < was.cleared || after.nextItem < was.nextItem || WORKING.some((id) => after.kingdom.levels[id] < was.kingdom.levels[id]);
  const before = less ? sanitise(undefined) : was;
  const from = budget?.at ?? since;
  const seconds = Math.min(LONGEST, Math.max(0, (now - (Number.isFinite(from) ? from : now)) / 1000));
  const left = { at: now };
  for (const kind of Object.keys(RATES)) left[kind] = Math.min((budget?.[kind] ?? START[kind]) + seconds * RATES[kind], START[kind] + LONGEST * RATES[kind]);
  const problems = [];
  const spend = (kind, amount) => {
    left[kind] -= Math.max(0, amount);
    if (left[kind] < 0) problems.push(kind);
  };

  const open = Math.min(MAX_STAGE, after.cleared + 1);
  spend('stages', after.cleared - before.cleared);
  if (after.cleared > before.cleared && topLevel(after) < lowest(after.cleared)) problems.push('a boss far too early');

  const known = Object.entries(before.heroes);
  spend('exp', Math.max(0, ...known.map(([cls, hero]) => (after.heroes[cls] ? totalExp(after.heroes[cls]) - totalExp(hero) : 0))) / mostExp(1, open));
  const top = Math.max(...known.map(([cls]) => after.heroes[cls]?.level ?? 1));
  if (Object.entries(after.heroes).some(([cls, hero]) => !before.heroes[cls] && hero.level > top)) problems.push('a new hero is too strong');

  // Gear. What was there is the same or gone, and what is new has a new number.
  const old = new Map(itemsOf(before).map((item) => [item.id, item]));
  const bestTier = Math.max(tierAt(open), ...Object.values(RAIDS).flatMap(({ building: id, levels }) => levels.slice(0, after.kingdom.levels[id]).map(({ tier }) => tier)));
  const have = itemsOf(after);
  const fresh = have.filter((item) => !old.has(item.id));
  if (have.some((item) => old.has(item.id) && JSON.stringify(old.get(item.id)) !== JSON.stringify(item))) problems.push('an item changed');
  if (fresh.some((item) => item.id < before.nextItem)) problems.push('an item came back');
  if (fresh.some((item) => item.tier > bestTier)) problems.push('an item is too good');
  const finds = after.nextItem - before.nextItem;
  spend('finds', finds);
  spend('legends', fresh.filter(({ rank }) => rank === 'legendary').length);

  // Gold, wood and stone: what is more now, and what was paid.
  const built = building(before, after, seconds, now);
  if (built.problem) problems.push(built.problem);
  const raids = raiding(before, after, seconds);
  if (raids.problem) problems.push(raids.problem);
  spend('wins', raids.wins);
  spend('lanterns', raids.lanterns);
  const kept = new Set(have.map(({ id }) => id));
  const sold = goldFor([...old.values()].filter(({ id }) => !kept.has(id))) + Math.max(0, finds - fresh.length) * goldFor([{ tier: bestTier }]);
  spend('gold', (after.gold - before.gold + built.cost.gold - sold - raids.gold) / mostGold(open));
  const goods = (kingdom, good) => kingdom.stock[good] + kingdom.camps[good];
  spend('goods', Math.max(...Object.keys(GOODS).map((good) => {
    const perSecond = 2 * (levelOf(GOODS[good], after.kingdom.levels[GOODS[good]]).perMinute / 60 + (BUNDLE.first + BUNDLE.each * open) / 45);
    return (goods(after.kingdom, good) - goods(before.kingdom, good) + built.cost[good] - raids.goods) / perSecond;
  })));
  return { budget: left, problem: problems.length ? problems.join(', ') : null };
}
