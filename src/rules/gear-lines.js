// Bonus lines and armor families: which lines an item gets, what they are worth, and what everything worn gives together. No drawing.
// An item has lines: [{ id, roll }], and armor has a family. roll: from 0 (worst) to 1 (best), in hundredths. A special line is one of them, the last.
// Items are never changed after they were made, so what was worked out for one can be kept.
import { CLASSES } from '../data/classes.js';
import { GEAR, GEAR_SLOTS, TIERS } from '../data/gear.js';
import { FAMILIES, GOALS, LEAN, LINES, LINE_GROWS, LINE_RANKS, NO_USE, SPECIALS, SPECIAL_WORTH, START_GOAL } from '../data/gear-lines.js';

const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
export const isSpecial = (line) => has(SPECIALS, line.id);
export const specialOf = (item) => item.lines?.find(isSpecial) ?? null;

// ---------- families ----------

// null for a class that has none: it can wear everything.
export const familyOf = (cls) => (has(FAMILIES, CLASSES[cls]?.family) ? CLASSES[cls].family : null);
export const isFamily = (family) => has(FAMILIES, family);
export const isArmor = (type) => !GEAR[type].cls;
// Which way the lines of an item lean.
const leaningOf = ({ type, family }) => (isArmor(type) ? family : familyOf(GEAR[type].cls));

// ---------- luck ----------

// Luck that is always the same for the same seed, a number or a text.
function luckFrom(seed) {
  let a = 0;
  for (const letter of String(seed)) a = (Math.imul(a, 31) + letter.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
// weights: { name: weight }. Gives back a name.
function choose(weights, luck) {
  const names = Object.keys(weights);
  let left = luck() * names.reduce((sum, name) => sum + weights[name], 0);
  return names.find((name) => (left -= weights[name]) < 0) ?? names[0];
}
const hundredths = (n) => Math.round(n * 100) / 100;
const newRoll = (luck) => hundredths(luck());

// ---------- rolling ----------

// More lines for an item that has some already, none of them twice.
function moreLines(item, count, luck, had = []) {
  const { leans = [] } = FAMILIES[leaningOf(item)] ?? {};
  const never = [...had, ...(NO_USE[GEAR[item.type].cls] ?? [])];
  const pool = Object.fromEntries(Object.keys(LINES).filter((id) => !never.includes(id)).map((id) => [id, leans.includes(id) ? LEAN : 1]));
  return Array.from({ length: count }, () => {
    const id = choose(pool, luck);
    delete pool[id];
    return { id, roll: newRoll(luck) };
  });
}
const newSpecial = (luck) => {
  const ids = Object.keys(SPECIALS);
  return { id: ids[Math.min(ids.length - 1, Math.floor(luck() * ids.length))], roll: newRoll(luck) };
};
function rollLines(item, luck) {
  const { lines, special } = LINE_RANKS[item.rank];
  return [...moreLines(item, lines, luck), ...(luck() < special ? [newSpecial(luck)] : [])];
}

// For somebody who joined: a family by who can use it. Whoever is on the bench counts less.
const BENCH = 0.5;
export function familyFor(luck, joined, squad = joined) {
  const weights = {};
  for (const cls of joined) if (familyOf(cls)) weights[familyOf(cls)] = (weights[familyOf(cls)] ?? 0) + (squad.includes(cls) ? 1 : BENCH);
  return Object.keys(weights).length ? choose(weights, luck) : Object.keys(FAMILIES)[0];
}

// A new find, from what rules/gear.js says about it. random is only asked once, whatever comes out.
export function newItem(item, random, joined, squad) {
  const luck = luckFrom(random());
  const made = isArmor(item.type) ? { ...item, family: familyFor(luck, joined, squad) } : item;
  return { ...made, lines: rollLines(made, luck) };
}

const ownLuck = ({ id, type, tier, rank }, what) => luckFrom(`${what} ${id} ${type} ${tier} ${rank}`);
// An item from before there were lines, or one that a hero brings along. Its own number decides, so it is the same every time.
export function withLines(item, family) {
  const made = isArmor(item.type) ? { ...item, family } : item;
  return { ...made, lines: rollLines(made, ownLuck(item, 'lines')) };
}
// The same for the family of armor that nobody wears.
export const ownFamily = (item, joined) => familyFor(ownLuck(item, 'family'), joined);

// The lines of an item from a save. Nothing unknown, nothing twice, and as many as its rank has: too few are filled up like above, too many go.
export function cleanLines(item, raw) {
  if (!Array.isArray(raw)) return withLines(item, item.family).lines;
  const { lines: count, special } = LINE_RANKS[item.rank];
  const seen = new Set();
  const good = raw.slice(0, 20).filter((line) => (has(LINES, line?.id) || has(SPECIALS, line?.id)) && Number.isFinite(line.roll) && !seen.has(line.id) && seen.add(line.id))
    .map(({ id, roll }) => ({ id, roll: hundredths(Math.min(1, Math.max(0, roll))) }));
  const normal = good.filter((line) => !isSpecial(line)).slice(0, count);
  const luck = ownLuck(item, 'more');
  const rare = special ? good.filter(isSpecial).slice(0, 1) : [];
  if (special === 1 && !rare.length) rare.push(newSpecial(luck));
  return [...normal, ...moreLines(item, count - normal.length, luck, normal.map((line) => line.id)), ...rare];
}

// ---------- on the way to the server: one short text for each item ----------

export const packItem = ({ id, type, tier, rank, family, lines }) => [id, type, tier, rank, family ?? '-', lines.map((line) => `${line.id}${Math.round(line.roll * 100)}`).join()].join(' ');
// Only takes the text apart. Whether it is a real item is checked like for any other, see cleanGear in save.js.
export function unpackItem(text) {
  const [id, type, tier, rank, family, lines = ''] = text.split(' ', 6);
  return { id: Number(id), type, tier: Number(tier), rank, family, lines: lines.split(',', 20).map((line) => {
    const [, name, roll] = /^([a-zA-Z]+)(\d{1,3})$/.exec(line) ?? [];
    return { id: name, roll: roll / 100 };
  }) };
}

// ---------- what a line gives ----------

export function valueOf({ tier, rank }, { id, roll }) {
  if (has(SPECIALS, id)) return SPECIALS[id].min + (SPECIALS[id].max - SPECIALS[id].min) * roll;
  const { min, max } = LINES[id];
  return (min + (max - min) * roll) * (1 + LINE_GROWS * (Math.min(tier, TIERS.length) - 1)) * LINE_RANKS[rank].power;
}

const SLOTS = Object.keys(GEAR_SLOTS);
const NONE = Object.freeze(Object.fromEntries([...Object.keys(LINES), ...Object.keys(SPECIALS)].map((id) => [id, 0])));
const known = new WeakMap(); // from the gear of a hero to { items, sums }: a fight asks many times in every step
// All lines of the worn gear, each added up, up to its limit. The critical chance has its limit together with the class, see heroStats.
export function lineSums(gear) {
  if (!gear) return NONE;
  const before = known.get(gear);
  if (before && SLOTS.every((slot, i) => before.items[i] === gear[slot])) return before.sums;
  const sums = { ...NONE };
  for (const slot of SLOTS) for (const line of gear[slot]?.lines ?? []) sums[line.id] += valueOf(gear[slot], line);
  for (const [id, { most, crit = 0 }] of Object.entries(SPECIALS)) {
    if (sums[id]) sums.crit += crit;
    sums[id] = Math.min(most, sums[id]);
  }
  for (const [id, { most = Infinity }] of Object.entries(LINES)) sums[id] = Math.min(most, sums[id]);
  known.set(gear, { items: SLOTS.map((slot) => gear[slot]), sums });
  return sums;
}

const FOR_ALL = Object.keys(LINES).filter((id) => LINES[id].squad);
// What the farming lines of everybody who fights give together, each up to its limit.
export const squadSums = (heroes) => Object.fromEntries(FOR_ALL.map((id) => [id, Math.min(LINES[id].most, heroes.reduce((sum, { gear }) => sum + lineSums(gear)[id], 0))]));

// ---------- what it is worth ----------

export const goalOf = (cls) => GOALS[START_GOAL[cls] ?? 'damage'];
export const isUseless = (cls, { id }) => !!NO_USE[cls]?.includes(id);
// How much a part more of something helps a hero, so that the main number and all lines can be added up. less: a part taken away, as with block.
export const gain = (part, less = false) => (less ? -Math.log(1 - Math.min(part, 0.9)) : Math.log(1 + part));
export const linesWorth = (item, cls, goal = goalOf(cls)) => (item.lines ?? []).reduce((sum, line) => {
  const value = valueOf(item, line);
  if (isSpecial(line)) return sum + SPECIAL_WORTH[line.id] * value;
  return isUseless(cls, line) ? sum : sum + goal[line.id] * gain(value, line.id === 'block');
}, 0);
