import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas, made } from './fake-canvas.js';
import { CLASSES } from '../src/data/classes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { drawFallen, drawHero, drawMonster } from '../src/ui/sprites.js';
import { createFightView } from '../src/ui/fight.js';

const steps = [0, 0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1];
const BLINK = 3.75;

function draws(what, draw) {
  const { ctx, count } = fakeCanvas();
  assert.doesNotThrow(() => draw(ctx), what);
  assert.ok(count.drawn > 0, `${what} draws something`);
  assert.equal(count.open, 0, `${what} puts the canvas back`);
}

test('every class has art for every state', () => {
  for (const cls of Object.keys(CLASSES)) {
    for (const time of [1, BLINK]) for (const walking of [false, true]) draws(`${cls} walking ${walking}`, (ctx) => drawHero(ctx, cls, { time, walking }));
    for (const t of steps) {
      draws(`${cls} attack ${t}`, (ctx) => drawHero(ctx, cls, { time: 1, swing: t }));
      draws(`${cls} skill ${t}`, (ctx) => drawHero(ctx, cls, { time: 1, cast: t }));
      draws(`${cls} hit ${t}`, (ctx) => drawHero(ctx, cls, { time: 1, flash: t }));
      draws(`${cls} fallen ${t}`, (ctx) => drawFallen(ctx, cls, t, 1));
    }
  }
});

test('every monster has art for every state', () => {
  for (const kind of Object.keys(MONSTERS)) {
    for (const dazed of [false, true]) for (const t of steps) {
      draws(`${kind} dazed ${dazed} attack ${t}`, (ctx) => drawMonster(ctx, kind, { time: t * 4, swing: t, dazed }));
      draws(`${kind} dazed ${dazed} hit ${t}`, (ctx) => drawMonster(ctx, kind, { time: t * 4, flash: t, dazed }));
    }
  }
});

test('after a graphics reset the kept pictures are painted again, once', () => {
  const draw = () => { const before = made.length; drawHero(fakeCanvas().ctx, 'mage', { time: 1 }); return made.length - before; };
  draw();
  assert.equal(draw(), 0, 'kept');
  const old = [...made];
  for (const canvas of old) canvas.dispatchEvent(new Event('contextlost'));
  assert.equal(draw(), 0, 'nothing is painted while the graphics are away');
  for (const canvas of old.slice(0, old.length / 2)) canvas.dispatchEvent(new Event('contextrestored'));
  assert.ok(draw() > 0, 'painted again');
  for (const canvas of old) canvas.dispatchEvent(new Event('contextrestored'));
  assert.equal(draw(), 0, 'late news about old pictures changes nothing');
});

// Plays events in the fight view and gives back which pictures the last frame showed, without the soft lights (128 dots wide).
function lastFrame(calm, frames) {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx, count } = fakeCanvas();
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 760 }, getContext: () => ctx }));
  const hero = { cls: 'berserker', x: 200, dir: 1, level: 1, hp: 50, moving: false };
  const game = { camera: 0, stage: 1, wipeIn: 0, shots: [], monsters: [], heroes: [hero], chest: { here: null } };
  for (const [dt, type] of frames) {
    count.pictures.length = 0;
    view.draw(game, type ? [{ type, hero: 'berserker', skill: 'secondWind', x: 200, toX: 200 }] : [], dt);
  }
  return count.pictures.filter((picture) => picture.width !== 128).map((picture) => made.indexOf(picture));
}

test('a skill has a pose of its own, but not with less motion', () => {
  const skill = [[0, 'skill'], [0.2]];
  const nothing = [[0], [0.2]];
  assert.notDeepEqual(lastFrame(false, skill), lastFrame(false, nothing));
  assert.deepEqual(lastFrame(true, skill), lastFrame(true, nothing));
});

test('an attack ends the skill pose', () => {
  assert.deepEqual(lastFrame(false, [[0, 'skill'], [0.35], [0, 'attack'], [0.05]]), lastFrame(false, [[0], [0.35], [0, 'attack'], [0.05]]));
});

test('a stretched body is not painted again in another size', () => {
  const wide = 1.12 * Math.SQRT2 * 0.995; // just below the size where finer pictures are painted
  const seen = { hero: new Set(), monster: new Set() };
  for (let time = 0.05; time < 4; time += 0.05) for (const who of ['hero', 'monster']) {
    const { ctx, count } = fakeCanvas();
    let m = { a: wide, b: 0, c: 0, d: wide };
    const screen = new Proxy(ctx, { get(target, name) {
      if (name === 'getTransform') return () => m;
      if (name === 'transform') return (a, b, c, d) => { m = { a: m.a * a, b: 0, c: m.a * c, d: m.d * d }; };
      return target[name];
    } });
    if (who === 'hero') drawHero(screen, 'fighter', { time });
    else drawMonster(screen, 'mossling', { time });
    assert.notEqual(m.a, wide, 'it was stretched');
    for (const picture of count.pictures) seen[who].add(picture);
  }
  assert.ok(seen.hero.size <= 3 && seen.monster.size <= 2, `${seen.hero.size} pictures of the hero, ${seen.monster.size} of the monster`);
});

test('monsters that fly keep still for less motion', () => {
  for (const kind of ['cinderBat', 'furnaceWing']) for (const calm of [true, false]) {
    const heights = new Set();
    for (let time = 0; time < 3; time += 0.1) {
      const { ctx } = fakeCanvas();
      drawMonster(new Proxy(ctx, { get: (target, name) => (name === 'translate' ? (x, y) => heights.add(y) : target[name]) }), kind, { time, calm });
    }
    assert.equal(heights.size === 1, calm, `${kind} ${calm}`);
  }
});
