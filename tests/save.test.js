import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_STAGE } from '../src/data/monsters.js';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { OVER, noGear, putInBag } from '../src/rules/gear.js';
import { freshProgress } from '../src/rules/team.js';
import { newGame, progressOf, step } from '../src/rules/combat.js';
import { sanitise } from '../src/save.js';
import { withLines } from '../src/rules/gear-lines.js';

test('missing or broken saves start fresh', () => {
  for (const raw of [null, undefined, [], 42, 'hi']) {
    const { heroes, nextItem, ...rest } = sanitise(raw), fresh = freshProgress();
    assert.deepEqual({ ...rest, heroes: Object.fromEntries(Object.entries(heroes).map(([cls, hero]) => [cls, { ...hero, gear: noGear() }])), nextItem: 1 }, fresh);
    assert.equal(nextItem, 17, 'four heroes with four things to wear, see kindle.test.js');
  }
  assert.deepEqual(sanitise({}), freshProgress());
});

test('a good save comes back unchanged', () => {
  const progress = freshProgress();
  Object.assign(progress, { stage: 4, fight: 7, gold: 123, repeat: true, lineup: ['archer', 'mage', 'fighter', 'rogue'] });
  progress.heroes.fighter = { cls: 'fighter', level: 6, exp: 10, equipped: [null, 'standFirm', 'shieldBump', null], manual: ['shieldBump', 'standFirm'], gear: { ...noGear(), hat: withLines({ id: 3, type: 'hat', tier: 2, rank: 'epic' }, 'heavy') } };
  progress.bag = [withLines({ id: 1, type: 'bow', tier: 8, rank: 'legendary' })];
  progress.nextItem = 9;
  Object.assign(progress, { auto: false, cleared: 12, best: { 1: 71.3, 12: 88 }, began: 63.5, chest: { count: 140, exp: 700, stage: null } });
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(progress))), progress);
});

test('numbers are forced into range', () => {
  const high = sanitise({ stage: 999, fight: 99, gold: 1e300, heroes: { mage: { level: 500, exp: 99 } } });
  assert.deepEqual([high.stage, high.fight, high.gold], [MAX_STAGE, 9, Number.MAX_SAFE_INTEGER]);
  assert.deepEqual([high.heroes.mage.level, high.heroes.mage.exp], [MAX_LEVEL, 0]);
  const low = sanitise({ stage: -1, fight: -1, gold: '7', repeat: 'yes', heroes: { mage: { level: 2.9, exp: 1e9 } } });
  assert.deepEqual([low.stage, low.fight, low.gold, low.repeat], [1, 0, 0, false]);
  assert.deepEqual([low.heroes.mage.level, low.heroes.mage.exp], [2, expNeeded(2) - 1]);
});

test('unknown, locked, borrowed and doubled skills are removed', () => {
  const { fighter } = sanitise({
    heroes: { fighter: { level: 3, equipped: ['shieldBump', 'shieldBump', 'groundShaker', 'warmGlow', 'standFirm'] } },
  }).heroes;
  assert.deepEqual(fighter.equipped, ['shieldBump', null, null, null]);
});

test('odd shapes never crash the game', () => {
  const odd = [
    { lineup: ['mage', 'mage', 'mage', 'mage'], heroes: [] }, { lineup: 5, heroes: null }, { heroes: { fighter: 'x', mage: { equipped: 'x' } } },
    { heroes: { archer: { equipped: [{}, 3, null, '__proto__'] }, dragon: {} } }, JSON.parse('{"__proto__":{"stage":9}}'),
  ];
  for (const raw of odd) {
    const clean = sanitise(raw);
    assert.deepEqual(clean.lineup, freshProgress().lineup);
    assert.deepEqual(Object.keys(clean.heroes), ['fighter', 'rogue', 'mage', 'archer']);
    step(newGame(clean), 0.1);
  }
});

test('a version 1 save keeps everything, gets the rogue and starts with an empty bag', () => {
  const old = {
    stage: 11, fight: 4, gold: 4321, repeat: true, lineup: ['mage', 'fighter', 'archer'],
    heroes: Object.fromEntries(['fighter', 'mage', 'archer'].map((cls) => [cls, { cls, level: 25, exp: 600, equipped: [null, null, null, null] }])),
  };
  const { bag, nextItem, cleared, best, began, auto, chest, kingdom, raids, dust, filter, oil, rewarded, ...rest } = sanitise(old);
  assert.deepEqual(filter, { upTo: 'off', keep: true }, 'nothing is dismantled until the player says so');
  assert.deepEqual([dust, sanitise(old, NaN, 1).dust], [0, 60], 'a gift, to try the rerolls');
  assert.deepEqual([oil, sanitise(old, NaN, 29).oil], [0, 20], 'and one for the lanterns');
  assert.equal(rewarded, 0, 'the first clears wait on the map');
  assert.deepEqual([kingdom, raids], [freshProgress().kingdom, freshProgress().raids]);
  assert.deepEqual([bag, nextItem, cleared, best, began, auto, chest], [[], 1, 10, {}, null, true, { count: 0, exp: 0, stage: null }]);
  for (const hero of Object.values(rest.heroes)) {
    assert.deepEqual([hero.gear, hero.manual], [noGear(), []]);
    delete hero.gear;
    delete hero.manual;
  }
  const { rogue, ...heroes } = rest.heroes;
  assert.deepEqual({ ...rest, heroes }, { ...old, lineup: ['rogue', 'mage', 'fighter', 'archer'] });
  assert.deepEqual([rogue.level, rogue.exp], [24, 0], 'one level under the others');
});

test('bad items are dropped, misplaced ones go to the bag, and cleaning twice changes nothing', () => {
  const item = (id, type = 'hat', more = {}) => ({ id, type, tier: 1, rank: 'rare', ...more });
  const raw = {
    nextItem: 2,
    bag: [
      item(1), item(1), item(2, 'constructor'), item(3, 'hat', { tier: 9 }), item(4, 'hat', { tier: 1.5 }), item(5, 'hat', { rank: 'toString' }),
      item('6'), item(-1), item(NaN), null, 7, [], item(8, ['hat']), item(9, 'hat', { name: '<b>hi</b>' }), item(20),
    ],
    heroes: {
      fighter: { gear: { weapon: item(20, 'sword'), hat: item(21, 'shoes'), gloves: 'x', cape: item(22) } },
      mage: { gear: { weapon: item(23, 'bow') } }, archer: { gear: [item(24)] },
    },
  };
  const clean = sanitise(raw);
  assert.deepEqual(clean.bag.map((i) => i.id), [1, 9, 21, 22, 23]);
  assert.deepEqual(Object.keys(clean.bag[1]), ['id', 'type', 'tier', 'rank', 'family', 'lines', 'glow'], 'nothing extra comes along');
  assert.deepEqual([clean.heroes.fighter.gear.weapon.id, clean.heroes.fighter.gear.hat, clean.heroes.mage.gear.weapon], [20, null, null]);
  assert.equal(clean.nextItem, 24, 'above every number in use');
  assert.deepEqual(sanitise(clean), clean);
  assert.equal(sanitise({ bag: Array.from({ length: 5000 }, (_, i) => item(i + 1)) }).bag.length, 80 + OVER, 'never more than the biggest bag and the gifts');
  for (const bag of [null, 'x', {}, 5]) assert.deepEqual(sanitise({ bag, heroes: { mage: { gear: bag } } }).bag, []);
});

test('item numbers stay unique whatever the save says, and a huge bag never throws', () => {
  const hat = (id) => ({ id, type: 'hat', tier: 1, rank: 'rare' });
  for (const [bag, nextItem] of [[[hat(1e12), hat(3)], 1e12], [[hat(Number.MAX_SAFE_INTEGER), hat(1)], 5], [[hat(7)], Infinity], [[hat(7)], 1e300], [[hat(1e12 - 1)], 1e12], [[hat(1)], 1e12]]) {
    const game = newGame(sanitise({ nextItem, bag }));
    for (let i = 0; i < 5; i++) putInBag(game, { type: 'bow', tier: 1, rank: 'rare' });
    const ids = game.bag.map((item) => item.id);
    assert.equal(new Set(ids).size, bag.length + 5, String(nextItem));
    const again = sanitise(progressOf(game));
    assert.equal(again.bag.length, bag.length + 5, 'and nothing is lost in the next save');
    assert.deepEqual(sanitise(again), again);
  }
  const huge = sanitise({ bag: Array.from({ length: 300_000 }, (_, i) => hat(i + 1)) });
  assert.deepEqual([huge.bag.length, huge.nextItem], [80 + OVER, 81 + OVER]);
});
