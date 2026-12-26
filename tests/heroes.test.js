// Joining, the bench, line-ups, who gets how much EXP, gear for the bench, and saves with more heroes than places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHEST } from '../src/data/chest.js';
import { CLASSES } from '../src/data/classes.js';
import { BAG_SIZE, BENCH_WEAPON, GEAR } from '../src/data/gear.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { changeGear, changeLineup, newGame, progressOf, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { EXTRA, MAIN } from './kit.js';
import { callChest } from '../src/rules/chest.js';
import { OVER, betterFor, isWeaker, noGear, putInBag, rollDrop, rollPrize, takeOff, wear, wearBest } from '../src/rules/gear.js';
import { everyone, shareExp } from '../src/rules/heroes.js';
import { MAX_LEVEL, expNeeded, monsterExp } from '../src/rules/levels.js';
import { equip, freshHero, freshProgress, setManual, unequip, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { plain } from './plain.js';
import { seeded, simulate } from './simulate.js';

const DT = 1 / 30;
const START = ['fighter', 'rogue', 'mage', 'archer'];
const item = (id, type = 'hat', tier = 1) => ({ id, type, tier, rank: 'rare' });
const fullBag = () => Array.from({ length: BAG_SIZE }, (_, i) => item(i + 1));
const find = (game, cls) => everyone(game).find((h) => h.cls === cls);
const classes = (list) => list.map((h) => h.cls);
const joinsAt = (cls) => CLASSES[cls].unlock; // the stage that has to be cleared
const boss = (cls) => ({ stage: joinsAt(cls), cleared: joinsAt(cls) - 1 }); // on that stage, for the first time
const copy = (value) => JSON.parse(JSON.stringify(value));
const reload = (game) => newGame(sanitise(copy(progressOf(game))), seeded(9));
const allExp = (h) => h.exp + Array.from({ length: h.level - 1 }, (_, i) => expNeeded(i + 1)).reduce((a, b) => a + b, 0);
// A save with these levels. Everybody named is in it.
function save(levels, more = {}) {
  const heroes = Object.fromEntries(Object.entries(levels).map(([cls, level]) => {
    const hero = Object.assign(freshHero(cls), { level });
    unlockSkills(hero, 1);
    return [cls, hero];
  }));
  return { ...freshProgress(), heroes, ...more };
}
// The witch waits on the bench. Before the stage of the hunter, so nobody else comes.
const five = (levels = {}, more = {}) => newGame(sanitise(save({ fighter: 15, mage: 15, archer: 15, rogue: 15, witch: 15, ...levels }, { ...boss('hunter'), ...more })), seeded(1));
// Just before the boss of 2-3: the berserker still has to be earned.
const early = (levels = {}, more = {}) => newGame(sanitise(save({ fighter: 14, mage: 12, archer: 13, rogue: 13, witch: 9, hunter: 9, ...levels }, { ...boss('berserker'), ...more })), seeded(1));
// The fight that is going on is won in the next step.
const win = (game) => {
  spawnFight(game);
  game.waves = [];
  game.monsters.length = 1;
  game.monsters[0].hp = 0;
  step(game, DT);
  return takeEvents(game);
};

// ---------- joining ----------

test('a new game: the rogue fights from the first minute, on level 1, without gear, and it is no news', () => {
  const game = newGame();
  assert.deepEqual(takeEvents(game), []);
  assert.deepEqual([classes(game.heroes), classes(game.bench)], [START, []]);
  const rogue = find(game, 'rogue');
  assert.deepEqual([rogue.level, rogue.exp, rogue.equipped, rogue.manual, rogue.gear], [1, 0, ['weakSpot', null, null, null], [], noGear()]);
  assert.deepEqual([game.bag, game.nextItem], [[], 1]);
  const again = reload(game);
  assert.deepEqual([takeEvents(again), progressOf(again)], [[], progressOf(game)]);
  assert.ok(changeLineup(game, ['rogue', 'mage', 'archer', 'fighter']), 'in any place');
  assert.deepEqual(reload(game).heroes.map((h) => h.cls), ['rogue', 'mage', 'archer', 'fighter']);
});

test('a save from before the rogue: comes into the squad on loading, one level under the weakest, without gear, and nothing else changes', () => {
  const old = save({ fighter: 7, mage: 6, archer: 8 }, { stage: 4, cleared: 4, gold: 77, bag: [item(3)], nextItem: 9, lineup: ['mage', 'archer', 'fighter'] });
  const game = newGame(sanitise(copy(old)));
  assert.deepEqual([takeEvents(game), classes(game.heroes)], [[], ['rogue', 'mage', 'archer', 'fighter']]);
  const { heroes: { rogue, ...rest }, ...now } = progressOf(game);
  assert.deepEqual([rogue.level, rogue.exp, rogue.equipped, rogue.gear], [5, 0, ['weakSpot', null, null, null], noGear()]);
  const { heroes, ...same } = sanitise(copy(old));
  assert.deepEqual(now, same);
  assert.deepEqual([now.stage, now.cleared, now.gold, plain(now.bag), now.nextItem], [4, 4, 77, old.bag, 9]);
  for (const cls of ['fighter', 'mage', 'archer']) assert.deepEqual([{ cls, ...rest[cls] }, plain(heroes[cls])], [heroes[cls], old.heroes[cls]]);
  assert.equal(takeEvents(reload(game)).length, 0);
});

test('whoever has the rogue already keeps everything: level, EXP, skills, gear and place', () => {
  for (const lineup of [START, ['fighter', 'mage', 'archer', 'witch']]) {
    const old = save({ fighter: 15, mage: 14, archer: 16, rogue: 13, witch: 13 }, { ...boss('hunter'), lineup, nextItem: 9 });
    Object.assign(old.heroes.rogue, { exp: 5, equipped: [null, 'smokeCloak', 'weakSpot', 'bladeSpin'], manual: ['smokeCloak'], gear: { ...noGear(), weapon: item(5, 'dagger', 3), hat: item(6, 'hat', 3) } });
    const clean = sanitise(copy(old));
    const game = newGame(clean);
    assert.deepEqual([takeEvents(game), progressOf(game).lineup], [[], lineup]);
    const { cls, level, exp, equipped, manual, gear } = find(game, 'rogue');
    assert.deepEqual(plain({ cls, level, exp, equipped, manual, gear }), { cls: 'rogue', ...old.heroes.rogue });
  }
});

test('clearing 1-5 brings the witch, and the rogue who is here already not again', () => {
  const game = newGame(sanitise(save({ fighter: 14, mage: 12, archer: 13, rogue: 9 }, { ...boss('witch'), fight: 9 })), seeded(1));
  const events = win(game);
  assert.deepEqual([game.cleared, events.some((e) => e.type === 'stageclear'), events.filter((e) => e.type === 'join').map((e) => e.hero)], [5, true, ['witch']]);
  assert.deepEqual([classes(game.heroes), classes(game.bench)], [START, ['witch']]);
});

test('whoever has to be earned comes to the bench: one level under the weakest in the squad, in Rare gear of that area, skills equipped', () => {
  const game = early({}, { fight: 9, bag: fullBag(), nextItem: 50 });
  assert.deepEqual([classes(game.bench), takeEvents(game).some((e) => e.type === 'join')], [['witch', 'hunter'], false]);
  const events = win(game);
  assert.deepEqual(events.filter((e) => e.type === 'join'), [{ type: 'join', hero: 'berserker' }]);
  assert.deepEqual([classes(game.heroes), classes(game.bench)], [START, ['witch', 'hunter', 'berserker']], 'the line-up is not touched');
  const one = find(game, 'berserker');
  assert.deepEqual([one.level, one.exp, one.equipped, one.manual], [11, 0, ['wildSwing', 'bloodFeast', null, null], []]);
  assert.deepEqual(Object.values(one.gear).filter(Boolean).map((i) => [i.type, i.tier, i.rank]), [['axe', 4, 'rare'], ['gloves', 4, 'rare'], ['hat', 4, 'rare'], ['shoes', 4, 'rare']]);
  const ids = [...game.bag, ...everyone(game).flatMap((h) => Object.values(h.gear))].filter(Boolean).map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(Math.max(...ids) < game.nextItem);
  assert.equal(game.bag.length, BAG_SIZE + 1, 'no room in the bag is needed, not for the first clear either');
});

test('once and only once: not on 2-2, not on a second clear, not after a reload', () => {
  const before = early({}, { stage: 12, cleared: 11, fight: 9 });
  win(before);
  assert.deepEqual([before.cleared, classes(before.bench)], [12, ['witch', 'hunter']]);
  const game = early({}, { fight: 9, began: 60, repeat: true });
  win(game);
  Object.assign(game, { fight: 9, clock: 60 });
  assert.equal(win(game).some((e) => e.type === 'join'), false);
  const again = reload(game);
  assert.deepEqual([classes(again.bench), takeEvents(again).some((e) => e.type === 'join')], [['witch', 'hunter', 'berserker'], false]);
  assert.deepEqual(progressOf(again), progressOf(game));
});

test('an old save that has cleared 2-3 gets the berserker on loading, once, and nothing else changes', () => {
  const old = save({ fighter: 20, mage: 21, archer: 22, rogue: 18, witch: 18, hunter: 18 }, { stage: 14, cleared: 14, gold: 77, bag: [item(3)], nextItem: 9, lineup: ['mage', 'archer', 'fighter', 'rogue'] });
  const game = newGame(sanitise(copy(old)));
  assert.equal(takeEvents(game).filter((e) => e.type === 'join').length, 1);
  const { heroes: { berserker, ...rest }, nextItem, ...now } = progressOf(game);
  assert.deepEqual([berserker.level, plain(berserker.gear.weapon), nextItem], [17, { id: 9, type: 'axe', tier: 4, rank: 'rare' }, 13]);
  const { heroes, nextItem: before, ...same } = sanitise(copy(old));
  assert.deepEqual(now, same);
  for (const cls of [...START, 'witch', 'hunter']) assert.deepEqual({ cls, ...rest[cls] }, heroes[cls]);
  assert.equal(takeEvents(reload(game)).length, 0);
});

test('a save from when heroes joined later: everybody it is entitled to comes at once, one time, and nobody loses anything', () => {
  const oldStage = { witch: 10, hunter: 15, berserker: 20, monk: 25, chanter: 99 }; // up to version 21. The Chanter was not there yet
  for (let cleared = 5; cleared <= 24; cleared++) {
    const there = [...START, ...Object.keys(oldStage).filter((cls) => cleared >= oldStage[cls])];
    const missing = Object.keys(oldStage).filter((cls) => !there.includes(cls) && cleared >= joinsAt(cls));
    const lineup = ['mage', 'archer', 'fighter', there.length > 4 ? there.at(-1) : 'rogue'];
    const old = save(Object.fromEntries(there.map((cls, i) => [cls, 20 + i])), { stage: cleared + 1, cleared, fight: 3, began: 9.5, gold: 77, bag: fullBag(), nextItem: 200, lineup });
    there.forEach((cls, i) => Object.assign(old.heroes[cls], { exp: i + 1, gear: { ...noGear(), hat: item(100 + i, 'hat', 3) } }));
    old.heroes.mage.equipped.reverse();
    old.heroes.mage.manual = ['warmGlow'];
    const game = newGame(sanitise(copy(old), Date.now(), 21));
    assert.deepEqual(takeEvents(game), missing.map((hero) => ({ type: 'join', hero })), `${cleared}`);
    const now = progressOf(game);
    const weakest = Math.min(...lineup.map((cls) => old.heroes[cls].level));
    for (const cls of missing) assert.deepEqual([now.heroes[cls].level, MAIN.every((slot) => now.heroes[cls].gear[slot])], [weakest - 1, true], `${cls} after ${cleared}`);
    const { heroes, nextItem, ...rest } = now;
    const { heroes: before, nextItem: was, ...same } = old;
    const gifts = there.flatMap((cls) => EXTRA.filter((slot) => heroes[cls].gear[slot])); // from before accessories, see kindle.test.js
    assert.deepEqual([plain({ ...rest, oil: 0 }), nextItem], [same, was + 4 * missing.length + gifts.length]);
    for (const cls of there) assert.deepEqual(plain({ cls, ...heroes[cls], gear: { ...heroes[cls].gear, ...Object.fromEntries(EXTRA.map((slot) => [slot, null])) } }), before[cls]);
    const again = reload(game);
    assert.deepEqual([takeEvents(again), progressOf(again)], [[], now]);
  }
});

test('nobody joins below level 1', () => {
  const game = early({ mage: 1 }, { fight: 9 });
  Object.assign(find(game, 'mage'), { level: 1, exp: 0, fallen: true });
  game.monsters = [];
  game.cleared = joinsAt('berserker');
  assert.equal(find(newGame({ ...progressOf(game) }), 'berserker').level, 1);
});

// ---------- the line-up ----------

test('a hero from the bench takes a place, whoever stood there waits, and both keep everything', () => {
  const game = five();
  setManual(find(game, 'mage'), 'warmGlow', true);
  find(game, 'mage').exp = 5;
  const before = progressOf(game).heroes;
  game.fight = 4;
  assert.ok(changeLineup(game, ['fighter', 'witch', 'rogue', 'archer']));
  assert.deepEqual([classes(game.heroes), classes(game.bench), game.fight], [['fighter', 'witch', 'rogue', 'archer'], ['mage'], 0]);
  assert.deepEqual(progressOf(game).heroes, before);
  assert.deepEqual(Object.keys(game.bench[0]), ['cls', 'level', 'exp', 'equipped', 'manual', 'gear'], 'nothing of the fight goes along');
  for (let i = 0; i < 60; i++) step(game, DT);
  assert.deepEqual(progressOf(reload(game)), progressOf(game));
});

test('a fallen hero who was sent to the bench comes back standing', () => {
  const game = five();
  Object.assign(find(game, 'mage'), { fallen: true, hp: 0, reviveIn: 5 });
  assert.ok(changeLineup(game, ['fighter', 'witch', 'rogue', 'archer']));
  changeLineup(game, START);
  assert.ok(!find(game, 'mage').fallen && find(game, 'mage').hp > 0);
});

test('nobody who has not joined can be put in the line-up, and nobody twice', () => {
  const game = early();
  for (const bad of [['fighter', 'berserker', 'mage', 'archer'], ['fighter', 'dragon', 'mage', 'archer'], ['fighter', 'mage', 'mage', 'archer']]) assert.equal(changeLineup(game, bad), false);
  assert.deepEqual(classes(game.heroes), START);
});

test('skills on the bench can be changed', () => {
  const game = five();
  const [witch] = game.bench;
  assert.ok(unequip(witch, 0) && equip(witch, 'callToadlings') && setManual(witch, 'callToadlings', true));
  assert.deepEqual(progressOf(reload(game)).heroes.witch.manual, ['callToadlings']);
});

// ---------- EXP ----------

test('the bench gets exactly half in the long run, whatever the size of the rewards', () => {
  for (const exp of [1, 3, 5, 100]) {
    const game = five();
    const before = everyone(game).map(allExp);
    for (let i = 0; i < 101; i++) shareExp(game, exp);
    const got = everyone(game).map((h, i) => allExp(h) - before[i]);
    assert.deepEqual(got, [exp * 101, exp * 101, exp * 101, exp * 101, Math.floor((exp * 101) / 2)]);
  }
});

test('going in and out of the squad, or loading again, never makes the half bigger', () => {
  let game = five();
  const before = allExp(find(game, 'witch'));
  for (let i = 0; i < 40; i++) {
    shareExp(game, 3);
    if (i % 2) game = reload(game);
  }
  const got = allExp(find(game, 'witch')) - before;
  assert.ok(got > 0 && got <= 60, String(got));
});

test('a monster: all in the squad, half for a fallen hero and the bench', () => {
  const game = five();
  Object.assign(game.heroes[2], { fallen: true, hp: 0, reviveIn: 9 });
  const before = everyone(game).map(allExp);
  win(game);
  const exp = monsterExp('cinderBat', 10);
  assert.deepEqual(everyone(game).map((h, i) => allExp(h) - before[i]), [Math.round(exp), Math.round(exp), Math.round(exp / 2), Math.round(exp), Math.floor(Math.round(exp) / 2)]);
});

test('a chest: all in the squad, also a fallen hero, and half for the bench', () => {
  const game = five({}, { chest: { count: CHEST.full, exp: 5000, stage: 1 } });
  callChest(game);
  win(game);
  Object.assign(game.heroes[2], { fallen: true, hp: 0, reviveIn: 99 });
  const before = everyone(game).map(allExp);
  for (let t = 0; t < 20 && game.chest.here; t += DT) step(game, DT);
  assert.deepEqual(everyone(game).map((h, i) => allExp(h) - before[i]), [1000, 1000, 1000, 1000, 500]);
});

test('levels and skills on the bench come quietly', () => {
  const game = five({ witch: 11 });
  const [witch] = game.bench;
  witch.exp = expNeeded(11) - 1;
  const events = win(game);
  assert.deepEqual([witch.level, witch.equipped], [12, ['callToadlings', 'bubblingBrew', 'heavyHex', null]]);
  assert.ok(!events.some((e) => e.hero === 'witch'));
  assert.equal(witch.hp, undefined);
});

test('3 levels behind the best in the squad learns twice as fast, 2 levels do not', () => {
  const gains = (levels, fallen = []) => {
    const game = five(levels);
    for (const cls of fallen) find(game, cls).fallen = true;
    const before = everyone(game).map(allExp);
    shareExp(game, 100, 0.5);
    return everyone(game).map((h, i) => allExp(h) - before[i]);
  };
  assert.deepEqual(gains({ mage: 12, archer: 13 }), [100, 100, 200, 100, 50]);
  assert.deepEqual(gains({ mage: 12 }, ['mage']), [100, 100, 100, 100, 50], 'half of double');
  assert.deepEqual(gains({ witch: 30, archer: 14 }), [100, 100, 100, 100, 50], 'only the squad counts');
  assert.deepEqual(gains({ witch: 5 }), [100, 100, 100, 100, 50], 'never on the bench');
});

test('it is decided for each reward, before anybody is paid, so the order makes no difference', () => {
  for (const lineup of [START, ['archer', 'mage', 'fighter', 'rogue']]) {
    const game = five({ archer: 13 }, { lineup });
    find(game, 'fighter').exp = expNeeded(15) - 1; // goes up with this reward, and is only then 3 ahead
    const before = allExp(find(game, 'archer'));
    shareExp(game, 100);
    assert.equal(find(game, 'fighter').level, 16);
    assert.equal(allExp(find(game, 'archer')) - before, 100);
    shareExp(game, 100);
    assert.equal(allExp(find(game, 'archer')) - before, 300);
  }
});

test('the best one gains nothing from it, and nobody is carried past the best', () => {
  for (const exp of [10, 1000, 100_000, 5_000_000]) {
    const game = five({ fighter: 8, mage: 1, archer: 5, rogue: 3 });
    const total = allExp(find(game, 'fighter'));
    for (let i = 1; i <= 20; i++) {
      shareExp(game, exp);
      const top = Math.max(...game.heroes.map(allExp));
      if (find(game, 'fighter').level < MAX_LEVEL) assert.equal(top, total + exp * i, `${exp}, reward ${i}`);
    }
  }
});

test('a witch brought in late catches up, and the simulated player dresses the bench', () => {
  const { brought, game } = simulate({ minutes: 14 * 60, dt: 1 / 20, gear: true, back: 2, bring: { lineup: ['fighter', 'rogue', 'mage', 'witch'], level: 18 } });
  assert.ok(brought.level < 18 && brought.level >= 14, String(brought.level));
  assert.ok(brought.caughtUpAfter < 4, String(brought.caughtUpAfter));
  assert.deepEqual(classes(game.bench).sort(), ['archer', 'berserker', 'chanter', 'hunter', 'monk'], 'everybody has joined by then');
  assert.ok(game.bench[0].gear.hat.tier >= 3);
});

// ---------- gear ----------

test('heroes on the bench wear, take off and find better gear, like everybody', () => {
  const game = five({}, { bag: [item(1, 'branch', 5), { ...item(2, 'hat', 4), family: 'cloth' }], nextItem: 3 });
  assert.deepEqual(betterFor(game, 'witch').map((i) => i.id), [1, 2]);
  assert.equal(changeGear(game, (g) => wear(g, 'witch', 1)), true);
  assert.equal(changeGear(game, (g) => wearBest(g, 'witch')), 1);
  assert.equal(changeGear(game, (g) => takeOff(g, 'witch', 'weapon')), true);
  assert.deepEqual([find(game, 'witch').gear.hat.id, game.bag.map((i) => i.id)], [2, [1]]);
});

test('gear that somebody on the bench could use is not weaker', () => {
  const game = five({}, { bag: [{ ...item(50, 'hat', 2), family: 'cloth' }], nextItem: 51 });
  Object.assign(game.bag[0], { lines: [], glow: [] });
  for (const h of game.heroes) h.gear.hat = item(90, 'hat', 5);
  assert.equal(isWeaker(game, game.bag[0]), false);
  find(game, 'witch').gear.hat = item(91, 'hat', 2);
  assert.equal(isWeaker(game, game.bag[0]), true);
});

test('somebody who has not joined has no gear to change', () => {
  const game = early({}, { bag: [item(1, 'axe'), item(2)], nextItem: 3 });
  assert.deepEqual([wear(game, 'berserker', 1), takeOff(game, 'berserker', 'hat'), betterFor(game, 'berserker'), wearBest(game, 'berserker')], [false, false, [], 0]);
  assert.equal(game.bag.length, 2);
});

test('daggers drop from the first stage, axes only once the berserker is here', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(10, true, luck, joined).type); }; // 10 is not good for weapons
  assert.ok(!drops(['fighter', 'mage', 'archer']).includes('dagger'));
  assert.deepEqual(drops(START), drops(undefined));
  const share = drops(START).filter((type) => type === 'dagger').length / 3000;
  assert.ok(share > 0.055 && share < 0.09, String(share));
  const found = (make) => { // in the game itself, from a boss and from a chest
    const types = { boss: new Set(), chest: new Set() };
    for (let seed = 1; seed <= 60; seed++) {
      const game = make();
      game.random = seeded(seed);
      game.chest = { count: CHEST.full, exp: 0, stage: 9, called: true, here: null };
      spawnFight(game);
      game.waves = [];
      game.monsters = [{ ...game.monsters[0], kind: 'oldStump', boss: true, hp: 0 }];
      step(game, DT);
      const seen = takeEvents(game);
      if (game.chest.here) game.chest.here.hits = CHEST.hits - 1;
      for (let i = 0; i < 90 && game.chest.here; i++) step(game, DT);
      for (const e of [...seen, ...takeEvents(game)]) if (e.item) types[e.type === 'drop' ? 'boss' : 'chest'].add(e.item.type);
    }
    return ['dagger', 'axe'].map((type) => [types.boss.has(type), types.chest.has(type)]);
  };
  const [no, yes] = [[false, false], [true, true]];
  assert.deepEqual([found(() => newGame()), found(early), found(() => five({}, { stage: 21, cleared: 20 }))], [[yes, no], [yes, no], [yes, yes]]);
});

test('a weapon for the bench drops half as often as one for the squad, from monsters, chests and raids', () => {
  const all = Object.keys(CLASSES);
  const squad = ['fighter', 'witch', 'mage', 'monk'];
  const weaponOf = (cls) => Object.keys(GEAR).find((type) => GEAR[type].cls === cls);
  for (const roll of [(luck) => rollDrop(16, true, luck, all, squad)]) {
    const luck = seeded(6);
    const count = Object.fromEntries(Object.keys(GEAR).map((type) => [type, 0]));
    for (let i = 0; i < 33000; i++) count[roll(luck).type]++;
    // Of 16.5 parts the squad gets 4, the bench 5 halves, gloves and hats 2 each, and shoes 6, because this stage is good for them.
    for (const cls of all) assert.ok(Math.abs(count[weaponOf(cls)] / 2000 - (squad.includes(cls) ? 1 : BENCH_WEAPON)) < 0.08, `${cls}: ${count[weaponOf(cls)]}`);
    for (const [type, parts] of [['gloves', 2], ['hat', 2], ['shoes', 6]]) assert.ok(Math.abs(count[type] / 2000 - parts) < 0.2, `${type}: ${count[type]}`);
  }
  // In the game itself it goes by who fights right now.
  const found = (lineup) => {
    let axes = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const game = five({ berserker: 15 }, { stage: 14, cleared: 14, lineup, fight: 9 });
      Object.assign(game, { random: seeded(seed), waves: [] });
      spawnFight(game);
      Object.assign(game, { waves: [], monsters: [{ ...game.monsters[0], boss: true, hp: 0 }] });
      step(game, DT);
      axes += takeEvents(game).filter((e) => e.type === 'drop' && e.item.type === 'axe').length;
    }
    return axes;
  };
  const [fights, waits] = [found(['fighter', 'berserker', 'mage', 'archer']), found(START)];
  assert.ok(waits > 0 && fights > waits * 1.4, `${fights} and ${waits}`);
});

// ---------- saves ----------

test('a hero whose stage is not cleared is taken out, the gear goes to the bag, and nobody else loses anything', () => {
  const heroes = save({ fighter: 9, mage: 8, archer: 7, rogue: 6, witch: 6, hunter: 6, berserker: 30 }).heroes;
  heroes.berserker.gear = { ...noGear(), weapon: item(5, 'axe', 8), hat: item(6) };
  heroes.mage.gear = { ...noGear(), hat: item(7) };
  const clean = sanitise({ ...freshProgress(), stage: 4, cleared: joinsAt('berserker') - 1, lineup: ['berserker', 'mage', 'archer', 'fighter'], heroes, bag: [item(1)], nextItem: 8 });
  assert.deepEqual([Object.keys(clean.heroes), clean.lineup, clean.bag.map((i) => i.id)], [[...START, 'witch', 'hunter'], START, [1, 5, 6]]);
  assert.deepEqual([clean.heroes.fighter.level, clean.heroes.mage.gear.hat.id], [9, 7]);
  assert.deepEqual(sanitise(copy(clean)), clean);
  const packed = sanitise({ ...freshProgress(), stage: 4, heroes, bag: Array.from({ length: BAG_SIZE + OVER }, (_, i) => item(i + 10)) });
  assert.equal(packed.bag.length, BAG_SIZE + OVER);
  assert.ok(packed.bag.every((i) => i.id >= 10), 'the bag itself comes first');
  assert.deepEqual(classes(newGame(clean).bench), ['witch', 'hunter']);
});

test('with nothing cleared the four fight in any order. Somebody who is not in the save is not in the line-up', () => {
  for (const lineup of [START, ['rogue', 'mage', 'archer', 'fighter']]) {
    const good = sanitise(save({ fighter: 9, mage: 8, archer: 7, rogue: 6 }, { stage: 1, cleared: 0, lineup }));
    assert.deepEqual([good.lineup, good.heroes.rogue.level], [lineup, 6]);
    assert.equal(newGame(good).bench.length, 0);
  }
  const odd = sanitise({ ...save({ fighter: 9, mage: 8, archer: 7, rogue: 6 }, { cleared: 12 }), lineup: ['witch', 'rogue', 'mage', 'archer'] });
  assert.deepEqual(odd.lineup, START, 'not in the save, so not in the line-up');
  assert.deepEqual(Object.keys(sanitise({ cleared: 30, heroes: { rogue: 'x', dragon: {} } }).heroes), START);
});

test('every class that has to be earned names a real stage that is not the last one, each a later one, in the order of the list', () => {
  for (const cls of START) assert.equal(joinsAt(cls), undefined, cls);
  const stages = Object.keys(CLASSES).filter((cls) => !START.includes(cls)).map(joinsAt);
  assert.ok(stages.every((stage) => Number.isInteger(stage) && stage >= 1 && stage < MAX_STAGE), String(stages));
  assert.ok(stages.every((stage, i) => !i || stage > stages[i - 1]), String(stages));
});
