// Who is logged in, in <dir>/sessions.json. The browser holds a random token; the file only has its fingerprint,
// so reading the file does not let anyone in.
// It also remembers which browsers have logged in to which account before. A device token opens nothing.
// It only gives that browser its own number of password tries, so a stranger's guesses cannot lock the owner out.
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { isObject } from '../src/save.js';
import { nameKey } from './accounts.js';
import { createFiles } from './files.js';

const DAY = 24 * 60 * 60 * 1000;
export const SESSION_DAYS = 30;
export const DEVICE_DAYS = 365;
const MAX_EACH = 20; // sessions, and devices, kept for one account
const TOKEN = /^[\w-]{43}$/;

const newToken = () => randomBytes(32).toString('base64url');
const fingerprint = (token) => (typeof token === 'string' && TOKEN.test(token) ? createHash('sha256').update(token).digest('hex') : null);

export function createSessions(dir, { now = Date.now, rename } = {}) {
  const { inTurn, readText, replaceFile } = createFiles({ rename });
  const file = join(dir, 'sessions.json');
  let known = null; // a promise of what the file holds

  // The file is read once and then kept in memory. Only this program changes it (see holdFolder),
  // and a flood of made-up cookies must not cost a trip to the disk each.
  const all = () => (known ??= load().catch((error) => { known = null; throw error; }));
  const alive = (r) => r.expires > now();

  // Damage here only means that everyone has to log in again.
  async function load() {
    const text = await readText(file);
    if (text === null) return { sessions: [], devices: [] };
    let raw;
    try { raw = JSON.parse(text); } catch { /* handled below */ }
    if (!isObject(raw) || !Array.isArray(raw.sessions) || !Array.isArray(raw.devices)) {
      console.error('sessions.json is damaged, so everyone has to log in again.');
      return { sessions: [], devices: [] };
    }
    const usable = (r) => isObject(r) && typeof r.id === 'string' && nameKey(r.name) && Number.isFinite(r.expires);
    return { sessions: raw.sessions.filter(usable), devices: raw.devices.filter(usable) };
  }

  const update = (change) => inTurn('sessions', async () => {
    const { sessions, devices } = await all();
    const next = { sessions: sessions.filter(alive), devices: devices.filter(alive) };
    change(next);
    await replaceFile(file, `${JSON.stringify({ version: 1, ...next }, null, 2)}\n`);
    known = Promise.resolve(next); // only once it is safely on disk
  });

  // Newest first, with a limit for each account.
  const add = (records, record) => {
    let mine = 0;
    return [record, ...records].filter((r) => nameKey(r.name) !== nameKey(record.name) || ++mine <= MAX_EACH);
  };

  // Always a new token. The session this browser had before ends.
  async function start(account, { session: oldSession, device: oldDevice }) {
    const token = newToken();
    let device = oldDevice;
    const name = nameKey(account.name);
    await update((next) => {
      const old = fingerprint(oldSession);
      const { playerId, password: { salt } } = account;
      next.sessions = add(next.sessions.filter((s) => s.id !== old), { id: fingerprint(token), name, playerId, salt, expires: now() + SESSION_DAYS * DAY });
      // One browser can be known to several accounts, but only with a token that came from here.
      if (!next.devices.some((d) => d.id === fingerprint(oldDevice))) device = newToken();
      const id = fingerprint(device);
      next.devices = add(next.devices.filter((d) => d.id !== id || d.name !== name), { id, name, expires: now() + DEVICE_DAYS * DAY });
    });
    return { session: token, device };
  }

  async function find(token) {
    const id = fingerprint(token);
    return id === null ? null : (await all()).sessions.find((s) => s.id === id && alive(s)) ?? null;
  }

  async function end(token) {
    if (await find(token)) await update((next) => { next.sessions = next.sessions.filter((s) => s.id !== fingerprint(token)); });
  }

  // For the owner's command: log an account out everywhere.
  const endAll = (name) => update((next) => { next.sessions = next.sessions.filter((s) => s.name !== nameKey(name)); });

  // The fingerprint of a device that has logged in to this account before, or null.
  async function knownDevice(token, name) {
    const id = fingerprint(token);
    const { devices } = await all();
    return id !== null && devices.some((d) => d.id === id && d.name === nameKey(name) && alive(d)) ? id : null;
  }

  return { start, find, end, endAll, knownDevice };
}
