// The light of a weapon with lit lanterns: soft from 5, bright and with stars at 10, on the weapon, never over the face, and cheap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas, made } from './fake-canvas.js';
import { CAMPS } from '../src/data/siege.js';
import { deploy, newSiege } from '../src/rules/siege.js';
import { createFightView } from '../src/ui/fight.js';
import { litOf, paintGlow, spotsOf, starsOf } from '../src/ui/hand/kindled.js';
import { posesOf, SETS } from '../src/ui/hand/poses.js';
import { createSiegeView } from '../src/ui/siege-view.js';
import { drawHero } from '../src/ui/sprites.js';

const everyPose = Object.entries(SETS).flatMap(([look, heroes]) => Object.keys(heroes).flatMap((cls) => posesOf(cls).map((pose) => [cls, look, pose])));
// The pictures one frame of a hero is made of, as numbers.
function pictures(cls, how) {
  const { ctx, count } = fakeCanvas();
  drawHero(ctx, cls, { look: 'lantern', time: 1, ...how });
  assert.equal(count.open, 0);
  return count.pictures.map((one) => made.indexOf(one));
}

test('an item without lanterns, or no weapon at all, counts as 0', () => {
  assert.deepEqual([{ gear: { weapon: { lit: 7 } } }, { gear: { weapon: {} } }, { gear: { weapon: null } }, {}, undefined].map(litOf), [7, 0, 0, 0, 0]);
});

test('nothing below 5, one picture more from 5, and stars at 10', () => {
  for (const cls of Object.keys(SETS.lantern)) for (const swing of [0, 0.95, 0.7]) {
    const plain = pictures(cls, { swing });
    for (const lit of [0, 1, 4]) assert.deepEqual(pictures(cls, { swing, lit }), plain, `${cls} ${lit}`);
    for (const lit of [5, 9]) assert.equal(pictures(cls, { swing, lit }).length, plain.length + 1, `${cls} ${lit}`);
    const more = pictures(cls, { swing, lit: 10 }).length - plain.length;
    assert.ok(more >= 1 && more <= 20, `${cls} draws ${more} more`);
  }
});

test('stars never stand on the face', () => {
  for (const [cls, look, pose] of everyPose) for (let time = 0; time < 20; time += 0.7) {
    const { face } = spotsOf(cls, look, pose);
    for (const [x, y, size] of starsOf(cls, look, pose, time)) assert.ok(Math.hypot(x - face[0], y - face[1]) > 21 && size >= 0 && size < 1.3, `${cls} ${look} ${pose}`);
  }
});

test('the light is rubbed out over the face, after everything else', () => {
  for (const [cls, look, pose] of everyPose) {
    const { ctx, count } = fakeCanvas();
    for (const kind of ['soft', 'bright']) {
    let last = null;
    count.drawn = 0;
    paintGlow(new Proxy(ctx, {
      get(target, name) { if (name === 'arc') last = [target.globalCompositeOperation, count.drawn]; return target[name]; },
      set(target, name, value) { target[name] = value; return true; },
    }), cls, look, pose, kind);
    assert.equal(count.open, 0);
    assert.equal(last[1], count.drawn - 1, `${cls} ${look} ${pose}: the face comes last`);
    }
  }
});

test('every pose has spots on the weapon, only an empty hand has none', () => {
  const empty = new Set();
  for (const [cls, look, pose] of everyPose) {
    const { spots, face } = spotsOf(cls, look, pose);
    assert.ok([...spots.flat(), ...face].every(Number.isFinite));
    if (!spots.length) empty.add(`${cls} ${pose}`);
    for (const [x, y] of spots) assert.ok(Math.abs(x) < 110 && y > -150 && y < 45, `${cls} ${look} ${pose}: ${x} ${y}`);
  }
  assert.ok(empty.size <= 3, `empty hands: ${[...empty]}`);
  assert.notDeepEqual(spotsOf('fighter', 'lantern', 'ready').spots, spotsOf('fighter', 'lantern', 'strike').spots, 'it follows the swing');
});

test('with less motion the stars stand still', () => {
  const at = (time, calm) => JSON.stringify(starsOf('fighter', 'lantern', 'idle', time, calm));
  assert.equal(at(1, true), at(2.34, true));
  assert.notEqual(at(1, false), at(2.34, false));
});

test('the fight and the raid both show the lanterns of the weapon a hero wears', () => {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: true }) };
  globalThis.ResizeObserver = class { observe() {} };
  const wears = (lit) => ({ weapon: { id: 1, type: 'sword', tier: 1, rank: 'rare', lit } });
  const { ctx, count } = fakeCanvas();
  const canvas = Object.assign(new EventTarget(), { style: {}, width: 0, height: 0, clientWidth: 390, clientHeight: 400, parentElement: { clientWidth: 760 }, getContext: () => ctx });
  const fight = (lit) => {
    const view = createFightView(canvas), hero = { cls: 'fighter', x: 200, dir: 1, level: 1, hp: 50, moving: false, gear: wears(lit) };
    count.pictures.length = 0;
    view.draw({ camera: 0, stage: 1, wipeIn: 0, shots: [], monsters: [], heroes: [hero], chest: { here: null } }, [], 0);
    return count.pictures.length;
  };
  const raid = (lit) => {
    const view = createSiegeView(canvas), siege = newSiege({ camp: CAMPS[0], heroes: [{ cls: 'fighter', level: 11, gear: wears(lit), skills: [] }], army: { militia: 6, level: 1, yard: 1 }, seed: 1 });
    deploy(siege, 'heroes', 3, 12);
    view.draw(siege, [], 0.1, { cleared: 12 }); // the first time also paints the land
    count.pictures.length = 0;
    view.draw(siege, [], 0, { cleared: 12 });
    return count.pictures.length;
  };
  for (const [where, shown] of [['fight', fight], ['raid', raid]]) {
    shown(0);
    const plain = shown(0);
    assert.equal(shown(4), plain, where);
    assert.equal(shown(5), plain + 1, where);
    assert.ok(shown(10) > plain + 1, where);
  }
});
