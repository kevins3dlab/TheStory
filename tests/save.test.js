import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_STAGE } from '../src/data/monsters.js';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { noGear } from '../src/rules/gear.js';
import { freshProgress } from '../src/rules/team.js';
import { newGame, step } from '../src/rules/combat.js';
import { sanitise } from '../src/save.js';

test('missing or broken saves start fresh', () => {
  for (const raw of [null, undefined, [], 42, 'hi', {}]) assert.deepEqual(sanitise(raw), freshProgress());
});

test('a good save comes back unchanged', () => {
  const progress = freshProgress();
  Object.assign(progress, { stage: 4, fight: 7, gold: 123, repeat: true, lineup: ['archer', 'mage', 'fighter'] });
  progress.heroes.fighter = { cls: 'fighter', level: 6, exp: 10, equipped: [null, 'standFirm', 'heavySwing', null], gear: { ...noGear(), hat: { id: 3, type: 'hat', tier: 2, rank: 'epic' } } };
  progress.bag = [{ id: 1, type: 'bow', tier: 8, rank: 'legendary' }];
  progress.nextItem = 9;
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
    heroes: { fighter: { level: 3, equipped: ['heavySwing', 'heavySwing', 'groundShaker', 'emberToss', 'shieldBump'] } },
  }).heroes;
  assert.deepEqual(fighter.equipped, ['heavySwing', null, null, null]);
});

test('odd shapes never crash the game', () => {
  const odd = [
    { lineup: ['mage', 'mage', 'mage'], heroes: [] }, { lineup: 5, heroes: null }, { heroes: { fighter: 'x', mage: { equipped: 'x' } } },
    { heroes: { archer: { equipped: [{}, 3, null, '__proto__'] }, dragon: {} } }, JSON.parse('{"__proto__":{"stage":9}}'),
  ];
  for (const raw of odd) {
    const clean = sanitise(raw);
    assert.deepEqual(clean.lineup, freshProgress().lineup);
    assert.deepEqual(Object.keys(clean.heroes), ['fighter', 'mage', 'archer']);
    step(newGame(clean), 0.1);
  }
});
