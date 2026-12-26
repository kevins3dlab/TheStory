// The kingdom without a screen: collecting, bundles, upgrades, time, the size of the bag, and what the save makes of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './fake-canvas.js';
import { playFrame } from '../src/frame.js';
import { createGearActions } from '../src/gear-actions.js';
import { BAG_SIZE } from '../src/data/gear.js';
import { BUILDINGS, WORKERS } from '../src/data/kingdom.js';
import { newGame, progressOf, step, takeEvents } from '../src/rules/combat.js';
import { OVER, bagFull, putInBag } from '../src/rules/gear.js';
import { WORKING, bagSize, buildingOf, campHolds, collect, freeWorkers, freshKingdom, hireHurdle, hireWorker, hurdle, mendLayout, move, nextOf, readyToUpgrade, runKingdom, startLayout, startLevel, startUpgrade, storeHolds, takeBundle, worksOf } from '../src/rules/kingdom.js';
import { freshProgress } from '../src/rules/team.js';
import { withLines } from '../src/rules/gear-lines.js';
import { SAVE_VERSION, createSaves, sanitise } from '../src/save.js';
import { plain } from './plain.js';
import { bundleWords, timeWords } from '../src/ui/kingdom-words.js';

const NOW = 1.8e12;
const at = (levels, more = {}) => ({ ...freshKingdom(), levels: { ...freshKingdom().levels, ...levels }, ...more });
const rich = (levels) => { const kingdom = at(levels); return { gold: 1e9, kingdom: { ...kingdom, stock: { wood: storeHolds(kingdom), stone: storeHolds(kingdom) } } }; };
const copy = (value) => JSON.parse(JSON.stringify(value));
const hats = (count) => Array.from({ length: count }, (_, i) => withLines({ id: i + 1, type: 'hat', tier: 1, rank: 'rare' }, 'cloth'));

test('camps fill with the time that is played, stop when full, and collecting takes whole pieces', () => {
  const kingdom = freshKingdom();
  runKingdom(kingdom, 63, NOW);
  assert.deepEqual(collect(kingdom), { came: { wood: 10, stone: 10 }, stays: { wood: 0, stone: 0 } });
  assert.ok(Math.abs(kingdom.camps.wood - 0.5) < 1e-9, 'the half piece is not lost');
  runKingdom(kingdom, 1e6, NOW);
  assert.deepEqual(kingdom.camps, { wood: 150, stone: 150 });
  runKingdom(kingdom, 0, NOW + 1e9);
  assert.deepEqual(kingdom.camps, { wood: 150, stone: 150 }, 'time away makes nothing');
});

test('a full Storehouse takes what fits, and the rest stays at the camps', () => {
  const kingdom = at({}, { stock: { wood: 190, stone: 200 }, camps: { wood: 50, stone: 5 } });
  assert.deepEqual(collect(kingdom), { came: { wood: 10, stone: 0 }, stays: { wood: 40, stone: 5 } });
  assert.deepEqual([kingdom.stock, kingdom.camps], [{ wood: 200, stone: 200 }, { wood: 40, stone: 5 }]);
});

test('a bundle goes to the Storehouse, then to the camps, and what is left behind is told', () => {
  const kingdom = freshKingdom();
  assert.deepEqual(takeBundle(kingdom, 1), { wood: 7, stone: 7, waits: 0, left: 0 });
  Object.assign(kingdom, { stock: { wood: 197, stone: 0 }, camps: { wood: 148, stone: 0 } });
  const event = takeBundle(kingdom, 11);
  assert.deepEqual(event, { wood: 17, stone: 17, waits: 2, left: 12 });
  assert.deepEqual([kingdom.stock, kingdom.camps], [{ wood: 200, stone: 17 }, { wood: 150, stone: 0 }]);
  assert.equal(bundleWords(event), '+17 wood, +17 stone. Storehouse and camps are full: 12 left behind.');
});

test('clearing a stage drops one bundle, and uses no luck of the fight', () => {
  let drawn = 0;
  const game = newGame(freshProgress(), () => { drawn++; return 0.999; });
  game.fight = 9;
  for (let i = 0; i < 200 && !game.monsters.length; i++) step(game, 0.05);
  game.waves = [];
  game.monsters = game.monsters.slice(0, 1);
  game.monsters[0].hp = 0;
  takeEvents(game);
  drawn = 0;
  step(game, 0.05);
  const events = takeEvents(game);
  const [bundle, ...more] = events.filter((e) => e.type === 'bundle');
  assert.deepEqual([bundle.wood, bundle.stone, more.length, Number.isFinite(bundle.x)], [7, 7, 0, true]);
  assert.ok(events.some((e) => e.type === 'stageclear'));
  assert.deepEqual([game.kingdom.stock, drawn], [{ wood: 7, stone: 7 }, 4], 'only the roll for the find, and three for the item of the first clear');
});

test('whatever is upgraded first, the next cost fits in the Storehouse, and nobody gets stuck', () => {
  const seen = new Set();
  // The army and the defence give nothing that another upgrade needs, so they are looked at apart.
  const ARMY = ['barracks', 'camp', 'yard', 'watchtower', 'watchtower2', 'watchtower3', 'cannon', 'cannon2', 'wall'];
  const visit = (levels) => {
    const name = WORKING.filter((id) => !ARMY.includes(id)).map((id) => levels[id]).join();
    if (seen.has(name)) return;
    seen.add(name);
    const state = rich(levels);
    const can = WORKING.filter((id) => !ARMY.includes(id) && !hurdle(state, id));
    for (const id of ARMY) assert.equal(hurdle(state, id)?.kind ?? null, levels.hall === 1 && levels[id] ? 'hall' : null, `${id} at ${name}`);
    assert.ok(can.length || name === '5,5,5,5,5', `stuck at ${name}`);
    for (const id of can) visit({ ...levels, [id]: levels[id] + 1 });
  };
  visit(freshKingdom().levels);
  assert.ok(seen.has('5,5,5,5,5'));
  // The cost of a level always fits in a Storehouse one level lower.
  const { levels } = BUILDINGS.find((b) => b.id === 'store');
  for (const id of WORKING) buildingOf(id).levels.slice(1).forEach((next, i) => assert.ok(Math.max(next.wood, next.stone) <= levels[i].holds, `${id} ${i + 2}`));
});

test('every reason not to upgrade, one after the other', () => {
  const state = rich({});
  assert.deepEqual(hurdle(state, 'forge'), { kind: 'later' });
  assert.deepEqual(hurdle(state, 'store'), { kind: 'hall', level: 2 });
  assert.equal(hurdle(state, 'hall'), null);
  assert.deepEqual(hurdle({ gold: 150.5, kingdom: at({}, { stock: { wood: 30, stone: 10 } }) }, 'hall'), { kind: 'short', missing: { stone: 20, gold: 49.5 } });
  assert.deepEqual(hurdle(rich({ hall: 2 }), 'hall'), { kind: 'store', level: 2 });
  assert.deepEqual(hurdle(rich({ hall: 5 }), 'hall'), { kind: 'top' });
  assert.ok(startUpgrade(state, 'hall', NOW));
  assert.deepEqual(hurdle(state, 'hall'), { kind: 'busy' });
  assert.deepEqual(readyToUpgrade(state), []);
});

test('an upgrade is paid once, keeps the old effect until it is ready, and also gets ready while away', () => {
  const state = rich({ hall: 2 });
  const before = copy(state);
  assert.equal(startUpgrade(state, 'forge', NOW), false);
  assert.equal(startUpgrade(state, 'store', NaN), false, 'not without the time of the server');
  assert.deepEqual(copy(state), before);
  assert.ok(startUpgrade(state, 'store', NOW));
  const { wood, stone, gold } = nextOf(state.kingdom, 'store');
  assert.deepEqual([state.kingdom.stock, state.gold], [{ wood: 200 - wood, stone: 200 - stone }, 1e9 - gold]);
  assert.equal(startUpgrade(state, 'lumber', NOW), false, 'one at a time');
  assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + 29_999), []);
  assert.equal(runKingdom(state.kingdom, 0.1).length, 0, 'not without the time');
  assert.deepEqual([bagSize(state), worksOf(state.kingdom, NOW + 15_000)[0].part], [BAG_SIZE, 0.5]);
  assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + 1e9), [{ type: 'built', building: 'store', level: 2 }]);
  assert.deepEqual([bagSize(state), state.kingdom.works], [50, []]);
  assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + 2e9), []);
});

test('workers: one from the start, the others open with the hall and are paid, and each does one building', () => {
  const state = rich({ hall: 2 });
  assert.deepEqual([freeWorkers(state.kingdom), hireHurdle(state), hireWorker(state), state.gold], [1, { kind: 'hall', level: 3 }, false, 1e9]);
  Object.assign(state, rich({ hall: 3, store: 3 }));
  state.gold = WORKERS[1].gold - 1;
  assert.deepEqual([hireHurdle(state), hireWorker(state)], [{ kind: 'short', missing: { gold: 1 } }, false]);
  state.gold = 1e9;
  assert.ok(hireWorker(state));
  assert.deepEqual([state.kingdom.workers, state.gold, hireHurdle(state)], [2, 1e9 - WORKERS[1].gold, { kind: 'top' }]);
  assert.ok(startUpgrade(state, 'lumber', NOW));
  assert.deepEqual([startUpgrade(state, 'lumber', NOW), hurdle(state, 'lumber')], [false, { kind: 'busy' }], 'no building twice');
  assert.ok(!readyToUpgrade(state).includes('lumber') && readyToUpgrade(state).includes('quarry'));
  assert.ok(startUpgrade(state, 'quarry', NOW + 5000));
  assert.deepEqual([freeWorkers(state.kingdom), readyToUpgrade(state), hurdle(state, 'yard')], [0, [], { kind: 'busy' }]);
  assert.deepEqual(worksOf(state.kingdom, NOW + 10_000).map(({ id, left }) => [id, left]), [['lumber', 20_000], ['quarry', 25_000]]);
  assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + 31_000).map((e) => e.building), ['lumber']);
  assert.deepEqual([freeWorkers(state.kingdom), state.kingdom.works.length], [1, 1]);
  assert.ok(startUpgrade(state, 'yard', NOW + 31_000));
  assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + 1e9).map((e) => [e.building, e.level]), [['quarry', 2], ['yard', 2]], 'both got ready while away');
  assert.deepEqual([hireWorker(state), state.kingdom.workers], [false, WORKERS.length], 'two are the most');
});

test('a save from before the workers keeps its upgrade, and odd numbers of workers and works are repaired', () => {
  const { workers, works, ...old } = at({ hall: 5 });
  const clean = (kingdom) => sanitise({ ...freshProgress(), kingdom }, NOW).kingdom;
  const kept = clean({ ...old, work: { id: 'store', until: NOW + 9000 } });
  assert.deepEqual([kept.workers, kept.works, 'work' in kept], [1, [{ id: 'store', until: NOW + 9000 }], false]);
  assert.deepEqual(clean({ ...old, work: null }).works, []);
  assert.deepEqual([99, 0, -1, 2.9, 'x', null].map((n) => clean(at({ hall: 5 }, { workers: n })).workers), [2, 1, 1, 2, 1, 1]);
  const yard = { id: 'yard', until: NOW }, store = { id: 'store', until: NOW };
  assert.deepEqual(clean(at({ hall: 5 }, { works: [null, yard] })).works, [yard], 'a paid upgrade is not lost behind a broken one');
  assert.deepEqual(clean(at({ hall: 5 }, { workers: 'x', works: [yard, store] })).workers, 2, 'two are at work, so there are two');
  assert.deepEqual([1, 2, 3, 4, 5].map((hall) => clean(at({ hall }, { workers: 3 })).workers), [1, 1, 2, 2, 2]);
  const many = ['store', 'store', 'yard', 'lumber'].map((id) => ({ id, until: NOW }));
  assert.deepEqual(clean(at({ hall: 5 }, { workers: 3, works: many })).works.map(({ id }) => id), ['store', 'yard'], 'no building twice, and never more than there are workers');
});

test('the whole kingdom is about a week for two workers: the hours of work are not less than that by accident', () => {
  const hours = WORKING.flatMap((id) => buildingOf(id).levels.slice(startLevel(id))).reduce((all, { seconds }) => all + seconds, 0) / 3600;
  assert.ok(hours / WORKERS.length > 65 && hours / WORKERS.length < 95, `${hours} hours of work`);
});

test('the frame runs the kingdom, also with another page open, and passes the news on', () => {
  const game = newGame();
  game.kingdom.works = [{ id: 'hall', until: NOW }];
  const seen = [];
  const quiet = { update() {}, draw() {} };
  const parts = { open: 'bag', view: quiet, hud: { update: (_, events) => seen.push(...events) }, nav: quiet, pages: [], now: NOW };
  const events = playFrame(game, 0.1, parts);
  assert.ok(events.some((e) => e.type === 'built') && seen.some((e) => e.type === 'built'));
  assert.ok(game.kingdom.camps.wood > 0);
});

test('the bag holds 40, 50, 60, 70 and 80 items', () => {
  const sizes = [1, 2, 3, 4, 5].map((store) => {
    const game = newGame();
    game.kingdom.levels.store = store;
    while (putInBag(game, { type: 'hat', tier: 1, rank: 'rare' }));
    assert.ok(bagFull(game));
    assert.equal(createGearActions(() => game, () => {}).onTakeOff('fighter', 'hat'), false);
    return game.bag.length;
  });
  assert.deepEqual(sizes, [40, 50, 60, 70, 80]);
});

// ---------- the save ----------

test('a kingdom survives saving, with 80 items in the bag', () => {
  const kingdom = at({ hall: 5, store: 5, lumber: 3 }, { stock: { wood: 9000, stone: 12 }, camps: { wood: 700, stone: 3 }, workers: 2, works: [{ id: 'lumber', until: NOW + 1000 }, { id: 'yard', until: NOW + 2000 }], layout: move(startLayout(), 'watchtower', 21, 21) });
  const progress = { ...freshProgress(), bag: hats(80), nextItem: 81, kingdom };
  assert.deepEqual(sanitise(copy(progress), NOW), progress);
  const played = progressOf(newGame(progress));
  assert.deepEqual([played.kingdom, played.bag], [kingdom, progress.bag]);
  const game = newGame(progress);
  runKingdom(game.kingdom, 0.5, NOW);
  assert.deepEqual(progressOf(game).kingdom, kingdom, 'parts of a piece are not saved, so the camps do not make every autosave new');
  assert.notEqual(newGame(progress).kingdom.stock, progress.kingdom.stock, 'a game never writes in the save');
});

test('an old save gets a new kingdom and keeps everything', () => {
  const { kingdom, ...old } = { ...freshProgress(), stage: 7, cleared: 6, gold: 5000, bag: plain(hats(40)), nextItem: 41 };
  const now = sanitise(copy(old), NOW);
  assert.deepEqual(plain(now), { ...old, kingdom: freshKingdom() });
  assert.deepEqual([now.kingdom.levels.bossGate, now.raids], [0, freshProgress().raids], 'the Boss Gate has to be built first');
});

test('silly times: never further away than the whole upgrade', () => {
  const work = (until, now = NOW) => sanitise({ kingdom: at({ hall: 2 }, { works: [{ id: 'store', until }] }) }, now).kingdom.works[0];
  assert.deepEqual(work(NOW + 10_000), { id: 'store', until: NOW + 10_000 });
  for (const until of [NOW + 1e10, 1e300, Infinity, NaN, 'soon', null, undefined]) assert.equal(work(until).until, NOW + 30_000, String(until));
  assert.equal(work(-5).until, 0);
  assert.equal(work(NOW + 1e10, undefined).until, NOW + 30_000);
  assert.equal(sanitise({ kingdom: at({ hall: 2 }, { works: [{ id: 'store', until: NOW + 1e10 }] }) }).kingdom.works[0].until, NOW + 1e10, 'not checked while the time is not known');
});

test('a tampered or damaged kingdom is repaired part by part, and no item is lost', () => {
  const clean = (kingdom, more) => sanitise({ ...freshProgress(), ...more, kingdom }, NOW);
  for (const odd of [null, 5, [], 'x', {}, { stock: 1, camps: [], levels: 'a', workers: 'x', works: 3, layout: null }]) assert.deepEqual(clean(odd).kingdom, freshKingdom());
  const { kingdom } = clean(at({ hall: 99, lumber: -3, quarry: 2.9 }, { stock: { wood: 1e9, stone: '5' }, camps: { wood: 1e9, stone: -1 } }));
  assert.deepEqual(kingdom.levels, { hall: 5, lumber: 1, quarry: 2, store: 1, bossGate: 0, barracks: 1, yard: 1, camp: 1, watchtower: 1, watchtower2: 0, watchtower3: 0, cannon: 1, cannon2: 0, wall: 1 });
  assert.deepEqual([kingdom.stock, kingdom.camps], [{ wood: 200, stone: 0 }, { wood: campHolds(kingdom, 'wood'), stone: 0 }]);
  // The number of the hall is gone. The Storehouse keeps its level, so 80 items stay 80.
  const saved = clean(at({ hall: 'x', store: 5 }), { bag: hats(80), nextItem: 81 });
  assert.deepEqual([saved.kingdom.levels.hall, saved.bag.length], [5, 80]);
  assert.equal(clean(at({}), { bag: hats(80) }).bag.length, 40 + OVER);
  for (const id of ['forge', 'constructor', 'store', 7]) assert.equal(clean(at({}, { works: [{ id, until: NOW }] })).kingdom.works.length, 0, String(id));
  assert.equal(clean(at({ hall: 5 }, { works: [{ id: 'hall', until: NOW }] })).kingdom.works.length, 0, 'there is no level 6');
});

test('a layout that is not right goes back to the start, a right one stays', () => {
  const clean = (layout) => sanitise({ kingdom: { ...freshKingdom(), layout } }).kingdom.layout;
  const good = move(startLayout(), 'hall', 12, 12);
  assert.deepEqual(clean(copy({ ...good, extra: { x: 1, y: 1 } })), good);
  const { hall, ...missing } = good;
  for (const bad of [missing, { ...good, forge: hall }, { ...good, forge: { x: 23, y: 1 } }, { ...good, watchtower: { x: 2.5, y: 0 } }, { ...good, watchtower: null }, []]) assert.deepEqual(clean(bad), startLayout());
});

test('the page follows the clock of the server, whatever the device says', async (t) => {
  let own = 500;
  let server = NOW;
  const data = { id: 'p-0000000000000000', name: 'Ann', version: SAVE_VERSION, revision: 5, progress: freshProgress() };
  const saves = createSaves({
    getStorage: () => ({ getItem: () => null, setItem() {} }), clock: () => own,
    fetch: async (_, { method }) => Response.json(method === 'PUT' ? { revision: 6, savedAt: '', now: server } : { ...data, now: server }),
  });
  await saves.open();
  t.mock.method(Date, 'now', () => 0);
  own += 2000;
  assert.equal(saves.now(), NOW + 2000);
  server = NOW + 60_000; // the device slept and its own count stood still
  await saves.save({ ...freshProgress(), gold: 5 });
  assert.equal(saves.now(), NOW + 60_000);
});

test('times in words', () => {
  assert.deepEqual([1, 30_000, 59_001, 200_000, 2_700_000, 3_600_000, 10_800_000, 11_000_000].map(timeWords), ['1 s', '30 s', '1 min', '4 min', '45 min', '1 h', '3 h', '3 h 4 min']);
});

test('a Storehouse level that cannot be read never costs items', () => {
  const bag = Array.from({ length: 80 }, (_, i) => ({ id: i + 1, type: 'hat', tier: 1, rank: 'rare' }));
  const good = sanitise({ stage: 5, heroes: {}, bag, kingdom: { ...freshKingdom(), levels: { hall: 5, lumber: 1, quarry: 1, store: 5 } } }, 0);
  assert.equal(good.bag.length, 80);
  for (const store of ['5', undefined, -1, null, 4.7]) {
    const out = sanitise({ ...good, kingdom: { ...good.kingdom, levels: { ...good.kingdom.levels, store } } }, 0);
    assert.equal(out.bag.length, 80, String(store));
    assert.ok(out.kingdom.levels.hall >= out.kingdom.levels.store);
  }
  for (const kingdom of [undefined, null, 'x', []]) assert.equal(sanitise({ ...good, kingdom }, 0).bag.length, 80);
  // A level that can be read counts.
  assert.equal(sanitise({ ...good, kingdom: { ...good.kingdom, levels: { ...good.kingdom.levels, store: 2 } } }, 0).bag.length, 50 + OVER);
});
