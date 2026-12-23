// Start and stop, with a spare port, a temporary users folder and no real Tailscale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { readStatus } from '../tools/play.js';
import { startWorld, tempFolder } from './helpers.js';

test('the public address comes from Tailscale, or a clear reason why not', () => {
  const status = (change) => readStatus(JSON.stringify({ BackendState: 'Running', Self: { DNSName: 'My-PC.tail1234.ts.net.' }, ...change }));
  assert.deepEqual(status(), { origin: 'https://my-pc.tail1234.ts.net' });
  assert.match(status({ BackendState: 'NeedsLogin' }).why, /sign in/);
  for (const DNSName of ['', undefined, 'bad name/evil.net']) assert.match(status({ Self: { DNSName } }).why, /MagicDNS/);
  assert.ok(readStatus('').why);
});

test('stop ends a game that start began, and says so when there is none', async () => {
  const spare = await startWorld(); // a port that was free a moment ago
  const PORT = String(spare.port);
  await spare.end();
  const dir = await tempFolder();
  const run = (...args) => {
    const child = spawn(process.execPath, [fileURLToPath(new URL('../tools/play.js', import.meta.url)), ...args], { env: { ...process.env, PORT, USERS_DIR: dir, NO_BROWSER: '1' } });
    child.text = '';
    for (const stream of [child.stdout, child.stderr]) stream.on('data', (part) => { child.text += part; });
    child.done = new Promise((done) => { child.once('close', done); });
    return child;
  };
  const game = run('start', '--local');
  try {
    while (!game.text.includes('To stop') && game.exitCode === null) await new Promise((done) => { setTimeout(done, 20); });
    assert.match(game.text, /this PC only/);
    assert.equal((await fetch(`http://127.0.0.1:${PORT}/`)).status, 200);
    const stop = run('stop');
    await stop.done;
    assert.match(stop.text, /is stopped/);
    assert.equal(await game.done, 0);
    await assert.rejects(fetch(`http://127.0.0.1:${PORT}/`));
    const again = run('stop');
    await again.done;
    assert.match(again.text, /already stopped/);
  } finally {
    game.kill();
    await game.done;
    await rm(dir, { recursive: true, force: true });
  }
});
