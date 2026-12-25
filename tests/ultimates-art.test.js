// How the ultimates look, see src/ui/hand/ultimates.js. The rules have their own tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { ULTIMATES } from '../src/data/ultimates.js';
import { blowDue } from '../src/rules/ultimates.js';
import { drawKindLight, echoes, ULTS } from '../src/ui/hand/ultimates.js';
import { paintUltIcon } from '../src/ui/hand/icons.js';
import { fakeCanvas } from './fake-canvas.js';

const LIMIT = 170; // pieces: far more than a skill, but there is never more than one of them

test('every class has an ultimate, and every ultimate has its drawing', () => {
  assert.deepEqual(Object.values(ULTIMATES).map((u) => u.cls).sort(), Object.keys(CLASSES).sort());
  assert.deepEqual(Object.keys(ULTS).sort(), Object.keys(ULTIMATES).sort());
});

test('each one draws from start to end, for a hero on either side, and the hero is back at the end', () => {
  for (const [id, u] of Object.entries(ULTIMATES)) for (const toX of [420, 80]) {
    const hero = { x: 250 };
    const run = { id, at: 0, all: u.time, n: 0, x: 250, toX, next: toX, middle: toX, cuts: [], from: null, to: null, left: 0, wide: 460 };
    let place;
    while (run.at < u.time) {
      for (let due = blowDue(run); due; due = blowDue(run)) { run.cuts[due.n] = toX; run.from = run.to ?? hero.x; run.to = due.n % 2 ? toX - 90 : toX + 90; }
      const { ctx, count } = fakeCanvas();
      for (const part of ['sky', 'mount', 'over']) ULTS[id][part]?.(ctx, run, hero);
      place = ULTS[id].place(run, hero.x);
      for (const v of [place.x, place.y, ...echoes(run).flatMap((e) => [e.x, e.y])]) assert.ok(Number.isFinite(v), `${id} ${run.at}`);
      assert.ok(count.drawn <= LIMIT, `${id} ${run.at}: ${count.drawn}`);
      assert.equal(count.open, 0, `${id} ${run.at}`);
      run.at += 1 / 30;
    }
    assert.ok(Math.abs(place.x - hero.x) < 25 && place.y > -45, `${id} ends at ${place.x}, ${place.y}`);
  }
});

test('every blow draws from start to end', () => {
  for (const id of Object.keys(ULTS)) for (const last of [false, true]) for (const [x, from] of [[300, 200], [200, 300], [200, 200]]) for (const t of [0, 0.03, 0.3, 0.4, 0.6, 0.8, 0.99]) {
    const { ctx, count } = fakeCanvas();
    ULTS[id].hit(ctx, { x, from, n: last ? 9 : 3, last, radius: 150, side: Math.sign(x - from) || 1 }, t);
    assert.ok((count.drawn > 0 || t === 0) && count.drawn <= LIMIT, `${id} ${t}: ${count.drawn}`);
    assert.equal(count.open, 0, id);
  }
});

test('the kind light and the icons draw', () => {
  for (const part of [1, 0.5, 0]) { const { ctx, count } = fakeCanvas(); drawKindLight(ctx, part, 1); assert.equal(count.open, 0); }
  for (const id of Object.keys(ULTS)) { const { ctx, count } = fakeCanvas(); paintUltIcon(ctx, id); assert.ok(count.drawn > 0, id); assert.equal(count.open, 0, id); }
});
