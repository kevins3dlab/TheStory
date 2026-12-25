// How it looks when two things of one hero work together, see src/ui/hand/pairs.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { PAIRS, drawAmbush, drawStore } from '../src/ui/hand/pairs.js';

test('each one draws from start to end, with a limited number of pieces and only good numbers', () => {
  const kinds = ['shockwave', 'shieldburst', 'markjump', 'hexjump', 'pull', 'twin', 'toadburst'];
  assert.deepEqual(Object.keys(PAIRS).sort(), kinds.sort());
  for (const kind of kinds) for (const e of [{ to: 120, radius: 90, part: 1, dir: 1, solid: true }, { to: -60, radius: 80, part: 0, dir: -1, solid: false }, { to: 0, radius: 0, part: 0.5, dir: 1 }]) {
    if (!e.radius && kind !== 'twin') e.radius = 80;
    for (const t of [0, 0.02, 0.3, 0.45, 0.7, 0.99]) {
      const { ctx, count } = fakeCanvas();
      PAIRS[kind](ctx, e, t);
      assert.ok(count.drawn <= 90, `${kind} ${t}: ${count.drawn}`);
      assert.equal(count.open, 0, `${kind} ${t}`);
    }
  }
});

test('the store fills a ring, and the blade glints', () => {
  for (const part of [0, 0.4, 1]) {
    const { ctx, count } = fakeCanvas();
    drawStore(ctx, part, 1);
    drawAmbush(ctx, 1);
    assert.ok(count.drawn > 0);
  }
});
