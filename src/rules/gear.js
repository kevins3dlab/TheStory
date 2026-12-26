// Gear rules: what drops, who may wear it, and what happens in the bag.
// An item is { id, type, tier, rank, lines, glow }, and armor also has a family, see gear-lines.js. A "state" here only needs heroes, bench, bag, nextItem, gold, dust and kingdom, so a running game fits.
import { BENCH_WEAPON, DROP_CHANCE, GEAR, GEAR_SLOTS, RANKS, STAGES_PER_TIER, TIERS } from '../data/gear.js';
import { STARTING_LINEUP } from '../data/classes.js';
import { everyone } from './everyone.js';
import { familyOf, gain, goalOf, linesWorth, newItem, specialOf } from './gear-lines.js';
import { bagSize } from './kingdom.js';
import { dustFor } from './reroll.js';

export const noGear = () => Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => [slot, null]));

export const slotOf = (item) => GEAR[item.type].slot;
// A weapon belongs to one class, armor to one family.
export function canWear(cls, { type, family }) {
  const owner = GEAR[type].cls;
  return owner ? owner === cls : !family || !familyOf(cls) || family === familyOf(cls);
}
export const strengthOf = (item) => (item ? TIERS[item.tier - 1].power * RANKS[item.rank].power : 0);
export const goldFor = (items) => items.reduce((sum, item) => sum + TIERS[item.tier - 1].gold, 0);

export function bonusOf(item) {
  if (!item) return 0;
  const { each, most = Infinity } = GEAR_SLOTS[slotOf(item)];
  return Math.min(most, each * strengthOf(item));
}

// Everything the worn gear adds: { atk, speed, hp, block }.
export const gearBonus = (gear) =>
  Object.fromEntries(Object.entries(GEAR_SLOTS).map(([slot, { stat }]) => [stat, bonusOf(gear?.[slot])]));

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
  return names.find((name) => (left -= table[name][key]) < 0) ?? names[0];
}

// joined: the classes that are here. Weapons for anybody else never drop. squad: those who fight. Weapons for the others drop less often.
function pickType(random, joined, squad) {
  const types = Object.entries(GEAR).filter(([, { cls }]) => !cls || joined.includes(cls));
  return pick(Object.fromEntries(types.map(([type, { cls, weight }]) => [type, { weight: !cls || squad.includes(cls) ? weight : weight * BENCH_WEAPON }])), 'weight', random);
}

// What a beaten monster leaves behind, or null. joined and squad: see pickType. more: how much more often, from the lines of the squad.
export function rollDrop(stage, boss, random, joined = STARTING_LINEUP, squad = joined, more = 0) {
  if (!boss && random() >= DROP_CHANCE * (1 + more)) return null;
  return newItem({ type: pickType(random, joined, squad), tier: tierAt(stage), rank: pick(RANKS, boss ? 'bossOdds' : 'odds', random) }, random, joined, squad);
}

// The item of a boss raid. odds: a weight for each rank that is possible.
export function rollPrize(tier, odds, random, joined, squad = joined) {
  const ranks = Object.fromEntries(Object.entries(odds).map(([rank, weight]) => [rank, { weight }]));
  return newItem({ type: pickType(random, joined, squad), tier, rank: pick(ranks, 'weight', random) }, random, joined, squad);
}

// ---------- the bag. Worn items are not in it ----------

export const bagFull = (state) => state.bag.length >= bagSize(state);

// Every item gets a number of its own, and numbers are never used again. Returns the item, or null if the bag is full.
export function putInBag(state, drop) {
  if (bagFull(state)) return null;
  const item = { id: state.nextItem++, ...drop };
  state.bag.push(item);
  return item;
}

// ---------- finds that are dismantled by themselves ----------

export const FILTERS = { off: [], rare: ['rare'], epic: ['rare', 'epic'] }; // never better ones

// Whether it would help a hero who is here more than what they wear and more than anything that already waits for them in the bag.
const isNeeded = (state, item) => everyone(state).some((hero) => canWear(hero.cls, item) && compare(hero, item) > 0
  && !state.bag.some((one) => slotOf(one) === slotOf(item) && canWear(hero.cls, one) && worthOf(one, hero.cls) >= worthOf(item, hero.cls)));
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

// The item worn before takes the free place in the bag, so this also works with a full bag.
export function wear(state, cls, id) {
  const hero = heroOf(state, cls);
  const place = state.bag.findIndex((item) => item.id === id);
  if (!hero || place < 0 || !canWear(cls, state.bag[place])) return false;
  const item = state.bag[place];
  const before = hero.gear[slotOf(item)];
  state.bag.splice(place, 1, ...(before ? [before] : []));
  hero.gear[slotOf(item)] = item;
  return true;
}

export function takeOff(state, cls, slot) {
  const gear = heroOf(state, cls)?.gear;
  if (!gear?.[slot] || bagFull(state)) return false;
  state.bag.push(gear[slot]);
  gear[slot] = null;
  return true;
}

// Above 0: helps this hero more than what they wear now. 0: just as much. Counts what items really give, so also the limit on shoes.
export const compare = (hero, item) => worthOf(item, hero.cls) - worthOf(hero.gear[slotOf(item)], hero.cls);

export const byBest = (a, b) => strengthOf(b) - strengthOf(a) || a.type.localeCompare(b.type) || a.id - b.id;

// The items in the bag that beat what this hero wears, at most one per slot.
export function betterFor(state, cls) {
  const hero = heroOf(state, cls);
  if (!hero) return [];
  const better = state.bag.filter((item) => canWear(cls, item) && compare(hero, item) > 0).sort((a, b) => worthOf(b, cls) - worthOf(a, cls) || byBest(a, b));
  return Object.keys(GEAR_SLOTS).map((slot) => better.find((item) => slotOf(item) === slot)).filter(Boolean);
}

// Only looks in the bag: it never takes gear from another hero. Returns how many items were put on.
export const wearBest = (state, cls) => betterFor(state, cls).filter((item) => wear(state, cls, item.id)).length;

// ---------- dismantling ----------

// Weaker: every hero who could wear it, also on the bench, already wears something at least as good in that slot.
// With an empty slot, or a weaker item on anybody, it is kept.
export const isWeaker = (state, item) =>
  everyone(state).every((hero) => !canWear(hero.cls, item) || compare(hero, item) <= 0);
// Without those with a special line: they are apart, so nobody loses one without being asked.
export const weakerItems = (state) => state.bag.filter((item) => !specialOf(item) && isWeaker(state, item));
export const weakerSpecials = (state) => state.bag.filter((item) => specialOf(item) && isWeaker(state, item));

// Only takes items that are in the bag right now, so nothing worn is touched and nothing pays twice.
export function dismantle(state, ids) {
  const gone = state.bag.filter((item) => ids.includes(item.id));
  state.bag = state.bag.filter((item) => !gone.includes(item));
  const gold = goldFor(gone);
  const dust = dustFor(gone);
  state.gold += gold;
  state.dust += dust;
  return { count: gone.length, gold, dust };
}
