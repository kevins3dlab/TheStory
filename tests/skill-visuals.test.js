import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { SKILL_VISUALS } from '../src/data/skill-visuals.js';
import { SHAPES, drawPart } from '../src/ui/effects.js';
import { ICONS } from '../src/ui/skill-icons.js';
import { createFightView } from '../src/ui/fight.js';
import { newGame, step, takeEvents } from '../src/rules/combat.js';
import { fakeCanvas } from './fake-canvas.js';

// The skills, and the strong hit of every class.
const HITS = { ...SKILLS, ...Object.fromEntries(Object.entries(CLASSES).map(([cls, { strong }]) => [strong.id, { cls, kind: 'strike', ...strong }])) };

test('every skill has its own shape, icon and colour', () => {
  assert.deepEqual(Object.keys(SKILL_VISUALS).sort(), Object.keys(HITS).sort());
  const looks = Object.values(SKILL_VISUALS);
  assert.equal(new Set(looks.map((v) => v.shape)).size, looks.length, 'shapes');
  assert.equal(new Set(looks.map((v) => v.color)).size, looks.length, 'colours');
  for (const [id, v] of Object.entries(SKILL_VISUALS)) {
    assert.ok(SHAPES[v.shape] && ICONS[v.shape], id);
    assert.match(`${v.color} ${v.accent}`, /^\d+,\d+,\d+ \d+,\d+,\d+$/, id);
    assert.ok(v.life > 0 && v.life <= 1.5, id);
  }
  const shaking = Object.keys(SKILL_VISUALS).filter((id) => SKILL_VISUALS[id].shake).map((id) => HITS[id].cls);
  assert.equal(new Set(shaking).size, shaking.length, 'only the biggest skill of a class shakes the screen');
});

test('each skill can be seen where it is used or where it lands', () => {
  for (const [id, skill] of Object.entries(HITS)) {
    const parts = SHAPES[SKILL_VISUALS[id].shape];
    const flies = CLASSES[skill.cls].shot && ['strike', 'area'].includes(skill.kind);
    if (flies) assert.ok(parts.shot && parts.hit, `${id} flies and lands`);
    else assert.ok(parts.cast || parts.hit, id);
    if (skill.kind === 'guard') assert.ok(parts.aura, `${id} lasts`);
  }
});

test('every effect draws from start to end, with a limited number of pieces', () => {
  for (const [id, v] of Object.entries(SKILL_VISUALS)) {
    for (const part of ['cast', 'castUnder', 'shot', 'hit', 'hitUnder', 'aura']) {
      if (!SHAPES[v.shape][part]) continue;
      for (const calm of [false, true]) for (const dir of [1, -1]) for (let t = 0; t <= 1; t += 0.05) {
        const { ctx, count } = fakeCanvas();
        drawPart(ctx, id, part, { t, dir, far: 120, radius: HITS[id].radius ?? 0, time: t * 3, n: 7 }, calm);
        assert.equal(count.open, 0, `${id} ${part} puts the canvas back`);
        assert.ok(count.drawn <= 60, `${id} ${part} draws ${count.drawn} pieces`);
      }
    }
  }
});

test('less motion: an effect stands still and only fades', () => {
  const trace = (t, calm) => {
    const seen = [];
    const ctx = new Proxy({}, { get: (o, name) => o[name] ?? ((...args) => { seen.push(name, ...args); return { addColorStop() {} }; }), set: (o, name, value) => { if (name !== 'globalAlpha') o[name] = value; return true; } });
    drawPart(ctx, 'wideSweep', 'cast', { t }, calm);
    return seen;
  };
  assert.deepEqual(trace(0.1, true), trace(0.8, true));
  assert.notDeepEqual(trace(0.1, false), trace(0.8, false));
});

test('Warm Glow shines on the healed friend, in front of the mage or behind', () => {
  for (const dir of [1, -1]) {
    let mirror = 1;
    let beam = null;
    const ctx = new Proxy({}, {
      get: (o, name) => o[name] ?? ((...args) => {
        if (name === 'scale') mirror *= args[0];
        if (name === 'fillRect') beam = mirror * (args[0] + args[2] / 2);
        return { addColorStop() {} };
      }),
      set: (o, name, value) => { o[name] = value; return true; },
    });
    drawPart(ctx, 'warmGlow', 'cast', { t: 0.6, dir, far: 55 });
    assert.equal(beam, 55 * dir);
  }
});

test('a fight shows numbers, but no skill names over the heroes', () => {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx } = fakeCanvas();
  const words = new Set();
  ctx.fillText = (text) => words.add(String(text));
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
  const game = newGame();
  let used = 0;
  for (let i = 0; i < 600; i++) {
    step(game, 1 / 30);
    const events = takeEvents(game);
    used += events.filter((e) => e.type === 'skill').length;
    view.draw(game, events, 1 / 30);
  }
  assert.ok(used > 0 && [...words].some((w) => /^\d+$/.test(w)));
  assert.deepEqual(Object.values(HITS).map((s) => s.name).filter((name) => words.has(name)), []);
});
