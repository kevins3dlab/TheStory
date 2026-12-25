// The pace of levelling: days, not hours, and nobody loses anything when the needs change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { freshProgress } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { simulate } from './simulate.js';

const before = (level) => 25 + level * 25 + Math.round(0.5 * Math.max(0, level - 10) ** 3); // up to save version 3

test('every level needs more EXP than the last, and more than before the update', () => {
  for (let level = 1; level < MAX_LEVEL; level++) {
    assert.ok(expNeeded(level) >= before(level), `level ${level}`);
    if (level > 1) assert.ok(expNeeded(level) > expNeeded(level - 1), `level ${level}`);
  }
});

test('the update changes no level and no EXP, at every level and with the most EXP the old game could hold', () => {
  for (let level = 1; level <= MAX_LEVEL; level++) {
    for (const exp of level === MAX_LEVEL ? [0] : [0, 7, before(level) - 1]) {
      const { auto, chest, ...old } = freshProgress();
      for (const hero of Object.values(old.heroes)) { Object.assign(hero, { level, exp }); delete hero.manual; }
      const now = progressOf(newGame(sanitise(JSON.parse(JSON.stringify(old)))));
      for (const cls of Object.keys(old.heroes)) assert.deepEqual([now.heroes[cls].level, now.heroes[cls].exp], [level, exp], cls); // the rogue is new here
    }
  }
});

test('level 5 takes minutes, level 10 half an hour, and level 30 takes 48 to 72 hours with every chest opened', () => {
  const { levelAt, wipes, chestsOpened } = simulate({ minutes: 72 * 60, dt: 1 / 20, gear: true, uneven: true });
  assert.ok(levelAt[5] < 0.1 && levelAt[10] > 0.3 && levelAt[10] < 1, `${levelAt[5]}, ${levelAt[10]}`);
  assert.ok(levelAt[30] >= 48 && levelAt[30] <= 72, String(levelAt[30]));
  assert.ok(wipes / 72 < 30, `${wipes} wipes`);
  // 260 monsters for each. Fights on later stages are longer, so it takes 16 minutes on average. More than 20 would feel like waiting.
  assert.ok(chestsOpened / 72 > 3 && chestsOpened / 72 < 7, `a chest at least every 20 minutes: ${chestsOpened}`);
});

test('the simulated farmer stays on a cleared stage with Repeat on and hardly ever wipes', () => {
  const { game, wipes } = simulate({ minutes: 90, gear: true, farm: true, chests: false });
  assert.ok(game.repeat && game.stage <= game.cleared && game.stage > game.cleared - 5, `${game.stage} of ${game.cleared}`);
  assert.ok(wipes <= 6, `${wipes} wipes`);
  assert.equal(game.chest.count, 260, 'and never opened a chest');
});

test('the EXP numbers are the agreed ones, also past level 30 where the steep part stops growing', () => {
  assert.deepEqual([1, 10, 30, 45].map(expNeeded), [61, 5640, 406066, 603020]);
});
