// The browser side of saving, talking to a real server on a spare port.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPlayers } from '../server/players.js';
import { SAVE_VERSION, asideKey, backupKey, chooseCopy, createSaves, sanitise } from '../src/save.js';
import { freshProgress } from '../src/rules/team.js';
import { PASSWORD, startWorld } from './helpers.js';

const world = await startWorld();
const { dir, start, stop } = world;
world.load = (id) => createPlayers(dir).load(id);
after(() => world.end());

function browser(start = {}) {
  const data = new Map(Object.entries(start));
  const cookies = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
  return { data, cookies, json: (key) => JSON.parse(data.get(key) ?? 'null'), getStorage: () => storage };
}
function openTab(where, { loseReplies = false, failAway = '', pickBrowser } = {}) {
  const tab = { notes: [], stopped: [], expired: 0, puts: 0, loseReplies };
  tab.saves = createSaves({
    getStorage: where.getStorage,
    pickBrowser,
    onNote: (words) => tab.notes.push(words),
    onStopped: (words) => tab.stopped.push(words),
    onExpired: () => { tab.expired++; },
    fetch: async (path, options) => {
      if (options.method === 'PUT') tab.puts++;
      if (path === '/api/away' && failAway === 'never') throw new Error('no answer');
      const origin = `http://127.0.0.1:${world.port}`;
      const cookie = [...where.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
      const response = await fetch(origin + path, { ...options, headers: { ...options.headers, origin, cookie } });
      for (const line of response.headers.getSetCookie()) {
        const [name, value] = line.split(';')[0].split('=');
        if (value) where.cookies.set(name, value); else where.cookies.delete(name);
      }
      if (path === '/api/away' && failAway) { await response.text(); throw new Error('reply lost'); }
      if (tab.loseReplies && options.method === 'PUT') { await response.text(); throw new Error('reply lost'); }
      return response;
    },
  });
  return tab;
}
const gold = (amount) => ({ ...freshProgress(), gold: amount });
let names = 0;
// Creates an account, stays logged in on that browser, and returns the player id.
async function newPlayer(tab) {
  world.time += 60 * 60 * 1000; // so the limit on new accounts does not get in the way
  await tab.saves.signUp(`Player${++names}`, PASSWORD, await world.invite());
  return (await tab.saves.me()).id;
}
const nameOf = async (tab) => (await tab.saves.me()).name;
// Another browser, logged in to the same account.
async function elsewhere(tab, options) {
  const other = openTab(browser(), options);
  await other.saves.logIn(await nameOf(tab), PASSWORD);
  return other;
}
const onServer = async (id) => (await world.load(id)).progress.gold;

test('saves only when something changed, and pagehide plus visibilitychange is safe', async () => {
  const tab = openTab(browser());
  const id = await newPlayer(tab);
  const { progress } = await tab.saves.open();
  await tab.saves.save(progress);
  assert.equal(tab.puts, 0);
  await Promise.all([tab.saves.save(gold(5)), tab.saves.save(gold(5))]);
  await tab.saves.save(gold(5));
  assert.equal(tab.puts, 1);
  await Promise.all([tab.saves.save(gold(6)), tab.saves.save(gold(7))]); // a second save before the first is answered
  assert.deepEqual(tab.stopped, []);
  assert.equal(await onServer(id), 7);
});

test('the server stops mid-game: keep playing, then catch up', async () => {
  const where = browser();
  const tab = openTab(where);
  const id = await newPlayer(tab);
  await tab.saves.open();
  await tab.saves.save(gold(1));
  await stop();
  await tab.saves.save(gold(2));
  assert.match(tab.notes.at(-1), /kept in this browser/);
  assert.deepEqual([where.json(backupKey(id)).synced, where.json(backupKey(id)).progress.gold], [false, 2]);
  await assert.rejects(tab.saves.me(), (e) => e.code === 'offline');
  await start();
  await tab.saves.save(gold(2)); // nothing new, but still waiting to be sent
  assert.match(tab.notes.at(-1), /Connected again/);
  assert.equal(where.json(backupKey(id)).synced, true);
  await tab.saves.save(gold(3));
  assert.equal(tab.notes.at(-1), '');
  assert.equal(await onServer(id), 3);
});

test('closed while the server was away: the backup is restored next time', async () => {
  const where = browser();
  const tab = openTab(where);
  const id = await newPlayer(tab);
  await tab.saves.open();
  await stop();
  await tab.saves.save(gold(40)); // the page closes
  await start();
  const later = openTab(where);
  const opened = await later.saves.open();
  assert.equal(opened.progress.gold, 40);
  assert.match(opened.news, /newer progress/);
  await later.saves.save(opened.progress);
  assert.equal(await onServer(id), 40);
});

test('a lost reply is not mistaken for another tab', async () => {
  const where = browser();
  const tab = openTab(where, { loseReplies: true });
  const id = await newPlayer(tab);
  await tab.saves.open();
  await tab.saves.save(gold(1)); // reaches the server, but the answer does not come back
  tab.loseReplies = false;
  await tab.saves.save(gold(2));
  assert.deepEqual(tab.stopped, []);
  assert.equal(await onServer(id), 2);
});

test('another browser saved first: the stale one stops and its copy is kept', async () => {
  const where = browser();
  const stale = openTab(where);
  const id = await newPlayer(stale);
  await stale.saves.open();
  const other = await elsewhere(stale);
  await other.saves.open();
  await other.saves.save(gold(100));
  await stale.saves.save(gold(3));
  assert.match(stale.stopped[0], /another tab or browser/);
  await stale.saves.save(gold(4));
  assert.equal(stale.puts, 1, 'no more saving after that');
  const again = await openTab(where).saves.open();
  assert.equal(again.progress.gold, 100);
  assert.match(again.news, /put aside/);
  assert.equal(where.json(asideKey(id))[0].progress.gold, 3);
  assert.equal(await onServer(id), 100);
});

test('two tabs in one browser: the older one stops, even with no server', async () => {
  const where = browser();
  const older = openTab(where);
  const id = await newPlayer(older);
  await older.saves.open();
  const newer = openTab(where);
  await newer.saves.open();
  await stop();
  await newer.saves.save(gold(50));
  await older.saves.save(gold(2));
  assert.equal(older.stopped.length, 1);
  assert.equal(older.puts, 0);
  assert.equal(where.json(backupKey(id)).progress.gold, 50, 'the newer backup is untouched');
  await start();
  await newer.saves.save(gold(50));
  assert.equal(await onServer(id), 50);
});

test('choosing between the server and the backup', () => {
  const server = { revision: 10, writer: { tab: 'tab-one', seq: 4 }, progress: sanitise(gold(1)) };
  const backup = { version: SAVE_VERSION, synced: false, baseRevision: 10, tab: 'tab-two', seq: 2, progress: gold(2) };
  const pick = (change) => { const { from, setAside } = chooseCopy(server, change && { ...backup, ...change }); return [from, setAside]; };
  assert.deepEqual(pick(null), ['server', false]);
  assert.deepEqual(pick({}), ['backup', false]);
  assert.deepEqual(pick({ baseRevision: 9 }), ['server', true]);
  assert.deepEqual(pick({ synced: true }), ['server', false]);
  assert.deepEqual(pick({ synced: true, baseRevision: 11 }), ['backup', false], 'the server fell back to an older copy');
  assert.deepEqual(pick({ baseRevision: 9, progress: gold(1) }), ['server', false], 'same progress, nothing lost');
  assert.deepEqual(pick({ baseRevision: 9, tab: 'tab-one', seq: 5 }), ['backup', false], 'follows its own save');
  assert.deepEqual(pick({ baseRevision: 9, tab: 'tab-one', seq: 3 }), ['server', true]);
  assert.deepEqual(pick({ version: SAVE_VERSION + 1 }), ['server', true]);
  for (const version of [1, 2, 3, 4, 5, 6, 7, 8]) assert.deepEqual(pick({ version }), ['backup', false], 'an older backup is upgraded');
  const { cleared, best, began, auto, ...before } = gold(1);
  assert.deepEqual(pick({ version: 2, baseRevision: 9, progress: before }), ['server', false], 'the same progress from before the map');
  assert.deepEqual(pick({ version: 'x' }), ['server', true]);
  assert.deepEqual(chooseCopy(server, 'garbage').from, 'server');
});

test('blocked storage still plays', async () => {
  const tab = openTab({ cookies: new Map(), getStorage: () => { throw new Error('blocked'); } });
  const id = await newPlayer(tab);
  await tab.saves.open();
  await tab.saves.save(gold(8));
  assert.equal(await onServer(id), 8);
  await stop();
  await tab.saves.save(gold(9));
  assert.match(tab.notes.at(-1), /keep this page open/);
  await start();
});

// Storage with room for only so many characters. Like a real browser, it refuses the write and keeps the old value.
function fullBrowser(start = {}) {
  const where = browser(start);
  const plain = where.getStorage();
  where.room = Infinity;
  const used = () => [...where.data].reduce((sum, [k, v]) => sum + k.length + v.length, 0);
  const setItem = (k, v) => {
    if (used() - (where.data.get(k)?.length ?? -k.length) + v.length > where.room) throw new Error('full');
    plain.setItem(k, v);
  };
  where.getStorage = () => ({ ...plain, setItem });
  where.fill = (spare = 0) => { where.room = used() + spare; };
  return where;
}

test('full storage: the only copy of unsent progress is never written over', async () => {
  const where = fullBrowser();
  const tab = openTab(where);
  const id = await newPlayer(tab);
  await tab.saves.open();
  await stop();
  await tab.saves.save(gold(777777));
  await start();
  const other = await elsewhere(tab);
  await other.saves.open();
  await other.saves.save(gold(2));
  where.fill(10);
  const later = openTab(where);
  const opened = await later.saves.open();
  assert.equal(opened.progress.gold, 2);
  assert.match(opened.news, /left where it is/);
  await later.saves.save(gold(5));
  assert.deepEqual(later.stopped, []);
  assert.equal(await onServer(id), 5, 'still saves to the server');
  await later.saves.save(gold(6));
  assert.equal(where.json(backupKey(id)).progress.gold, 777777);
});

test('storage that refuses new writes does not look like another tab', async () => {
  const where = fullBrowser();
  const first = openTab(where);
  const id = await newPlayer(first);
  await first.saves.open();
  await first.saves.save(gold(1));
  where.room = 0;
  const later = openTab(where);
  await later.saves.open();
  await later.saves.save(gold(2));
  assert.deepEqual(later.stopped, []);
  assert.equal(await onServer(id), 2);
});

test('after a restored backup the player picks the copy, and the other one is kept', async () => {
  for (const useBrowser of [false, true]) {
    const where = browser();
    const tab = openTab(where);
    const id = await newPlayer(tab);
    await tab.saves.open();
    await tab.saves.save(gold(90000));
    const spare = await mkdtemp(join(tmpdir(), 'story-spare-'));
    await cp(join(dir, id), spare, { recursive: true });
    await tab.saves.save(gold(0)); // a mistaken "Start over"
    await cp(spare, join(dir, id), { recursive: true });
    await rm(spare, { recursive: true });

    const asked = [];
    const later = openTab(where, { pickBrowser: (copies) => { asked.push([copies.server.gold, copies.browser.gold]); return useBrowser; } });
    const { progress } = await later.saves.open();
    assert.deepEqual(asked, [[90000, 0]]);
    assert.equal(progress.gold, useBrowser ? 0 : 90000);
    assert.equal(where.json(asideKey(id))[0].progress.gold, useBrowser ? 90000 : 0);
    await later.saves.save({ ...progress, gold: progress.gold + 1 });
    assert.deepEqual(later.stopped, []);
    await later.saves.open();
    assert.equal(asked.length, 1, 'asks once');
  }
});

test('the log in ends mid-game: nothing is sent, the backup goes on, and logging in again carries on', async () => {
  const where = browser();
  const tab = openTab(where);
  const id = await newPlayer(tab);
  const name = await nameOf(tab);
  await tab.saves.open();
  await tab.saves.save(gold(1));
  where.cookies.delete('lantern-session');
  await Promise.all([tab.saves.save(gold(2)), tab.saves.save(gold(3))]);
  assert.deepEqual([tab.expired, tab.saves.isOpen()], [1, false]);
  const { puts } = tab;
  await tab.saves.save(gold(4));
  assert.equal(tab.puts, puts);
  assert.deepEqual([where.json(backupKey(id)).synced, where.json(backupKey(id)).progress.gold], [false, 4]);
  await assert.rejects(tab.saves.logIn(name, 'wrong password'), (e) => e.code === 'wrong');
  assert.equal(tab.saves.isOpen(), false);
  await tab.saves.logIn(name, PASSWORD);
  assert.equal(tab.saves.isOpen(), true);
  await tab.saves.save(gold(4));
  assert.match(tab.notes.at(-1), /saved/);
  assert.deepEqual([await onServer(id), tab.stopped.length], [4, 0]);

  // The same, but the page was closed in between.
  where.cookies.delete('lantern-session');
  await tab.saves.save(gold(5));
  const later = openTab(where);
  assert.equal(await later.saves.me(), null);
  await assert.rejects(later.saves.open(), (e) => e.code === 'login');
  await later.saves.logIn(name, PASSWORD);
  assert.equal((await later.saves.open()).progress.gold, 5);
});

test('another account on the same browser never gets the backup, and logging out keeps it', async () => {
  const where = browser();
  const tab = openTab(where);
  const annId = await newPlayer(tab);
  const ann = await nameOf(tab);
  await tab.saves.open();
  // Logging out with the last save refused by the server, for example a full disk there.
  where.cookies.delete('lantern-session');
  assert.match(await tab.saves.logOut(gold(4242)), /kept in this browser/);
  assert.equal(tab.expired, 0);
  const bobId = await newPlayer(tab);
  const opened = await tab.saves.open();
  assert.deepEqual([opened.progress.gold, opened.news], [0, '']);
  await tab.saves.save(gold(7));
  assert.equal(await tab.saves.logOut(gold(8)), '');
  assert.equal(await tab.saves.me(), null);
  assert.deepEqual([await onServer(annId), await onServer(bobId)], [0, 8]);
  await tab.saves.logIn(ann, PASSWORD);
  const back = await tab.saves.open(); // hours later, so the squad has farmed on top of it
  assert.ok(back.farmed.used > 0 && back.progress.gold === 4242 + back.farmed.gold);
});

test('a second tab logs in to another account: the first game stops and cannot write into it', async () => {
  const where = browser();
  const first = openTab(where);
  const annId = await newPlayer(first);
  await first.saves.open();
  const second = openTab(where);
  const bobId = await newPlayer(second);
  await second.saves.open();
  await first.saves.save(gold(66));
  assert.match(first.stopped[0], /Another account/);
  assert.deepEqual([await onServer(annId), await onServer(bobId)], [0, 0]);
  assert.equal(where.json(backupKey(annId)).progress.gold, 66);
});

test('logging out needs the server: until then the game goes on', async () => {
  const tab = openTab(browser());
  const id = await newPlayer(tab);
  await tab.saves.open();
  await stop();
  await assert.rejects(tab.saves.logOut(gold(1)), (e) => e.code === 'offline');
  await start();
  await tab.saves.save(gold(2));
  assert.equal(await onServer(id), 2);
  assert.equal(await tab.saves.logOut(gold(3)), '');
  assert.equal(await onServer(id), 3);
});

test('changing the password does not interrupt the game', async () => {
  const tab = openTab(browser());
  const id = await newPlayer(tab);
  await tab.saves.open();
  const change = tab.saves.changePassword(PASSWORD, 'another password');
  for (let i = 1; i <= 20; i++) {
    tab.saves.save(gold(i));
    await new Promise((done) => { setTimeout(done, 1); });
  }
  await change;
  await tab.saves.save(gold(21));
  assert.deepEqual([tab.expired, tab.stopped.length, await onServer(id)], [0, 0, 21]);
});

test('a page that is newer than the running server waits for the owner and changes nothing', async () => {
  const where = browser({ 'lantern-squad-backup-p-0000000000000000': 'mine' });
  const saves = createSaves({
    getStorage: where.getStorage,
    fetch: async () => Response.json({ id: 'p-0000000000000000', name: 'Ann', version: SAVE_VERSION - 1, revision: 5, progress: gold(1) }),
  });
  await assert.rejects(saves.open(), (e) => e.code === 'version' && /owner has to stop and start/.test(e.message));
  assert.deepEqual([...where.data], [['lantern-squad-backup-p-0000000000000000', 'mine']]);
});

test('unsent progress from before the update is upgraded after a reload', async () => {
  const where = browser();
  const tab = openTab(where);
  const id = await newPlayer(tab);
  await tab.saves.open();
  await stop();
  await tab.saves.save(gold(55));
  const { bag, nextItem, cleared, best, began, ...old } = where.json(backupKey(id)).progress;
  for (const hero of Object.values(old.heroes)) delete hero.gear;
  where.data.set(backupKey(id), JSON.stringify({ ...where.json(backupKey(id)), version: 1, progress: old }));
  await start();
  const { progress } = await openTab(where).saves.open();
  assert.deepEqual([progress.gold, progress.bag, where.json(backupKey(id)).version], [55, [], SAVE_VERSION]);
});

test('if farming the time away fails, the game opens all the same, and the time waits', async () => {
  const where = browser();
  const tab = openTab(where);
  await newPlayer(tab);
  await tab.saves.open();
  await tab.saves.save(gold(5));
  world.time += 60 * 60 * 1000;
  for (const answered of [false, true]) { // the server never did it, or it did and the answer got lost
    const next = openTab(where, { failAway: answered ? 'late' : 'never' });
    const opened = await next.saves.open();
    assert.equal(opened.farmed?.used ?? 0, answered ? 2 : 0);
    assert.ok(answered ? opened.progress.gold > 5 : opened.progress.gold === 5);
    await next.saves.save({ ...opened.progress, gold: opened.progress.gold + 1 });
    assert.deepEqual(next.stopped, []);
    await next.saves.save(gold(5));
  }
});

test('before loading again after a sleep the page keeps what the server does not know, and nothing is farmed too little', async () => {
  const where = browser();
  const tab = openTab(where);
  await newPlayer(tab);
  await tab.saves.open();
  await tab.saves.save(gold(5));
  world.time += 60 * 60 * 1000;
  const puts = tab.puts;
  assert.equal(await tab.saves.keep(gold(8)), true);
  assert.equal(tab.puts, puts, 'the server is not told');
  assert.equal(await tab.saves.isNewest(), true);
  const opened = await tab.saves.open();
  assert.deepEqual([opened.farmed.used, opened.progress.gold], [2, 8 + opened.farmed.gold]);
  const other = await elsewhere(tab);
  await other.saves.open();
  await other.saves.save(gold(77));
  assert.equal(await tab.saves.isNewest(), false);
});
