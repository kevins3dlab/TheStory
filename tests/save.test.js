import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_STAGE } from '../src/data/monsters.js';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { freshProgress } from '../src/rules/team.js';
import { newGame, step } from '../src/rules/combat.js';
import { SAVE_KEY, load, sanitise, store } from '../src/save.js';

const memory = (text = null) => {
  const data = new Map(text === null ? [] : [[SAVE_KEY, text]]);
  return () => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) });
};

test('missing, broken or blocked saves start fresh', () => {
  for (const text of [null, '', '{oops', 'null', '[]', '42', '"hi"']) assert.deepEqual(load(memory(text)), freshProgress());
  const blocked = () => { throw new Error('blocked'); };
  assert.deepEqual(load(blocked), freshProgress());
  assert.equal(store(blocked, freshProgress()), false);
});

test('a good save comes back unchanged', () => {
  const progress = freshProgress();
  Object.assign(progress, { stage: 4, fight: 7, gold: 123, repeat: true, lineup: ['archer', 'mage', 'fighter'] });
  progress.heroes.fighter = { cls: 'fighter', level: 6, exp: 10, equipped: [null, 'standFirm', 'heavySwing', null] };
  const storage = memory();
  assert.ok(store(storage, progress));
  assert.deepEqual(load(storage), progress);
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
