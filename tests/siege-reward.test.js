// From the game into a siege and back: which camps are open, what is paid, and what is saved.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAMPS, RAID_ITEMS, SIEGE_AGAIN } from '../src/data/siege.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { freshKingdom, runKingdom } from '../src/rules/kingdom.js';
import { isCampOpen } from '../src/rules/siege-progress.js';
import { armyChoice, groupsAllowed, itemsOpen, kindsOpen, paySiege, setArmy, startSiege } from '../src/rules/siege-reward.js';
import { deploy } from '../src/rules/siege.js';
import { freshProgress } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { seeded } from './simulate.js';

const [one, two, three] = CAMPS;
const game = (cleared = 5) => {
  const made = newGame({ ...freshProgress(), cleared, stage: cleared + 1 }, seeded(1));
  made.kingdom.levels.hall = made.kingdom.levels.store = 5;
  return made;
};
const won = (state, id, lanterns) => Object.assign(startSiege(state, id), { over: { why: 'time', lanterns, share: 0.5 } });

test('the first camp opens with stage 1-5, and each other one with a lantern at the one before', () => {
  assert.equal(startSiege(game(4), one.id), null);
  const state = game();
  assert.deepEqual(CAMPS.map(({ id }) => isCampOpen(state, id)), CAMPS.map((_, i) => i === 0));
  assert.equal(startSiege(state, two.id), null);
  assert.equal(startSiege(state, 'nowhere'), null);
  assert.equal(paySiege(state, won(state, one.id, 0)).opens, null);
  assert.equal(isCampOpen(state, two.id), false);
  assert.equal(paySiege(state, won(state, one.id, 1)).opens, two.id);
  assert.ok(isCampOpen(state, two.id) && !isCampOpen(state, three.id));
});

test('a siege has the squad with its gear and the chosen skills, and playing it never changes the game', () => {
  const state = game();
  const before = JSON.stringify(progressOf(state));
  const siege = startSiege(state, one.id, { mage: ['warmGlow'], archer: ['moonArrow'] });
  assert.deepEqual(siege.squad.map(({ cls, skills }) => [cls, ...skills]), [['fighter', 'shieldBump'], ['rogue', 'weakSpot'], ['mage', 'warmGlow'], ['archer', 'longShot']]);
  assert.equal(siege.army.level, 5);
  deploy(siege, 'heroes', 1, 1);
  assert.equal(JSON.stringify(progressOf(state)), before);
});

test('each new lantern pays once, and each siege pays once', () => {
  const state = game();
  const siege = won(state, one.id, 2);
  const paid = paySiege(state, siege);
  assert.deepEqual([paid.fresh, paid.best, paid.gold, paid.wood], [2, 2, 2 * one.reward.gold, 2 * one.reward.wood]);
  assert.deepEqual([state.gold, state.kingdom.stock.wood, state.kingdom.stock.stone], [paid.gold, paid.wood, paid.stone]);
  assert.equal(paySiege(state, siege), null);
  assert.equal(paySiege(state, JSON.parse(JSON.stringify(siege))), null);
  assert.equal(paySiege(state, startSiege(state, one.id)), null, 'it is not over');
  const more = paySiege(state, won(state, one.id, 3));
  assert.deepEqual([more.fresh, more.best, more.gold], [1, 3, one.reward.gold]);
});

test('winning again pays a small part, only so many times an hour of play', () => {
  const state = game();
  paySiege(state, won(state, one.id, 3));
  const again = () => paySiege(state, won(state, one.id, 2)).gold;
  const small = Math.round(2 * SIEGE_AGAIN.small * one.reward.gold);
  for (let i = 0; i < SIEGE_AGAIN.times; i++) assert.equal(again(), small);
  assert.equal(again(), 0);
  assert.equal(state.kingdom.sieges.best[one.id], 3, 'a worse one takes nothing away');
  runKingdom(state.kingdom, SIEGE_AGAIN.every - 1, 0);
  assert.equal(again(), 0);
  runKingdom(state.kingdom, 1, 0);
  assert.equal(again(), small);
});

test('what does not fit in the Storehouse goes to the camps, and the rest is counted', () => {
  const state = game();
  state.kingdom.levels.store = 1;
  state.kingdom.stock = { wood: 200, stone: 200 };
  state.kingdom.camps = { wood: 150, stone: 0 };
  state.kingdom.levels.lumber = state.kingdom.levels.quarry = 1;
  const { waits, left } = paySiege(state, won(state, one.id, 1));
  assert.deepEqual([waits, left], [one.reward.stone, one.reward.wood]);
});

test('lanterns are saved, a save from before loses nothing, and odd ones are repaired', () => {
  assert.ok(SAVE_VERSION >= 22, 'an older page would throw the lanterns away');
  const state = game();
  paySiege(state, won(state, one.id, 3));
  paySiege(state, won(state, two.id, 1));
  paySiege(state, won(state, two.id, 1));
  const saved = JSON.parse(JSON.stringify(progressOf(state)));
  assert.deepEqual(saved.kingdom.sieges, { best: { [one.id]: 3, [two.id]: 1 }, again: 1, wait: SIEGE_AGAIN.every });
  assert.deepEqual(sanitise(saved).kingdom.sieges, saved.kingdom.sieges);
  assert.deepEqual(progressOf(newGame(sanitise(saved))).kingdom, saved.kingdom);
  const { sieges, ...before } = saved.kingdom;
  assert.deepEqual(sanitise({ ...saved, kingdom: before }, NaN, 21).kingdom, { ...before, sieges: freshKingdom().sieges });
  const clean = (odd) => sanitise({ ...saved, kingdom: { ...before, sieges: odd } }).kingdom.sieges;
  for (const odd of [null, 5, [], 'x', { best: 3 }, { best: null, wait: 'a', again: 4 }]) assert.deepEqual(clean(odd), freshKingdom().sieges);
  assert.deepEqual(clean({ best: { [one.id]: 9, [three.id]: 3, other: 1 }, again: 99, wait: 1e9 }), { best: { [one.id]: 3 }, again: SIEGE_AGAIN.times, wait: SIEGE_AGAIN.every }, 'the third camp was never open');
});

test('the team for the camps is a choice of its own, is saved, and leaves the squad of the stages alone', async () => {
  const { setSiegeSquad, siegeSquad } = await import('../src/rules/siege-reward.js');
  const { newGame, progressOf } = await import('../src/rules/combat.js');
  const { freshHero } = await import('../src/rules/team.js');
  const { sanitise } = await import('../src/save.js');
  const game = newGame();
  game.cleared = 10;
  const stages = game.heroes.map((h) => h.cls);
  assert.deepEqual(siegeSquad(game), stages, 'without a choice');
  const team = ['witch', ...stages.slice(0, 3)];
  assert.equal(setSiegeSquad(game, team), false, 'the witch has not joined');
  game.bench.push({ ...freshHero('witch'), cls: 'witch', level: 9 });
  assert.equal(setSiegeSquad(game, [stages[0], stages[0], stages[1], stages[2]]), false);
  assert.equal(setSiegeSquad(game, team), true);
  const siege = startSiege(game, 'woodcutters');
  assert.deepEqual(siege.squad.map((one) => one.cls), team);
  assert.equal(siege.squad[0].level, 9);
  assert.deepEqual(game.heroes.map((h) => h.cls), stages);
  const saved = JSON.parse(JSON.stringify(progressOf(game)));
  assert.deepEqual(sanitise(saved).kingdom.sieges.squad, team);
  for (const bad of ['witch', ['witch'], ['witch', 'witch', 'mage', 'rogue'], ['toString', 'witch', 'mage', 'rogue'], [1, 2, 3, 4], null]) {
    saved.kingdom.sieges.squad = bad;
    assert.equal(sanitise(saved).kingdom.sieges.squad, undefined);
  }
  game.bench = [];
  assert.deepEqual(siegeSquad(game), stages, 'somebody chosen is not here');
});

// ---------- the army and the items ----------

const START = { militia: 4, slinger: 2, shieldbearer: 0, wallbreaker: 0 };

test('without a choice the army of the day before comes along, and Militia fills a bigger Camp', () => {
  const state = game();
  assert.deepEqual([armyChoice(state), groupsAllowed(state), kindsOpen(state), itemsOpen(state)], [START, 6, ['militia', 'slinger'], []]);
  const siege = startSiege(state, one.id);
  assert.deepEqual(siege.army, { militia: 20, slinger: 10, shieldbearer: 0, wallbreaker: 0, level: 5, barracks: 1, yard: 1 });
  assert.deepEqual([siege.waiting.militia, siege.waiting.slinger, siege.items], [4, 2, { lantern: 0, horn: 0 }]);
  state.kingdom.levels.camp = 5;
  assert.deepEqual(armyChoice(state), { ...START, militia: 8 });
  state.kingdom.levels.barracks = 5;
  assert.deepEqual([startSiege(state, one.id).army.militia, startSiege(state, one.id).waiting.militia], [56, 8]);
});

test('an army is chosen in groups: only open kinds, no more than the Camp holds, and it is remembered', () => {
  const state = game();
  for (const bad of [null, 5, [], {}, { militia: 0 }, { militia: 7 }, { militia: -1, slinger: 3 }, { militia: 1.5 }, { militia: NaN }, { militia: '3' }, { toString: 1 }, { dragon: 1 }, { shieldbearer: 1 }, JSON.parse('{"__proto__":1}')]) {
    assert.equal(setArmy(state, bad), false, JSON.stringify(bad));
  }
  assert.equal('army' in state.kingdom.sieges, false);
  assert.ok(setArmy(state, { slinger: 3 }));
  assert.deepEqual(armyChoice(state), { militia: 0, slinger: 3, shieldbearer: 0, wallbreaker: 0 });
  state.kingdom.levels.barracks = 3;
  assert.deepEqual(kindsOpen(state), ['militia', 'slinger', 'shieldbearer', 'wallbreaker']);
  const mixed = { militia: 1, slinger: 1, shieldbearer: 2, wallbreaker: 2 };
  assert.ok(setArmy(state, mixed));
  const siege = startSiege(state, one.id);
  assert.deepEqual([siege.army.shieldbearer, siege.army.wallbreaker, siege.waiting.shieldbearer, siege.waiting.wallbreaker], [4, 6, 2, 2]);
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(progressOf(state)))).kingdom.sieges.army, mixed);
  state.kingdom.levels.barracks = 1;
  assert.deepEqual(armyChoice(state), START, 'it does not fit any more');
});

test('the save keeps a good army and throws bad ones away, and an older kingdom gets level 1', () => {
  assert.equal(SAVE_VERSION, 25, 'an older page would throw the new levels away');
  const saved = JSON.parse(JSON.stringify(progressOf(game())));
  const clean = (army) => sanitise({ ...saved, kingdom: { ...saved.kingdom, sieges: { ...saved.kingdom.sieges, army } } }).kingdom.sieges.army;
  assert.deepEqual(clean({ militia: 2, wallbreaker: 1 }), { militia: 2, slinger: 0, shieldbearer: 0, wallbreaker: 1 });
  for (const bad of ['x', 3, null, [], {}, [1, 2], { toString: 1 }, { constructor: 1, militia: 1 }, { militia: -1 }, { militia: 11 }, { militia: 6, slinger: 6 }, { militia: NaN }, { militia: null }, { militia: 0.5 }, { militia: Infinity }]) assert.equal(clean(bad), undefined, JSON.stringify(bad));
  const { barracks, camp, yard, ...levels } = saved.kingdom.levels;
  assert.deepEqual(sanitise({ ...saved, kingdom: { ...saved.kingdom, levels } }, NaN, 23).kingdom, saved.kingdom);
});

test('the items come with the first lantern of their camp, also for who has it already', () => {
  const state = game();
  state.kingdom.sieges.best = { [one.id]: 3, [two.id]: 1 };
  assert.deepEqual(itemsOpen(state), ['lantern']);
  state.kingdom.sieges.best[three.id] = 1;
  assert.deepEqual(itemsOpen(state), ['lantern', 'horn']);
  assert.deepEqual(startSiege(state, one.id).items, { lantern: 1, horn: 1 });
  assert.deepEqual([RAID_ITEMS.lantern.camp, RAID_ITEMS.horn.camp], [two.id, three.id]);
});

test('ten camps, each for stronger heroes and with a better reward than the last', () => {
  assert.equal(CAMPS.length, 10);
  CAMPS.slice(1).forEach((camp, i) => {
    assert.ok(camp.level > CAMPS[i].level, camp.id);
    for (const what of ['wood', 'stone', 'gold']) assert.ok(camp.reward[what] > CAMPS[i].reward[what], `${camp.id} ${what}`);
  });
});
