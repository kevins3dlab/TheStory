// The rules of a boss raid: which levels are open, when the boss rings and gets faster, and the reward. No drawing.
// rules/combat.js runs the fight and does the hits. The shell and its armor are in rules/effects.js.
// game.raid is null, or the raid that is going on, see newRaid. game.raids is what is saved, for each raid:
//   { wait, owed, best, wins }. wait: seconds of play until the full reward is ready. owed: the level of a win whose item waits for room in the bag, or 0.
//   best and wins: the best time and the number of wins, for each level that was won.
import { HURRY, RAIDS, REWARD, RING } from '../data/raids.js';
import { bagFull, joinedOf, putInBag, rollPrize } from './gear.js';
import { takeGoods } from './kingdom.js';

const perRaid = (make) => Object.fromEntries(Object.keys(RAIDS).map((id) => [id, make(id)]));
export const freshRaids = () => perRaid(() => ({ wait: 0, owed: 0, best: {}, wins: {} }));
// A copy to save or to play on. In steps of 10 seconds, or every autosave would look like news. Rounded up, so loading never brings the reward closer.
export const copyRaids = (raids) => perRaid((id) => ({ wait: Math.ceil(raids[id].wait / 10) * 10, owed: raids[id].owed, best: { ...raids[id].best }, wins: { ...raids[id].wins } }));

export const openLevels = (kingdom, id) => Math.min(RAIDS[id].levels.length, kingdom.levels[RAIDS[id].building]);
export const isRaidOpen = (kingdom, id, level) => Object.hasOwn(RAIDS, id) && Number.isInteger(level) && level >= 1 && level <= openLevels(kingdom, id);
export const raidLevel = ({ id, level }) => RAIDS[id].levels[level - 1];

// clock: seconds of this try. spawned: the boss is there. called: how many groups of helpers have come. won: the boss has fallen.
// endIn: seconds until the squad goes back after that.
// rings and stopped: how often it rang, and how often it was stopped. shells and broken: how often the shell was put on, and how often it broke.
export const newRaid = (id, level) => ({ id, level, clock: 0, spawned: false, called: 0, won: false, endIn: 0, rings: 0, stopped: 0, shells: 0, broken: 0 });

// ---------- the boss ----------

// How many times as fast as at the start.
export const hurryOf = ({ clock }) => 1 + Math.max(0, clock - HURRY.after) / 60 * HURRY.perMinute;

// One moment of a boss that is close to the squad and not dazed. Gives back 'ringing' when it starts to wind up, 'busy' while it does,
// 'ring' when the wave comes, and null in between. The winding up never gets shorter, so there is always time to stop it.
export function windUp(boss, dt, hurry) {
  if (!boss.ringing) {
    boss.ringIn -= dt * hurry;
    if (boss.ringIn > 0) return null;
    boss.ringing = { left: RING.time, all: RING.time };
    return 'ringing';
  }
  boss.ringing.left -= dt;
  if (boss.ringing.left > 0) return 'busy';
  Object.assign(boss, { ringing: null, ringIn: RING.every });
  return 'ring';
}

export function stopRinging(boss) {
  Object.assign(boss, { ringing: null, ringIn: RING.every, stunFor: Math.max(boss.stunFor, RING.daze) });
}

// How many helpers come now. part: HP the boss has left, from 0 to 1.
export function helpersNow(raid, part) {
  const { at, count } = RAIDS[raid.id].helpers;
  let come = 0;
  while (raid.called < at.length && part <= at[raid.called]) come += count[raid.called++];
  return come;
}

// ---------- the reward ----------

export const isFullReady = ({ wait, owed }) => wait <= 0 && !owed;
// What a win gives right now: { full, wood, stone, gold }. With full there is an item too.
export function rewardOf(raids, id, level) {
  const full = isFullReady(raids[id]);
  const { wood, stone, gold } = RAIDS[id].levels[level - 1];
  const part = (n) => Math.round(n * (full ? 1 : REWARD.small));
  return { full, wood: part(wood), stone: part(stone), gold: part(gold) };
}

function giveItem(state, id, level) {
  const { tier, odds } = RAIDS[id].levels[level - 1];
  return putInBag(state, rollPrize(tier, odds, state.random, joinedOf(state)));
}

// A win. state: a running game. Gives back { newBest, reward }. reward: what rewardOf says, and
// waits and left (see takeGoods in rules/kingdom.js), item (or null), and kept: the bag is full, so the item waits until there is room.
export function payRaid(state, { id, level }, time) {
  const mine = state.raids[id];
  const newBest = !(mine.best[level] <= time);
  if (newBest) mine.best[level] = time;
  mine.wins[level] = (mine.wins[level] ?? 0) + 1;
  const reward = rewardOf(state.raids, id, level);
  state.gold += reward.gold;
  Object.assign(reward, takeGoods(state.kingdom, reward), { item: null, kept: false });
  if (reward.full) {
    mine.wait = REWARD.every;
    if (bagFull(state)) {
      reward.kept = true;
      mine.owed = level;
    } else reward.item = giveItem(state, id, level);
  }
  return { newBest, reward };
}

// One moment of play, also outside of a raid: the full reward comes closer, and an item that waits is handed over as soon as there is room.
// Gives back events.
export function runRewards(state, dt) {
  const events = [];
  for (const id of Object.keys(RAIDS)) {
    const mine = state.raids[id];
    mine.wait = Math.max(0, mine.wait - dt);
    if (!mine.owed || bagFull(state)) continue;
    const level = mine.owed;
    mine.owed = 0;
    events.push({ type: 'raiditem', id, level, item: giveItem(state, id, level) });
  }
  return events;
}
