// The rewards of the stages: what the first clear gives, paying it once, and what one more clear gives. No drawing.
// state.rewarded: the furthest stage whose gold and oil are paid, never above cleared. The item comes with the clear itself, see winStage in combat.js.
import { ACCESSORIES, GEAR } from '../data/gear.js';
import { MINUTE_GOLD, OIL } from '../data/kindle.js';
import { FIGHTS, MONSTERS, STAGE_GROWTH } from '../data/monsters.js';
import { FIRST_CLEAR, FIRST_GEAR, STAGE_REWARDS } from '../data/stage-rewards.js';
import { capOdds, isAccessory, oddsAt, pickBy, tierAt } from './gear.js';
import { newItem } from './gear-lines.js';
import { monsterExp } from './levels.js';
import { kindAt, placeOf } from './stages.js';

const typesIn = (slot) => Object.keys(GEAR).filter((type) => GEAR[type].slot === slot);
const placed = (stage) => FIRST_CLEAR[placeOf(stage) - 1];

// ---------- the first clear ----------

// { gold, oil, slot, tier, odds }. slot and odds: of the item.
export function firstClear(stage) {
  const { minutes, oil, odds } = placed(stage), tier = tierAt(stage);
  return { gold: minutes * MINUTE_GOLD[tier - 1], oil, slot: STAGE_REWARDS[stage - 1].first, tier, odds: stage < ACCESSORIES.from ? FIRST_GEAR : odds ? capOdds(stage, odds) : oddsAt(stage, true) };
}

// The gold and oil of all stages after from, up to and with to.
export function goodsBetween(from, to) {
  const sum = { gold: 0, oil: 0 };
  for (let stage = from + 1; stage <= to; stage++) {
    const { gold, oil } = firstClear(stage);
    sum.gold += gold;
    sum.oil += oil;
  }
  return sum;
}
export const waiting = ({ rewarded, cleared }) => goodsBetween(rewarded, cleared);

// Pays everything that is not paid yet, and gives back what that was.
export function collectRewards(state) {
  const got = waiting(state);
  state.gold += got.gold;
  state.oil += got.oil;
  state.rewarded = state.cleared;
  return got;
}

// The item of the first clear. Always one that somebody in the squad can wear.
export function firstItem(stage, random, squad) {
  const { slot, tier, odds } = firstClear(stage);
  const fits = typesIn(slot).filter((type) => !GEAR[type].cls || squad.includes(GEAR[type].cls));
  return newItem({ type: pickBy(Object.fromEntries(fits.map((type) => [type, 1])), random), tier, rank: pickBy(odds, random) }, random, squad, squad);
}

// ---------- playing it again ----------

// The places of the gear that is found more often here. Without accessories where there are none yet.
export const goodAt = (stage) => STAGE_REWARDS[stage - 1].good.filter((slot) => stage >= ACCESSORIES.from || typesIn(slot).some((type) => !isAccessory({ type })));

// What the monsters of one clear give without any bonus, and the oil.
export function eachClear(stage) {
  const kinds = FIGHTS[(stage - 1) % FIGHTS.length].flat(2).map((job) => kindAt(job, stage));
  const sum = (of) => kinds.reduce((all, kind) => all + Math.round(of(kind)), 0);
  return { gold: sum((kind) => MONSTERS[kind].gold * (1 + (stage - 1) * STAGE_GROWTH.reward)), exp: sum((kind) => monsterExp(kind, stage)), oil: OIL.boss };
}
