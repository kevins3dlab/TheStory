// Finds that are dismantled at once, and heroes who are not here yet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { GEAR } from '../src/data/gear.js';
import { newGame, progressOf, step, takeEvents } from '../src/rules/combat.js';
import { betterFor, isUnwanted, isWeaker, putInBag, rollDrop, wear, wearBest } from '../src/rules/gear.js';
import { withLines } from '../src/rules/gear-lines.js';
import { farmAway } from '../src/rules/away.js';
import { freshProgress } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { infoOf } from '../src/ui/info-words.js';
import { judge } from '../server/guard.js';

const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const make = (rank, type = 'hat', family = 'cloth', tier = 3) => { const { id, ...item } = withLines({ id: 5, type, tier, rank }, family); return item; };
const LOCKED = Object.keys(CLASSES).filter((cls) => CLASSES[cls].unlock);

test('heroes who have not joined: no gear for them, no news about them, nothing drops for them', () => {
  const game = newGame(freshProgress(), dice());
  assert.deepEqual(LOCKED, ['witch', 'hunter', 'berserker', 'monk', 'chanter']);
  for (const cls of LOCKED) {
    const type = Object.keys(GEAR).find((one) => GEAR[one].cls === cls);
    const weapon = putInBag(game, make('epic', type));
    assert.deepEqual(betterFor(game, cls), []);
    assert.equal(wearBest(game, cls), 0);
    assert.equal(wear(game, cls, weapon.id), false);
    assert.equal(isWeaker(game, weapon), true, `${cls}: no mark for a weapon nobody here can use`);
    assert.equal(infoOf(game, `item ${cls} ${weapon.id}`), null);
  }
  const random = dice(3);
  for (let i = 0; i < 3000; i++) {
    const { cls } = GEAR[rollDrop(5, true, random).type];
    assert.ok(!cls || !LOCKED.includes(cls), cls);
  }
  // Armor fits a whole family, but the card only names who is here.
  const hat = putInBag(game, make('epic', 'hat', 'cloth'));
  assert.match(infoOf(game, `item fighter ${hat.id}`).about, /for the Mage\.$/);
});

test('every hero joins right after their own stage and not before', () => {
  for (const cls of LOCKED) {
    const { unlock } = CLASSES[cls];
    const has = (cleared) => { const game = newGame(sanitise({ ...freshProgress(), cleared, stage: cleared + 1 }), dice()); return [...game.heroes, ...game.bench].some((hero) => hero.cls === cls); };
    assert.deepEqual([has(unlock - 1), has(unlock)], [false, true], cls);
  }
});

test('the filter takes only what the player chose, and nothing a hero could use', () => {
  const game = newGame(freshProgress(), dice());
  const wants = (upTo, keep) => ['rare', 'epic', 'unique', 'legendary'].map((rank) => { game.filter = { upTo, keep }; return isUnwanted(game, make(rank)); });
  assert.deepEqual(wants('off', false), [false, false, false, false]);
  assert.deepEqual(wants('rare', false), [true, false, false, false]);
  assert.deepEqual(wants('epic', false), [true, true, false, false]);
  assert.deepEqual(wants('epic', true), [false, false, false, false], 'every slot is still empty');
  // Two of the same upgrade are one too many, but a better one is kept.
  const hat = make('rare', 'hat', 'cloth', 3);
  putInBag(game, hat);
  assert.equal(isUnwanted(game, hat), true);
  assert.equal(isUnwanted(game, make('epic', 'hat', 'cloth', 6)), false);
  assert.equal(isUnwanted(game, make('rare', 'hat', 'light', 3)), false, 'for somebody else');
  for (const upTo of [['rare'], { toString: 1, valueOf: 1 }, 'toString', null, 5]) assert.equal(sanitise({ ...freshProgress(), filter: { upTo } }).filter.upTo, 'off');
  assert.deepEqual(sanitise({ ...freshProgress(), filter: { upTo: 'legendary', keep: 1 } }).filter, { upTo: 'off', keep: true });
});

test('filtered finds pay at once, also with a full bag, also while away, and the cheat check believes it', () => {
  const start = sanitise({ ...freshProgress(), stage: 8, cleared: 7, repeat: true, filter: { upTo: 'epic', keep: false } });
  for (const hero of Object.values(start.heroes)) hero.level = 40;
  const game = newGame(structuredClone(start), dice());
  const events = [];
  for (let i = 0; i < 9000; i++) { step(game, 0.1); events.push(...takeEvents(game)); }
  const melted = events.filter((e) => e.type === 'melt');
  assert.ok(melted.length > 5);
  assert.ok(events.filter((e) => e.type === 'drop').every(({ item }) => ['unique', 'legendary'].includes(item.rank)));
  assert.equal(game.dust, melted.reduce((sum, { dust }) => sum + dust, 0));
  const now = Date.now();
  assert.equal(judge(start, sanitise(progressOf(game)), null, now - 900_000, now, SAVE_VERSION).problem, null);
  const away = farmAway(structuredClone(start), 240, dice(11));
  assert.ok(away.report.melted.count > 5 && !away.report.ranks.rare && !away.report.ranks.epic);
});
