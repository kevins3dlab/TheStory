// The chat over HTTP, with several players at once: who may read, write, delete and mute.
import assert from 'node:assert/strict';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { KEEP, MAX_TEXT, SPEED, cleanText, createChat } from '../server/chat.js';
import { createAccounts } from '../server/accounts.js';
import { createPlayers } from '../server/players.js';
import { runCommand } from '../tools/accounts.js';
import { newClient, startWorld, tempFolder } from './helpers.js';

const world = await startWorld();
after(() => world.end());

async function join1(name) {
  const client = newClient(world);
  assert.equal((await client.signUp(name)).status, 200);
  const post = (what, body) => client.call('POST', `/api/chat/${what}`, { as: name, ...body });
  return {
    name, client, post,
    write: (text, to = null) => { world.time += 11_000; return post('write', { to, text }); }, // never too fast
    news: async (since = 0) => (await client.call('GET', `/api/chat?after=${since}`)).data,
  };
}
const texts = ({ messages }) => messages.map((m) => m.text);
const [ann, bob, cat] = [await join1('Ann'), await join1('Bob'), await join1('Cat')];

test('nobody without an account, and only from the game itself', async () => {
  const stranger = newClient(world);
  for (const [method, path] of [['GET', '/api/chat'], ['POST', '/api/chat/write'], ['POST', '/api/chat/delete'], ['POST', '/api/chat/mute'], ['POST', '/api/chat/seen']]) {
    assert.equal((await stranger.call(method, path, method === 'GET' ? undefined : { as: 'Ann', to: null, text: 'x' })).status, 401, path);
  }
  const away = await ann.client.call('POST', '/api/chat/write', { as: 'Ann', to: null, text: 'x' }, { origin: 'http://evil.example' });
  assert.equal(away.status, 403);
  assert.equal((await ann.client.call('POST', '/api/chat/write', { as: 'Bob', to: null, text: 'x' })).data.code, 'switched');
  assert.equal((await ann.client.call('GET', '/api/chat/write')).status, 405);
  assert.equal((await ann.client.call('POST', '/api/chat/__proto__', {})).status, 404);
});

test('the world is for everybody, a private chat only for the two, and nobody learns player ids', async () => {
  const start = (await ann.news()).last;
  assert.equal((await ann.write('Hello all 🐸')).status, 200);
  assert.equal((await ann.write('psst', 'bOB')).data.with, 'Bob', 'capitals do not matter');
  assert.deepEqual(texts(await ann.news(start)), ['Hello all 🐸', 'psst']);
  assert.deepEqual(texts(await cat.news(start)), ['Hello all 🐸']);
  const his = await bob.news(start);
  assert.deepEqual(his.messages.map(({ from, mine, with: who, text }) => [from, mine, who, text]), [['Ann', false, null, 'Hello all 🐸'], ['Ann', false, 'Ann', 'psst']]);
  assert.ok(!/p-[0-9a-f]{16}/.test(JSON.stringify(his)));
  assert.deepEqual(texts(await bob.news(his.last)), [], 'only what is new');
  assert.equal((await bob.news(1e9)).all, true, 'a page from before a backup starts again');
  assert.equal((await ann.write('x', 'Nobody-here')).status, 404);
  assert.equal((await ann.write('x', 'Ann')).status, 400);
  for (const to of [undefined, 5, {}, ['Bob'], '__proto__']) assert.equal((await ann.post('write', { to, text: 'x' })).status, 404, String(to));
});

test('unread messages are counted until they are seen, on every device', async () => {
  const before = await cat.news();
  await cat.post('seen', { with: null, id: before.last });
  assert.deepEqual((await cat.news()).unread, []);
  await bob.write('one');
  await bob.write('two', 'Cat');
  await bob.write('three', 'Cat');
  await cat.write('mine does not count');
  const now = await cat.news();
  assert.deepEqual(now.unread, [{ with: null, count: 1 }, { with: 'Bob', count: 2 }]);
  await cat.post('seen', { with: 'Bob', id: now.messages.filter((m) => m.with === 'Bob').at(-1).id });
  assert.deepEqual((await cat.news()).unread, [{ with: null, count: 1 }]);
  for (const id of [-1, 1e9, 'x', null, 1.5]) assert.equal((await cat.post('seen', { with: null, id })).status, 400);
  const dan = await join1('Dan');
  assert.deepEqual((await dan.news()).unread, [], 'the old talk is not news for somebody new');
});

test('deleting: the own ones, the host the world, and never what somebody else wrote in private', async () => {
  const [open, hidden] = [(await bob.write('oops')).data, (await bob.write('secret', 'Cat')).data];
  const { last } = await cat.news();
  assert.equal((await ann.post('delete', { id: open.id })).status, 403);
  assert.equal((await ann.post('delete', { id: hidden.id })).status, 404, 'as if it was not there');
  assert.equal((await cat.post('delete', { id: hidden.id })).status, 403);
  for (const id of [null, 'x', {}, -1]) assert.equal((await ann.post('delete', { id })).status, 404);

  await createAccounts(world.dir, createPlayers(world.dir)).setHost('Ann', true);
  assert.equal((await ann.news()).host, true);
  assert.equal((await bob.news()).host, false);
  assert.equal((await ann.post('delete', { id: open.id })).status, 200);
  assert.equal((await ann.post('delete', { id: hidden.id })).status, 404, 'also for the host');
  assert.deepEqual((await cat.news(last)).messages.map(({ id, gone, text }) => [id, gone, text]), [[open.id, true, '']], 'pages hear about it');
  assert.ok(!(await world.file('chat.json')).includes('oops'), 'the words are really gone');
  assert.equal((await bob.post('delete', { id: hidden.id })).status, 200);
  assert.ok(!texts(await cat.news()).includes('secret'));
});

test('muted: nothing is seen, the other one is not told, and it can be taken back', async () => {
  assert.equal((await cat.post('mute', { name: 'bob', on: true })).status, 200);
  const sent = await bob.write('are you there?', 'Cat');
  assert.equal(sent.status, 200);
  await bob.write('hey world');
  const now = await cat.news();
  assert.deepEqual([now.muted, now.messages.some((m) => m.from === 'Bob'), now.unread.some((u) => u.with === 'Bob')], [['Bob'], false, false]);
  assert.match((await cat.write('hi', 'Bob')).data.message, /Unmute/);
  await cat.post('mute', { name: 'Bob', on: false });
  assert.ok(texts(await cat.news()).includes('are you there?'));
  assert.equal((await cat.post('mute', { name: 'Cat', on: true })).status, 400);
});

test('not too fast, and only for whoever writes a lot', async () => {
  world.time += 60_000;
  for (let i = 0; i < SPEED[0].most; i++) assert.equal((await bob.post('write', { to: null, text: `${i}` })).status, 200);
  const slow = await bob.post('write', { to: 'Ann', text: 'more' });
  assert.deepEqual([slow.status, slow.headers['retry-after']], [429, '10']);
  assert.equal((await ann.post('write', { to: null, text: 'me' })).status, 200);
  world.time += SPEED[0].time;
  assert.equal((await bob.post('write', { to: null, text: 'again' })).status, 200);
});

test('strange names, names of the game, and nobody hears that others write in private', async () => {
  const odd = await join1('constructor');
  const { last } = await cat.news();
  await odd.write('hi', 'Ann');
  assert.equal((await cat.news()).last, last);
  assert.equal((await cat.post('seen', { with: null, id: last + 1 })).status, 400);
  assert.deepEqual((await ann.news()).unread.find((u) => u.with === 'constructor'), { with: 'constructor', count: 1 });
  for (const name of ['World', 'you', 'ADMIN']) assert.equal((await newClient(world).signUp(name)).data.code, 'name');
});

test('a full disk loses nothing, and a chat that cannot be read does not stop the game', async (t) => {
  t.mock.method(console, 'error', () => {});
  const dir = await tempFolder();
  let full = true;
  const { rename } = await import('node:fs/promises');
  const chat = await createChat(dir, { rename: (...all) => (full ? Promise.reject(Object.assign(new Error(), { code: 'ENOSPC' })) : rename(...all)) });
  const [one, two] = [1, 2].map((n) => ({ id: `p-000000000000000${n}`, name: `P${n}` }));
  assert.equal((await chat.write(one, two, 'first')).text, 'first', 'it is out, so nobody writes it twice');
  full = false;
  await chat.write(one, two, 'second');
  assert.deepEqual((await createChat(dir)).news(two, 0).messages.map((m) => m.text), ['first', 'second']);

  const broken = await startWorld();
  try {
    await broken.stop();
    await rm(join(broken.dir, 'chat.json'), { force: true });
    await mkdir(join(broken.dir, 'chat.json'));
    await broken.start();
    const client = newClient(broken);
    assert.equal((await client.signUp('Ann')).status, 200);
    assert.equal((await client.call('GET', '/api/save')).status, 200);
    assert.equal((await client.call('GET', '/api/chat')).status, 500);
    assert.equal((await client.call('POST', '/api/chat/write', { as: 'Ann', to: null, text: 'x' })).status, 500);
  } finally { await broken.end(); }
});

test('the page: an answer that was on its way cannot bring back somebody who was just muted', async () => {
  const bad = { id: 5, at: 1, from: 'Bob', mine: false, with: null, text: 'nasty' };
  let muted = [];
  const asked = [];
  const { createChatLine } = await import('../src/chat.js');
  const line = createChatLine({ isHidden: () => true, fetch: async (path) => {
    const after = Number(path.split('after=')[1]);
    asked.push(after);
    return { ok: true, json: async () => ({ name: 'Ann', last: 5, all: after === 0, host: false, unread: [], muted, messages: after === 0 && !muted.length ? [bad] : [] }) };
  } });
  line.start('Ann');
  await line.refresh();
  assert.equal(line.state.messages.size, 1);
  muted = ['Bob']; // on another device
  await line.refresh();
  line.stop();
  assert.equal(line.state.messages.size, 0);
  assert.equal(asked.at(-1), 0);
});

test('only one line of plain text', () => {
  assert.equal(cleanText('  a\n\tb\u2028c  '), 'a b c');
  assert.equal(cleanText('<b>x</b> & "y"'), '<b>x</b> & "y"', 'shown as it is, the page never reads it as HTML');
  for (const emoji of ['👨‍👩‍👧', '❤️', '👍🏽', '🏳️‍🌈', '👩🏽‍🚀', '🇩🇪']) assert.equal(cleanText(emoji), emoji);
  assert.equal(cleanText('a\u202Eb\u200Bc\u200Dd\uD800\0'), 'abcd');
  assert.equal(cleanText(`e${'\u0316'.repeat(50)}`).length, 4);
  for (const nothing of ['', '  \n', '\u200B\u2060', '\u3164', '\u0316', null, 5, {}, ['x']]) assert.throws(() => cleanText(nothing), /Write something/);
  assert.equal([...cleanText('😀'.repeat(MAX_TEXT))].length, MAX_TEXT);
  assert.throws(() => cleanText('😀'.repeat(MAX_TEXT + 1)), /too long/);
});

test('kept over a restart, old ones are forgotten, a damaged file is put aside', async (t) => {
  const last = texts(await ann.news());
  await world.stop();
  await world.start();
  assert.deepEqual(texts(await ann.news()), last);

  const dir = await tempFolder();
  let time = 1e12;
  const people = [1, 2, 3].map((n) => ({ id: `p-000000000000000${n}`, name: `P${n}` }));
  const chat = await createChat(dir, { now: () => (time += 60_000) });
  await Promise.all(Array.from({ length: KEEP.world + 20 }, (_, i) => chat.write(people[i % 2], null, `w${i}`)));
  for (let i = 0; i < KEEP.pair + 5; i++) await chat.write(people[i % 2], people[1 - (i % 2)], `p${i}`);
  const again = await createChat(dir);
  const seen = again.news(people[0], 0).messages;
  assert.equal(seen.filter((m) => m.with === null).length, KEEP.world);
  assert.equal(seen.filter((m) => m.with === 'P2').length, KEEP.pair);
  assert.equal(seen.at(-1).text, `p${KEEP.pair + 4}`);
  assert.equal(again.news(people[2], 0).messages.length, KEEP.world);

  t.mock.method(console, 'error', () => {});
  for (const bad of ['{', '[]', '{"version":1,"messages":[{"id":1}],"muted":{},"read":{}}']) {
    await writeFile(join(dir, 'chat.json'), bad);
    assert.deepEqual((await createChat(dir)).news(people[0], 0).messages, []);
  }
  assert.equal((await readdir(dir)).filter((name) => name.startsWith('chat.damaged-')).length > 0, true);
});

test('the command of the owner makes a host and takes it back', async () => {
  await world.stop();
  const said = [];
  const run = (...words) => runCommand(words, { dir: world.dir, print: (line) => said.push(line) });
  assert.deepEqual([await run('host', 'bob'), await run('no-host', 'Ann'), await run('host', 'Nobody-here'), await run('host')], [0, 0, 1, 1]);
  await world.start();
  assert.deepEqual([(await bob.news()).host, (await ann.news()).host], [true, false]);
  assert.match(said[0], /^Bob is a host/);
});
