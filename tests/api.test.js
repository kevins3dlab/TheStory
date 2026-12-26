// Accounts and saves over HTTP, the way an attacker would reach them.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, rm, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import { join } from 'node:path';
import { MAX_BODY, addressOf, readPublicOrigin } from '../server/api.js';
import { SAVE_VERSION, packed, sanitise } from '../src/save.js';
import { BAG_SIZE, GEAR_SLOTS } from '../src/data/gear.js';
import { freshProgress } from '../src/rules/team.js';
import { PASSWORD, newClient, startWorld } from './helpers.js';

const world = await startWorld();
after(() => world.end());

const save = (player, baseRevision, gold, tab = 'tab-aaaaaa', seq = 1) =>
  ({ player, version: SAVE_VERSION, tab, seq, baseRevision, progress: { ...freshProgress(), gold } });
const LOCKED_DOORS = [['GET', '/api/me'], ['GET', '/api/save'], ['PUT', '/api/save'], ['POST', '/api/password'], ['GET', '/api/players'],
  ['POST', '/api/players'], ['GET', '/api/players/p-0123456789abcdef/save'], ['GET', '/api/nope'], ['DELETE', '/api/me'], ['GET', '/api/login']];
const noMoreThanLogin = async (client) => {
  for (const [method, path] of LOCKED_DOORS) {
    const reply = await client.call(method, path, method === 'GET' ? undefined : {});
    assert.deepEqual([reply.status, reply.data], [401, { code: 'login', message: 'Please log in.' }], `${method} ${path}`);
  }
};

test('create an account, save, log out, log in again', async () => {
  const ann = newClient(world);
  const made = await ann.signUp('Ann');
  assert.equal(made.status, 200);
  assert.deepEqual(Object.keys(made.data), ['id', 'name']);
  assert.deepEqual((await ann.call('GET', '/api/me')).data, made.data);
  const first = (await ann.call('GET', '/api/save')).data;
  assert.equal((await ann.call('PUT', '/api/save', save(made.data.id, first.revision, 9))).status, 200);
  const stale = await ann.call('PUT', '/api/save', save(made.data.id, first.revision, 1, 'tab-bbbbbb'));
  assert.deepEqual([stale.status, stale.data.code], [409, 'conflict']);

  const before = new Map(ann.jar);
  assert.equal((await ann.call('POST', '/api/logout', {})).status, 200);
  assert.equal(ann.jar.has('lantern-session'), false);
  await noMoreThanLogin(ann);
  ann.jar.set('lantern-session', before.get('lantern-session')); // a copied cookie is dead too
  await noMoreThanLogin(ann);

  assert.equal((await ann.logIn('aNN')).data.name, 'Ann', 'capitals do not matter');
  assert.notEqual(ann.jar.get('lantern-session'), before.get('lantern-session'));
  assert.equal((await ann.call('GET', '/api/save')).data.progress.gold, 9);
});

test('logged-out, forged and tampered cookies get nothing', async () => {
  await noMoreThanLogin(newClient(world));
  const owner = newClient(world);
  await owner.signUp('Forge');
  const good = owner.jar.get('lantern-session');
  const stored = JSON.parse(await world.file('sessions.json')).sessions.map((s) => s.id);
  const flipped = (good[0] === 'A' ? 'B' : 'A') + good.slice(1);
  for (const fake of ['', 'x', 'A'.repeat(43), flipped, `${good}x`, good.slice(1), ...stored, '../accounts', '__proto__', '%00', '"', 'undefined', 'null']) {
    const thief = newClient(world);
    thief.jar.set('lantern-session', fake);
    await noMoreThanLogin(thief);
  }
  const wrongJar = newClient(world);
  wrongJar.jar.set('lantern-device', owner.jar.get('lantern-device')); // a device token is not a log in
  wrongJar.jar.set('__Host-lantern-session', good);
  await noMoreThanLogin(wrongJar);
  assert.equal((await owner.call('GET', '/api/me')).status, 200);
});

test('two accounts cannot read or change each other\'s save', async () => {
  const [amy, bob] = [newClient(world), newClient(world)];
  const amyId = (await amy.signUp('Amy')).data.id;
  const bobId = (await bob.signUp('Bobby')).data.id;
  const amySave = (await amy.call('GET', '/api/save')).data;
  await amy.call('PUT', '/api/save', save(amyId, amySave.revision, 111));
  const now = (await amy.call('GET', '/api/save')).data;
  for (const path of [`/api/save?player=${amyId}`, `/api/save?id=${amyId}`]) assert.equal((await bob.call('GET', path)).data.id, bobId);
  for (const path of [`/api/players/${amyId}/save`, `/api/save/${amyId}`, '/api/players', `/users/${amyId}/save.json`, '/users/accounts.json']) {
    assert.equal((await bob.call('GET', path)).status, 404, path);
  }
  const theft = await bob.call('PUT', '/api/save', save(amyId, now.revision, 0));
  assert.deepEqual([theft.status, theft.data.code], [409, 'switched']);
  await bob.call('PUT', '/api/save', { ...save(bobId, (await bob.call('GET', '/api/save')).data.revision, 222), id: amyId, playerId: amyId, name: 'Amy' });
  assert.equal((await amy.call('GET', '/api/save')).data.progress.gold, 111);
  assert.equal((await bob.call('GET', '/api/save')).data.progress.gold, 222);
});

test('sessions survive a restart and end after 30 days', async () => {
  const cat = newClient(world);
  await cat.signUp('Cat');
  await world.stop();
  await world.start();
  const day = 24 * 60 * 60 * 1000;
  world.time += 29.9 * day;
  assert.equal((await cat.call('GET', '/api/me')).status, 200);
  world.time += 0.2 * day;
  await noMoreThanLogin(cat); // the cookie is still sent, the server refuses it
});

test('wrong name and wrong password look the same', async () => {
  await newClient(world).signUp('Dora');
  const replies = [];
  for (const [name, password] of [['Dora', 'wrong password'], ['Nobody', 'wrong password'], ['Nobody', PASSWORD], ['Dora', ''], ['a b', PASSWORD],
    ['Dora', null], [null, null], [{}, []], ['Dora', 'x'.repeat(5000)], ['__proto__', PASSWORD], ['constructor', PASSWORD]]) {
    const { status, text, headers } = await newClient(world).logIn(name, password);
    replies.push(JSON.stringify([status, text, headers['set-cookie']]));
  }
  assert.equal(new Set(replies).size, 1, replies.join('\n'));
  assert.match(replies[0], /^\[401/);
});

test('creating an account: rules, invite code and taken names', async () => {
  const eve = newClient(world, { headers: {} });
  const invite = await world.invite();
  assert.match(invite, /^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  const attempt = (body) => eve.call('POST', '/api/signup', { name: 'Eve', password: PASSWORD, invite, ...body });
  const before = await readdir(world.dir);
  for (const name of ['ab', 'x'.repeat(21), 'a b', 'Zoë', '../evil', 'a.b', '', null, 5, {}, 'Eve\n', '\u0410nn']) {
    assert.deepEqual([(await attempt({ name })).data.code, name], ['name', name]);
  }
  for (const password of ['short', 'x'.repeat(9), 'x'.repeat(129), null, 5, ['x'.repeat(12)]]) assert.equal((await attempt({ password })).data.code, 'password');
  for (const bad of ['', null, undefined, 'AAAA-AAAA-AAAA', [invite], { a: 1 }].slice(0, 4)) {
    // A taken name must not show without the right code.
    assert.deepEqual([(await attempt({ invite: bad, name: 'Ann' })).status, (await attempt({ invite: bad })).data.code], [403, 'invite']);
    world.time += 16 * 60 * 1000;
  }
  assert.deepEqual(await readdir(world.dir), before);
  assert.equal((await attempt({ name: 'aNN' })).data.code, 'taken');
  assert.equal((await attempt({ invite: ` ${invite.toLowerCase().replaceAll('-', ' ')} ` })).status, 200, 'typed without care');
  const race = await Promise.all(['Fay', 'FAY'].map((name) => newClient(world).signUp(name)));
  assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  world.time += 16 * 60 * 1000;
});

test('changing the password needs the current one and ends other sessions', async () => {
  const [here, there] = [newClient(world), newClient(world)];
  await here.signUp('Gus');
  await there.logIn('Gus');
  assert.equal((await here.call('POST', '/api/password', { current: 'not this one', password: 'brand new words' })).data.code, 'wrong');
  assert.equal((await here.call('POST', '/api/password', { current: PASSWORD, password: 'short' })).data.code, 'password');
  assert.equal((await there.call('GET', '/api/me')).status, 200);
  const old = here.jar.get('lantern-session');
  assert.equal((await here.call('POST', '/api/password', { current: PASSWORD, password: 'brand new words' })).status, 200);
  assert.equal((await here.call('GET', '/api/me')).status, 200);
  assert.notEqual(here.jar.get('lantern-session'), old);
  await noMoreThanLogin(there);
  here.jar.set('lantern-session', old);
  await noMoreThanLogin(here);
  assert.equal((await there.logIn('Gus')).status, 401);
  assert.equal((await there.logIn('Gus', 'brand new words')).status, 200);
});

test('guessing is slowed down, also when done all at once, and the owner is not locked out', async () => {
  const mine = newClient(world);
  await mine.signUp('Hal');
  await mine.call('POST', '/api/logout', {});
  const stranger = newClient(world);
  const guesses = await Promise.all(Array.from({ length: 25 }, () => stranger.logIn('Hal', 'wrong password')));
  assert.equal(guesses.filter((r) => r.status === 401).length <= 10, true);
  const blocked = await stranger.logIn('Hal', PASSWORD); // right, but too late
  assert.deepEqual([blocked.status, blocked.data.code], [429, 'slow']);
  assert.ok(Number(blocked.headers['retry-after']) > 0);
  assert.match(blocked.data.message, /Please wait/);
  const madeUp = newClient(world);
  madeUp.jar.set('lantern-device', 'A'.repeat(43));
  assert.equal((await madeUp.logIn('Hal')).status, 429, 'a made-up device token does not help');

  assert.equal((await mine.logIn('Hal')).status, 200, 'a browser that was logged in before still gets in');
  for (let i = 0; i < 10; i++) assert.equal((await mine.logIn('Hal', 'wrong password')).status, 401);
  assert.equal((await mine.logIn('Hal')).status, 429, 'but it cannot guess for ever either');
  world.time += 16 * 60 * 1000;
  assert.equal((await stranger.logIn('Hal')).status, 200);
});

test('guessing many names from one address, or many invite codes, is slowed down', async () => {
  world.time += 16 * 60 * 1000;
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await newClient(world).logIn(`made-up-${i}`)).status);
  assert.deepEqual([statuses.indexOf(429), statuses.length], [30, 31]);
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await newClient(world).call('POST', '/api/signup', { name: 'Ivy', password: PASSWORD, invite: `GUESS-${i}` })).status);
  assert.deepEqual([codes.indexOf(429), codes.length], [10, 11]);
  world.time += 16 * 60 * 1000;
});

test('client addresses: the header counts only when set, and IPv6 counts per block', async () => {
  const req = (value, remoteAddress = '127.0.0.1') => ({ headers: value === undefined ? {} : { 'cf-connecting-ip': value }, socket: { remoteAddress } });
  assert.equal(addressOf(req('203.0.113.9')), '127.0.0.1');
  const told = (value) => addressOf(req(value), 'CF-Connecting-IP');
  assert.equal(told('203.0.113.9'), '203.0.113.9');
  assert.equal(told('1.1.1.1, 203.0.113.9'), '203.0.113.9', 'the nearest one');
  assert.equal(told('::ffff:203.0.113.9'), '203.0.113.9');
  for (const bad of [undefined, '', 'evil', '1.2.3.4.5']) assert.equal(told(bad), '127.0.0.1');
  assert.equal(told('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2');
  assert.equal(told('2001:db8:1:2::9'), '2001:db8:1:2');
  assert.equal(told('2001:DB8::9'), '2001:db8:0:0');
  assert.equal(told('::1'), '0:0:0:0');
});

test('other websites are kept out, also from logging in and out', async () => {
  const client = newClient(world);
  await client.signUp('Jan');
  for (const host of ['evil.example', `evil.example:${world.port}`, '127.0.0.1', `127.0.0.1:${world.port + 1}`, `localhost.evil.example:${world.port}`]) {
    assert.equal((await client.call('GET', '/api/me', undefined, { host })).status, 403, host);
    assert.equal((await client.call('GET', '/', undefined, { host })).status, 403, host);
    assert.equal((await client.call('POST', '/api/login', {}, { host, origin: `http://${host}` })).status, 403, host);
  }
  for (const origin of ['http://evil.example', 'null', `http://127.0.0.1:${world.port + 1}`, `https://127.0.0.1:${world.port}`, `http://localhost:${world.port}`, '', undefined]) {
    for (const [method, path] of [['POST', '/api/login'], ['POST', '/api/logout'], ['POST', '/api/signup'], ['POST', '/api/password'], ['PUT', '/api/save']]) {
      assert.equal((await client.call(method, path, {}, { origin })).status, 403, `${origin} ${path}`);
    }
  }
  assert.equal((await client.call('POST', '/api/login', '{}', { 'content-type': 'text/plain' })).status, 415);
  const { status, headers } = await client.call('GET', '/api/me');
  assert.equal(status, 200, 'still logged in');
  assert.ok(!Object.keys(headers).some((h) => h.startsWith('access-control')));
  assert.equal(headers['cache-control'], 'no-store');
});

test('big, broken and odd requests are refused', async () => {
  const kim = newClient(world);
  await kim.signUp('Kim');
  assert.equal((await kim.call('PUT', '/api/save', { pad: 'x'.repeat(MAX_BODY) })).status, 413);
  for (const body of ['', '{oops', '[]', 'null', '5']) assert.equal((await kim.call('PUT', '/api/save', body)).status, 400, body);
  assert.equal((await kim.call('DELETE', '/api/save', {})).status, 405);
  assert.equal((await kim.call('GET', '/api/nope')).status, 404);
});

test('cookies and headers, with and without a public https address', async () => {
  const flags = '; HttpOnly; SameSite=Strict; Path=/; Max-Age=';
  const plain = await newClient(world).signUp('Lee');
  assert.match(plain.headers['set-cookie'][0], new RegExp(`^lantern-session=[\\w-]{43}${flags}2592000$`));
  assert.match(plain.headers['set-cookie'][1], new RegExp(`^lantern-device=[\\w-]{43}${flags}31536000$`));
  const page = (await newClient(world).call('GET', '/')).headers;
  assert.match(page['content-security-policy'], /default-src 'none'.*frame-ancestors 'none'/);
  assert.doesNotMatch(page['content-security-policy'], /unsafe/);
  assert.deepEqual([page['referrer-policy'], page['x-content-type-options'], page['strict-transport-security']], ['no-referrer', 'nosniff', undefined]);

  const hosted = await startWorld({ publicOrigin: 'https://game.example.com', clientIpHeader: 'CF-Connecting-IP' });
  try {
    const at = { host: 'game.example.com', origin: 'https://game.example.com' };
    const far = newClient(hosted, at);
    const made = await far.signUp('Lee');
    assert.match(made.headers['set-cookie'][0], new RegExp(`^__Host-lantern-session=[\\w-]{43}${flags}2592000; Secure$`));
    assert.match(made.headers['strict-transport-security'], /max-age/);
    assert.equal((await far.call('GET', '/api/me')).status, 200);
    assert.equal((await newClient(hosted, { ...at, origin: 'http://game.example.com' }).logIn('Lee')).status, 403);
    assert.equal((await newClient(hosted, { ...at, origin: `http://127.0.0.1:${hosted.port}` }).logIn('Lee')).status, 403);
    assert.equal((await newClient(hosted, { ...at, host: 'other.example.com' }).logIn('Lee')).status, 403);
    assert.equal((await newClient(hosted).logIn('Lee')).status, 200, 'this computer still works');
    const planted = newClient(hosted, at);
    planted.jar.set('lantern-session', far.jar.get('__Host-lantern-session'));
    assert.equal((await planted.call('GET', '/api/me')).status, 401, 'only the __Host- name counts over https');
    // Each address has its own number of tries.
    const from = (ip) => newClient(hosted, { ...at, headers: { 'cf-connecting-ip': ip } });
    for (let i = 0; i < 30; i++) await from('203.0.113.1').logIn(`made-up-${i}`);
    assert.equal((await from('203.0.113.1').logIn('Lee')).status, 429);
    assert.equal((await from('203.0.113.2').logIn('Lee')).status, 200);
  } finally {
    await hosted.end();
  }
  assert.equal((await newClient(world, { host: 'game.example.com', origin: 'https://game.example.com' }).logIn('Lee')).status, 403, 'not without the setting');
});

test('PUBLIC_ORIGIN must be a plain address', () => {
  assert.equal(readPublicOrigin(undefined), null);
  assert.equal(readPublicOrigin('https://Game.example.com/'), 'https://game.example.com');
  for (const bad of ['game.example.com', 'https://game.example.com/play', 'https://a:b@game.example.com', 'ftp://x', '*', 'null']) {
    assert.throws(() => readPublicOrigin(bad), /PUBLIC_ORIGIN/, bad);
  }
});

test('a damaged account file lets nobody in and is left alone', async () => {
  const own = await startWorld();
  try {
    const mia = newClient(own);
    await mia.signUp('Mia');
    const good = await own.file('accounts.json');
    const list = JSON.parse(good);
    const [mine] = list.accounts;
    const weak = { ...mine, password: { ...mine.password, hash: '' } };
    const damages = ['', '{oops', '[]', '{"version":1}', '{"version":2,"accounts":[]}', JSON.stringify({ ...list, accounts: [weak] }), JSON.stringify({ ...list, accounts: [mine, mine] })];
    for (const damage of damages) {
      await writeFile(join(own.dir, 'accounts.json'), damage);
      assert.equal((await mia.call('GET', '/api/save')).status, 500, damage);
      assert.equal((await newClient(own).logIn('Mia')).status, 500, damage);
      assert.equal((await newClient(own).signUp('Mia')).status, 500, damage);
      assert.equal(await own.file('accounts.json'), damage);
    }
    await writeFile(join(own.dir, 'accounts.json'), good);
    assert.equal((await mia.call('GET', '/api/me')).status, 200);
    await writeFile(join(own.dir, 'invite-code.txt'), '\n');
    assert.equal((await newClient(own).call('POST', '/api/signup', { name: 'Ned', password: PASSWORD, invite: '' })).status, 500, 'an empty code never matches');
    await writeFile(join(own.dir, 'sessions.json'), '{oops');
    await own.stop();
    await own.start();
    assert.equal((await mia.call('GET', '/api/me')).status, 401);
    assert.equal((await mia.logIn('Mia')).status, 200, 'logging in repairs the sessions');
  } finally {
    await own.end();
  }
});

test('secrets never show up in replies, logs or the session file', async (t) => {
  const lines = [];
  for (const kind of ['log', 'error', 'warn', 'info']) t.mock.method(console, kind, (...words) => { lines.push(words.join(' ')); });
  const own = await startWorld();
  try {
    const oli = newClient(own);
    const replies = [await oli.signUp('Oli'), await oli.logIn('Oli', 'a wrong password'), await oli.logIn('Oli'), await oli.call('GET', '/api/me'), await oli.call('GET', '/api/save')];
    replies.push(await oli.call('POST', '/api/password', { current: PASSWORD, password: 'another password' }));
    await writeFile(join(own.dir, 'sessions.json'), `{oops ${PASSWORD}`);
    replies.push(await oli.call('GET', '/api/me'), await oli.logIn('Oli', 'another password'));
    const accounts = await own.file('accounts.json');
    const { password } = JSON.parse(accounts).accounts[0];
    const files = accounts + await own.file('accounts.previous.json') + await own.file('sessions.json');
    const tokens = [...oli.jar.values()];
    const secrets = [PASSWORD, 'a wrong password', 'another password', password.hash, password.salt, await own.invite(), ...tokens];
    for (const secret of secrets) {
      assert.ok(!replies.some((r) => r.text.includes(secret)), 'reply');
      assert.ok(!lines.join('\n').includes(secret), 'log');
    }
    for (const secret of [PASSWORD, 'another password', ...tokens]) assert.ok(!files.includes(secret), 'file');
  } finally {
    await own.end();
  }
});

test('saves, accounts, server code and tests are never served as files', async () => {
  for (const path of ['/server/players.js', '/SERVER/players.js', '/%73erver/players.js', '/src/../server/players.js', '/src/%2e%2e/server/api.js', '/tools/accounts.js',
    '/tests/api.test.js', '/Tests/api.test.js', '/serve.js', '/package.json', '/users/', '/users/accounts.json', '/users/invite-code.txt', '/users/x/save.json',
    '//server/players.js', '/server./players.js', '/lantern-squad-v1.html']) {
    assert.equal((await newClient(world).call('GET', path)).status, 404, path);
  }
});

test('a stranger with a few addresses cannot keep the owner\'s new phone out', async () => {
  const own = await startWorld({ clientIpHeader: 'X-Visitor' });
  try {
    const from = (address) => newClient(own, { headers: { 'x-visitor': address } });
    await from('198.51.100.1').signUp('Pat');
    for (const address of ['203.0.113.1', '203.0.113.2', '203.0.113.3']) {
      for (let i = 0; i < 12; i++) await from(address).logIn('Pat', 'wrong password');
    }
    assert.equal((await from('203.0.113.1').logIn('Pat')).status, 429);
    assert.equal((await from('198.51.100.9').logIn('Pat')).status, 200);
  } finally {
    await own.end();
  }
});

test('easy passwords and odd invite codes are refused', async () => {
  const sign = async (change) => (await newClient(world).call('POST', '/api/signup', { name: 'Quinn', password: PASSWORD, invite: await world.invite(), ...change })).data.code;
  for (const password of ['password123', 'Qwerty12345', '1234567890', 'hello quinn!!']) assert.equal(await sign({ password }), 'password', password);
  for (const invite of [{ toString: 1 }, ['x'], null, 5]) assert.equal(await sign({ invite }), 'invite');
});

test('a save on its way when the session ends is refused', async () => {
  const rae = newClient(world);
  const { data: { id } } = await rae.signUp('Rae');
  const { data: { revision } } = await rae.call('GET', '/api/save');
  const body = JSON.stringify(save(id, revision, 666));
  const socket = connect(world.port, '127.0.0.1');
  let answer = '';
  socket.on('data', (part) => { answer += part; });
  const closed = new Promise((done) => { socket.once('close', done); });
  const home = `127.0.0.1:${world.port}`;
  socket.write(`PUT /api/save HTTP/1.1\r\nHost: ${home}\r\nOrigin: http://${home}\r\nContent-Type: application/json\r\nConnection: close\r\nCookie: lantern-session=${rae.jar.get('lantern-session')}\r\nContent-Length: ${body.length}\r\n\r\n${body.slice(0, 20)}`);
  await new Promise((done) => { setTimeout(done, 100); });
  await rae.call('POST', '/api/logout', {});
  socket.write(body.slice(20));
  await closed;
  assert.match(answer, /^HTTP\/1\.1 401/);
  await rae.logIn('Rae');
  assert.equal((await rae.call('GET', '/api/save')).data.progress.gold, 0);
});

test('made-up cookies never touch the disk, and piles of requests are cut off', async () => {
  const own = await startWorld();
  try {
    const sam = newClient(own);
    await sam.signUp('Sam');
    await rm(join(own.dir, 'sessions.json'));
    assert.equal((await sam.call('GET', '/api/me')).status, 200, 'answered from memory');
    const home = `127.0.0.1:${own.port}`;
    const socket = connect(own.port, '127.0.0.1');
    socket.on('error', () => {});
    socket.resume();
    const closed = new Promise((done) => { socket.once('close', done); });
    socket.write(`GET /api/me HTTP/1.1\r\nHost: ${home}\r\nCookie: lantern-session=${'A'.repeat(43)}\r\n\r\n`.repeat(500));
    await closed;
    assert.equal((await sam.call('GET', '/api/me')).status, 200, 'everybody else is fine');
    assert.ok(own.server.timeout > 0 && own.server.maxConnections > 0);
  } finally {
    await own.end();
  }
});

test('one visitor with many unfinished requests cannot take everybody\'s place', async () => {
  const own = await startWorld({ publicOrigin: 'https://game.example.com', clientIpHeader: 'X-Forwarded-For' });
  const sockets = [];
  try {
    const from = (address) => newClient(own, { host: 'game.example.com', origin: 'https://game.example.com', headers: { 'x-forwarded-for': address } });
    const tia = from('198.51.100.1');
    await tia.signUp('Tia');
    let closed = 0; // refused ones are hung up on
    for (let i = 0; i < 300; i++) {
      const socket = connect(own.port, '127.0.0.1');
      socket.on('error', () => {});
      socket.on('close', () => { closed++; });
      socket.resume();
      // A made-up first address does not help: the tunnel adds the real one at the end.
      socket.write(`POST /api/login HTTP/1.1\r\nHost: game.example.com\r\nOrigin: https://game.example.com\r\nX-Forwarded-For: 10.0.0.${i % 250}, 203.0.113.7\r\nContent-Type: application/json\r\nContent-Length: 500\r\n\r\n{`);
      sockets.push(socket);
    }
    while (closed < 280) await new Promise((done) => { setTimeout(done, 20); });
    assert.equal((await tia.call('GET', '/api/me')).status, 200);
    assert.equal((await tia.call('GET', '/')).status, 200);
    assert.equal((await from('203.0.113.7').call('GET', '/')).status, 503);
    for (const socket of sockets) socket.destroy();
    await new Promise((done) => { setTimeout(done, 200); });
    assert.equal((await from('203.0.113.7').call('GET', '/')).status, 200, 'the count goes back down');
  } finally {
    for (const socket of sockets) socket.destroy();
    await own.end();
  }
});

test('both answers about a save tell the time of the server, and an upgrade never ends later than it can', async () => {
  const kim = newClient(world);
  const { id } = (await kim.signUp('KimClock')).data;
  const loaded = (await kim.call('GET', '/api/save')).data;
  assert.equal(loaded.now, world.time);
  const body = save(id, loaded.revision, 5);
  body.progress.kingdom.works = [{ id: 'hall', until: world.time + 1e12 }];
  assert.equal((await kim.call('PUT', '/api/save', body)).data.now, world.time);
  assert.deepEqual((await kim.call('GET', '/api/save')).data.progress.kingdom.works, [{ id: 'hall', until: world.time + 30_000 }]);
});

test('a full bag and full gear fit in a save with plenty of room', async () => {
  const zoe = newClient(world);
  const { id } = (await zoe.signUp('ZoeFullBag')).data;
  const { revision } = (await zoe.call('GET', '/api/save')).data;
  const body = save(id, revision, Number.MAX_SAFE_INTEGER);
  let next = 1e12 - 100; // the longest ids there can be
  const item = (type) => ({ id: next++, type, tier: 8, rank: 'legendary' });
  for (const id of Object.keys(body.progress.kingdom.levels)) body.progress.kingdom.levels[id] = 5;
  body.progress.bag = Array.from({ length: BAG_SIZE * 2 }, () => item('gloves'));
  const weapons = { fighter: 'sword', rogue: 'dagger', mage: 'staff', archer: 'bow' };
  for (const [cls, hero] of Object.entries(body.progress.heroes)) {
    for (const slot of Object.keys(GEAR_SLOTS)) hero.gear[slot] = item(slot === 'weapon' ? weapons[cls] : slot);
  }
  body.progress.nextItem = next;
  const full = sanitise(body.progress); // with all bonus lines
  body.progress = packed(full); // as the page sends it
  const size = JSON.stringify(body).length;
  assert.ok(size < MAX_BODY / 2, String(size));
  assert.equal((await zoe.call('PUT', '/api/save', body)).status, 200);
  assert.deepEqual((await zoe.call('GET', '/api/save')).data.progress, full);
});
