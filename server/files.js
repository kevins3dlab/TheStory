// Safe file handling, shared by the save and account storage.
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { createServer, connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

export const usersFolder = () => resolve(process.env.USERS_DIR || fileURLToPath(new URL('../users', import.meta.url)));

const BUSY = new Set(['EPERM', 'EBUSY', 'EACCES']); // Windows: a virus scanner or backup tool has the file open

// rename can be swapped by tests to act like a busy disk.
export function createFiles({ rename = fs.rename } = {}) {
  const queues = new Map();

  // Jobs with the same key run one after another, so two saves can never mix.
  function inTurn(key, job) {
    const run = (queues.get(key) ?? Promise.resolve()).then(job);
    const settled = run.then(() => {}, () => {});
    queues.set(key, settled);
    settled.then(() => { if (queues.get(key) === settled) queues.delete(key); });
    return run;
  }

  async function patiently(action) {
    for (const wait of [10, 30, 80, 150, 300]) {
      try { return await action(); } catch (error) { if (!BUSY.has(error.code)) throw error; }
      await sleep(wait);
    }
    return action();
  }

  // The text of a file, or null if there is no such file. A file that is merely locked throws here:
  // it must not be mistaken for a missing or damaged one.
  async function readText(file) {
    try {
      return await patiently(() => fs.readFile(file, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  // Write next door, flush to disk, then swap in. A crash leaves either the old file or the new one, never half.
  async function replaceFile(file, text) {
    const temp = `${file}.tmp`;
    const handle = await patiently(() => fs.open(temp, 'w', 0o600));
    try {
      await handle.writeFile(text);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await patiently(() => rename(temp, file));
  }

  return { inTurn, readText, replaceFile };
}

// Only one program at a time may change a users folder: the game server, or the owner's command.
// Holding a named pipe marks it as taken. Unlike a lock file, it goes away by itself if the program crashes.
// Returns a function that lets go, or null if another program holds the folder.
export async function holdFolder(dir) {
  await fs.mkdir(dir, { recursive: true });
  const windows = process.platform === 'win32';
  const real = await fs.realpath(dir);
  const id = createHash('sha256').update(windows ? real.toLowerCase() : real).digest('hex').slice(0, 32);
  const path = windows ? `\\\\.\\pipe\\lantern-squad-${id}` : join(tmpdir(), `lantern-squad-${id}.sock`);
  const listen = () => new Promise((done, fail) => {
    const holder = createServer((socket) => socket.destroy());
    holder.once('error', fail);
    holder.listen(path, () => {
      holder.unref();
      done(() => new Promise((closed) => { holder.close(closed); }));
    });
  });
  try {
    return await listen();
  } catch (error) {
    if (error.code !== 'EADDRINUSE' && error.code !== 'EACCES') throw error;
    if (windows || await answers(path)) return null;
    await fs.rm(path, { force: true }); // outside Windows, a crash leaves the socket file behind
    return listen();
  }
}

const answers = (path) => new Promise((done) => {
  const socket = connect(path);
  socket.once('connect', () => { socket.destroy(); done(true); });
  socket.once('error', (error) => done(error.code !== 'ECONNREFUSED'));
});
