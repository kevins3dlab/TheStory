// Account storage, the limits, and the owner's command.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAccounts } from '../server/accounts.js';
import { holdFolder } from '../server/files.js';
import { createLimits } from '../server/limits.js';
import { createPlayers } from '../server/players.js';
import { SAVE_VERSION } from '../src/save.js';
import { freshProgress } from '../src/rules/team.js';
import { runCommand } from '../tools/accounts.js';
import { CHEAP, PASSWORD, newClient, startWorld, tempFolder } from './helpers.js';

const folders = [];
after(() => Promise.all(folders.map((dir) => rm(dir, { recursive: true, force: true }))));
async function setup(options = { hashing: CHEAP }) {
  const dir = await tempFolder();
  folders.push(dir);
  const players = createPlayers(dir);
  const accounts = createAccounts(dir, players, options);
  await accounts.prepare();
  const owner = async (...args) => {
    const lines = [];
    const exit = await runCommand(args, { dir, print: (text) => lines.push(text), hashing: CHEAP });
    return { exit, text: lines.join('\n') };
  };
  return { dir, players, accounts, owner, file: (name) => readFile(join(dir, name), 'utf8') };
}
const code = (expected) => (error) => error.code === expected;

test('real passwords are stored with strong scrypt, a salt each, and the recipe next to it', async () => {
  const { accounts, file } = await setup({});
  await accounts.create('Ann', PASSWORD);
  await accounts.create('Bob', PASSWORD);
  const [ann, bob] = JSON.parse(await file('accounts.json')).accounts.map((a) => a.password);
  assert.deepEqual([ann.N, ann.r, ann.p], [131072, 8, 1]);
  assert.match(ann.salt, /^[0-9a-f]{32}$/);
  assert.match(ann.hash, /^[0-9a-f]{64}$/);
  assert.notEqual(ann.salt, bob.salt);
  assert.notEqual(ann.hash, bob.hash);
  assert.equal((await accounts.check('ANN', PASSWORD)).name, 'Ann');
  assert.equal(await accounts.check('Ann', `${PASSWORD}!`), null);

  const time = async (name) => {
    const start = performance.now();
    for (let i = 0; i < 3; i++) await accounts.check(name, 'wrong password');
    return performance.now() - start;
  };
  const [known, unknown] = [await time('Ann'), await time('Nobody')];
  assert.ok(unknown > known / 3 && unknown < known * 3, `${known} and ${unknown} ms`);
});

test('a password hashed with an older recipe keeps working', async () => {
  const { dir, players, accounts } = await setup();
  await accounts.create('Ann', PASSWORD);
  const later = createAccounts(dir, players, { hashing: { N: 64, r: 2, p: 1 } });
  assert.equal((await later.check('Ann', PASSWORD)).name, 'Ann');
});

test('passwords: 10 to 128 characters, spaces and emoji count', async () => {
  const { accounts } = await setup();
  await accounts.create('Ann', '🏮'.repeat(10));
  await accounts.create('Bob', 'x'.repeat(128));
  await accounts.create('Cat', 'caf\u00e9 caf\u00e9 caf\u00e9');
  assert.ok(await accounts.check('Cat', 'cafe\u0301 cafe\u0301 cafe\u0301'), 'the same letters typed in another way');
  for (const bad of ['x'.repeat(9), '🏮'.repeat(9), 'x'.repeat(129), `${'x'.repeat(12)}\ud800`]) {
    await assert.rejects(accounts.create('Dan', bad), code('password'));
  }
});

test('too many password checks at once are turned away', async () => {
  const { accounts } = await setup({ hashing: { N: 16384, r: 8, p: 1 } }); // slow enough to pile up, also on a busy computer
  const results = await Promise.allSettled(Array.from({ length: 60 }, () => accounts.check('Ann', PASSWORD)));
  const refused = results.filter((r) => r.status === 'rejected');
  assert.ok(refused.length > 0 && refused.length < 60);
  assert.ok(refused.every((r) => r.reason.code === 'slow' && r.reason.retryAfter > 0));
  const crowd = Promise.allSettled(Array.from({ length: 60 }, () => accounts.check('Ann', PASSWORD)));
  await accounts.check('Ann', PASSWORD, true); // a browser that logged in before has a line of its own
  await crowd;
  assert.equal(await accounts.check('Ann', PASSWORD), null, 'and it recovers');
});

test('a missing account file is only normal on the first start', async () => {
  const { dir, accounts, file } = await setup();
  await accounts.create('Ann', PASSWORD);
  const [invite, previous] = [await file('invite-code.txt'), await file('accounts.previous.json')];
  await rm(join(dir, 'accounts.json'));
  await assert.rejects(accounts.prepare(), code('accounts'));
  await assert.rejects(accounts.check('Ann', PASSWORD), code('accounts'));
  await assert.rejects(accounts.create('Ann', PASSWORD), code('accounts'));
  assert.deepEqual([await file('invite-code.txt'), await file('accounts.previous.json')], [invite, previous]);
  assert.ok(!(await readdir(dir)).includes('accounts.json'));
});

test('limits count, forget after a while, and never grow without end', () => {
  let time = 0;
  const limits = createLimits(() => time);
  for (let i = 0; i < 10; i++) limits.take(['pair', 'ann']);
  assert.throws(() => limits.take(['pair', 'ann'], ['address', '1.2.3.4']), (e) => e.code === 'slow' && e.retryAfter === 900);
  limits.take(['pair', 'bob'])(); // taken and given back
  assert.equal(limits.size(), 1, 'a refused try counts nowhere');
  time += 15 * 60 * 1000;
  limits.take(['pair', 'ann']);
  for (let i = 0; i < 12_000; i++) limits.take(['address', String(i)]);
  assert.ok(limits.size() <= 10_001);
});

test('owner command: list, codes and help', async () => {
  const { dir, players, accounts, owner } = await setup();
  await accounts.create('Ann', PASSWORD);
  const loose = await players.create('Zoë 1b');
  await players.write(loose.id, { version: SAVE_VERSION, tab: 'tab-aaaaaa', seq: 1, baseRevision: loose.revision, progress: { ...freshProgress(), stage: 5 } });
  const { text } = await owner('list');
  assert.match(text, /Accounts:\n {2}Ann {2}p-/);
  assert.match(text, new RegExp(`without an account:\n {2}${loose.id} {2}"Zoë 1b" {2}stage 1-5, Fighter 1`));
  const first = (await owner('code')).text;
  assert.match(first, /Invite code: \S{14}$/);
  assert.equal((await owner('new-code')).exit, 0);
  assert.notEqual((await owner('code')).text, first);
  for (const args of [[], ['nope'], ['reset'], ['adopt', 'Ann'], ['list', 'x'], ['toString']]) {
    const help = await owner(...args);
    assert.deepEqual([help.exit, /Use: npm run accounts/.test(help.text)], [1, true]);
  }
  await writeFile(join(dir, 'accounts.json'), '{oops');
  for (const args of [['list'], ['reset', 'Ann'], ['adopt', 'Ann', loose.id]]) assert.match((await owner(...args)).text, /damaged. Nothing was changed/);
  assert.equal(await readFile(join(dir, 'accounts.json'), 'utf8'), '{oops');
});

test('owner command: reset a password, and move a step 1b player into an account and back', async () => {
  const world = await startWorld();
  try {
    const owner = async (...args) => {
      const lines = [];
      const exit = await runCommand(args, { dir: world.dir, print: (t) => lines.push(t), hashing: CHEAP });
      return { exit, text: lines.join('\n') };
    };
    const ann = newClient(world);
    const { id } = (await ann.signUp('Ann')).data;
    await newClient(world).signUp('Bob');
    const players = createPlayers(world.dir);
    const old = await players.create('Old');
    await players.write(old.id, { version: SAVE_VERSION, tab: 'tab-aaaaaa', seq: 1, baseRevision: old.revision, progress: { ...freshProgress(), gold: 777 } });
    const files = async () => Promise.all([id, old.id].flatMap((p) => ['save.json', 'save.previous.json'].map((f) => world.file(join(p, f)))));
    const before = await files();

    assert.equal((await owner('adopt', 'Ann', 'p-0123456789abcdef')).exit, 1);
    assert.equal((await owner('adopt', 'Ann', '../evil')).exit, 1);
    assert.equal((await owner('adopt', 'Nobody', old.id)).exit, 1);
    assert.match((await owner('adopt', 'Bob', id)).text, /already belongs to Ann/);
    assert.equal((await ann.call('GET', '/api/me')).status, 200);

    const moved = await owner('adopt', 'ann', old.id);
    assert.ok(moved.text.includes(`adopt Ann ${id}`));
    assert.equal((await ann.call('GET', '/api/me')).status, 401, 'an open game cannot write into the other player');
    await ann.logIn('Ann');
    const now = (await ann.call('GET', '/api/save')).data;
    assert.deepEqual([now.id, now.name, now.progress.gold], [old.id, 'Ann', 777]);
    assert.deepEqual(await files(), before, 'no save file was changed');
    assert.equal((await owner('adopt', 'Ann', id)).exit, 0);
    await ann.logIn('Ann');
    assert.equal((await ann.call('GET', '/api/me')).data.id, id);

    const temporary = (await owner('reset', 'Ann')).text.match(/: (\S{19})\n/)[1];
    assert.equal((await ann.call('GET', '/api/me')).status, 401);
    assert.equal((await ann.logIn('Ann')).status, 401);
    assert.equal((await ann.logIn('Ann', temporary)).status, 200);
    assert.equal((await owner('reset', 'Nobody')).exit, 1);
  } finally {
    await world.end();
  }
});

test('one program at a time holds a users folder', async () => {
  const { dir, owner } = await setup();
  const letGo = await holdFolder(dir);
  assert.equal(await holdFolder(`${dir}/.`), null);
  for (const args of [['new-code'], ['reset', 'Ann'], ['adopt', 'Ann', 'p-0123456789abcdef']]) {
    const { exit, text } = await owner(...args);
    assert.deepEqual([exit, /server is running/.test(text)], [1, true]);
  }
  assert.equal((await owner('code')).exit, 0, 'looking is fine');
  await letGo();
  assert.equal((await owner('new-code')).exit, 0);
});

test('the real server holds its folder, says no secrets, and lets go when it is killed', async () => {
  const { dir, owner } = await setup();
  const run = (env = {}) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../serve.js', import.meta.url))], { env: { ...process.env, USERS_DIR: dir, ...env } });
    child.text = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (part) => { child.text += part; });
    child.done = new Promise((done) => { child.once('exit', done); });
    return child;
  };
  // A port that was free a moment ago.
  const spare = await startWorld();
  const PORT = String(spare.port);
  await spare.end();
  const first = run({ PORT });
  try {
    while (!first.text.includes('invite code') && first.exitCode === null) await new Promise((done) => { setTimeout(done, 20); });
    assert.match(first.text, /running at/);
    assert.ok(!first.text.includes((await readFile(join(dir, 'invite-code.txt'), 'utf8')).trim()));
    const lone = run({ PORT, PUBLIC_ORIGIN: 'https://game.example.com' });
    assert.equal(await lone.done, 1);
    assert.match(lone.text, /CLIENT_IP_HEADER/);
    const second = run({ PORT });
    assert.equal(await second.done, 1);
    assert.match(second.text, /same users folder/);
    assert.match((await owner('new-code')).text, /server is running/);
  } finally {
    first.kill('SIGKILL');
    await first.done;
  }
  assert.equal((await owner('new-code')).exit, 0);
  await writeFile(join(dir, 'accounts.json'), '{oops');
  const broken = run({ PORT });
  assert.equal(await broken.done, 1);
  assert.match(broken.text, /did not start and nothing was changed/);
});

test('a password can be changed while many others are logging in', async () => {
  const { accounts } = await setup({ hashing: CHEAP });
  await accounts.create('Ann', PASSWORD);
  let busy = true;
  const crowd = Array.from({ length: 15 }, async () => { while (busy) await accounts.check('Ann', PASSWORD).catch(() => {}); });
  try {
    for (let i = 0; i < 15; i++) await accounts.setPassword('Ann', `brand new words ${i}`);
  } finally {
    busy = false;
    await Promise.all(crowd);
  }
  assert.ok(await accounts.check('Ann', 'brand new words 14'));
});
