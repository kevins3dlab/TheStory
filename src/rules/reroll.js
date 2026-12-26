// Rerolls: what one costs, and what comes out. The server does the rolling, see server/rolls.js, so luck always comes in from there.
import { LINES, LINE_RANKS } from '../data/gear-lines.js';
import { DUST, GLOW, MOST_TRIES, RANK_ORDER, RANK_UP, REROLL_DUST, REROLL_GOLD } from '../data/reroll.js';
import { everyone } from './everyone.js';
import { glowChances, moreLines, rollGlowLine } from './gear-lines.js';

export const KINDS = ['glow', 'bonus'];
export const turnsOf = (item) => item.turns ?? [0, 0, 0]; // [paid for glow, paid for bonus, tries since the last rank]
export const dustFor = (items) => items.reduce((sum, { rank }) => sum + DUST[rank], 0);

const isLocks = (kind, locks) => Array.isArray(locks) && locks.every((at, i) => Number.isInteger(at) && at >= 0 && at < GLOW.lines && locks.indexOf(at) === i)
  && locks.length < (kind === 'glow' ? GLOW.lines : 1);
export const timesOf = (kind, locks) => (kind === 'glow' ? GLOW.locks[locks.length] : 1);
// The price of one reroll with nothing locked: { gold, dust }.
export const basePrice = ({ tier }, kind) => ({ gold: REROLL_GOLD[kind][tier - 1], dust: REROLL_DUST[kind] });
export function priceOf(item, kind, locks = []) {
  const { gold, dust } = basePrice(item, kind);
  return { gold: gold * timesOf(kind, locks), dust: dust * timesOf(kind, locks) };
}
export const hasLines = (item) => item.glow.length > 0; // a Common item has none, so there is nothing to reroll
// How many rerolls somebody can pay for.
export function canPay({ gold, dust }, item, kind, locks = []) {
  if (!hasLines(item)) return 0;
  const price = priceOf(item, kind, locks);
  return Math.min(MOST_TRIES, Math.floor(gold / price.gold), price.dust ? Math.floor(dust / price.dust) : Infinity);
}

// The next rank, or null. at: with which try it is certain, counted from now.
export function rankUpOf(item) {
  const step = RANK_UP[item.rank];
  return step ? { rank: RANK_ORDER[RANK_ORDER.indexOf(item.rank) + 1], chance: step.chance, at: Math.max(1, step.sure - turnsOf(item)[2]) } : null;
}

// One reroll. Gives back { keep, fresh, up }: the item with its old lines and with the new ones. A higher rank is in both.
function rollOnce(item, kind, locks, luck) {
  const [glow, bonus, tries] = turnsOf(item);
  if (kind === 'bonus') {
    const keep = { ...item, turns: [glow, bonus + 1, tries] };
    return { keep, fresh: { ...keep, lines: moreLines(item, LINE_RANKS[item.rank].lines, luck) }, up: false };
  }
  const next = rankUpOf(item);
  const up = !!next && (luck() < next.chance || next.at <= 1);
  const keep = { ...item, turns: [glow + timesOf(kind, locks), bonus, up || !next ? 0 : tries + 1] };
  if (up) {
    keep.rank = next.rank;
    keep.lines = [...item.lines, ...moreLines(keep, LINE_RANKS[keep.rank].lines - item.lines.length, luck, item.lines.map(({ id }) => id))];
  }
  const best = up ? [0, 1, 2].find((at) => !locks.includes(at)) : 0; // a new rank shows at once, also if the first line is locked
  const lines = item.glow.map((line, at) => (locks.includes(at) ? line : null));
  for (let at = 0; at < GLOW.lines; at++) lines[at] ??= rollGlowLine(keep, at === best, luck, lines);
  return { keep, fresh: { ...keep, glow: lines }, up };
}

// How many of the lines are wanted ones.
export const hits = (item, kind, want) => (kind === 'glow' ? item.glow : item.lines).filter(({ id }) => want.includes(id)).length;

// The most wanted lines that can come at once: no bonus stat and no special line comes twice.
export function mostHits(item, kind, locks, want) {
  const can = chancesOf(item, kind, item.rank, locks).map(({ id }) => id).filter((id) => want.includes(id));
  if (kind === 'bonus') return Math.min(can.length, item.lines.length);
  const open = GLOW.lines - locks.length;
  return locks.filter((at) => want.includes(item.glow[at].id)).length + (can.some((id) => Object.hasOwn(LINES, id)) ? open : Math.min(open, can.length));
}

// What somebody asks for, or null if it cannot be. want: ids of lines, and least: how many of them have to come. Without want it is one reroll.
export function cleanWish({ kind, locks = [], count = 1, want = [], least = 1 } = {}) {
  if (!KINDS.includes(kind) || !isLocks(kind, locks) || !Number.isInteger(count) || count < 1 || count > MOST_TRIES) return null;
  if (!Array.isArray(want) || want.length > 30 || !want.every((id) => typeof id === 'string') || ![1, 2, 3].includes(least)) return null;
  return want.length ? { kind, locks, count, want, least } : { kind, locks, count: 1, want, least };
}

// Rolls until the wanted lines are there, the rank goes up, or count is reached. luckFor(kind, paid) gives the luck of one reroll.
// Gives back { keep, fresh, up, tries }. fresh is null if a long search found nothing.
export function reroll(item, { kind, locks, count, want, least }, luckFor) {
  let keep = item;
  for (let tries = 1; tries <= count; tries++) {
    const paid = turnsOf(keep)[KINDS.indexOf(kind)] + timesOf(kind, locks);
    const one = rollOnce(keep, kind, locks, luckFor(kind, paid));
    keep = one.keep;
    if (one.up || !want.length || hits(one.fresh, kind, want) >= least) return { ...one, tries };
  }
  return { keep, fresh: null, up: false, tries: count };
}

// ---------- in the game ----------

const spots = (state) => [state.bag, ...everyone(state).map((hero) => hero.gear)];
export const itemOf = (state, id) => spots(state).flatMap((spot) => Object.values(spot)).find((item) => item?.id === id) ?? null;
// Puts a changed item where the one with this number is. Items are never changed themselves, see gear-lines.js. The hero gets new gear, because what it adds up to is remembered.
export function swapItem(state, item) {
  const place = state.bag.findIndex(({ id }) => id === item.id);
  if (place >= 0) state.bag[place] = item;
  for (const hero of everyone(state)) for (const slot of Object.keys(hero.gear)) if (hero.gear[slot]?.id === item.id) hero.gear = { ...hero.gear, [slot]: item };
}
// The answer of the server is here: pays, and the old lines stay until the player chooses. before: the item as it was sent.
export function takeReroll(state, before, keep) {
  if (itemOf(state, before.id) !== before) return false; // dismantled in the meantime
  const cost = { gold: 0, dust: 0 };
  for (const [i, kind] of KINDS.entries()) {
    const paid = turnsOf(keep)[i] - turnsOf(before)[i], { gold, dust } = basePrice(before, kind);
    cost.gold += paid * gold;
    cost.dust += paid * dust;
  }
  if (state.gold < cost.gold || state.dust < cost.dust) return false; // spent on something else in the meantime
  state.gold -= cost.gold;
  state.dust -= cost.dust;
  swapItem(state, keep);
  return true;
}

// ---------- for the page ----------

// How often each line comes, as parts of 1: [{ id, chance }]. For a bonus stat: the first of them.
export function chancesOf(item, kind, rank = item.rank, locks = []) {
  if (kind === 'glow') return glowChances(item, rank, locks.map((at) => item.glow[at]));
  return glowChances(item, 'rare').filter(({ id }) => Object.hasOwn(LINES, id));
}
