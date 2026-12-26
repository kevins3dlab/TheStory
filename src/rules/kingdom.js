// The rules of the kingdom: placing buildings, collecting and upgrading. No drawing and no clock: the time comes in as a number.
// A layout says where each building stands, and has a list of all pieces of wall: { hall: { x: 4, y: 4 }, ..., walls: [[3, 4], ...] }.
// A kingdom is { stock, camps, levels, workers, works, layout, sieges }. sieges: see siege-progress.js. stock: the wood and stone in the Storehouse. camps: what waits to be collected.
// workers: how many there are. works: the upgrades that are going on, one for each busy worker, { id, until }. until: when it is ready, in milliseconds on the clock of the server.
// A "state" here needs kingdom and gold, so a running game fits.
import { BAG_SIZE } from '../data/gear.js';
import { BUILDINGS, BUNDLE, EDGE, LAND, START_WALLS, WALL, WALLS, WORKERS } from '../data/kingdom.js';
import { copySieges, freshSieges, runSieges } from './siege-progress.js';

const BY_ID = Object.fromEntries([...BUILDINGS, WALL].map((b) => [b.id, b]));

export const buildingOf = (id) => BY_ID[id];
export const startLayout = () => ({ ...Object.fromEntries(BUILDINGS.map(({ id, x, y }) => [id, { x, y }])), walls: START_WALLS.map((at) => [...at]) });

// May it stand here, if nothing else does? Not in the free edge. edge: another width of it, for old saves.
export function onLand(id, x, y, edge = EDGE) {
  const last = LAND - edge - BY_ID[id].size;
  return Number.isInteger(x) && Number.isInteger(y) && x >= edge && y >= edge && x <= last && y <= last;
}

// The nearest place where the whole building is on the land and not in the free edge.
export function keepOnLand(id, x, y) {
  const last = LAND - EDGE - BY_ID[id].size;
  const keep = (n) => Math.min(last, Math.max(EDGE, Math.round(n)));
  return { x: keep(x), y: keep(y) };
}

// The id of another building that stands (partly) where this one would go, or null.
export function inTheWay(layout, id, x, y) {
  const { size } = BY_ID[id];
  const other = BUILDINGS.find((b) => {
    const at = layout[b.id];
    return b.id !== id && x < at.x + b.size && at.x < x + size && y < at.y + b.size && at.y < y + size;
  });
  if (other) return other.id;
  return layout.walls.some(([wx, wy]) => wx >= x && wy >= y && wx < x + size && wy < y + size) ? 'wall' : null;
}

export const isFree = (layout, id, x, y) => onLand(id, x, y) && !inTheWay(layout, id, x, y);

// Gives a new layout, or the same one if the place is not free.
export const move = (layout, id, x, y) => (isFree(layout, id, x, y) ? { ...layout, [id]: { x, y } } : layout);

// The id of the building on this place, 'wall', or null.
export function buildingAt(layout, x, y) {
  return BUILDINGS.find(({ id, size }) => x >= layout[id].x && x < layout[id].x + size && y >= layout[id].y && y < layout[id].y + size)?.id ?? (hasWall(layout, x, y) ? 'wall' : null);
}

// ---------- walls ----------

export const wallsAllowed = ({ hall }) => WALLS.first + WALLS.each * (hall - 1); // how many pieces there are in all
export const hasWall = ({ walls }, x, y) => walls.some(([a, b]) => a === x && b === y);

// The places from one to the other, straight along the longer way, so a finger that trembles still draws a line.
export function lineOf([x1, y1], [x2, y2]) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const long = Math.max(Math.abs(dx), Math.abs(dy));
  const [sx, sy] = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  return Array.from({ length: long + 1 }, (_, i) => [x1 + sx * i, y1 + sy * i]);
}
// Builds on every free one of these places, as long as there are pieces left. Gives a new layout, or the same one if nothing was built.
export function buildWalls(layout, places, most) {
  const built = [];
  for (const [x, y] of places) if (layout.walls.length + built.length < most && isFree(layout, 'wall', x, y) && !built.some(([a, b]) => a === x && b === y)) built.push([x, y]);
  return built.length ? { ...layout, walls: [...layout.walls, ...built] } : layout;
}
export function takeWalls(layout, places) {
  const walls = layout.walls.filter(([x, y]) => !places.some(([a, b]) => a === x && b === y));
  return walls.length < layout.walls.length ? { ...layout, walls } : layout;
}
// The straight row of walls that this piece belongs to. In a corner: the longer one.
export function rowOf(layout, x, y) {
  const run = (dx, dy) => {
    const row = [[x, y]];
    for (const way of [1, -1]) for (let i = way; hasWall(layout, x + dx * i, y + dy * i); i += way) row.push([x + dx * i, y + dy * i]);
    return row;
  };
  const [one, other] = [run(1, 0), run(0, 1)];
  return one.length >= other.length ? one : other;
}
// Moves some pieces together. All of them need a free place, or everything stays.
export function moveWalls(layout, row, dx, dy) {
  const rest = takeWalls(layout, row);
  const next = buildWalls(rest, row.map(([x, y]) => [x + dx, y + dy]), Infinity);
  return next.walls.length === layout.walls.length ? next : layout;
}

// ---------- layouts from a save ----------

// Every building is there and on the land, and none stands on another or on a wall. raw may be anything, such as a part of a damaged save.
export function isLayout(raw) {
  const there = BUILDINGS.every(({ id }) => typeof raw?.[id] === 'object' && raw[id] !== null && onLand(id, raw[id].x, raw[id].y));
  if (!there || !Array.isArray(raw.walls) || !raw.walls.every((at) => Array.isArray(at) && at.length === 2 && onLand('wall', ...at))) return false;
  return BUILDINGS.every(({ id }) => !inTheWay(raw, id, raw[id].x, raw[id].y)) && new Set(raw.walls.map(String)).size === raw.walls.length;
}

// Up to save version 17 the land was half as wide, and each of the nine walls was a building with a name.
// Now the old land is the middle of the new one.
const BY = 6;
function widen(raw) {
  if (typeof raw !== 'object' || raw === null || 'walls' in raw || BUILDINGS.some(({ id }) => [raw[id]?.x, raw[id]?.y].some((n) => Number.isInteger(n) && n >= LAND / 2))) return raw; // it is a new one
  const by6 = (n) => (Number.isInteger(n) ? n + BY : null); // anything else is damaged
  const at = (id) => [by6(raw[id].x), by6(raw[id].y)];
  const old = ['wall1', 'wall2', 'wall3', 'wall4', 'wall5', 'wall6', 'wall7', 'wall8', 'wall9', 'gate'].filter((id) => raw[id]);
  return { ...Object.fromEntries(BUILDINGS.filter(({ id }) => raw[id]).map(({ id }) => [id, { x: at(id)[0], y: at(id)[1] }])), walls: old.map(at) };
}

// A layout from a save, repaired if possible. most: how many walls there may be.
// Buildings that are newer than the save get a free place, as close as possible to their own. Those in the edge, which was not always free, get
// the free place closest to where they stood. Nothing else moves. Walls that cannot be right, or stand in the edge, are left out.
// If anything else is wrong, everything goes back to the start.
export function mendLayout(saved, most = Infinity) {
  const raw = widen(saved);
  const away = { x: -LAND, y: -LAND }; // in nobody's way
  const keep = { ...Object.fromEntries(BUILDINGS.map(({ id }) => [id, away])), walls: [] };
  const homeless = []; // { id, x, y }: who needs a place, close to here
  for (const old of [true, false]) { // the newer ones after all others
    for (const { id, since, x, y } of BUILDINGS) {
      if (!since !== old) continue;
      const at = { x: raw?.[id]?.x, y: raw?.[id]?.y };
      const fits = onLand(id, at.x, at.y, 0) && !inTheWay(keep, id, at.x, at.y);
      if (fits) keep[id] = at;
      else if (old) return startLayout();
      if (!fits) homeless.push({ id, x, y });
    }
  }
  const inEdge = BUILDINGS.filter(({ id }) => keep[id] !== away && !onLand(id, keep[id].x, keep[id].y)).map(({ id }) => ({ id, ...keep[id] }));
  for (const { id } of inEdge) keep[id] = away;
  keep.walls = buildWalls(keep, Array.isArray(raw.walls) ? raw.walls.filter(Array.isArray) : [], most).walls;
  for (const { id, x, y } of [...inEdge, ...homeless]) {
    const far = (spot) => Math.hypot(spot.x - x, spot.y - y);
    const closest = (layout) => ALL_PLACES.filter((spot) => isFree(layout, id, spot.x, spot.y)).reduce((a, one) => (a && far(a) <= far(one) ? a : one), null);
    const spot = closest(keep) ?? closest({ ...keep, walls: [] }); // walls everywhere: those in the way go back to the pieces that are left
    if (!spot) return startLayout();
    keep[id] = { ...spot };
    const { size } = BY_ID[id];
    keep.walls = keep.walls.filter(([a, b]) => a < spot.x || b < spot.y || a >= spot.x + size || b >= spot.y + size);
  }
  return keep;
}
const ALL_PLACES = Array.from({ length: LAND * LAND }, (_, i) => ({ x: i % LAND, y: Math.floor(i / LAND) }));

// Everything that stands on the land, { id, x, y }, in the order to draw in: what stands in front covers what stands behind. Right for sizes 1 to 3.
export function backToFront(layout) {
  const all = [...BUILDINGS.map(({ id }) => ({ id, ...layout[id] })), ...layout.walls.map(([x, y]) => ({ id: 'wall', x, y }))];
  const depth = ({ id, x, y }) => x + y + BY_ID[id].size;
  return all.sort((a, b) => depth(a) - depth(b));
}

// ---------- wood and stone ----------

export const WORKING = [...BUILDINGS, WALL].filter((b) => b.levels).map((b) => b.id); // everything with a level. The walls have one together
export const GOODS = Object.fromEntries(BUILDINGS.filter((b) => b.makes).map((b) => [b.makes, b.id])); // { wood: 'lumber', stone: 'quarry' }
const each = (count) => Object.fromEntries(Object.keys(GOODS).map((good) => [good, count(good)]));

export const startLevel = (id) => BY_ID[id].start ?? 1; // 0: it has to be built first
export const freshKingdom = () => ({
  stock: each(() => 0), camps: each(() => 0), levels: Object.fromEntries(WORKING.map((id) => [id, startLevel(id)])), workers: 1, works: [], layout: startLayout(), sieges: freshSieges(),
});

const copyLayout = ({ walls, ...places }) => ({ ...Object.fromEntries(Object.entries(places).map(([id, place]) => [id, { ...place }])), walls: walls.map((at) => [...at]) });
// A copy to save or to play on. The camps are kept in whole numbers.
export const copyKingdom = ({ stock, camps, levels, workers, works, layout, sieges }) => ({
  stock: { ...stock }, camps: each((good) => Math.floor(camps[good])), levels: { ...levels }, workers, works: works.map((work) => ({ ...work })),
  layout: copyLayout(layout), sieges: copySieges(sieges),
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

export const freeWorkers = ({ workers, works }) => Math.max(0, workers - works.length);

// Why this building cannot be upgraded right now, or null if it can. kind is 'later', 'top', 'busy' (it is in work, or no worker is free), 'hall', 'store' or 'short'.
// level: which level the hall or the Storehouse needs. missing: how much more wood, stone and gold it takes.
export function hurdle({ kingdom, gold }, id) {
  const next = nextOf(kingdom, id);
  if (!next) return { kind: BY_ID[id].later ? 'later' : 'top' };
  if (!freeWorkers(kingdom) || kingdom.works.some((work) => work.id === id)) return { kind: 'busy' };
  if (id !== 'hall' && kingdom.levels[id] >= kingdom.levels.hall) return { kind: 'hall', level: kingdom.levels[id] + 1 };
  const most = Math.max(next.wood, next.stone);
  if (most > storeHolds(kingdom)) return { kind: 'store', level: BY_ID.store.levels.findIndex((one) => one.holds >= most) + 1 };
  const have = { ...kingdom.stock, gold };
  const missing = Object.fromEntries(Object.keys(have).filter((what) => have[what] < next[what]).map((what) => [what, next[what] - have[what]]));
  return Object.keys(missing).length ? { kind: 'short', missing } : null;
}

// The buildings that could be upgraded now, also counting what waits at the camps: opening the page brings it in.
export function readyToUpgrade({ kingdom, gold }) {
  if (!freeWorkers(kingdom)) return [];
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
  kingdom.works.push({ id, until: Math.round(now) + seconds * 1000 });
  return true;
}

// How far every upgrade is, the first to be ready first: left in milliseconds, and part from 0 to 1.
export const worksOf = (kingdom, now) => kingdom.works.map(({ id, until }) => {
  const all = nextOf(kingdom, id).seconds * 1000;
  const left = Math.min(all, Math.max(0, until - now));
  return { id, left, part: 1 - left / all };
}).sort((a, b) => a.left - b.left);

// Why the next worker cannot be hired, or null. kind is 'top', 'hall' (level) or 'short' (missing).
export function hireHurdle({ kingdom, gold }) {
  const next = WORKERS[kingdom.workers];
  if (!next) return { kind: 'top' };
  if (kingdom.levels.hall < next.hall) return { kind: 'hall', level: next.hall };
  return gold < next.gold ? { kind: 'short', missing: { gold: next.gold - gold } } : null;
}
export function hireWorker(state) {
  if (hireHurdle(state)) return false;
  state.gold -= WORKERS[state.kingdom.workers].gold;
  state.kingdom.workers++;
  return true;
}

// One moment of play: the camps work, and upgrades that are ready are finished, also those that got ready while the player was away.
// Gives back events, like the fight does.
export function runKingdom(kingdom, dt, now) {
  gather(kingdom, dt);
  runSieges(kingdom.sieges, dt);
  const done = kingdom.works.filter(({ until }) => now >= until);
  if (!done.length) return [];
  kingdom.works = kingdom.works.filter((work) => !done.includes(work));
  return done.sort((a, b) => a.until - b.until).map(({ id }) => ({ type: 'built', building: id, level: ++kingdom.levels[id] }));
}
