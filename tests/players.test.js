import { sanitise } from '../src/save.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanName, createPlayers } from '../server/players.js';
import { SAVE_VERSION } from '../src/save.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { freshProgress } from '../src/rules/team.js';

const base = await fs.mkdtemp(join(tmpdir(), 'story-players-'));
after(() => fs.rm(base, { recursive: true, force: true }));

let count = 0;
function setup(options) {
  const dir = join(base, String(count++));
  const players = createPlayers(dir, { fair: false, ...options }); // most tests here just make up some progress, see guard.test.js
  return {
    dir, players,
    main: (id) => join(dir, id, 'save.json'),
    previous: (id) => join(dir, id, 'save.previous.json'),
  };
}
const progress = (gold, stage = 1) => ({ ...freshProgress(), gold, stage });
const put = (baseRevision, gold, seq = 1, tab = 'tab-aaaaaa') => ({ version: SAVE_VERSION, tab, seq, baseRevision, progress: progress(gold) });
const code = (expected) => (error) => error.code === expected;

test('two players keep separate progress, also after a restart', async () => {
  const { dir, players } = setup();
  assert.deepEqual(await players.list(), []);
  const ann = await players.create('Ann');
  const bob = await players.create('Bob');
  await players.write(ann.id, put(ann.revision, 11));
  await players.write(bob.id, put(bob.revision, 22));
  const again = createPlayers(dir);
  assert.equal((await again.load(ann.id)).progress.gold, 11);
  assert.equal((await again.load(bob.id)).progress.gold, 22);
  const list = await again.list();
  assert.deepEqual(list.map((p) => p.name).sort(), ['Ann', 'Bob']);
  assert.deepEqual(list[0].levels, { fighter: 1, rogue: 1, mage: 1, archer: 1 });
});

test('names are tidied and checked, and never become part of a path', async () => {
  const { dir, players } = setup();
  assert.equal(cleanName('  Zoë 🏮 '), 'Zoë 🏮');
  assert.equal(cleanName('🏮'.repeat(20)).length, 40);
  for (const bad of ['', '   ', 'x'.repeat(21), 'a\nb', 'a\0b', 'a\u202eb', 'a\u200bb', '\ud800', null, 5, {}, undefined]) {
    assert.throws(() => cleanName(bad), code('name'), JSON.stringify(bad));
  }
  const player = await players.create('../../evil');
  assert.match(player.id, /^p-[0-9a-f]{16}$/);
  assert.deepEqual(await fs.readdir(dir), [player.id]);
});

test('made-up ids never reach the disk', async () => {
  const { players } = setup();
  await players.create('Ann');
  for (const id of ['', '..', '../x', '..\\x', 'p-0123456789ABCDEF', 'p-0123456789abcdef/..', 'p-0123456789abcdef\n', 'con', null, ['p-0123456789abcdef'], 'p-0123456789abcdef']) {
    await assert.rejects(players.load(id), code('missing'), String(id));
    await assert.rejects(players.write(id, put(1, 1)), code('missing'), String(id));
  }
});

test('stored progress is always valid', async () => {
  const { players } = setup();
  const ann = await players.create('Ann');
  const made = await players.write(ann.id, { ...put(ann.revision, 1), progress: { stage: 9999, gold: -5, heroes: { mage: { level: 900 } } } });
  Object.assign(ann, await players.load(ann.id));
  assert.equal(ann.revision, made.revision);
  assert.deepEqual([ann.progress.stage, ann.progress.gold, ann.progress.heroes.mage.level], [30, 0, 60]);
  for (const bad of [undefined, null, {}, [], 'x', { stage: 1 }]) {
    await assert.rejects(players.write(ann.id, { ...put(ann.revision, 1), progress: bad }), code('bad'));
  }
  for (const bad of [{ tab: '../x' }, { tab: 5 }, { seq: 0 }, { seq: 1.5 }, { baseRevision: '1' }]) {
    await assert.rejects(players.write(ann.id, { ...put(ann.revision, 1), ...bad }), code('bad'));
  }
  await assert.rejects(players.write(ann.id, { ...put(ann.revision, 1), version: 99 }), code('version'));
});

test('a damaged save falls back, and never replaces the good previous copy', async () => {
  for (const damage of ['', '{"version":1,"na', '\0\0\0\0', '[]', '{"version":1,"name":"Ann","revision":5}']) {
    const { players, main, previous } = setup();
    const ann = await players.create('Ann');
    const one = await players.write(ann.id, put(ann.revision, 1, 1));
    await players.write(ann.id, put(one.revision, 2, 2));
    await fs.writeFile(main(ann.id), damage);
    const good = await fs.readFile(previous(ann.id), 'utf8');

    const back = await players.load(ann.id);
    assert.deepEqual([back.progress.gold, back.recovered], [1, true]);
    const saved = await players.write(ann.id, put(back.revision, 3, 1, 'tab-bbbbbb'));
    assert.equal(await fs.readFile(previous(ann.id), 'utf8'), good);
    assert.deepEqual([(await players.load(ann.id)).progress.gold, (await players.load(ann.id)).recovered], [3, false]);
    assert.ok(saved.revision > back.revision + 1, 'the lost revision number is not used again');
  }
});

test('a missing main file also falls back, and a brand new player already has a spare', async () => {
  const { players, main, previous } = setup();
  const ann = await players.create('Ann');
  assert.deepEqual(JSON.parse(await fs.readFile(previous(ann.id), 'utf8')).progress, sanitise(undefined));
  await players.write(ann.id, put(ann.revision, 77, 1));
  await players.write(ann.id, put(ann.revision, 78, 2));
  await fs.rm(main(ann.id));
  assert.equal((await players.load(ann.id)).progress.gold, 77);
});

test('both copies damaged: says so, changes nothing, and other players still work', async () => {
  const { dir, players, main, previous } = setup();
  const ann = await players.create('Ann');
  await players.create('Bob');
  await fs.writeFile(main(ann.id), '{oops');
  await fs.writeFile(previous(ann.id), '');
  await fs.mkdir(join(dir, 'p-00000000000000ff')); // a crash during "add player" leaves an empty folder
  await fs.writeFile(join(dir, 'notes.txt'), 'hi');
  await assert.rejects(players.load(ann.id), code('damaged'));
  await assert.rejects(players.write(ann.id, put(ann.revision, 5)), code('damaged'));
  assert.equal(await fs.readFile(main(ann.id), 'utf8'), '{oops');
  const list = await players.list();
  assert.equal(list.length, 2);
  assert.equal(list[0].name, 'Bob');
  assert.match(list[1].problem, /damaged/);
});

test('a step 1b save with a movedFrom mark still loads, and keeps the mark', async () => {
  const { players, main } = setup();
  const ann = await players.create('Ann');
  await fs.writeFile(main(ann.id), JSON.stringify({ ...ann, movedFrom: 'abc123' }));
  await players.write(ann.id, put(ann.revision, 5));
  assert.deepEqual([(await players.load(ann.id)).progress.gold, (await players.load(ann.id)).movedFrom], [5, 'abc123']);
});

test('a save from a newer game version is left alone', async () => {
  const { players, main } = setup();
  const ann = await players.create('Ann');
  const text = JSON.stringify({ version: SAVE_VERSION + 1, name: 'Ann', shape: 'unknown' });
  await fs.writeFile(main(ann.id), text);
  await assert.rejects(players.load(ann.id), code('newer'));
  await assert.rejects(players.write(ann.id, put(ann.revision, 5)), code('newer'));
  assert.equal(await fs.readFile(main(ann.id), 'utf8'), text);
  const [listed] = await players.list();
  assert.equal(listed.name, 'Ann');
  assert.match(listed.problem, /newer/);
});

test('saves based on an old revision are refused', async () => {
  const { players } = setup();
  const ann = await players.create('Ann');
  await players.write(ann.id, put(ann.revision, 10, 1, 'tab-aaaaaa'));
  await assert.rejects(players.write(ann.id, put(ann.revision, 5, 1, 'tab-bbbbbb')), code('conflict'));
  assert.equal((await players.load(ann.id)).progress.gold, 10);
});

test('one tab may repeat a save, follow a lost reply, or have saves arrive out of order', async () => {
  const { players } = setup();
  const ann = await players.create('Ann');
  const first = await players.write(ann.id, put(ann.revision, 1, 1));
  assert.deepEqual(await players.write(ann.id, put(ann.revision, 1, 1)), first, 'a repeat changes nothing');
  await players.write(ann.id, put(ann.revision, 3, 3));
  await players.write(ann.id, put(ann.revision, 2, 2));
  assert.equal((await players.load(ann.id)).progress.gold, 3);
});

test('many saves at once: exactly one wins and the file stays whole', async () => {
  const { players } = setup();
  const ann = await players.create('Ann');
  const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) => players.write(ann.id, put(ann.revision, i + 1, 1, `tab-number-${i}`))));
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.ok(results.filter((r) => r.status === 'rejected').every((r) => r.reason.code === 'conflict'));
  const winner = results.findIndex((r) => r.status === 'fulfilled');
  const now = await players.load(ann.id);
  assert.deepEqual([now.progress.gold, now.recovered], [winner + 1, false]);
});

test('a busy file is retried; a real disk failure leaves the old save in place', async () => {
  let failures = 0;
  let error = 'EPERM';
  const { players } = setup({
    rename: async (from, to) => {
      if (failures > 0) { failures--; throw Object.assign(new Error(error), { code: error }); }
      return fs.rename(from, to);
    },
  });
  const ann = await players.create('Ann');
  failures = 2;
  const one = await players.write(ann.id, put(ann.revision, 1, 1));
  assert.equal((await players.load(ann.id)).progress.gold, 1);
  failures = 1;
  error = 'ENOSPC';
  await assert.rejects(players.write(ann.id, put(one.revision, 2, 2)), code('ENOSPC'));
  assert.equal((await players.load(ann.id)).progress.gold, 1);
  await players.write(ann.id, put(one.revision, 2, 2)); // and the queue is not stuck
  assert.equal((await players.load(ann.id)).progress.gold, 2);
});

for (const version of [1, 2, 3, 4, 5, 6, 7, 8]) test(`version ${version} saves and their previous copies are upgraded, and a page from before is refused`, async () => {
  const { players, main, previous } = setup();
  const ann = await players.create('Ann');
  const old = (gold) => {
    const { bag, nextItem, cleared, best, began, auto, chest, ...rest } = progress(gold, 11);
    for (const hero of Object.values(rest.heroes)) { if (version === 1) delete hero.gear; if (version < 4) delete hero.manual; hero.level = 24; }
    rest.heroes.fighter.equipped = ['heavySwing', 'shieldBump', 'standFirm', 'wideSweep'];
    if (version >= 2) Object.assign(rest, { bag, nextItem });
    if (version >= 3) Object.assign(rest, { cleared: 10, best, began });
    if (version === 4) rest.autoAll = true;
    if (version >= 5) Object.assign(rest, { auto, chest });
    return JSON.stringify({ version, name: 'Ann', revision: ann.revision, savedAt: ann.savedAt, writer: null, progress: rest });
  };
  await fs.writeFile(main(ann.id), old(20));
  await fs.writeFile(previous(ann.id), old(10));
  const now = await players.load(ann.id);
  assert.deepEqual([now.version, now.progress.stage, now.progress.gold, now.progress.heroes.mage.level, now.progress.bag, now.progress.cleared], [SAVE_VERSION, 11, 20, 24, [], 10]);
  assert.deepEqual(now.progress.heroes.fighter.equipped, ['shieldThrow', 'shieldBump', 'standFirm', 'wideSweep'], 'the strong hit leaves the bar');
  assert.deepEqual(now.progress.heroes.mage.equipped, ['warmGlow', 'iceLantern', null, null], 'the skill of level 16 comes into a free place');
  assert.deepEqual([now.progress.auto, now.progress.chest], [true, { count: 0, exp: 0, stage: null }]);

  await assert.rejects(players.write(ann.id, { ...put(ann.revision, 99), version }), (e) => e.code === 'version' && /Reload the page/.test(e.message));
  assert.equal(await fs.readFile(main(ann.id), 'utf8'), old(20), 'nothing was written');

  await fs.writeFile(main(ann.id), '{oops');
  const back = await players.load(ann.id);
  assert.deepEqual([back.recovered, back.version, back.progress.gold], [true, SAVE_VERSION, 10]);
});

test('a save from when heroes joined later is read, the new heroes are kept, and a page from before cannot throw them away', async () => {
  const { players, main } = setup();
  const ann = await players.create('Ann');
  await fs.writeFile(main(ann.id), JSON.stringify({ version: 21, name: 'Ann', revision: ann.revision, savedAt: ann.savedAt, writer: null, progress: { ...progress(20, 9), cleared: 8 } }));
  const loaded = await players.load(ann.id);
  assert.deepEqual([loaded.recovered, loaded.progress.gold, loaded.progress.cleared], [false, 20, 8]);
  const joined = progressOf(newGame(loaded.progress));
  assert.ok(joined.heroes.witch);
  const { revision } = await players.write(ann.id, { ...put(loaded.revision, 0), progress: joined });
  const kept = async () => progressOf(newGame((await players.load(ann.id)).progress));
  assert.deepEqual(await kept(), joined);
  const { witch, ...others } = joined.heroes;
  await assert.rejects(players.write(ann.id, { ...put(revision, 0, 2), version: 21, progress: { ...joined, heroes: others } }), code('version'));
  assert.deepEqual((await kept()).heroes.witch, witch);
});
