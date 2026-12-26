// The JSON API. Everything after the first three needs a log in, and always means "the player of whoever is logged in".
//   POST /api/signup    { name, password, invite }   create an account and log in
//   POST /api/login     { name, password }
//   POST /api/logout    {}
//   GET  /api/me        { id, name }
//   GET  /api/save      load. Both answers about a save also tell the time here, as now, in milliseconds
//   PUT  /api/save      { player, version, tab, seq, baseRevision, progress }   save
//   POST /api/away      { player, version, baseRevision }   farm the time the game was closed, see away.js
//   POST /api/reroll    { player, version, item, kind, locks, count, want, least }   new lines for an item, see rolls.js
//   POST /api/password  { current, password }        change it, and log out everywhere else
//   GET  /api/chat?after=5                  the chat since then, see news in chat.js
//   POST /api/chat/write   { as, to, text }     to: a user name, or null for the world. as: the name the page plays under, only against a mix-up
//   POST /api/chat/delete  { as, id }
//   POST /api/chat/mute    { as, name, on }
//   POST /api/chat/seen    { as, with, id }     read up to this message. with: like to
import { isIP } from 'node:net';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { checkNewLogin, createAccounts, nameKey } from './accounts.js';
import { createChat } from './chat.js';
import { createLimits } from './limits.js';
import { PlayerError, createPlayers } from './players.js';
import { DEVICE_DAYS, SESSION_DAYS, createSessions } from './sessions.js';

export const MAX_BODY = 48 * 1024;
const GIVE_UP = 1024 * 1024;
const unpack = promisify(gunzip);
const BODY_TIME = 10_000; // a save is tiny, so this is plenty on a slow phone
const DAY_SECONDS = 24 * 60 * 60;
const STATUS = {
  name: 400, password: 400, bad: 400, login: 401, wrong: 401, forbidden: 403, invite: 403, full: 403, missing: 404, method: 405,
  taken: 409, conflict: 409, impossible: 409, switched: 409, newer: 409, version: 409, size: 413, type: 415, slow: 429,
  damaged: 500, accounts: 500, 'invite-file': 500,
};

// ---------- where a request comes from ----------

// The one address besides this computer's own that may be used, such as https://game.example.com.
export function readPublicOrigin(text) {
  if (!text) return null;
  let url;
  try { url = new URL(text); } catch { /* handled below */ }
  if (!url || !/^https?:$/.test(url.protocol) || url.username || url.password || `${url.origin}/` !== url.href) {
    throw new Error('PUBLIC_ORIGIN must look like https://game.example.com, with nothing after it.');
  }
  return url.origin;
}

// Which of our own addresses this request was made to, or null.
// Another website could aim its own name at this computer. Its requests would then carry the wrong Host.
export function siteOf(req, publicOrigin) {
  const host = req.headers.host?.toLowerCase();
  const port = req.socket.localPort;
  if (publicOrigin && host === new URL(publicOrigin).host) return { origin: publicOrigin, secure: publicOrigin.startsWith('https:') };
  const local = ['127.0.0.1', 'localhost'].some((name) => host === `${name}:${port}` || (port === 80 && host === name));
  return local ? { origin: `http://${host}`, secure: false } : null;
}

// Only used to count failed tries. Behind a tunnel every connection comes from this computer,
// so the tunnel's own header can be named in CLIENT_IP_HEADER. Anyone could make up a header, so by default none is believed.
export function toldAddress(req, header) {
  const told = header ? String(req.headers[header.toLowerCase()] ?? '').split(',').at(-1).trim() : '';
  return isIP(told) ? told : null;
}

export function addressOf(req, header) {
  const address = (toldAddress(req, header) ?? req.socket.remoteAddress ?? '').toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');
  if (isIP(address) !== 6) return address;
  // One home gets a whole block of IPv6 addresses, so count the block: the first four groups.
  const [head, tail] = address.split('%')[0].split('::');
  const groups = head ? head.split(':') : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(':').length : 0;
    while (groups.length + rest < 8 && groups.length < 4) groups.push('0');
    groups.push(...tail.split(':'));
  }
  return groups.slice(0, 4).map((g) => parseInt(g, 16) || 0).map((g) => g.toString(16)).join(':');
}

// ---------- cookies ----------

const COOKIES = { session: SESSION_DAYS, device: DEVICE_DAYS };
// With __Host-, browsers insist on HTTPS and refuse a cookie planted by a neighbouring site.
const cookieName = (site, kind) => `${site.secure ? '__Host-' : ''}lantern-${kind}`;

function readCookies(req, site) {
  const pairs = (req.headers.cookie ?? '').split(';').map((part) => part.trim().split('='));
  return Object.fromEntries(Object.keys(COOKIES).map((kind) => [kind, pairs.find(([name]) => name === cookieName(site, kind))?.[1]]));
}

const setCookie = (site, kind, value) =>
  `${cookieName(site, kind)}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${value ? COOKIES[kind] * DAY_SECONDS : 0}${site.secure ? '; Secure' : ''}`;

// ---------- requests ----------

// Browsers add Origin to every write, and a page cannot fake it.
function checkOrigin(req, site) {
  if (req.headers.origin?.toLowerCase() !== site.origin) throw new PlayerError('forbidden', 'Only the game itself may do that.');
}

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new PlayerError('type', 'Expected application/json.');
  }
  const chunks = [];
  let size = 0;
  const tooSlow = setTimeout(() => req.destroy(), BODY_TIME);
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= MAX_BODY) chunks.push(chunk);
      else if (size > GIVE_UP) break; // leaving the loop closes the connection
    }
  } finally {
    clearTimeout(tooSlow);
  }
  if (size > MAX_BODY) throw new PlayerError('size', 'That is too big to be a save.');
  let text = Buffer.concat(chunks);
  const packed = req.headers['content-encoding'];
  if (packed !== undefined && packed !== 'gzip') throw new PlayerError('type', 'Expected gzip or nothing.');
  if (packed) {
    try {
      text = await unpack(text, { maxOutputLength: MAX_BODY }); // a tiny file can unpack into a huge one
    } catch (error) {
      if (error.code === 'ERR_BUFFER_TOO_LARGE') throw new PlayerError('size', 'That is too big to be a save.');
      throw new PlayerError('bad', 'That cannot be unpacked.');
    }
  }
  let body;
  try { body = JSON.parse(text.toString('utf8')); } catch { /* handled below */ }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new PlayerError('bad', 'Expected a JSON object.');
  return body;
}

// hashing, now and fair are only changed by tests.
export async function createApi(dir, { clientIpHeader = '', hashing, now = Date.now, fair } = {}) {
  const players = createPlayers(dir, { now, fair });
  const accounts = createAccounts(dir, players, { hashing });
  const sessions = createSessions(dir, { now });
  const limits = createLimits(now);
  await accounts.prepare();
  // Without the chat the game still works. The file stays as it is, because it may only be in use by another program.
  const chat = await createChat(dir, { now }).catch((error) => {
    console.error('Game server: chat.json cannot be used, so there is no chat until the next start.', error.code ?? error.name);
    return null;
  });
  const noChat = () => { if (!chat) throw new PlayerError('damaged', 'The chat is not working right now. The game is fine.'); };

  // The account this request is logged in to. A new password or another player for the account ends its sessions.
  async function whoIs(cookies) {
    const session = await sessions.find(cookies.session);
    const account = session && await accounts.find(session.name);
    if (!account || account.playerId !== session.playerId || account.password.salt !== session.salt) {
      throw new PlayerError('login', 'Please log in.');
    }
    return account;
  }

  async function welcome(account, site, cookies) {
    const tokens = await sessions.start(account, cookies);
    return [200, { id: account.playerId, name: account.name }, Object.keys(tokens).map((kind) => setCookie(site, kind, tokens[kind]))];
  }

  // Counts a try, does the check, and gives the try back unless the check says it was a wrong guess.
  async function guess(tries, check) {
    const giveBack = limits.take(...tries);
    let right;
    try {
      right = await check();
    } catch (error) {
      giveBack();
      throw error;
    }
    if (right) giveBack();
    return right;
  }

  const open = {
    async signup(req, site, cookies) {
      const { name, password, invite } = await readBody(req);
      checkNewLogin({ name: name ?? '', password });
      limits.take(['signup', addressOf(req, clientIpHeader)]); // also counts the ones that work
      if (!await accounts.inviteMatches(invite)) throw new PlayerError('invite', 'That invite code is not right. Ask the owner of the game for it.');
      return welcome(await accounts.create(name, password), site, cookies);
    },
    async login(req, site, cookies) {
      const { name, password } = await readBody(req);
      const key = nameKey(name) ?? '';
      const device = await sessions.knownDevice(cookies.device, name);
      const address = addressOf(req, clientIpHeader);
      const tries = device ? [['device', `${device} ${key}`]] : [['pair', `${address} ${key}`], ['account', key], ['address', address]];
      const account = await guess(tries, () => accounts.check(name, password, !!device));
      if (!account) throw new PlayerError('wrong', 'That user name and password do not match.');
      return welcome(account, site, cookies);
    },
    async logout(req, site, cookies) {
      await sessions.end(cookies.session);
      return [200, {}, [setCookie(site, 'session', '')]];
    },
  };

  // The account with this user name, for the chat. null stands for the world.
  async function reader(name) {
    if (name === null) return null;
    const account = nameKey(name) && await accounts.find(name);
    if (!account) throw new PlayerError('missing', 'There is no player with that name.');
    return { id: account.playerId, name: account.name };
  }
  const talk = {
    write: async (me, { to, text }) => chat.write(me, await reader(to), text),
    delete: async (me, { id }) => { await chat.remove(me, id); return {}; },
    mute: async (me, { name, on }) => { await chat.mute(me, await reader(name ?? ''), on === true); return {}; },
    seen: async (me, { with: who, id }) => { await chat.seen(me, await reader(who), id); return {}; },
  };

  async function route(req, site) {
    const path = req.url.split('?')[0];
    const reading = req.method === 'GET' || req.method === 'HEAD';
    const cookies = readCookies(req, site);
    if (!reading) checkOrigin(req, site);
    const action = path.slice('/api/'.length);
    if (req.method === 'POST' && Object.hasOwn(open, action)) return open[action](req, site, cookies);

    const account = await whoIs(cookies);
    const mine = { id: account.playerId, name: account.name };
    const talking = path.startsWith('/api/chat/') ? path.slice('/api/chat/'.length) : '';
    if (req.method === 'POST' && Object.hasOwn(talk, talking)) {
      noChat();
      const body = await readBody(req);
      const { host } = await whoIs(cookies); // again, as for a save
      if (body.as !== mine.name) throw new PlayerError('switched', 'Another account was logged in on this browser.');
      return [200, await talk[talking]({ ...mine, host: host === true }, body)];
    }
    switch (`${reading ? 'GET' : req.method} ${path}`) {
      case 'GET /api/me': return [200, mine];
      case 'GET /api/save': return [200, { ...(await players.load(mine.id)), ...mine, now: now() }];
      case 'GET /api/chat': noChat(); return [200, { name: mine.name, ...chat.news({ ...mine, host: account.host === true }, Number(new URLSearchParams(req.url.split('?')[1]).get('after') ?? 0)) }];
      case 'PUT /api/save': {
        const body = await readBody(req);
        await whoIs(cookies); // again: the body may have taken a while, and the session may have ended
        // The page says whose progress this is. That never chooses the player, it only stops a mix-up
        // when a second tab in the same browser has logged in to another account.
        if (body.player !== mine.id) throw new PlayerError('switched', 'Another account was logged in on this browser, so this game stopped.');
        return [200, { ...(await players.write(mine.id, body)), now: now() }];
      }
      case 'POST /api/away': {
        const { player, ...what } = await readBody(req);
        await whoIs(cookies);
        if (player !== mine.id) throw new PlayerError('switched', 'Another account was logged in on this browser, so this game stopped.');
        return [200, { ...(await players.away(mine.id, what)), now: now() }];
      }
      case 'POST /api/reroll': {
        const { player, ...wish } = await readBody(req);
        await whoIs(cookies);
        if (player !== mine.id) throw new PlayerError('switched', 'Another account was logged in on this browser, so this game stopped.');
        return [200, await players.roll(mine.id, wish)];
      }
      case 'POST /api/password': {
        const { current, password } = await readBody(req);
        await whoIs(cookies);
        checkNewLogin({ password });
        const checked = await guess([['change', mine.id]], () => accounts.check(account.name, current, true));
        if (!checked) throw new PlayerError('wrong', 'The current password is not right.');
        return welcome(await accounts.setPassword(account.name, password, checked), site, cookies);
      }
      default:
    }
    if (['/api/me', '/api/save', '/api/away', '/api/reroll', '/api/password', '/api/chat', ...Object.keys(talk).map((name) => `/api/chat/${name}`), ...Object.keys(open).map((name) => `/api/${name}`)].includes(path)) throw new PlayerError('method', 'Not allowed.');
    throw new PlayerError('missing', 'Not found.');
  }

  // Returns [status, data, headers] and never throws.
  return async function answerApi(req, site) {
    try {
      const [status, data, cookies = []] = await route(req, site);
      return [status, data, cookies.length ? { 'Set-Cookie': cookies } : {}];
    } catch (error) {
      if (error instanceof PlayerError) {
        return [STATUS[error.code] ?? 400, { code: error.code, message: error.message }, error.retryAfter ? { 'Retry-After': error.retryAfter } : {}];
      }
      // Only the kind of error: never anything the player typed.
      if (!req.destroyed || req.complete) console.error('Game server:', error.code ?? error.name, error.syscall ?? '');
      return [500, { code: 'server', message: 'The game server could not read or write its files.' }, {}];
    }
  };
}
