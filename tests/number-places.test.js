import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeFor } from '../src/ui/number-places.js';

const how = (chance) => ({ halfWidth: (t) => t.words.length * t.size * 0.35 + 3, rise: () => 0, lowest: 100, chance });
const one = (y, size = 19, age = 0) => ({ x: 500, y, words: '1234', size, age });
const overlap = (a, b) => Math.abs(a.x - b.x) < how().halfWidth(a) + how().halfWidth(b) && Math.abs(a.y - b.y) < (a.size + b.size) / 2;
function fill(y, count) {
  const taken = [];
  for (let i = 0; i < count; i++) {
    const t = one(y, 19, count - i);
    const { x, y: at, instead } = placeFor(t, taken, how((i * 0.37) % 1));
    if (instead) taken.splice(taken.indexOf(instead), 1);
    taken.push({ ...t, x, y: at });
  }
  return taken;
}

test('over a small monster numbers stack straight up', () => {
  const taken = fill(170, 5);
  assert.ok(taken.every(({ x }) => x === 500));
  assert.ok(taken.every(({ y }, i) => !i || y < taken[i - 1].y));
});

test('over a tall boss they stay close to it, on the picture, and do not cover each other', () => {
  const taken = fill(50, 9);
  for (const t of taken) assert.ok(Math.abs(t.x - 500) <= 52 && t.y >= 14 && t.y <= 100, `${t.x} ${t.y}`);
  for (const a of taken) for (const b of taken) assert.ok(a === b || !overlap(a, b));
  assert.ok(new Set(taken.map(({ x }) => Math.round(x))).size >= 3, 'a little out of line');
});

test('the number of somebody in front of a boss goes over its head, not on its face', () => {
  const face = { x: 510, y: 150, size: 50, half: 35 };
  const { x, y } = placeFor(one(150), [], { ...how(0.5), lowest: 172, faces: [face] });
  assert.ok(x === 500 && y + 19 / 2 <= 125, `${y}`);
});

test('when everything is full the oldest number makes room', () => {
  const taken = fill(60, 60);
  assert.ok(taken.length < 60 && taken.every(({ x }) => Math.abs(x - 500) <= 52));
});
