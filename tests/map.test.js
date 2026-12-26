// Stage names, open stages, entering, clear times and the count of wipes. The Map page itself is in map-page.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, STAGES_PER_AREA } from '../src/data/areas.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { WIPE_PAUSE, changeLineup, enterStage, maxHp, newGame, progressOf, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { MAX_TIME, areaName, areaOf, isOpen, placeOf, stageAt, stageName, timeText } from '../src/rules/stages.js';
import { freshProgress } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { plain } from './plain.js';
import { simulate } from './simulate.js';

const DT = 0.05;
const at = (stage, more = {}) => newGame(sanitise({ ...freshProgress(), stage, ...more }));
const run = (game, seconds) => { for (let t = 0; t < seconds; t += DT) step(game, DT); };
const reload = (game) => newGame(sanitise(JSON.parse(JSON.stringify(progressOf(game)))));
// Beats every monster the moment it comes, until the fight number changes or the stage is cleared.
function winFights(game, count) {
  for (let won = 0; won < count; won++) {
    const { fight } = game;
    for (let i = 0; i < 2000 && game.fight === fight; i++) {
      for (const m of game.monsters) m.hp = 0;
      step(game, DT);
    }
  }
}
function clear(game) {
  winFights(game, 10 - game.fight);
  return takeEvents(game).findLast((e) => e.type === 'stageclear');
}
function wipe(game) {
  if (!game.monsters.length) spawnFight(game);
  const [one] = game.monsters;
  for (const h of game.heroes) h.castIn = 9; // nobody dazes them first
  const luck = game.random;
  game.random = () => 0.99; // and nobody dodges
  game.monsters = game.heroes.map((h) => ({ ...one, hp: 1e9, x: h.x, atk: 1e9, attackIn: 0, stunFor: 0 }));
  step(game, DT);
  game.random = luck;
  assert.ok(game.wipeIn > 0);
  return takeEvents(game).findLast((e) => e.type === 'wipe');
}

test('stages are numbers inside and names outside', () => {
  assert.equal(AREAS.length * STAGES_PER_AREA, MAX_STAGE);
  assert.deepEqual([1, 10, 11, 20, 21, 30].map(stageName), ['1-1', '1-10', '2-1', '2-10', '3-1', '3-10']);
  assert.deepEqual([10, 11, 30].map(areaName), ['Lantern Road', 'Sunken Meadow', 'Ember Wood']);
  for (let stage = 1; stage <= MAX_STAGE; stage++) assert.equal(stageAt(areaOf(stage), placeOf(stage)), stage);
  assert.deepEqual([92.44, 59.96, 5, 600].map(timeText), ['1:32.4', '1:00.0', '0:05.0', '10:00.0']);
});

test('only cleared stages and the next one can be entered', () => {
  const game = at(12);
  run(game, 5);
  const before = structuredClone(progressOf(game));
  for (const bad of [13, 14, 31, 0, -1, 1.5, NaN, '3', null, undefined]) assert.equal(enterStage(game, bad), false, String(bad));
  assert.deepEqual(progressOf(game), before);
  assert.ok(game.monsters.length, 'the fight went on');
  for (const stage of [1, 11, 12]) assert.equal(enterStage(game, stage), true);
  assert.deepEqual([isOpen(30, 30), isOpen(30, 31), isOpen(0, 1), isOpen(0, 2)], [true, false, true, false]);
});

test('entering starts at fight 1 with a full, standing squad, also during the pause after a wipe', () => {
  for (const wiped of [false, true]) {
    const game = at(5, { fight: 6, repeat: true });
    run(game, 4);
    if (wiped) wipe(game); else Object.assign(game.heroes[0], { hp: 0, fallen: true, reviveIn: 5 });
    takeEvents(game);
    assert.equal(enterStage(game, 3), true);
    assert.deepEqual(takeEvents(game), [{ type: 'restart' }, { type: 'enter', stage: 3 }]);
    assert.deepEqual([game.stage, game.fight, game.clock, game.began, game.wipes, game.wipeIn, game.monsters.length, game.repeat, game.cleared], [3, 0, 0, 0, 0, 0, 0, true, 4]);
    assert.ok(game.heroes.every((h) => !h.fallen && h.hp === maxHp(h)));
    run(game, WIPE_PAUSE + 1);
    assert.deepEqual([game.stage, takeEvents(game).some((e) => e.type === 'restart')], [3, false], 'the old wipe does nothing more');
  }
});

test('after a replay the squad goes on, or stays with Repeat, and cleared never goes down', () => {
  for (const [repeat, next] of [[false, 4], [true, 3]]) {
    const game = at(8, { repeat });
    enterStage(game, 3);
    clear(game);
    assert.deepEqual([game.stage, game.cleared, game.repeat], [next, 7, repeat]);
  }
  const game = at(8, { repeat: true });
  clear(game);
  assert.deepEqual([game.stage, game.cleared, enterStage(game, 9)], [8, 8, true]);
  const last = at(30);
  clear(last);
  assert.deepEqual([last.stage, last.cleared], [30, 30]);
});

test('the best time is kept, and only a faster one replaces it', () => {
  const game = at(1, { repeat: true });
  const first = clear(game);
  assert.ok(first.newBest && first.time > 5);
  assert.deepEqual(game.best, { 1: first.time });
  run(game, 0.5);
  game.clock += 100;
  const slow = clear(game);
  assert.deepEqual([slow.newBest, slow.time > 100, game.best[1]], [false, true, first.time]);
  game.best[1] = 5000;
  assert.equal(clear(game).newBest, true);
  assert.ok(game.best[1] < 5000);
});

test('a wipe, a new line-up and entering start the time again', () => {
  const ways = {
    wipe(game) { wipe(game); run(game, WIPE_PAUSE); },
    lineup(game) { changeLineup(game, ['archer', 'mage', 'fighter', 'rogue']); },
    enter(game) { enterStage(game, 2); },
  };
  for (const [name, start] of Object.entries(ways)) {
    const game = at(2);
    game.clock = 500;
    winFights(game, 3);
    assert.ok(game.began > 500);
    start(game);
    assert.deepEqual([game.fight, game.began, game.clock < 0.2], [0, 0, true], name);
    assert.ok(clear(game).time < 100, name);
  }
});

test('reloading in the middle of a stage goes on from where the fight began', () => {
  const game = at(2);
  winFights(game, 4);
  const { began } = game;
  assert.ok(began > 2);
  const saved = progressOf(game);
  run(game, 1);
  assert.deepEqual(progressOf(game), saved, 'the running clock is not in the save');
  const later = reload(game);
  assert.deepEqual([later.fight, later.clock, later.began], [4, began, began]);
  assert.ok(clear(later).time > began);
  const early = at(2);
  run(early, 1);
  assert.equal(reload(early).clock, 0);
});

test('what was cleared and the best times are still there after a reload in the middle of a replay', () => {
  const best = { 1: 40.5, 3: 61, 12: 200.1 };
  const game = at(13, { best });
  assert.equal(enterStage(game, 3), true);
  winFights(game, 2);
  const again = reload(game);
  assert.deepEqual([again.stage, again.fight, again.cleared, again.best], [3, 2, 12, best]);
  assert.equal(enterStage(again, 13), true);
});

test('when the time is not known, that try gives none, and the next one does', () => {
  const old = at(4, { fight: 5, began: undefined, repeat: true });
  assert.equal(old.began, null);
  winFights(old, 1);
  assert.equal(reload(old).began, null, 'and it stays unknown after another reload');
  const { time, newBest } = clear(old);
  assert.deepEqual([time, newBest, old.best, old.cleared], [null, false, {}, 4]);
  assert.ok(clear(old).time > 0);

  // Closing the page during the pause after a wipe: the lost try must not count as a fast one.
  const wiped = at(4);
  winFights(wiped, 5);
  wipe(wiped);
  assert.equal(clear(reload(wiped)).time, null);
});

test('wipes in a row are counted per stage, and not saved', () => {
  const game = at(3, { repeat: true });
  const again = () => { const e = wipe(game); run(game, WIPE_PAUSE + DT); return e.wipes; };
  assert.deepEqual([again(), again(), again(), again()], [1, 2, 3, 4]);
  assert.ok(!('wipes' in progressOf(game)));
  enterStage(game, 3);
  assert.equal(again(), 1);
  clear(game);
  assert.deepEqual([again(), game.stage], [1, 3], 'the squad is never moved');
});

test('odd map values in a save are cleaned, and cleaning twice changes nothing', () => {
  const clean = (more) => sanitise({ ...freshProgress(), stage: 6, ...more });
  for (const [cleared, expected] of [[9, 9], [2, 5], [-1, 5], [999, 30], ['9', 5], [NaN, 5], [Infinity, 5], [null, 5], [undefined, 5], [7.9, 7]]) assert.equal(clean({ cleared }).cleared, expected, String(cleared));
  const best = JSON.parse(`{"1":60.5,"2":0,"3":-5,"4":"60","5":${MAX_TIME + 1},"6":50,"7":50,"0":50,"1.5":50,"x":50,"__proto__":50}`);
  assert.deepEqual(clean({ best }).best, { 1: 60.5 });
  assert.deepEqual(clean({ best: { 1: Infinity, 2: NaN, 3: null, 4: [5], 5: MAX_TIME } }).best, { 5: MAX_TIME });
  for (const odd of [null, 'x', 5, [9, 9, 9], undefined]) assert.deepEqual(clean({ best: odd }).best, {});
  for (const began of [undefined, null, 0, -3, '5', NaN, Infinity, MAX_TIME + 1]) assert.equal(clean({ fight: 3, began }).began, null, String(began));
  assert.deepEqual([clean({ fight: 3, began: 40.2 }).began, clean({ fight: 0, began: 40 }).began], [40.2, 0]);
  const once = clean({ best, fight: 3, cleared: 8 });
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(once))), once);
});

test('version 1 to 3 saves: every stage before the current one is cleared, without a time', () => {
  for (const [stage, fight, repeat, began] of [[1, 0, false, 0], [11, 4, true, null], [30, 0, false, 0], [30, 9, true, null]]) {
    const { auto, ...v3 } = { ...freshProgress(), stage, fight, repeat, gold: 77, bag: [{ id: 4, type: 'hat', tier: 2, rank: 'epic' }], nextItem: 5 };
    v3.heroes = Object.fromEntries(Object.entries(v3.heroes).map(([cls, { manual, ...rest }]) => [cls, rest]));
    const { cleared, best, began: gone, ...v2 } = v3;
    const now = sanitise(v2);
    const heroes = Object.fromEntries(Object.entries(v2.heroes).map(([cls, hero]) => [cls, { ...hero, manual: [] }]));
    assert.deepEqual(plain(now), { ...v2, heroes, auto: true, cleared: stage - 1, best: {}, began });
    assert.deepEqual(sanitise({ ...v3, cleared: 30, best: { 2: 50 } }), { ...now, cleared: 30, best: { 2: 50 } });
    const { bag, nextItem, ...v1 } = v2;
    v1.heroes = Object.fromEntries(Object.entries(v2.heroes).map(([cls, { gear, ...rest }]) => [cls, rest]));
    assert.deepEqual(sanitise(v1), { ...now, bag: [], nextItem: 1 });
  }
});

test('the simulated player who goes back really does, and ends up further on again', () => {
  const { rows, game } = simulate({ minutes: 60, gear: true, seed: 1, back: 2 });
  assert.deepEqual(rows.map((r) => r.stage), rows.map((_, i) => i + 1), 'one row for each first clear');
  assert.equal(game.cleared, rows.length);
  assert.ok(rows.some((r) => r.wipes >= 3) && rows.length >= 7);
});
