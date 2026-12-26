// Close-up heroes behind the first one reach further in the rules. On the screen they have to jump to the monster, or their cuts would go into the air.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASSES } from '../src/data/classes.js';
import { newGame, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { createFightView } from '../src/ui/fight.js';
import { fakeCanvas } from './fake-canvas.js';

function placesDrawn(calm, away) {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
  globalThis.matchMedia = window.matchMedia;
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx } = fakeCanvas();
  const drawn = [];
  const before = ctx.translate;
  ctx.translate = (x, y) => { drawn.push(x); before?.call(ctx, x, y); };
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 760 }, getContext: () => ctx }));
  const game = newGame();
  spawnFight(game);
  step(game, 1 / 60);
  takeEvents(game);
  const rogue = game.heroes.find((h) => h.cls === 'rogue');
  game.monsters.length = 1;
  game.monsters[0].x = rogue.x + away;
  view.draw(game, [{ type: 'attack', hero: 'rogue' }], 0.12); // the middle of the jump
  const at = (x) => drawn.some((one) => Math.abs(one - x) < 0.5);
  return { home: at(rogue.x), beside: at(game.monsters[0].x - CLASSES.rogue.range + 24) };
}

test('a close-up hero in the second row jumps to the monster to hit it', () => {
  assert.equal(placesDrawn(false, 140).beside, true);
  assert.equal(placesDrawn(false, 50).home, true); // near enough already
  assert.deepEqual(placesDrawn(true, 140), { home: true, beside: false }); // with less motion everybody stays in place
});
