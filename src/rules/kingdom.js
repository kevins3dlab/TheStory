// The rules of the kingdom: placing buildings, collecting and upgrading. No drawing and no clock: the time comes in as a number.
// A layout says where each building stands: { hall: { x: 4, y: 4 }, ... }.
// A kingdom is { stock, camps, levels, work, layout }. stock: the wood and stone in the Storehouse. camps: what waits to be collected.
// work: null, or the one upgrade that is going on, { id, until }. until: when it is ready, in milliseconds on the clock of the server.
// A "state" here needs kingdom and gold, so a running game fits.
import { BAG_SIZE } from '../data/gear.js';
import { BUILDINGS, BUNDLE, LAND } from '../data/kingdom.js';

const BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

export const buildingOf = (id) => BY_ID[id];
export const startLayout = () => Object.fromEntries(BUILDINGS.map(({ id, x, y }) => [id, { x, y }]));

export function onLand(id, x, y) {
  const last = LAND - BY_ID[id].size;
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= last && y <= last;
}

// The nearest place where the whole building is on the land.
export function keepOnLand(id, x, y) {
  const last = LAND - BY_ID[id].size;
  const keep = (n) => Math.min(last, Math.max(0, Math.round(n)));
  return { x: keep(x), y: keep(y) };
}

// The id of another building that stands (partly) where this one would go, or null.
export function inTheWay(layout, id, x, y) {
  const { size } = BY_ID[id];
  const other = BUILDINGS.find((b) => {
    const at = layout[b.id];
    return b.id !== id && x < at.x + b.size && at.x < x + size && y < at.y + b.size && at.y < y + size;
  });
  return other?.id ?? null;
}

export const isFree = (layout, id, x, y) => onLand(id, x, y) && !inTheWay(layout, id, x, y);

// Gives a new layout, or the same one if the place is not free.
export const move = (layout, id, x, y) => (isFree(layout, id, x, y) ? { ...layout, [id]: { x, y } } : layout);

// The id of the building on this place, or null.
export function buildingAt(layout, x, y) {
  return BUILDINGS.find(({ id, size }) => x >= layout[id].x && x < layout[id].x + size && y >= layout[id].y && y < layout[id].y + size)?.id ?? null;
}

// Every building is there and on the land, and none stands on another. raw may be anything, such as a part of a damaged save.
export function isLayout(raw) {
  const there = BUILDINGS.every(({ id }) => typeof raw?.[id] === 'object' && raw[id] !== null && onLand(id, raw[id].x, raw[id].y));
  return there && BUILDINGS.every(({ id }) => !inTheWay(raw, id, raw[id].x, raw[id].y));
}

// A layout from a save, repaired if possible. Buildings that are newer than the save get a free place, as close as possible to their own,
// and nothing else moves. If anything else is wrong, or there is no free place, everything goes back to the start.
export function mendLayout(raw) {
  const keep = Object.fromEntries(BUILDINGS.map(({ id, was }) => { const at = raw?.[id] ?? raw?.[was]; return [id, { x: at?.x, y: at?.y }]; }));
  if (isLayout(keep)) return keep;
  const away = { x: -LAND, y: -LAND }; // in nobody's way
  const newer = BUILDINGS.filter((b) => b.since);
  const wished = Object.fromEntries(newer.map(({ id }) => [id, keep[id]]));
  for (const { id } of newer) keep[id] = away;
  const old = BUILDINGS.filter((b) => !b.since);
  if (!old.every(({ id }) => isFree(keep, id, keep[id].x, keep[id].y))) return startLayout();
  for (const { id } of newer) if (isFree(keep, id, wished[id].x, wished[id].y)) keep[id] = wished[id]; // this one is fine where it is
  for (const b of newer) {
    if (keep[b.id] !== away) continue;
    const spots = Array.from({ length: LAND * LAND }, (_, i) => ({ x: i % LAND, y: Math.floor(i / LAND) })).filter(({ x, y }) => isFree(keep, b.id, x, y));
    if (!spots.length) return startLayout();
    const far = ({ x, y }) => Math.hypot(x - b.x, y - b.y);
    keep[b.id] = spots.reduce((a, one) => (far(one) < far(a) ? one : a));
  }
  return keep;
}

// The order to draw in, so that what stands in front covers what stands behind. Right for sizes 1 to 3.
export function backToFront(layout) {
  const depth = ({ id, size }) => layout[id].x + layout[id].y + size;
  return [...BUILDINGS].sort((a, b) => depth(a) - depth(b)).map((b) => b.id);
}

// ---------- wood and stone ----------

export const WORKING = BUILDINGS.filter((b) => b.levels).map((b) => b.id); // the buildings that do something
export const GOODS = Object.fromEntries(BUILDINGS.filter((b) => b.makes).map((b) => [b.makes, b.id])); // { wood: 'lumber', stone: 'quarry' }
const each = (count) => Object.fromEntries(Object.keys(GOODS).map((good) => [good, count(good)]));

export const startLevel = (id) => BY_ID[id].start ?? 1; // 0: it has to be built first
export const freshKingdom = () => ({
  stock: each(() => 0), camps: each(() => 0), levels: Object.fromEntries(WORKING.map((id) => [id, startLevel(id)])), work: null, layout: startLayout(),
});

// A copy to save or to play on. The camps are kept in whole numbers.
export const copyKingdom = ({ stock, camps, levels, work, layout }) => ({
  stock: { ...stock }, camps: each((good) => Math.floor(camps[good])), levels: { ...levels }, work: work && { ...work },
  layout: Object.fromEntries(Object.entries(layout).map(([id, place]) => [id, { ...place }])),
});

const doesNow = ({ levels }, id) => BY_ID[id].levels[levels[id] - 1];
export const storeHolds = (kingdom) => doesNow(kingdom, 'store').holds;
export const campHolds = (kingdom, good) => doesNow(kingdom, GOODS[good]).holds;
export const bagSize = (state) => BAG_SIZE + doesNow(state.kingdom, 'store').moreBag;

// The camps work for dt seconds of play, until they are full.
function gather(kingdom, dt) {
  for (const good of Object.keys(GOODS)) {
    const { perMinute, holds } = doesNow(kingdom, GOODS[good]);
    kingdom.camps[good] = Math.min(holds, kingdom.camps[good] + (perMinute * dt) / 60);
  }
}

// What would come in now: whole pieces, and only as much as the Storehouse has room for.
const comesIn = (kingdom) => each((good) => Math.min(Math.floor(kingdom.camps[good]), storeHolds(kingdom) - kingdom.stock[good]));

// Brings everything from the camps to the Storehouse. What does not fit stays at the camp. Gives back { came, stays }.
export function collect(kingdom) {
  const came = comesIn(kingdom);
  for (const good of Object.keys(GOODS)) {
    kingdom.stock[good] += came[good];
    kingdom.camps[good] -= came[good];
  }
  return { came, stays: each((good) => Math.floor(kingdom.camps[good])) };
}

// goods: { wood, stone }. They go to the Storehouse, then to the camps while there is room.
// Gives back { waits, left }: how much went to the camps, and how much there was no room for.
export function takeGoods(kingdom, goods) {
  let [waits, left] = [0, 0];
  for (const good of Object.keys(GOODS)) {
    const amount = goods[good];
    const stored = Math.min(amount, storeHolds(kingdom) - kingdom.stock[good]);
    const piled = Math.min(amount - stored, Math.floor(campHolds(kingdom, good) - kingdom.camps[good]));
    kingdom.stock[good] += stored;
    kingdom.camps[good] += piled;
    waits += piled;
    left += amount - stored - piled;
  }
  return { waits, left };
}

// The boss of a cleared stage leaves wood and stone. Gives back what was in it, and waits and left.
export function takeBundle(kingdom, stage) {
  const goods = each(() => BUNDLE.first + BUNDLE.each * (stage - 1));
  return { ...goods, ...takeGoods(kingdom, goods) };
}

// ---------- upgrades ----------

// What the next level costs and does, or null at the highest level and for buildings that do nothing yet.
export const nextOf = ({ levels }, id) => BY_ID[id].levels?.[levels[id]] ?? null;

// Why this building cannot be upgraded right now, or null if it can. kind is 'later', 'top', 'busy', 'hall', 'store' or 'short'.
// level: which level the hall or the Storehouse needs. missing: how much more wood, stone and gold it takes.
export function hurdle({ kingdom, gold }, id) {
  const next = nextOf(kingdom, id);
  if (!next) return { kind: BY_ID[id].later ? 'later' : 'top' };
  if (kingdom.work) return { kind: 'busy' };
  if (id !== 'hall' && kingdom.levels[id] >= kingdom.levels.hall) return { kind: 'hall', level: kingdom.levels[id] + 1 };
  const most = Math.max(next.wood, next.stone);
  if (most > storeHolds(kingdom)) return { kind: 'store', level: BY_ID.store.levels.findIndex((one) => one.holds >= most) + 1 };
  const have = { ...kingdom.stock, gold };
  const missing = Object.fromEntries(Object.keys(have).filter((what) => have[what] < next[what]).map((what) => [what, next[what] - have[what]]));
  return Object.keys(missing).length ? { kind: 'short', missing } : null;
}

// The buildings that could be upgraded now, also counting what waits at the camps: opening the page brings it in.
export function readyToUpgrade({ kingdom, gold }) {
  if (kingdom.work) return [];
  const came = comesIn(kingdom);
  const state = { gold, kingdom: { ...kingdom, stock: each((good) => kingdom.stock[good] + came[good]) } };
  return WORKING.filter((id) => !hurdle(state, id));
}

// Pays and starts. now: the clock of the server. Returns false, and changes nothing, if it is not possible.
export function startUpgrade(state, id, now) {
  if (!Number.isFinite(now) || hurdle(state, id)) return false;
  const { kingdom } = state;
  const { gold, seconds } = nextOf(kingdom, id);
  for (const good of Object.keys(GOODS)) kingdom.stock[good] -= nextOf(kingdom, id)[good];
  state.gold -= gold;
  kingdom.work = { id, until: Math.round(now) + seconds * 1000 };
  return true;
}

// How far the upgrade is, or null: left in milliseconds, and part from 0 to 1.
export function workOf(kingdom, now) {
  if (!kingdom.work) return null;
  const all = nextOf(kingdom, kingdom.work.id).seconds * 1000;
  const left = Math.min(all, Math.max(0, kingdom.work.until - now));
  return { id: kingdom.work.id, left, part: 1 - left / all };
}

// One moment of play: the camps work, and an upgrade that is ready is finished, also one that got ready while the player was away.
// Gives back events, like the fight does.
export function runKingdom(kingdom, dt, now) {
  gather(kingdom, dt);
  if (!kingdom.work || !(now >= kingdom.work.until)) return [];
  const { id } = kingdom.work;
  kingdom.levels[id]++;
  kingdom.work = null;
  return [{ type: 'built', building: id, level: kingdom.levels[id] }];
}
