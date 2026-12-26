// Bonus stats, glow lines and armor families: which lines an item gets, what they are worth, and what everything worn gives together. No drawing.
// An item has lines: [{ id, roll }], its bonus stats. roll: from 0 (worst) to 1 (best), in hundredths. It has glow: [{ id, rank }], three of them, and
// a special line is one of those. Armor has a family. What a reroll adds to an item: see reroll.js.
// Items are never changed after they were made, so what was worked out for one can be kept.
import { CLASSES } from '../data/classes.js';
import { ACCESSORIES, GEAR, GEAR_SLOTS, RANKS, TIERS } from '../data/gear.js';
import { FAMILIES, GOALS, LEAN, LINES, LINE_GROWS, LINE_RANKS, NO_USE, SPECIALS, SPECIAL_WORTH, START_GOAL } from '../data/gear-lines.js';
import { BONUS_TIERS, GLOW, RANK_ORDER } from '../data/reroll.js';

const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
export const isSpecial = (line) => has(SPECIALS, line.id);
export const specialOf = (item) => item.glow?.find(isSpecial) ?? null; // the first one

// ---------- families ----------

// null for a class that has none: it can wear everything.
export const familyOf = (cls) => (has(FAMILIES, CLASSES[cls]?.family) ? CLASSES[cls].family : null);
export const isFamily = (family) => has(FAMILIES, family);
const partOf = (type) => (GEAR[type]?.accessory ? ACCESSORIES.lines : 1); // how strong its lines are
export const isArmor = (type) => !GEAR[type].cls && !GEAR[type].accessory;
// Which way the lines of an item lean.
const leaningOf = ({ type, family }) => (isArmor(type) ? family : familyOf(GEAR[type].cls)); // an accessory leans nowhere

// ---------- luck ----------

// Luck that is always the same for the same seed, a number or a text.
export function luckFrom(seed) {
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
// First the tier, by its chance, then a place inside it.
function newRoll(luck) {
  const tier = Number(choose(BONUS_TIERS, luck));
  return hundredths((tier * 20 + Math.floor(luck() * (tier === BONUS_TIERS.length - 1 ? 21 : 20))) / 100);
}

// ---------- rolling ----------

// The lines an item can get, and how often each comes compared with the others.
function poolOf(item, had = []) {
  const { leans = [] } = FAMILIES[leaningOf(item)] ?? {};
  const never = [...had, ...(NO_USE[GEAR[item.type].cls] ?? [])];
  return Object.fromEntries(Object.keys(LINES).filter((id) => !never.includes(id)).map((id) => [id, leans.includes(id) ? LEAN : 1]));
}
// More bonus stats for an item that has some already, none of them twice.
export function moreLines(item, count, luck, had = []) {
  const pool = poolOf(item, had);
  return Array.from({ length: count }, () => {
    const id = choose(pool, luck);
    delete pool[id];
    return { id, roll: newRoll(luck) };
  });
}
const rollLines = (item, luck) => moreLines(item, LINE_RANKS[item.rank].lines, luck);

// One glow line. first: it has the rank of the item for sure. had: the other lines so far, some may be null. The same line may come again, but not the same special one.
export function rollGlowLine(item, first, luck, had = []) {
  const at = RANK_ORDER.indexOf(item.rank);
  const rank = RANK_ORDER[first || luck() < GLOW.same ? at : Math.max(0, at - 1)];
  const special = luck() < GLOW.special[rank];
  const left = Object.keys(SPECIALS).filter((id) => !had.some((line) => line?.id === id));
  return { id: choose(special ? Object.fromEntries(left.map((id) => [id, 1])) : poolOf(item), luck), rank };
}
function rollGlow(item, luck, had = []) {
  if (!LINE_RANKS[item.rank].lines) return []; // Common
  const glow = [...had];
  while (glow.length < GLOW.lines) glow.push(rollGlowLine(item, !glow.length, luck, glow));
  return glow;
}
// How often each line comes on a glow line of this rank: [{ id, chance }], as parts of 1. had: lines that stay, because no special one comes twice.
export function glowChances(item, rank, had = []) {
  const pool = poolOf(item), all = Object.values(pool).reduce((a, b) => a + b, 0), special = GLOW.special[rank], ids = Object.keys(SPECIALS).filter((id) => !had.some((line) => line.id === id));
  return [...Object.keys(pool).map((id) => ({ id, chance: (pool[id] / all) * (1 - special) })), ...(special ? ids.map((id) => ({ id, chance: special / ids.length })) : [])];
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
  return { ...made, lines: rollLines(made, luck), glow: rollGlow(made, luck) };
}

const ownLuck = ({ id, type, tier, rank }, what) => luckFrom(`${what} ${id} ${type} ${tier} ${rank}`);
// An item from before there were lines, or one that a hero brings along. Its own number decides, so it is the same every time.
export function withLines(item, family) {
  const made = isArmor(item.type) ? { ...item, family } : item;
  return { ...made, lines: rollLines(made, ownLuck(item, 'lines')), glow: rollGlow(made, ownLuck(item, 'glow')) };
}
// The same for the family of armor that nobody wears.
export const ownFamily = (item, joined) => familyFor(ownLuck(item, 'family'), joined);

// The lines of an item from a save. Nothing unknown, nothing twice, and as many as its rank has: too few are filled up like above, too many go.
export function cleanLines(item, raw) {
  if (!Array.isArray(raw)) return withLines(item, item.family).lines;
  const { lines: count } = LINE_RANKS[item.rank];
  const seen = new Set();
  const good = raw.slice(0, 20).filter((line) => has(LINES, line?.id) && Number.isFinite(line.roll) && !seen.has(line.id) && seen.add(line.id))
    .map(({ id, roll }) => ({ id, roll: hundredths(Math.min(1, Math.max(0, roll))) }));
  const kept = good.slice(0, count);
  return [...kept, ...moreLines(item, count - kept.length, ownLuck(item, 'more'), kept.map((line) => line.id))];
}
// The same for the glow lines. raw: all three, or anything else for an item from before version 29. Up to then a special line was the last one of lines, and it stays.
export function cleanGlow(item, raw, lines) {
  if (!LINE_RANKS[item.rank].lines) return [];
  const at = RANK_ORDER.indexOf(item.rank);
  const good = (Array.isArray(raw) ? raw : []).slice(0, GLOW.lines).filter((line) => has(RANKS, line?.rank) && RANK_ORDER.indexOf(line.rank) <= at && (has(LINES, line.id) || (has(SPECIALS, line.id) && GLOW.special[line.rank] > 0)));
  if (good.length === GLOW.lines && good.every((line, i) => !isSpecial(line) || good.findIndex(({ id }) => id === line.id) === i)) return good.map(({ id, rank }) => ({ id, rank }));
  const special = GLOW.special[item.rank] ? (Array.isArray(lines) ? lines : []).slice(0, 20).find((line) => has(SPECIALS, line?.id)) : null;
  return rollGlow(item, ownLuck(item, 'glow'), special ? [{ id: special.id, rank: item.rank }] : []);
}
// What a reroll left on an item: { turns, sig }, or nothing. Whether the signature is true only the server knows.
export function cleanTurns(turns, sig) {
  if (!Array.isArray(turns) || turns.length !== 3 || !turns.every((n) => Number.isInteger(n) && n >= 0 && n < 1e9) || !(turns[0] + turns[1]) || !/^[0-9a-f]{16}$/.test(sig)) return {};
  return { turns: [...turns], sig };
}

// ---------- on the way to the server: one short text for each item. Lit lanterns stand at the end, such as +3 ----------

export const packItem = ({ id, type, tier, rank, family, lines, glow, turns, sig, lit }) => [id, type, tier, rank, family ?? '-', lines.map((line) => `${line.id}${Math.round(line.roll * 100)}`).join(),
  glow.map((line) => `${line.id}${RANK_ORDER.indexOf(line.rank)}`).join(), ...(turns ? [turns.join(), sig] : []), ...(lit ? [`+${lit}`] : [])].join(' ');
const LIT = / \+(\d{1,2})$/;
// Only takes the text apart. Whether it is a real item is checked like for any other, see cleanGear in save.js.
export function unpackItem(text) {
  const [id, type, tier, rank, family, lines = '', glow = '', turns = '', sig = ''] = text.replace(LIT, '').split(' ', 9);
  const lit = Number(LIT.exec(text)?.[1] ?? 0);
  const parts = (all) => all.split(',', 20).map((line) => /^([a-zA-Z]+)(\d{1,3})$/.exec(line) ?? []);
  return { id: Number(id), type, tier: Number(tier), rank, ...(family !== '-' && { family }), lines: parts(lines).map(([, name, roll]) => ({ id: name, roll: roll / 100 })),
    glow: parts(glow).map(([, name, at]) => ({ id: name, rank: RANK_ORDER[at] })), ...(turns && { turns: turns.split(',', 4).map(Number), sig }), ...(lit && { lit }) };
}

// ---------- what a line gives ----------

// A glow line has a rank of its own, a bonus stat a roll.
export function valueOf({ type, tier, rank }, { id, roll, rank: glow }) {
  const part = partOf(type);
  if (has(SPECIALS, id)) return part * SPECIALS[id].max * GLOW.specialPower[glow];
  const { min, max } = LINES[id];
  return part * (glow ? max * GLOW.power[glow] : (min + (max - min) * roll) * LINE_RANKS[rank].power) * (1 + LINE_GROWS * (Math.min(tier, TIERS.length) - 1));
}

export const allLines = (item) => (item ? [...(item.lines ?? []), ...(item.glow ?? [])] : []);

const SLOTS = Object.keys(GEAR_SLOTS);
const NONE = Object.freeze(Object.fromEntries([...Object.keys(LINES), ...Object.keys(SPECIALS)].map((id) => [id, 0])));
const known = new WeakMap(); // from the gear of a hero to { items, sums }: a fight asks many times in every step
// All lines of the worn gear, each added up, up to its limit. The critical chance has its limit together with the class, see heroStats.
export function lineSums(gear) {
  if (!gear) return NONE;
  const before = known.get(gear);
  if (before && SLOTS.every((slot, i) => before.items[i] === gear[slot])) return before.sums;
  const sums = { ...NONE };
  for (const slot of SLOTS) for (const line of allLines(gear[slot])) {
    sums[line.id] += valueOf(gear[slot], line);
    sums.crit += (SPECIALS[line.id]?.crit ?? 0) * partOf(gear[slot].type);
  }
  for (const [id, { most = Infinity }] of Object.entries({ ...LINES, ...SPECIALS })) sums[id] = Math.min(most, sums[id]);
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
export const linesWorth = (item, cls, goal = goalOf(cls)) => allLines(item).reduce((sum, line) => {
  const value = valueOf(item, line);
  if (isSpecial(line)) return sum + SPECIAL_WORTH[line.id] * value;
  return isUseless(cls, line) ? sum : sum + goal[line.id] * gain(value, line.id === 'block');
}, 0);
