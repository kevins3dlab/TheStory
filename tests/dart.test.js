// Close-up heroes behind the first one reach further in the rules. On the screen they have to jump to whom they hit, or their cuts would go into the air.
// This goes through all classes and skills, so a new hero is checked without a new test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASSES } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { newGame, step, takeEvents } from '../src/rules/combat.js';
import { freshHero, freshProgress } from '../src/rules/team.js';
import { createFightView } from '../src/ui/fight.js';
import { fakeCanvas } from './fake-canvas.js';

const CLOSE = Object.keys(CLASSES).filter((cls) => !CLASSES[cls].shot);

function scene(cls, calm = false) {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
  globalThis.matchMedia = window.matchMedia;
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx } = fakeCanvas();
  let drawn = [];
  const before = ctx.translate;
  ctx.translate = (x, y) => { drawn.push(x); before.call(ctx, x, y); };
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 760 }, getContext: () => ctx }));
  const progress = freshProgress();
  progress.lineup = [...Object.keys(CLASSES).filter((one) => one !== cls).slice(0, 3), cls];
  for (const one of progress.lineup) progress.heroes[one] ??= freshHero(one);
  const game = newGame(progress);
  step(game, 1 / 60);
  takeEvents(game);
  const hero = game.heroes.find((h) => h.cls === cls);
  game.monsters = [];
  // Is the hero drawn there, in the middle of what this event starts?
  return { game, hero, seen: (events, x, dt = 0.12) => { drawn = []; view.draw(game, events, dt); return drawn.some((one) => Math.abs(one - x) < 1); } };
}
const beside = (hero, toX) => toX - Math.sign(toX - hero.x) * (CLASSES[hero.cls].range - 24);

test('every close-up hero jumps to whom they hit, on both sides, also when nobody is left', () => {
  assert.ok(CLOSE.length >= 4);
  for (const cls of CLOSE) for (const away of [110, 150, -120]) {
    const { hero, seen } = scene(cls);
    const toX = hero.x + away;
    assert.ok(seen([{ type: 'attack', hero: cls, toX }], beside(hero, toX)), `${cls} ${away}`);
    assert.ok(seen([], hero.x, 1), `${cls} is back`);
  }
});

test('who is near enough, shoots, or wants less motion stays in place', () => {
  for (const cls of Object.keys(CLASSES)) {
    const near = scene(cls);
    assert.ok(near.seen([{ type: 'attack', hero: cls, toX: near.hero.x + 50 }], near.hero.x), cls);
    const { hero, seen } = scene(cls, true);
    const toX = hero.x + 140;
    assert.ok(!seen([{ type: 'attack', hero: cls, toX }], beside(hero, toX)), cls);
  }
  for (const cls of Object.keys(CLASSES).filter((one) => CLASSES[one].shot)) {
    const { hero, seen } = scene(cls);
    assert.ok(seen([{ type: 'attack', hero: cls, toX: hero.x + 140 }], hero.x), cls);
  }
});

test('every skill and strong hit that strikes close up jumps too', () => {
  for (const cls of CLOSE) {
    const hits = [CLASSES[cls].strong.id, ...Object.keys(SKILLS).filter((id) => SKILLS[id].cls === cls && ['strike', 'area'].includes(SKILLS[id].kind) && !SKILLS[id].flies && !SKILLS[id].trades && !SKILLS[id].leaps)];
    for (const skill of hits) {
      const { hero, seen } = scene(cls);
      const toX = hero.x + 140;
      assert.ok(seen([{ type: 'skill', hero: cls, skill, x: hero.x, toX, targets: [] }], beside(hero, toX)), skill);
    }
  }
  const { hero, seen } = scene('fighter'); // the shield flies, the fighter does not
  assert.ok(seen([{ type: 'skill', hero: 'fighter', skill: 'shieldThrow', x: hero.x, toX: hero.x + 140, targets: [] }], hero.x));
});

test('the storm turns where it hits, and ends at home', () => {
  const { hero, seen } = scene('berserker');
  hero.storm = { skill: 'redStorm', x: hero.x + 140, left: 2, next: 0.5, turns: 3 };
  assert.ok(seen([], beside(hero, hero.storm.x), 1));
  hero.storm = null;
  assert.ok(seen([], hero.x, 1));
});
