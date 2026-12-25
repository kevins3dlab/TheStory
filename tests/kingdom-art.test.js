import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS } from '../src/data/kingdom.js';
import { drawBuilding, tallOf } from '../src/ui/kingdom-art.js';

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
    for (const state of [{ level }, { level, later: true }, { level, low: true }, { level, work: 0 }, { level, work: 1, time: 3 }]) assert.ok(drawn(b, state).length > 100, b.id);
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
