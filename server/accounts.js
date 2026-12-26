// Accounts: who may play as which player. Kept apart from the saves themselves.
//   <dir>/accounts.json      user names, password hashes and player ids, plus one previous copy
//   <dir>/invite-code.txt    needed to create an account
// If accounts.json is damaged nobody gets in, and it is never replaced or repaired automatically:
// going back to the previous copy could bring an old password back to life. That is up to the owner.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { isObject } from '../src/save.js';
import { createFiles } from './files.js';
import { PLAYER_ID, PlayerError } from './players.js';

const VERSION = 1;
const USER_NAME = /^[A-Za-z0-9_-]{3,20}$/;
const HEX = /^([0-9a-f]{2}){16,64}$/;
const MAX_ACCOUNTS = 100; // if the invite code leaks, it cannot fill the disk
const HASHING = { N: 2 ** 17, r: 8, p: 1 }; // about 128 MB of memory for each password check
const AT_ONCE = 2; // checks running at the same time...
const WAITING = 20; // ...and waiting for their turn
const WAITING_KNOWN = 10; // a line of their own, served first, for browsers that logged in before
const EASY = '23456789ABCDEFGHJKMNPQRSTVWXYZ'; // no 0/O, 1/I/L or U/V mix-ups

const scryptAsync = promisify(scrypt);
const sha = (text) => createHash('sha256').update(text).digest();
export const nameKey = (name) => (typeof name === 'string' && USER_NAME.test(name) ? name.toLowerCase() : null);

// These would look like the game itself in the chat.
const NOT_A_NAME = ['world', 'you', 'host', 'admin', 'owner', 'server', 'system', 'moderator'];

// For example 7KQM-X2RD-9TWB: about 59 bits for three groups, far too many to guess.
export const easyCode = (groups) =>
  Array.from({ length: groups }, () => Array.from({ length: 4 }, () => EASY[randomInt(EASY.length)]).join('')).join('-');

const tidyPassword = (raw) => {
  if (typeof raw !== 'string' || !raw.isWellFormed()) return null;
  const password = raw.normalize('NFC'); // the same letter can be typed in two ways
  const length = [...password].length;
  return length >= 10 && length <= 128 ? password : null;
};

export function checkNewLogin({ name, password }) {
  if (name !== undefined && !nameKey(name)) throw new PlayerError('name', 'A user name needs 3 to 20 characters: letters, digits, _ or -.');
  if (!tidyPassword(password)) throw new PlayerError('password', 'A password needs 10 to 128 characters.');
  // The first things anyone would guess.
  const plain = password.toLowerCase();
  if (/^(password|passw0rd|qwerty|12345|letmein|iloveyou|lantern ?squad)/.test(plain) || (name && plain.includes(name.toLowerCase()))) {
    throw new PlayerError('password', 'That password is too easy to guess. A few random words work well.');
  }
}

function goodPassword(p) {
  return isObject(p) && Number.isSafeInteger(p.N) && p.N >= 2 && p.N <= 2 ** 20 && Number.isInteger(Math.log2(p.N))
    && Number.isInteger(p.r) && p.r >= 1 && p.r <= 16 && Number.isInteger(p.p) && p.p >= 1 && p.p <= 4
    && typeof p.salt === 'string' && HEX.test(p.salt) && typeof p.hash === 'string' && HEX.test(p.hash);
}

// Strict on purpose: one odd entry means the whole file cannot be trusted.
function parseAccounts(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!isObject(raw) || raw.version !== VERSION || !Array.isArray(raw.accounts)) return null;
  const good = raw.accounts.every((a) => isObject(a) && nameKey(a.name) && typeof a.playerId === 'string' && PLAYER_ID.test(a.playerId) && goodPassword(a.password));
  if (!good) return null;
  const unique = (values) => new Set(values).size === values.length;
  return unique(raw.accounts.map((a) => nameKey(a.name))) && unique(raw.accounts.map((a) => a.playerId)) ? raw.accounts : null;
}

// Lets a few password checks run at once, so a flood of log ins cannot use up all the memory.
function createGate() {
  let running = 0;
  const line = [];
  const knownLine = [];
  return async (job, known) => {
    const [queue, room] = known ? [knownLine, WAITING_KNOWN] : [line, WAITING];
    if (running < AT_ONCE) running++;
    else {
      if (queue.length >= room) throw new PlayerError('slow', 'The game server is busy. Please try again in a moment.', { retryAfter: 5 });
      await new Promise((go) => { queue.push(go); });
    }
    try {
      return await job();
    } finally {
      const next = knownLine.shift() ?? line.shift();
      if (next) next(); // hand the place over
      else running--;
    }
  };
}

// hashing can be made cheap by tests.
export function createAccounts(dir, players, { hashing = HASHING, rename } = {}) {
  const { inTurn, readText, replaceFile } = createFiles({ rename });
  const inGate = createGate();
  const file = join(dir, 'accounts.json');
  const previousFile = join(dir, 'accounts.previous.json');
  const codeFile = join(dir, 'invite-code.txt');

  // ---------- the file ----------

  const damaged = () => new PlayerError('accounts', 'The list of accounts cannot be read, so nobody can log in. The owner of the game needs to repair it. No progress is lost.');

  // Reading takes turns with writing, because Windows cannot replace a file while somebody reads it.
  const read = () => inTurn('accounts', readNow);

  async function readNow() {
    const text = await readText(file);
    if (text === null) {
      // Missing is only normal before the very first start.
      for (const other of [previousFile, codeFile]) if (await readText(other) !== null) throw damaged();
      return { text, accounts: [] };
    }
    const accounts = parseAccounts(text);
    if (!accounts) throw damaged();
    return { text, accounts };
  }

  // change(accounts) edits the list, or throws to leave everything as it is.
  const update = (change) => inTurn('accounts', async () => {
    const { text, accounts } = await readNow(); // already its turn
    const result = await change(accounts);
    if (text !== null) await replaceFile(previousFile, text);
    await replaceFile(file, `${JSON.stringify({ version: VERSION, accounts }, null, 2)}\n`);
    return result;
  });

  const pick = (accounts, name) => accounts.find((a) => nameKey(a.name) === nameKey(name)) ?? null;
  const pickOrFail = (accounts, name) => {
    const account = nameKey(name) && pick(accounts, name);
    if (!account) throw new PlayerError('missing', 'There is no account with that user name.');
    return account;
  };

  // Run once at the start. Throws if the accounts cannot be read.
  async function prepare() {
    await mkdir(dir, { recursive: true });
    const { text } = await read();
    if (text === null) await update(() => {});
    if (await readText(codeFile) === null) await newInviteCode();
  }

  const list = async () => (await read()).accounts.map(({ name, playerId }) => ({ name, playerId }));
  const find = async (name) => pick((await read()).accounts, name);

  // ---------- passwords ----------

  const scramble = (password, { salt, N, r, p }, known = false) =>
    inGate(() => scryptAsync(password, Buffer.from(salt, 'hex'), 32, { N, r, p, maxmem: 256 * N * r }), known);

  async function hashPassword(password, known = false) {
    const recipe = { N: hashing.N, r: hashing.r, p: hashing.p, salt: randomBytes(16).toString('hex') };
    return { ...recipe, hash: (await scramble(tidyPassword(password), recipe, known)).toString('hex') };
  }

  const nobody = { ...hashing, salt: randomBytes(16).toString('hex'), hash: randomBytes(32).toString('hex') };

  // The account, or null. An unknown name does the same slow work as a wrong password, so the time gives nothing away.
  // known: asked by a browser that has logged in to this account before.
  async function check(name, password, known = false) {
    const account = nameKey(name) ? await find(name) : null;
    const tidy = tidyPassword(password);
    const expected = account?.password ?? nobody;
    const hash = await scramble(tidy ?? '', expected, known);
    const stored = Buffer.from(expected.hash, 'hex');
    const same = hash.length === stored.length && timingSafeEqual(hash, stored);
    return same && account && tidy !== null ? account : null;
  }

  async function create(name, password) {
    checkNewLogin({ name, password });
    if (NOT_A_NAME.includes(nameKey(name))) throw new PlayerError('name', 'That name is kept for the game. Please choose another one.');
    const checkFree = (accounts) => {
      if (pick(accounts, name)) throw new PlayerError('taken', 'That user name is taken. If you just created it, log in instead.');
      if (accounts.length >= MAX_ACCOUNTS) throw new PlayerError('full', 'This game has no room for more accounts. Ask the owner.');
    };
    checkFree((await read()).accounts);
    const hashed = await hashPassword(password);
    return update(async (accounts) => {
      checkFree(accounts); // again, now that nobody else can get in between
      const { id } = await players.create(name);
      const account = { name, playerId: id, createdAt: new Date().toISOString(), password: hashed };
      accounts.push(account);
      return account;
    });
  }

  // Sessions remember the salt of the password they were opened with. A new password has a new salt,
  // so this one write also ends every session of the account.
  // checked: the account as it was when the current password was checked.
  async function setPassword(name, password, checked) {
    checkNewLogin({ password });
    const hashed = await hashPassword(password, !!checked);
    return update((accounts) => {
      const account = pickOrFail(accounts, name);
      if (checked && checked.password.salt !== account.password.salt) throw new PlayerError('wrong', 'The password was changed somewhere else. Try again.');
      account.password = hashed;
      return account;
    });
  }

  // Points an account at another player. The player it had before stays on disk, without an owner.
  // Sessions remember the player too, so this ends them.
  const adopt = (name, playerId) => update(async (accounts) => {
    const account = pickOrFail(accounts, name);
    const owner = accounts.find((a) => a.playerId === playerId);
    if (owner) throw new PlayerError('taken', `That player already belongs to ${owner.name}. Nothing was changed.`);
    await players.load(playerId); // throws if it is missing or damaged
    const replaced = account.playerId;
    account.playerId = playerId;
    return { name: account.name, replaced };
  });

  // The host may delete messages of others in the world chat.
  const setHost = (name, on) => update((accounts) => {
    const account = pickOrFail(accounts, name);
    if (on) account.host = true; else delete account.host;
    return account;
  });

  // ---------- invite code ----------

  const plainCode = (text) => String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');

  async function inviteCode() {
    const code = (await readText(codeFile))?.trim() ?? '';
    if (plainCode(code).length < 12) throw new PlayerError('invite-file', 'There is no usable invite code, so no accounts can be created. The owner can make one.');
    return code;
  }

  async function newInviteCode() {
    const code = easyCode(3);
    await inTurn('code', () => replaceFile(codeFile, `${code}\n`));
    return code;
  }

  const inviteMatches = async (text) => typeof text === 'string' && timingSafeEqual(sha(plainCode(await inviteCode())), sha(plainCode(text)));

  return { prepare, list, find, check, create, setPassword, adopt, setHost, inviteCode, newInviteCode, inviteMatches };
}
