// The check of saves: hours of honest play pass, also with the best squad there can be, and made up progress does not.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { START, judge } from '../server/guard.js';
import { CLASSES } from '../src/data/classes.js';
import { typeFor } from './kit.js';
import { GEAR, GEAR_SLOTS } from '../src/data/gear.js';
import { CAMPS } from '../src/data/siege.js';
import { callChest } from '../src/rules/chest.js';
import { changeGear, enterStage, newGame, progressOf, step, takeEvents } from '../src/rules/combat.js';
import { everyone } from '../src/rules/everyone.js';
import { dismantle, weakerItems, wearBest } from '../src/rules/gear.js';
import { WORKING, buildingOf, collect, hireWorker, readyToUpgrade, runKingdom, startUpgrade } from '../src/rules/kingdom.js';
import { payRaid, runRewards } from '../src/rules/raid.js';
import { paySiege } from '../src/rules/siege-reward.js';
import { isCampOpen } from '../src/rules/siege-progress.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { SAVE_VERSION, asideKey, createSaves, sanitise } from '../src/save.js';
import { newClient, startWorld } from './helpers.js';
import { seeded } from './simulate.js';

const T0 = Date.UTC(2026, 0, 1);

// Plays with everything a player can do, much more often than a person could, and saves every so many seconds.
function play(progress, hours, { every = 10, seed = 1, raids = true } = {}) {
  const game = newGame(sanitise(progress), seeded(seed));
  let now = T0, budget = null, before = sanitise(progress, now), saved = now, next = every;
  const refused = [];
  const dt = 1 / 20;
  let least = Infinity;
  for (let t = 0; t < hours * 3600; t += dt) {
    now += dt * 1000;
    step(game, dt);
    runKingdom(game.kingdom, dt, now);
    takeEvents(game);
    if (t < next) continue;
    next += every;
    callChest(game);
    for (const { cls } of everyone(game)) changeGear(game, (g) => wearBest(g, cls));
    if (game.bag.length > 30) dismantle(game, weakerItems(game).map((item) => item.id));
    collect(game.kingdom);
    hireWorker(game);
    for (const id of readyToUpgrade(game)) startUpgrade(game, id, now); // as many as there are workers for
    if (raids && Math.round(t / every) % Math.ceil(60 / every) === 0) {
      const top = Math.max(...everyone(game).map((h) => h.level));
      const camp = CAMPS.filter((one) => isCampOpen(game, one.id) && one.level <= top).at(-1);
      if (camp) paySiege(game, { camp: camp.id, over: { lanterns: 3 }, paid: false });
      if (game.kingdom.levels.bossGate >= 1 && top >= 20) payRaid(game, { id: 'drownedBell', level: 1 }, 100);
    }
    const save = sanitise(progressOf(game), now);
    const answer = judge(before, save, budget, saved, now);
    if (answer.problem) refused.push(`${(t / 3600).toFixed(2)} h: ${answer.problem}`);
    for (const kind of Object.keys(START)) least = Math.min(least, answer.budget[kind] / START[kind]);
    [before, budget, saved] = [save, answer.budget, now];
  }
  return { refused, least, game };
}
function best(stage, level = 55) {
  let id = 1;
  const heroes = Object.fromEntries(Object.keys(CLASSES).map((cls) => {
    const hero = Object.assign(freshHero(cls), { level });
    unlockSkills(hero, 1);
    for (const slot of Object.keys(GEAR_SLOTS)) hero.gear[slot] = { id: id++, type: typeFor(slot, cls), tier: 8, rank: 'legendary', lit: 10 };
    return [cls, hero];
  }));
  return { ...freshProgress(), stage, cleared: Math.max(20, stage - 1), repeat: true, heroes, nextItem: id, lineup: ['rogue', 'mage', 'archer', 'witch'] };
}

test('honest play passes: from the first minute on, with every upgrade, camp and raid that is there', () => {
  for (const seed of [1, 2]) {
    const { refused, game } = play(undefined, 3, { seed });
    assert.deepEqual(refused, []);
    assert.ok(game.cleared >= 5 && game.kingdom.levels.hall >= 2 && game.kingdom.sieges.best.woodcutters === 3, 'and it did all that');
  }
  const { refused, game } = play({ ...best(20), stage: 20 }, 1.5);
  assert.deepEqual(refused, []);
  assert.ok(game.kingdom.levels.bossGate >= 1 && game.raids.drownedBell.wins[1] > 5, 'boss raids too');
});
test('the best squad there can be passes, on easy stages and on the way up', () => {
  for (const stage of [1, 12, 20]) {
    const { refused, least } = play(best(stage), 0.6);
    assert.deepEqual(refused, []);
    assert.ok(least > 0.3, `room to spare: ${least}`);
  }
  assert.deepEqual(play({ ...best(1), cleared: 0, repeat: false, stage: 1 }, 0.5).refused, [], 'and through all stages as fast as possible');
});
test('hours without the server count in full when it is back', () => {
  assert.deepEqual(play(undefined, 2, { every: 7000, seed: 3 }).refused, []);
  // Late in the game, with all camps and a boss raid every hour.
  for (const hours of [1.1, 3, 5]) for (const raid of [0, 5]) {
    const before = { ...best(30, 50), cleared: 30 };
    before.kingdom = sanitise(before).kingdom;
    for (const id of WORKING) before.kingdom.levels[id] = buildingOf(id).levels.length;
    for (const { id } of CAMPS) before.kingdom.sieges.best[id] = 3;
    const was = sanitise(before, T0);
    const game = newGame(structuredClone(was), seeded(1));
    for (let t = 0; t < hours * 3600; t += 60) {
      runRewards(game, 60);
      runKingdom(game.kingdom, 60, T0 + t * 1000);
      paySiege(game, { camp: CAMPS.at(-1).id, over: { lanterns: 3 }, paid: false });
      if (raid && t % 180 === 0) payRaid(game, { id: 'drownedBell', level: raid }, 100);
      if (game.bag.length > 30) dismantle(game, game.bag.map(({ id }) => id));
    }
    const now = T0 + hours * 3600 * 1000;
    assert.equal(judge(was, sanitise(progressOf(game), now), null, T0, now).problem, null, `${hours} h, raid ${raid}`);
  }
});

// ---------- cheats ----------

const honest = () => { const { game } = play(undefined, 0.4, { raids: false }); return sanitise(progressOf(game), T0); };
const base = honest();
const problemOf = (change, seconds = 10, from = base) => {
  const after = structuredClone(from);
  change(after);
  return judge(from, sanitise(after, T0 + seconds * 1000), null, T0, T0 + seconds * 1000).problem;
};

test('several workers: honest upgrades at once pass, but not for free, too fast, or by somebody nobody hired', () => {
  const before = sanitise({ ...best(20), gold: 5e6 }, T0);
  for (const id of WORKING) before.kingdom.levels[id] = 3;
  Object.assign(before.kingdom.levels, { hall: 5, store: 5 });
  Object.assign(before.kingdom.stock, { wood: 15000, stone: 15000 });
  const after = (change, seconds = 10) => {
    const game = newGame(structuredClone(before));
    change(game);
    return judge(before, sanitise(progressOf(game), T0 + seconds * 1000), null, T0, T0 + seconds * 1000).problem;
  };
  const start = (game, ids) => ids.forEach((id) => assert.ok(startUpgrade(game, id, T0), id));
  const two = ['lumber', 'quarry'], full = buildingOf('lumber').levels[3].seconds;
  assert.equal(after((game) => { hireWorker(game); start(game, two); }), null);
  assert.equal(after((game) => { hireWorker(game); start(game, two); runKingdom(game.kingdom, 0, T0 + full * 1000); }, full), null, 'both ready after the time of one');
  assert.match(after((game) => { hireWorker(game); start(game, two); runKingdom(game.kingdom, 0, T0 + full * 1000); }, full / 2), /built too fast/);
  assert.match(after((game) => { start(game, ['lumber']); game.kingdom.levels.quarry = 4; runKingdom(game.kingdom, 0, T0 + full * 1000); }, full), /built too fast/, 'one worker cannot do two at once');
  assert.match(after((game) => { game.kingdom.workers = 2; game.gold += 5e6; }), /gold/, 'a worker costs something');
});

test('an upgrade started with the shorter times of version 27, just before the update, passes once', () => {
  const old = structuredClone({ ...best(20), gold: 5e6 });
  for (const { gear } of Object.values(old.heroes)) for (const slot of Object.keys(gear)) if (GEAR[gear[slot]?.type]?.accessory) gear[slot] = null; // there were none then
  const before = sanitise(old, T0, 27);
  for (const id of WORKING) before.kingdom.levels[id] = 4;
  Object.assign(before.kingdom.levels, { hall: 5, store: 5 });
  Object.assign(before.kingdom.stock, { wood: 15000, stone: 15000 });
  const game = newGame(structuredClone(before));
  assert.ok(startUpgrade(game, 'yard', T0));
  game.kingdom.works[0].until = T0 + 3 * 3600_000; // it was 3 hours, now it is 10
  const problem = (version, now = T0 + 60_000) => judge(before, sanitise(progressOf(game), now), null, T0, now, version).problem;
  assert.deepEqual([problem(27), problem(28)], [null, 'built too fast']);
  runKingdom(game.kingdom, 0, T0 + 3 * 3600_000);
  assert.deepEqual([problem(27, T0 + 3 * 3600_000), problem(27)], [null, 'built too fast'], 'also when it is ready, but not before');
});

test('made up progress is refused', () => {
  assert.equal(problemOf(() => {}), null);
  const cheats = {
    levels: [(p) => { p.heroes.fighter.level += 12; }, /exp/],
    gold: [(p) => { p.gold += 1e7; }, /gold/],
    stages: [(p) => { p.cleared += 6; }, /stages/],
    'better gear': [(p) => { Object.values(p.heroes.fighter.gear).find(Boolean).rank = 'legendary'; }, /changed by itself/],
    'gear out of nowhere': [(p) => { p.bag = [{ id: p.nextItem++, type: 'hat', tier: 8, rank: 'legendary' }]; }, /too good/],
    'an old number': [(p) => { const { id, type } = p.bag[0]; p.bag = [{ id, type: type === 'hat' ? 'shoes' : 'hat', tier: 1, rank: 'legendary' }]; }, /stages/],
    'many finds': [(p) => { p.bag = []; for (let i = 0; i < 39; i++) p.bag.push({ id: p.nextItem++, type: 'hat', tier: 1, rank: 'legendary' }); }, /legends/],
    'finds sold as treasures': [(p) => { p.nextItem += 39; p.gold += 30 * 1_000_000; }, /gold/],
    'an item nobody won': [(p) => { p.kingdom.levels.bossGate = 1; p.raids.drownedBell.owed = 1; }, /nobody won/],
    buildings: [(p) => { for (const id of WORKING) p.kingdom.levels[id] = 3; }, /built too fast/],
    wood: [(p) => { p.kingdom.levels.store = 5; p.kingdom.levels.hall = 5; p.kingdom.stock.wood = 5000; }, /built too fast/],
    camps: [(p) => { p.cleared = Math.max(5, p.cleared); for (const { id } of CAMPS) p.kingdom.sieges.best[id] = 3; }, /lanterns|early/],
  };
  for (const [name, [change, why]] of Object.entries(cheats)) assert.match(String(problemOf(change)), why, name);
  assert.match(problemOf((p) => { p.cleared = 30; }, 20 * 3600), /a boss far too early/, 'waiting does not help');
});
test('small steps do not help: every save spends from the same budget', () => {
  let [before, budget, now] = [base, null, T0];
  let taken = 0;
  for (let i = 0; i < 200; i++) {
    const after = structuredClone(before);
    after.gold += 20000;
    now += 1000;
    const answer = judge(before, after, budget, now - 1000, now);
    if (answer.problem) break;
    [before, budget] = [after, answer.budget];
    taken++;
  }
  assert.ok(taken < 60, String(taken));
});
test('starting fresh is fine, and does not open a way around the check', () => {
  assert.equal(problemOf((p) => { for (const key of Object.keys(p)) delete p[key]; Object.assign(p, freshProgress()); }), null);
  assert.match(problemOf((p) => { Object.assign(p, freshProgress()); p.gold = 1e9; }), /gold/);
});

// ---------- the server ----------

const world = await startWorld({ fair: true });
after(() => world.end());
test('the server puts a save that cannot be true aside, keeps the good one, and tells nobody else', async (t) => {
  t.mock.method(console, 'error', () => {});
  const client = newClient(world);
  await client.signUp('Ann');
  const { data } = await client.call('GET', '/api/save');
  assert.ok(!('budget' in data));
  const put = (progress, seq) => client.call('PUT', '/api/save', { player: data.id, version: SAVE_VERSION, tab: 'tab-12345678', seq, baseRevision: data.revision, progress });
  world.time += 10_000;
  assert.equal((await put({ ...freshProgress(), gold: 5 }, 1)).status, 200);
  const no = await put({ ...freshProgress(), gold: 1e12 }, 2);
  assert.deepEqual([no.status, no.data.code], [409, 'impossible']);
  assert.equal((await client.call('GET', '/api/save')).data.progress.gold, 5);
  await put({ ...freshProgress(), gold: 2e12 }, 3);
  assert.deepEqual(JSON.parse(await world.file(`${data.id}/save.refused.json`)).map(({ why, progress }) => [why, progress.gold]), [['gold', 1e12], ['gold', 2e12]]);
  assert.equal((await put({ ...freshProgress(), gold: 6 }, 4)).status, 200, 'and it goes on');
});

test('the page: packed saves arrive, calm ones wait, and after a refusal the good save counts', async (t) => {
  t.mock.method(console, 'error', () => {});
  const client = newClient(world);
  await client.signUp('Bob');
  const kept = new Map();
  const sent = [];
  let clock = 0;
  const stopped = [];
  const saves = createSaves({
    getStorage: () => ({ getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) }),
    onStopped: (words) => stopped.push(words), clock: () => clock, packs: true,
    fetch: async (path, options) => {
      if (options.method === 'PUT') sent.push(options.headers['Content-Encoding'] ?? 'plain');
      const origin = `http://127.0.0.1:${world.port}`;
      return fetch(origin + path, { ...options, headers: { ...options.headers, origin, cookie: [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ') } });
    },
  });
  const gold = (n) => ({ ...freshProgress(), gold: n });
  const { id } = (await client.call('GET', '/api/save')).data;
  const there = async () => (await client.call('GET', '/api/save')).data.progress.gold;
  await saves.open();
  clock += 20_000;
  await saves.save(gold(1), { calm: true });
  clock += 3000;
  await saves.save(gold(2), { calm: true });
  assert.deepEqual([await there(), sent.length], [1, 1], 'the second one waits');
  await saves.save(gold(3));
  assert.equal(await there(), 3, 'what matters goes at once');
  await saves.save(gold(4), { closing: true });
  assert.deepEqual([await there(), sent.join()], [4, 'gzip,gzip,plain']);
  await saves.save(gold(1e12));
  assert.match(stopped[0], /cannot have happened/);
  assert.equal(JSON.parse(kept.get(asideKey(id)))[0].progress.gold, 1e12, 'kept here too');
  assert.equal((await saves.open()).progress.gold, 4);
});

test('a packed body that unpacks into something huge, or into nothing, is turned away', async () => {
  const client = newClient(world);
  await client.signUp('Cat');
  const post = (body, how = 'gzip') => fetch(`http://127.0.0.1:${world.port}/api/save`, { method: 'PUT', body, headers: {
    'content-type': 'application/json', 'content-encoding': how, origin: `http://127.0.0.1:${world.port}`, cookie: [...client.jar].map(([k, v]) => `${k}=${v}`).join('; ') } });
  assert.equal((await post(gzipSync(Buffer.alloc(20 * 1024 * 1024, 32)))).status, 413);
  assert.equal((await post(Buffer.from('not packed'))).status, 400);
  assert.equal((await post(gzipSync('{}'), 'br')).status, 415);
});

test('the first save after bonus lines came: other lines on the same old gear are no cheating, but they are from then on', () => {
  const now = T0 + 60_000;
  const old = (id, tier = 3) => ({ id, type: 'hat', tier, rank: 'epic' });
  const save = (worn, inBag) => ({ stage: 20, cleared: 20, nextItem: 50, gold: 10, bag: [inBag], heroes: Object.fromEntries(['fighter', 'rogue', 'mage', 'archer'].map((cls, i) => [cls, { ...freshHero(cls), level: 24, gear: i ? {} : { hat: worn } }])) });
  // The page swapped two hats that the server file has the other way round, both from before version 27.
  let differs = 0;
  for (let id = 1; id < 20; id++) {
    const [file, page] = [[old(id), old(id + 20)], [old(id + 20), old(id)]].map((two) => sanitise(save(...two), now, 26));
    if (judge(file, page, null, T0, now).problem) differs++;
    assert.equal(judge(file, page, null, T0, now, 26).problem, null, `hat ${id}`);
    const better = structuredClone(page);
    better.bag[0].tier = 8;
    assert.ok(judge(file, better, null, T0, now, 26).problem, 'a better hat still counts');
  }
  assert.ok(differs > 0, 'this did happen');
});
