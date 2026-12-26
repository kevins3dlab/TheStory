// Gear rules: what drops, who may wear it, and what happens in the bag.
// An item is { id, type, tier, rank, lines, glow }, and armor also has a family, see gear-lines.js. A "state" here only needs heroes, bench, bag, nextItem, gold, dust and kingdom, so a running game fits.
import { MAX_STAGE } from '../data/monsters.js';
import { ACCESSORIES, BENCH_WEAPON, DROP_CHANCE, GEAR, GEAR_SLOTS, RANKS, STAGES_PER_TIER, TIERS } from '../data/gear.js';
import { LANTERNS } from '../data/kindle.js';
import { BEST_RANK, FAVOURED, STAGE_REWARDS } from '../data/stage-rewards.js';
import { STARTING_LINEUP } from '../data/classes.js';
import { everyone } from './everyone.js';
import { familyOf, gain, goalOf, linesWorth, newItem, specialOf } from './gear-lines.js';
import { bagSize } from './kingdom.js';
import { lightBack, litOf, withLight } from './kindle.js';
import { dustFor } from './reroll.js';
import { areaOf } from './stages.js';

const SLOT_NAMES = Object.keys(GEAR_SLOTS);
export const noGear = () => Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => [slot, null]));

export const slotOf = (item) => GEAR[item.type].slot;
export const slotsFor = (item) => Object.keys(GEAR_SLOTS).filter((slot) => (GEAR_SLOTS[slot].like ?? slot) === slotOf(item)); // two for a ring
export const isAccessory = ({ type }) => !!GEAR[type].accessory;
// A weapon belongs to one class, armor to one family.
export function canWear(cls, { type, family }) {
  const owner = GEAR[type].cls;
  return owner ? owner === cls : !family || !familyOf(cls) || family === familyOf(cls);
}
// With the lanterns that are lit, see kindle.js.
export const strengthOf = (item) => (item ? TIERS[item.tier - 1].power * RANKS[item.rank].power * (1 + LANTERNS.power * litOf(item)) : 0);
export const goldFor = (items) => items.reduce((sum, item) => sum + TIERS[item.tier - 1].gold, 0);

export function bonusOf(item) {
  if (!item) return 0;
  const { each, most = Infinity } = GEAR_SLOTS[slotOf(item)];
  return Math.min(most, each * strengthOf(item));
}

// Everything the worn gear adds: { atk, speed, hp, block }.
export function gearBonus(gear) {
  const sums = { atk: 0, speed: 0, hp: 0, block: 0 };
  for (const slot of SLOT_NAMES) sums[GEAR_SLOTS[slot].stat] += bonusOf(gear?.[slot]);
  return sums;
}
// Whether one more lantern does anything: not on shoes that are at their limit.
export const helpsToKindle = (item) => bonusOf(withLight(item, litOf(item) + 1)) > bonusOf(item);

// How much an item helps this class, all in one number: what the slot gives and every line, each as important as its goal says.
// It only says which one is better. For somebody who looks closer there is the info card.
export function worthOf(item, cls) {
  if (!item) return 0;
  const { stat } = GEAR_SLOTS[slotOf(item)];
  return goalOf(cls)[stat] * gain(bonusOf(item), stat === 'block') + linesWorth(item, cls);
}

// ---------- drops. random is a function like Math.random ----------

export const tierAt = (stage) => Math.min(TIERS.length, 1 + Math.floor((stage - 1) / STAGES_PER_TIER));

function pick(table, key, random) {
  const names = Object.keys(table);
  let left = random() * names.reduce((sum, name) => sum + table[name][key], 0);
  return names.find((name) => (left -= table[name][key]) < 0) ?? names.find((name) => table[name][key] > 0);
}

// The best rank there is on a stage, and the weights of the ranks as they really are there: what is too good for the area goes to the best one.
const ORDER = Object.keys(RANKS);
export const bestRank = (stage) => BEST_RANK[Math.min(Math.max(1, areaOf(stage)), BEST_RANK.length) - 1];
export function capOdds(stage, odds) {
  const best = bestRank(stage), out = {};
  for (const [rank, weight] of Object.entries(odds)) {
    const is = ORDER.indexOf(rank) > ORDER.indexOf(best) ? best : rank;
    if (weight) out[is] = (out[is] ?? 0) + weight;
  }
  return out;
}
// boss: from a boss or a chest.
export const oddsAt = (stage, boss) => capOdds(stage, Object.fromEntries(ORDER.map((rank) => [rank, RANKS[rank][boss ? 'bossOdds' : 'odds']])));
export const pickBy = (weights, random) => pick(Object.fromEntries(Object.entries(weights).map(([name, weight]) => [name, { weight }])), 'weight', random);

// Every stage is good for some kinds: they weigh more there. How many finds there are and their ranks stay the same.
const weightAt = (stage, type) => GEAR[type].weight * (STAGE_REWARDS[stage - 1]?.good.includes(GEAR[type].slot) ? FAVOURED : 1);

// joined: the classes that are here. Weapons for anybody else never drop. squad: those who fight. Weapons for the others drop less often.
function pickType(stage, random, joined, squad) {
  const types = Object.entries(GEAR).filter(([, { cls, accessory }]) => !accessory && (!cls || joined.includes(cls)));
  return pick(Object.fromEntries(types.map(([type, { cls }]) => [type, { weight: weightAt(stage, type) * (!cls || squad.includes(cls) ? 1 : BENCH_WEAPON) }])), 'weight', random);
}

// What a beaten monster leaves behind, or null. joined and squad: see pickType. more: how much more often, from the lines of the squad.
export function rollDrop(stage, boss, random, joined = STARTING_LINEUP, squad = joined, more = 0) {
  if (!boss && random() >= DROP_CHANCE * (1 + more)) return null;
  return newItem({ type: pickType(stage, random, joined, squad), tier: tierAt(stage), rank: pickBy(oddsAt(stage, boss), random) }, random, joined, squad);
}

const ACCESSORY_TYPES = Object.fromEntries(Object.entries(GEAR).filter(([, { accessory }]) => accessory));
// What a stage boss leaves on top of its item now and then, or null. The first clear always gives an item, see stage-rewards.js.
export function rollAccessory(stage, random, joined = STARTING_LINEUP, squad = joined) {
  if (stage < ACCESSORIES.from || random() >= ACCESSORIES.chance) return null;
  const here = Object.fromEntries(Object.keys(ACCESSORY_TYPES).map((type) => [type, { weight: weightAt(stage, type) }]));
  return newItem({ type: pick(here, 'weight', random), tier: tierAt(stage), rank: pickBy(oddsAt(stage, true), random) }, random, joined, squad);
}

// The accessory of a boss raid. odds: a weight for each rank that is possible.
export function rollPrize(tier, odds, random, joined, squad = joined) {
  return newItem({ type: pick(ACCESSORY_TYPES, 'weight', random), tier, rank: pickBy(odds, random) }, random, joined, squad);
}

// ---------- the bag. Worn items are not in it ----------

export const bagFull = (state) => state.bag.length >= bagSize(state);

// Every item gets a number of its own, and numbers are never used again. Returns the item, or null if the bag is full.
// always: gifts come once, so they go in anyway. There are at most OVER of them, and a save keeps that many more, see save.js.
export const OVER = MAX_STAGE;
export function putInBag(state, drop, always = false) {
  if (bagFull(state) && !always) return null;
  const item = { id: state.nextItem++, ...drop };
  state.bag.push(item);
  return item;
}

// ---------- finds that are dismantled by themselves ----------

export const FILTERS = { off: [], rare: ['common', 'rare'], epic: ['common', 'rare', 'epic'] }; // never better ones

// Whether it would help a hero who is here more than what they wear and more than anything that already waits for them in the bag.
const isNeeded = (state, item) => everyone(state).some((hero) => canWear(hero.cls, item) && compare(hero, item) > 0
  && state.bag.filter((one) => slotOf(one) === slotOf(item) && canWear(hero.cls, one) && worthOf(one, hero.cls) >= worthOf(item, hero.cls)).length < slotsFor(item).length);
// Whether the player wants this find dismantled at once. keep: not if somebody needs it.
export const isUnwanted = (state, item) => !!FILTERS[state.filter?.upTo]?.includes(item.rank) && !(state.filter.keep && isNeeded(state, item));

// It never was in the bag, so this also works with a full one. It still gets a number, so the cheat check knows that there was a find.
export function melt(state, item) {
  state.nextItem++;
  const [gold, dust] = [goldFor([item]), dustFor([item])];
  state.gold += gold;
  state.dust += dust;
  return { gold, dust };
}

export const joinedOf = (state) => everyone(state).map((h) => h.cls);
export const squadOf = (state) => state.heroes.map((h) => h.cls);
const heroOf = (state, cls) => everyone(state).find((h) => h.cls === cls); // undefined for somebody who has not joined

// Where this hero would wear it: of two places the empty one, or the one with the weaker item.
export const placeFor = ({ cls, gear }, item) => slotsFor(item).reduce((a, b) => (worthOf(gear[b], cls) < worthOf(gear[a], cls) ? b : a));

// The item worn before takes the free place in the bag, so this also works with a full bag.
export function wear(state, cls, id) {
  const hero = heroOf(state, cls);
  const place = state.bag.findIndex((item) => item.id === id);
  if (!hero || place < 0 || !canWear(cls, state.bag[place])) return false;
  const slot = placeFor(hero, state.bag[place]);
  const [item, before] = [state.bag[place], hero.gear[slot]];
  state.bag.splice(place, 1, ...(before ? [before] : []));
  hero.gear[slot] = item;
  return true;
}

export function takeOff(state, cls, slot) {
  const gear = heroOf(state, cls)?.gear;
  if (!gear?.[slot] || bagFull(state)) return false;
  state.bag.push(gear[slot]);
  gear[slot] = null;
  return true;
}

// Above 0: helps this hero more than what they wear now. 0: just as much. Counts what items really give, so also the lanterns and the limit on shoes.
export const compare = (hero, item) => worthOf(item, hero.cls) - worthOf(hero.gear[placeFor(hero, item)], hero.cls);

export const byBest = (a, b) => strengthOf(b) - strengthOf(a) || a.type.localeCompare(b.type) || a.id - b.id;

// The items in the bag that beat what this hero wears, at most one per slot. Each is looked at as if the ones before it were on already.
export function betterFor(state, cls) {
  const hero = heroOf(state, cls);
  if (!hero) return [];
  const better = state.bag.filter((item) => canWear(cls, item) && compare(hero, item) > 0).sort((a, b) => worthOf(b, cls) - worthOf(a, cls) || byBest(a, b));
  const dressed = { cls, gear: { ...hero.gear } }, used = [];
  return better.filter((item) => {
    const slot = placeFor(dressed, item);
    if (used.includes(slot) || compare(dressed, item) <= 0) return false;
    used.push(slot);
    dressed.gear[slot] = item;
    return true;
  });
}

// Only looks in the bag: it never takes gear from another hero. Returns how many items were put on.
export const wearBest = (state, cls) => betterFor(state, cls).filter((item) => wear(state, cls, item.id)).length;

// ---------- dismantling ----------

// Weaker: every hero who could wear it, also on the bench, already wears something at least as good in that slot.
// With an empty slot, or a weaker item on anybody, it is kept.
export const isWeaker = (state, item) =>
  everyone(state).every((hero) => !canWear(hero.cls, item) || compare(hero, item) <= 0);
// Without those with a special line: they are apart, so nobody loses one without being asked.
// Lanterns are never thrown away with the others.
export const weakerItems = (state) => state.bag.filter((item) => !litOf(item) && !specialOf(item) && isWeaker(state, item));
export const weakerSpecials = (state) => state.bag.filter((item) => !litOf(item) && specialOf(item) && isWeaker(state, item));

// Only takes items that are in the bag right now, so nothing worn is touched and nothing pays twice.
export function dismantle(state, ids) {
  const gone = state.bag.filter((item) => ids.includes(item.id));
  state.bag = state.bag.filter((item) => !gone.includes(item));
  const light = lightBack(gone);
  const gold = goldFor(gone) + light.gold;
  const dust = dustFor(gone);
  state.gold += gold;
  state.dust += dust;
  state.oil += light.oil;
  return { count: gone.length, gold, dust, oil: light.oil };
}
