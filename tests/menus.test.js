// The painted parts of the menus: the land on the Map page and the picture on the landing page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { AREAS } from '../src/data/areas.js';
import { drawMapLand } from '../src/ui/hand/map-land.js';

test('every area has its own land, in every size, and nothing stands on the path', () => {
  const looks = new Set();
  AREAS.forEach((_, i) => {
    for (const [width, height] of [[280, 264], [720, 264]]) {
      const { ctx, count } = fakeCanvas();
      const colors = [];
      const spy = new Proxy(ctx, { get: (o, name) => o[name], set: (o, name, value) => { if (name === 'fillStyle') colors.push(value); o[name] = value; return true; } });
      drawMapLand(spy, width, height, i + 1, () => 100);
      assert.equal(count.open, 0);
      assert.ok(count.drawn > 100);
      const crowded = count.drawn;
      const empty = fakeCanvas();
      drawMapLand(empty.ctx, width, height, i + 1, () => 0);
      assert.ok(empty.count.drawn < crowded, 'where the path is, nothing grows');
      looks.add(colors.slice(0, 3).join());
    }
  });
  assert.equal(looks.size, AREAS.length);
});

test('the picture on the landing page can be painted, and comes back after a graphics reset', async () => {
  globalThis.window = { devicePixelRatio: 2, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const { drawWelcome } = await import('../src/ui/fight.js');
  const { ctx, count } = fakeCanvas();
  const canvas = Object.assign(new EventTarget(), { getContext: () => ctx });
  drawWelcome(canvas);
  const once = count.pictures.length;
  assert.ok(once >= 9, 'five strips of the forest and four heroes');
  canvas.dispatchEvent(new Event('contextrestored'));
  assert.equal(count.pictures.length, once * 2);
  assert.equal(count.open, 0);
});
