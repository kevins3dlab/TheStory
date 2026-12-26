import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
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

const ask = (path, headers) => new Promise((done, fail) => {
  request({ host: '127.0.0.1', port: server.address().port, path, headers }, (res) => {
    const parts = [];
    res.on('data', (part) => parts.push(part));
    res.on('end', () => done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(parts) }));
  }).on('error', fail).end();
});

test('packs files as the browser wants it, and sends nothing if the browser still has them', async () => {
  const plain = await ask('/style.css', {});
  assert.equal(plain.headers['content-encoding'], undefined);
  for (const [how, unpack] of [['br', brotliDecompressSync], ['gzip', gunzipSync]]) {
    const small = await ask('/style.css', { 'accept-encoding': `deflate, ${how}` });
    assert.deepEqual([small.headers['content-encoding'], small.headers.vary], [how, 'Accept-Encoding']);
    assert.ok(small.body.length < plain.body.length / 3);
    assert.ok(unpack(small.body).equals(plain.body));
    assert.ok(small.headers['content-security-policy']);
  }
  assert.equal((await ask('/style.css', { 'accept-encoding': 'br;q=0, gzip;q=0' })).headers['content-encoding'], undefined);
  const again = await ask('/style.css', { 'if-none-match': plain.headers.etag });
  assert.deepEqual([again.status, again.body.length], [304, 0]);
  assert.equal((await ask('/index.html', { 'if-none-match': plain.headers.etag })).status, 200);
  assert.equal((await ask('/package.json', { 'if-none-match': '*' })).status, 404);
});

test('refuses hidden files, paths outside the project and other methods', async () => {
  const bad = ['/.git/config', '/%2egit/config', '/GIT~1/config', '/.claude/agents/builder.md', '/../package.json', '/..%2f..%2fx.js',
    '/..%5c..%5cx.js', '/C:/Windows/win.ini', '/package.json::$DATA', '/%', '/%00', '/nope.js', '/src'];
  for (const path of bad) assert.equal((await get(path)).status, 404, path);
  assert.equal((await get('/', 'POST')).status, 405);
});
