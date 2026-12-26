// How the Chanter looks: the moves, the effects, the signs of the chants and the wings. The rules have their own tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fakeCanvas } from './fake-canvas.js';
import { SKILL_VISUALS } from '../src/data/skill-visuals.js';
import { drawPart, SHAPES } from '../src/ui/effects.js';
import { CAMPS } from '../src/data/siege.js';
import { deploy, newSiege } from '../src/rules/siege.js';
import { createFightView } from '../src/ui/fight.js';
import { GEAR_ICONS, paintGear } from '../src/ui/hand/gear.js';
import { paintUltIcon } from '../src/ui/hand/icons.js';
import { MOVES, poseAt, posesOf } from '../src/ui/hand/poses.js';
import { paintBell, paintChant, paintEcho, paintEncore, paintRung, paintTune, paintVerse, paintVoice, TUNES } from '../src/ui/hand/skills-chanter.js';
import { ULTS } from '../src/ui/hand/ultimates.js';
import { ICONS } from '../src/ui/skill-icons.js';
import { createSiegeView } from '../src/ui/siege-view.js';
import { drawShot } from '../src/ui/sprites.js';

const SKILLS = ['fanSnap', 'fanWave', 'changeOfTune', 'encore', 'flyingFans', 'bellOfEchoes', 'secondVoice', 'danceOfSilk'];
function draws(what, most, draw) {
  const { ctx, count } = fakeCanvas();
  draw(ctx);
  assert.equal(count.open, 0, `${what} puts the canvas back`);
  assert.ok(count.drawn <= most, `${what} draws ${count.drawn} pieces`);
  return count.drawn;
}

test('every skill of the Chanter has moves, an effect and an icon, and the fans take turns', () => {
  for (const id of SKILLS) {
    assert.ok(ICONS[SKILL_VISUALS[id].shape], id);
    for (const cast of [1, 0.7, 0.4, 0.15]) assert.ok(MOVES.chanter[id].includes(poseAt({ cls: 'chanter', skill: id, cast })), id);
    for (const pose of MOVES.chanter[id]) assert.ok(posesOf('chanter').includes(pose), pose);
  }
  assert.notEqual(poseAt({ cls: 'chanter', swing: 0.8, hits: 1 }), poseAt({ cls: 'chanter', swing: 0.8, hits: 2 }));
});

test('the effects take the colour of the chant, and work without one', () => {
  for (const id of SKILLS) for (const tune of [undefined, ...Object.keys(TUNES)]) for (const part of Object.keys(SHAPES[id])) for (let t = 0; t <= 1; t += 0.1) draws(`${id} ${part} ${tune}`, 60, (ctx) => drawPart(ctx, id, part, { t, tune, far: 150, radius: 90, time: t }));
});

test('signs, beats, bell, echo and wings draw from start to end with few pieces', () => {
  for (let t = 0; t <= 1; t += 0.1) {
    for (const id of Object.keys(TUNES)) {
      assert.ok(draws(`feet ${id}`, 25, (ctx) => paintTune(ctx, id, t * 5, t > 0.5)) > 0);
      for (let beats = 0; beats <= 8; beats++) draws(`sign ${id}`, 40, (ctx) => paintChant(ctx, { id, old: beats % 2 ? { id: 'wind', left: t } : null, beats, full: t > 0.5 ? 3 : 0 }, t * 5));
    }
    draws('wings', 60, (ctx) => paintVerse(ctx, t * 5, t)); draws('bell', 30, (ctx) => paintBell(ctx, t * 5, t, 1 - t));
    draws('rung', 60, (ctx) => paintRung(ctx, t, 100, 90)); draws('echo', 30, (ctx) => paintEcho(ctx, t)); draws('voice', 10, (ctx) => paintVoice(ctx, t * 5, 6 * (1 - t))); draws('encore', 30, (ctx) => paintEncore(ctx, t));
  }
  draws('shot', 20, (ctx) => drawShot(ctx, { kind: 'fan' }, 1)); draws('fans in the bag', 200, (ctx) => paintGear(ctx, 'fans')); assert.ok(GEAR_ICONS.fans);
  assert.ok(draws('the icon of the verse', 200, (ctx) => paintUltIcon(ctx, 'lastVerse')) > 0);
});

test('The Last Verse draws, also as long as the whole verse, and ends where it began', () => {
  for (const all of [1.6, 8]) for (let at = 0; at <= all; at += 0.05) {
    const run = { id: 'lastVerse', at, all, n: 0, x: 250, toX: 400, next: 400, middle: 400, left: 0, wide: 460 };
    draws(`verse ${at}`, 170, (ctx) => { for (const part of ['sky', 'over']) ULTS.lastVerse[part](ctx, run, { x: 250 }); });
    const { x, y } = ULTS.lastVerse.place(run, 250);
    assert.ok(x === 250 && y <= 0 && y > -45);
  }
});

// A squad with whoever stands at the place of the Chanter, so it also runs before the rules know the class.
test('the fight shows chant, beats, bell, echo and wings, and takes it when anything of it is missing', () => {
  for (const calm of [false, true]) {
    globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
    globalThis.ResizeObserver = class { observe() {} };
    const { ctx, count } = fakeCanvas();
    const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
    const hero = (cls, x) => ({ cls, x, dir: 1, level: 20, hp: 90, moving: false });
    const monster = { id: 4, kind: 'mossling', x: 330, hp: 5, maxHp: 9, dir: -1 };
    const game = { camera: 0, stage: 1, cleared: 12, wipeIn: 0, shots: [], monsters: [monster], heroes: [hero('fighter', 250), hero('mage', 180)], chest: { here: null } };
    const events = [{ type: 'chant', id: 'ember' }, { type: 'chant' }, { type: 'beat', beats: 3 }, { type: 'rhythm' }, { type: 'encore', from: 'chanter', to: 'mage', skill: 'emberToss' }, { type: 'encore' }, { type: 'bell', x: 330, target: 4 }, { type: 'bell', target: 99 }, { type: 'echo', target: 4, damage: 12 }, { type: 'damage', monster: 4, amount: 12, x: 330, echo: true }, { type: 'damage', monster: 4, amount: 7, x: 330, bell: true }, { type: 'impact', skill: 'danceOfSilk', x: 330, radius: 90, monster: 4 }, { type: 'impact', skill: 'danceOfSilk', x: 330, radius: 90, monster: 4 }, { type: 'echo', target: 99, damage: 12 }];
    const states = [{}, { chant: null, verse: 0 }, { chant: { id: 'wind' } }, { chant: { id: 'stone', old: { id: 'ember', left: 2 }, beats: 5, full: 0 }, fields: [{ kind: 'bell', target: 4, x: 330, left: 3, all: 6 }] }, { chant: { id: 'ember', old: null, beats: 8, full: 4 }, verse: 6, traps: [{ kind: 'bell', target: 99, x: 200, left: 3 }] }];
    for (const state of states) for (let i = 0; i < 6; i++) view.draw({ ...game, ...state }, i ? [] : events, 0.1);
    assert.equal(count.open, 0);
  }
});

// The same for a raid. Whoever stands for the Chanter is only drawn as one, so this also runs before the rules know the class.
test('a raid shows chant, wings, bell, echo and encore, and takes it when they are missing', () => {
  const { ctx, count } = fakeCanvas();
  const canvas = () => Object.assign(new EventTarget(), { width: 0, height: 0, style: {}, clientWidth: 390, clientHeight: 400, getContext: () => ctx });
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
  globalThis.document = { createElement: canvas };
  const view = createSiegeView(canvas());
  const siege = newSiege({ camp: CAMPS[0], heroes: ['fighter', 'mage'].map((cls) => ({ cls, level: 11, gear: {}, skills: [] })), army: { militia: 6, level: 1, yard: 1 }, seed: 1 });
  deploy(siege, 'heroes', 3, 12);
  siege.units.find(({ cls }) => cls === 'mage').cls = 'chanter';
  const { x, y, id: target } = siege.buildings[0];
  const events = [{ type: 'chant', id: 'wind', x, y }, { type: 'beat', beats: 2, x, y }, { type: 'rhythm', x, y }, { type: 'encore', from: 'chanter', to: 'fighter', skill: 'wideSweep', x, y, toX: 4, toY: 12 }, { type: 'bell', target, x, y, radius: 2 }, { type: 'echo', target, damage: 9, x, y }];
  for (const state of [{}, { chant: null, verse: 0, bell: null }, { chant: { id: 'ember', old: null, beats: 8, full: 3 }, verse: 6, bell: { to: target, x, y, radius: 2, left: 5, all: 6 } }]) for (let i = 0; i < 6; i++) view.draw(Object.assign(siege, state), i ? [] : events, 0.1, { cleared: 12 });
  assert.equal(count.open, 0);
});

test('the drawings load in whatever order a page asks for them', () => {
  for (const file of ['skill-icons', 'sprites', 'effects', 'fight', 'siege-view', 'hand/gear', 'hand/icons', 'hand/skills-chanter', 'hand/ultimates']) {
    const { status, stderr } = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(new URL(`../src/ui/${file}.js`, import.meta.url).href)})`], { encoding: 'utf8' });
    assert.equal(status, 0, `${file}: ${stderr}`);
  }
});
