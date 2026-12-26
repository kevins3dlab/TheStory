// The heroes drawn by hand: nothing stretches too far, every drawing is shown when it should be, and new gear comes on time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas, made } from './fake-canvas.js';
import { MONSTERS } from '../src/data/monsters.js';
import { kindAt } from '../src/rules/stages.js';
import { BEAST_POSES, beastPoseAt, BEASTS, paintBeast } from '../src/ui/hand/beasts.js';
import { HELPER_POSES, helperPoseAt, paintHelper } from '../src/ui/hand/helpers.js';
import { HELPERS } from '../src/data/helpers.js';
import { lifeOf, MOST } from '../src/ui/hand/life.js';
import { arms, GIVE } from '../src/ui/hand/beast-kit.js';
import { drawForest, drawForestFront } from '../src/ui/hand/forest.js';
import { drawEmber, drawEmberFront } from '../src/ui/hand/ember.js';
import { drawHall, drawHallFront } from '../src/ui/hand/hall.js';
import { drawMeadow, drawMeadowFront } from '../src/ui/hand/meadow.js';
import { LOOKS, lookAt } from '../src/data/looks.js';
import { lengths } from '../src/ui/hand/body.js';
import { MOVES, paintPose, POSES, poseAt, posesOf, SETS, trailAt } from '../src/ui/hand/poses.js';

test('no arm or leg ever stretches, in any drawing of any hero', () => {
  const seen = {};
  for (const [look, heroes] of Object.entries(SETS)) for (const cls of Object.keys(heroes)) for (const pose of posesOf(cls)) {
    lengths.length = 0;
    const { ctx, count } = fakeCanvas();
    paintPose(ctx, cls, look, pose);
    assert.ok(count.drawn > 40, `${cls} ${look} ${pose} is drawn`);
    assert.equal(count.open, 0, `${cls} ${look} ${pose} puts the canvas back`);
    assert.equal(lengths.length, 4, 'two arms and two legs');
    for (const [kind, upper, lower] of lengths) {
      seen[kind] ??= [upper, lower];
      assert.ok(Math.abs(upper - seen[kind][0]) < 0.01 && Math.abs(lower - seen[kind][1]) < 0.01, `${kind} of ${cls} ${look} ${pose}`);
    }
  }
});

test('every look has the same heroes, and every look in the data has drawings', () => {
  for (const { id } of LOOKS) assert.deepEqual(Object.keys(SETS[id]).sort(), Object.keys(SETS.simple).sort());
});

test('a hit is shown right away: drawn back for a moment, then the strike', () => {
  assert.equal(poseAt({ swing: 1 }), 'ready');
  assert.equal(poseAt({ swing: 0.85 }), 'strike');
  assert.equal(poseAt({ swing: 0.5 }), 'hold');
  assert.equal(poseAt({ cast: 0.6 }), 'cast');
  assert.equal(poseAt({ cast: 0.6, swing: 0.85 }), 'strike', 'an attack ends the skill pose');
  assert.equal(new Set([0, 0.13, 0.26, 0.38].map((time) => poseAt({ time, walking: true }))).size, 4, 'four steps');
  for (let t = 0; t < 8; t += 0.05) assert.ok(POSES.includes(poseAt({ time: t })));
  assert.ok(trailAt('rogue', 0.85) > 0);
  assert.equal(trailAt('mage', 0.85), 0, 'no trail without a blade');
});

test('the monk has moves: a combo of three, and every skill moves the whole body', () => {
  const blow = (hits) => poseAt({ cls: 'monk', swing: 0.8, hits });
  assert.deepEqual([0, 1, 2, 3].map(blow), ['strike', 'cross', 'kick', 'strike']);
  for (const skill of Object.keys(MOVES.monk)) for (const cast of [1, 0.7, 0.4, 0.15]) assert.ok(posesOf('monk').includes(poseAt({ cls: 'monk', skill, cast, hits: 0 })) || skill === 'combo');
  assert.equal(poseAt({ cls: 'monk', skill: 'lowSweep', cast: 0.7 }), 'sweep');
  assert.equal(poseAt({ cls: 'mage', skill: 'lowSweep', cast: 0.7 }), 'cast', 'only for who has them');
});

test('the Lantern gear comes with the last stage of the first area', () => {
  assert.equal(lookAt(0).id, 'simple');
  assert.equal(lookAt(9).id, 'simple');
  assert.equal(lookAt(10).id, 'lantern');
  assert.equal(lookAt(30).id, 'lantern');
});

test('the monsters and bosses of all three areas and of the raid are drawn by hand, in every pose', () => {
  for (const kind of Object.keys(BEASTS)) {
    assert.ok(MONSTERS[kind], `${kind} is a monster of the game`);
    for (const pose of Object.keys(BEAST_POSES)) for (const state of BEASTS[kind].states ?? ['']) {
      const { ctx, count } = fakeCanvas();
      paintBeast(ctx, kind, pose, state);
      assert.ok(count.drawn > 20, `${kind} ${pose} is drawn`);
      assert.equal(count.open, 0, `${kind} ${pose} puts the canvas back`);
    }
  }
  for (let stage = 1; stage <= 30; stage++) for (const job of ['small', 'thick', 'fast', 'armored', 'boss']) assert.ok(BEASTS[kindAt(job, stage)], `${job} of stage ${stage}`);
  for (let time = 0; time < 2; time += 0.07) for (const swing of [0, 0.3, 0.6, 0.95]) assert.ok(BEAST_POSES[beastPoseAt({ time, swing })]);
  assert.equal(beastPoseAt({ swing: 0.7 }), 'strike');
  assert.equal(beastPoseAt({ swing: 0.7, dazed: true }), 'dazed');
});

test('the arms of monsters and bosses stretch only a little, and no hand comes off', () => {
  let many = 0;
  for (const kind of Object.keys(BEASTS)) {
    const bones = Object.keys(BEAST_POSES).map((pose) => {
      arms.length = 0;
      paintBeast(fakeCanvas().ctx, kind, pose);
      for (const [away, rest] of arms) assert.ok(away <= rest * GIVE, `${kind} ${pose}: the hand is ${away} away, the arm is ${rest} long`);
      many += arms.length;
      return arms.map(([, rest]) => rest);
    });
    for (const same of bones) assert.deepEqual(same, bones[0], kind);
  }
  assert.ok(many > 60);
});

test('bodies stretch a little and never too much, and rest for less motion', () => {
  let moved = 0;
  for (let time = 0; time < 3; time += 0.11) for (let swing = 0; swing <= 1; swing += 0.04) for (const flash of [0, 0.5, 1]) for (const walking of [true, false]) {
    const life = lifeOf({ time, swing, flash, walking });
    for (const v of Object.values(life)) { assert.ok(Math.abs(v) <= MOST); moved = Math.max(moved, Math.abs(v)); }
    assert.deepEqual(lifeOf({ time, swing, flash, walking, calm: true }), { tall: 0, wide: 0, lean: 0 });
  }
  assert.ok(moved > 0.1);
});

test('everybody who fights along is drawn by hand, in every pose', () => {
  for (const kind of Object.keys(HELPERS)) for (const pose of Object.keys(HELPER_POSES)) {
    const { ctx, count } = fakeCanvas();
    paintHelper(ctx, kind, pose);
    assert.ok(count.drawn > 20, `${kind} ${pose} is drawn`);
    assert.equal(count.open, 0, `${kind} ${pose} puts the canvas back`);
  }
  for (let time = 0; time < 2; time += 0.07) for (const swing of [0, 0.3, 0.6, 0.95]) for (const walking of [true, false]) assert.ok(HELPER_POSES[helperPoseAt({ time, swing, walking })]);
  assert.equal(helperPoseAt({ swing: 0.7 }), 'strike');
});

for (const [name, back, front] of [['forest', drawForest, drawForestFront], ['meadow', drawMeadow, drawMeadowFront], ['ember wood', drawEmber, drawEmberFront], ['sunken hall', drawHall, drawHallFront]]) test(`the ${name} goes on for ever and is painted only once`, () => {
  const { ctx, count } = fakeCanvas();
  back(ctx, 760, 300, 246, 0, 0);
  const painted = made.length;
  for (const camera of [1, 959, 960, 5000, 123456]) { back(ctx, 760, 300, 246, camera, camera / 30); front(ctx, 760, 300, camera, camera / 30); }
  assert.equal(made.length, painted + 1, 'only the layer in front was new');
  assert.equal(count.open, 0);
});
