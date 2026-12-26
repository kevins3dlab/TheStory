// The way of a fighter in a siege: around walls and buildings, or through a wall when the way around is much longer. No drawing.
// The land is a grid. For each target there is one map of ways for everybody who goes there, made again only when something has fallen.
import { SIEGE } from '../data/siege.js';
import { LAND } from '../data/kingdom.js';

const [FREE, WALL, BUILDING] = [0, 1, 2];
const FAR = 1e6;
const [STRAIGHT, SLANTED] = [10, 14]; // whole numbers, so every browser counts the same
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

// The maps are never a part of the siege: they follow from what still stands, so a copy of a siege makes the same ones.
const maps = new WeakMap();
function mapOf(siege) {
  const known = maps.get(siege);
  if (known?.falls === siege.falls) return known;
  const grid = new Uint8Array(LAND * LAND);
  const walls = new Map();
  for (const one of siege.walls) {
    if (one.fallen) continue;
    grid[one.y * LAND + one.x] = WALL;
    walls.set(one.y * LAND + one.x, one);
  }
  for (const { x, y, size, fallen } of siege.buildings) {
    for (let i = 0; i < size * size && !fallen; i++) grid[(y + Math.floor(i / size)) * LAND + x + (i % size)] = BUILDING;
  }
  const map = { falls: siege.falls, grid, walls, ways: new Map() };
  maps.set(siege, map);
  return map;
}

export const cellOf = (x, y) => Math.floor(y) * LAND + Math.floor(x);
const middle = (cell) => [(cell % LAND) + 0.5, Math.floor(cell / LAND) + 0.5];
export const isBlocked = (siege, x, y) => x < 0 || y < 0 || x >= LAND || y >= LAND || mapOf(siege).grid[cellOf(x, y)] !== FREE;

// Can one walk here from the edge of the land without breaking anything? As it was at the start, also when walls have fallen.
const outsides = new WeakMap();
export function isOutside(siege, x, y) {
  if (!outsides.has(siege)) {
    const seen = new Uint8Array(LAND * LAND); // 1: outside, or something stands there
    for (const { x: left, y: top, size = 1 } of [...siege.buildings, ...siege.walls]) for (let i = 0; i < size * size; i++) seen[(top + Math.floor(i / size)) * LAND + left + (i % size)] = 1;
    const out = new Uint8Array(LAND * LAND);
    const list = [];
    const visit = (cx, cy) => {
      const cell = cy * LAND + cx;
      if (cx < 0 || cy < 0 || cx >= LAND || cy >= LAND || seen[cell]) return;
      seen[cell] = out[cell] = 1;
      list.push(cell);
    };
    for (let i = 0; i < LAND; i++) { visit(i, 0); visit(i, LAND - 1); visit(0, i); visit(LAND - 1, i); }
    for (const cell of list) for (const [dx, dy] of WAYS.slice(0, 4)) visit((cell % LAND) + dx, Math.floor(cell / LAND) + dy);
    outsides.set(siege, out);
  }
  return outsides.get(siege)[cellOf(keepIn(x), keepIn(y))] === 1;
}

// From a point to the edge of a building or a piece of wall. 0: inside. Only plain sums and roots, which are the same everywhere.
export function farFrom({ x, y, size = 1 }, px, py) {
  const dx = Math.max(x - px, 0, px - x - size);
  const dy = Math.max(y - py, 0, py - y - size);
  return Math.sqrt(dx * dx + dy * dy);
}

// For each place: how far it is to a place from where the target can be hit, and the next place on the way. next is -1 where one can hit it.
// through: what a piece of wall counts, see SIEGE.
function waysTo(siege, target, reach, through = SIEGE.through) {
  const { grid, walls, ways } = mapOf(siege);
  const key = `${target.id} ${reach} ${through}`;
  if (ways.has(key)) return ways.get(key);
  const far = new Int32Array(LAND * LAND).fill(FAR);
  const next = new Int16Array(LAND * LAND).fill(-1);
  const line = [[]]; // line[n]: the places n away
  const reaches = (cell) => farFrom(target, ...middle(cell)) <= reach - 0.05;
  for (let cell = 0; cell < far.length; cell++) {
    if (grid[cell] !== FREE || !reaches(cell)) continue;
    far[cell] = 0;
    line[0].push(cell);
  }
  const spreadOut = () => {
    for (let n = 0; n < line.length; n++) {
      for (const cell of line[n] ?? []) {
        if (far[cell] !== n) continue; // there was a shorter way
        const [x, y] = [cell % LAND, Math.floor(cell / LAND)];
        for (const [dx, dy] of WAYS) {
          const [nx, ny] = [x + dx, y + dy];
          const from = ny * LAND + nx;
          if (nx < 0 || ny < 0 || nx >= LAND || ny >= LAND || grid[from] === BUILDING) continue;
          if (dx && dy && (grid[cell] || grid[from] || grid[y * LAND + nx] || grid[ny * LAND + x])) continue; // never around a corner or slanted into a wall
          const cost = n + (dx && dy ? SLANTED : STRAIGHT) + (grid[cell] === WALL ? through * STRAIGHT : 0);
          if (cost >= far[from]) continue;
          far[from] = cost;
          next[from] = cell;
          (line[cost] ??= []).push(from);
        }
      }
    }
  };
  spreadOut();
  // Walls close against every side of the target leave no place to hit it from. Whoever has no way yet goes for the place of such a wall.
  line.length = 1;
  line[0] = [...walls.keys()].filter((cell) => far[cell] === FAR && reaches(cell));
  for (const cell of line[0]) far[cell] = 0;
  spreadOut();
  const made = { far, next };
  ways.set(key, made);
  return made;
}

export const canReach = (siege, unit, target) => waysTo(siege, target, unit.range, unit.through).far[cellOf(unit.x, unit.y)] < FAR;

export function isClear(siege, unit, x, y) {
  const steps = Math.ceil(Math.max(Math.abs(x - unit.x), Math.abs(y - unit.y)) / 0.2);
  for (let i = 1; i <= steps; i++) if (isBlocked(siege, unit.x + ((x - unit.x) * i) / steps, unit.y + ((y - unit.y) * i) / steps)) return false;
  return true;
}

// A place of its own around the target for each fighter, the closest one that nobody else has chosen. So an army stands around a building
// and not on one heap. Shooters stay back as far as they can.
export function ownPlace(siege, unit, target) {
  const others = siege.units.filter((one) => one !== unit && !one.down && one.spot).map((one) => one.spot);
  const { size = 1 } = target;
  const [reach, close] = [unit.range - 0.15, unit.range > 2 ? unit.range - 1.3 : 0.25];
  let [best, least] = [null, Infinity];
  for (let y = target.y - Math.ceil(unit.range) + 0.25; y < target.y + size + unit.range; y += 0.5) {
    for (let x = target.x - Math.ceil(unit.range) + 0.25; x < target.x + size + unit.range; x += 0.5) {
      const far = farFrom(target, x, y);
      if (far > reach || far < close || isBlocked(siege, x, y)) continue;
      let cost = Math.sqrt((x - unit.x) ** 2 + (y - unit.y) ** 2);
      if (cost >= least) continue;
      for (const at of others) if ((at.x - x) ** 2 + (at.y - y) ** 2 < SIEGE.room ** 2) cost += 4;
      if (cost < least) [best, least] = [{ x, y }, cost];
    }
  }
  return best;
}

// Where to go now: { x, y }, and wall if that piece of wall is in the way and has to fall first.
export function nextStep(siege, unit, target) {
  const { next } = waysTo(siege, target, unit.range, unit.through);
  const { grid, walls } = mapOf(siege);
  let cell = cellOf(unit.x, unit.y);
  let [x, y] = middle(cell);
  for (let i = 0; i < 4 && next[cell] >= 0; i++) { // a few places ahead in a straight line, so nobody walks in zigzag
    cell = next[cell];
    const [nx, ny] = middle(cell);
    if (grid[cell] === WALL) return i ? { x, y } : { x: nx, y: ny, wall: walls.get(cell) };
    if (i && !isClear(siege, unit, nx, ny)) break;
    [x, y] = [nx, ny];
  }
  return { x, y };
}

// Is there a wall on the way of this fighter to the target?
export function meetsWall(siege, unit, target) {
  const { next } = waysTo(siege, target, unit.range, unit.through);
  const { grid } = mapOf(siege);
  for (let cell = cellOf(unit.x, unit.y); cell >= 0; cell = next[cell]) if (grid[cell] === WALL) return true;
  return false;
}

export const keepIn = (n) => Math.min(LAND - 0.01, Math.max(0.01, n)); // on the land
// Moves if the place is free, otherwise along the side of what is in the way. The edge of the land holds everybody back.
export function moveTo(siege, unit, toX, toY) {
  const [x, y] = [keepIn(toX), keepIn(toY)];
  if (!isBlocked(siege, x, y)) [unit.x, unit.y] = [x, y];
  else if (!isBlocked(siege, x, unit.y)) unit.x = x;
  else if (!isBlocked(siege, unit.x, y)) unit.y = y;
}
