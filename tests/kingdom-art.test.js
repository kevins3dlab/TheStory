import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS } from '../src/data/kingdom.js';
import { buildingAt, buildingOf, move, startLayout } from '../src/rules/kingdom.js';
import { drawLand, pathsOf } from '../src/ui/hand/land.js';
import { drawBuilding, tallOf } from '../src/ui/hand/town.js';

globalThis.Path2D = class { constructor(d) { assert.doesNotMatch(d, /--|NaN|undefined/, `a broken path: ${d}`); this.d = d; } };

// A canvas that writes down what is drawn.
function paper() {
  const seen = [];
  let open = 0;
  const ctx = new Proxy({}, {
    get: (o, name) => o[name] ?? ((...args) => {
      if (name === 'save') open++;
      if (name === 'restore') open--;
      for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${name} ${args}`);
      seen.push([name, ...args]);
      return { addColorStop(at, color) { seen.push([at, color]); } };
    }),
    set: (o, name, value) => { o[name] = value; if (/Style$/.test(name)) { assert.doesNotMatch(String(value), /NaN|undefined/); seen.push([name, String(value)]); } return true; },
  });
  return { ctx, seen, open: () => open };
}
const view = { half: 14, at: (x, y, up = 0) => [200 + (x - y) * 14, 100 + ((x + y) / 2 - up) * 14] };
const drawn = (b, state) => { const { ctx, seen, open } = paper(); drawBuilding(ctx, view, b, { x: 3, y: 4 }, state); assert.equal(open(), 0); return JSON.stringify(seen); };

test('every building can be drawn at every level, low and while it is worked on', () => {
  for (const b of BUILDINGS) for (let level = 1; level <= 5; level++) {
    for (const state of [{ level }, { level, later: true }, { level, low: true }, { level, work: 0 }, { level, work: 1 }]) assert.ok(drawn(b, state).length > 100, b.id);
  }
});

test('each level of a working building looks different, and it never gets lower', () => {
  for (const id of ['hall', 'lumber', 'quarry', 'store', 'bossGate']) {
    const b = BUILDINGS.find((one) => one.id === id);
    const looks = [1, 2, 3, 4, 5].map((level) => drawn(b, { level }));
    assert.equal(new Set(looks).size, 5, id);
    for (let level = 2; level <= 5; level++) assert.ok(tallOf(b, level) > tallOf(b, level - 1), id);
  }
});

test('the Boss Gate starts as a ruin', () => {
  const gate = BUILDINGS.find((one) => one.id === 'bossGate');
  assert.ok(tallOf(gate, 0) < tallOf(gate, 1));
  assert.notEqual(drawn(gate, { level: 0 }), drawn(gate, { level: 1 }));
  assert.doesNotMatch(drawn(gate, { level: 0 }), /255,205,110/);
});

test('buildings that do nothing yet have no light', () => {
  for (const b of BUILDINGS) assert.doesNotMatch(drawn(b, { later: true }), /#ffdc8a|#ffc650|255,205,110/, b.id);
});

test('walls: straight on, corners and ends look different', () => {
  const wall = BUILDINGS.find((b) => b.wall);
  const looks = [[1, 0, 1, 0], [0, 1, 0, 1], [0, 0, 1, 1], [1, 0, 0, 0], [0, 0, 0, 0]].map((joins) => drawn(wall, { joins }));
  assert.equal(new Set(looks).size, looks.length);
});

test('paths lead from the hall to every building, wherever they stand, and never through one', () => {
  let layout = startLayout();
  for (const [id, x, y] of [[null], ['forge', 0, 0], ['watchtower', 11, 11], ['hall', 0, 4]]) {
    if (id) layout = move(layout, id, x, y);
    const { at, steps } = pathsOf(layout);
    for (const key of at) assert.equal(buildingAt(layout, ...key.split(',').map(Number)), null, key);
    const ends = steps.map(([from]) => from); // where a path touches a building
    for (const one of Object.keys(layout).filter((o) => !buildingOf(o).wall)) {
      const { x: bx, y: by } = layout[one], { size } = buildingOf(one);
      assert.ok(ends.some(([ex, ey]) => ex >= bx && ex <= bx + size && ey >= by && ey <= by + size), `${one} has a path`);
    }
  }
});

test('a path reaches every building that can be reached, after any single move', () => {
  const start = startLayout();
  let tried = 0;
  for (const id of ['bossGate', 'wall1', 'cannon']) for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) {
    const layout = move(start, id, x, y);
    if (layout === start) continue;
    tried++;
    const open = [];
    for (let i = 5; i < 8; i++) for (const [a, b] of [[i, 4], [i, 8], [4, i], [8, i]]) if (!buildingAt(layout, a, b)) open.push([a, b]);
    const seen = new Set(open.map(String));
    for (const [a, b] of open) for (const [i, j] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
      if (i < 0 || j < 0 || i > 11 || j > 11 || seen.has(`${i},${j}`) || buildingAt(layout, i, j)) continue;
      seen.add(`${i},${j}`); open.push([i, j]);
    }
    const { steps } = pathsOf(layout);
    for (const b of BUILDINGS.filter((one) => !one.wall && one.id !== 'hall')) {
      const { x: bx, y: by } = layout[b.id];
      let can = false;
      for (let i = 0; i < b.size; i++) for (const k of [[bx + i, by - 1], [bx + i, by + b.size], [bx - 1, by + i], [bx + b.size, by + i]]) can ||= seen.has(String(k));
      const has = steps.some(([[ex, ey]]) => (ex % 1 === 0 || ey % 1 === 0) && ex >= bx && ex <= bx + b.size && ey >= by && ey <= by + b.size);
      assert.equal(has, can, `${b.id} after ${id} went to ${x} ${y}`);
    }
  }
  assert.ok(tried > 80, `${tried} moves`);
});

test('the land can be drawn, also while a building is moved', () => {
  for (const moving of [false, true]) {
    const { ctx, seen, open } = paper();
    drawLand(ctx, { ...view, width: 400, height: 300 }, startLayout(), moving);
    assert.equal(open(), 0);
    assert.ok(seen.length > 300);
  }
});
