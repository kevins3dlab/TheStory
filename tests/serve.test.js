import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGameServer } from '../serve.js';

const dir = await mkdtemp(join(tmpdir(), 'story-serve-'));
const server = await createGameServer(dir);

await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
after(async () => { server.close(); await rm(dir, { recursive: true, force: true }); });

// Raw requests, because fetch tidies up ".." before sending.
const get = (path, method = 'GET') => new Promise((done, fail) => {
  request({ host: '127.0.0.1', port: server.address().port, path, method }, (res) => {
    res.resume();
    res.on('end', () => done({ status: res.statusCode, type: res.headers['content-type'] }));
  }).on('error', fail).end();
});

test('serves game files with the right types', async () => {
  assert.deepEqual(await get('/'), { status: 200, type: 'text/html; charset=utf-8' });
  assert.deepEqual(await get('/src/main.js?x=1'), { status: 200, type: 'text/javascript; charset=utf-8' });
  assert.deepEqual(await get('/style.css', 'HEAD'), { status: 200, type: 'text/css; charset=utf-8' });
});

test('refuses hidden files, paths outside the project and other methods', async () => {
  const bad = ['/.git/config', '/%2egit/config', '/GIT~1/config', '/.claude/agents/builder.md', '/../package.json', '/..%2f..%2fx.js',
    '/..%5c..%5cx.js', '/C:/Windows/win.ini', '/package.json::$DATA', '/%', '/%00', '/nope.js', '/src'];
  for (const path of bad) assert.equal((await get(path)).status, 404, path);
  assert.equal((await get('/', 'POST')).status, 405);
});
