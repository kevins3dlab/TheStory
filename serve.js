// Tiny local web server. Only this computer can reach it (127.0.0.1).
// Start with: npm start      Another port: set PORT first, e.g. PORT=9000
// Accounts and saves go in users/. Set USERS_DIR to use another folder.
// PUBLIC_ORIGIN and CLIENT_IP_HEADER are for playing through a tunnel, see README.md.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { addressOf, createApi, readPublicOrigin, siteOf, toldAddress } from './server/api.js';
import { holdFolder, usersFolder } from './server/files.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
// The only things the browser may fetch. Everything else, such as users/, server/ and tests/, stays private.
const PUBLIC = new Set(['index.html', 'style.css', 'src']);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

// Turns a web address into a real file inside the project, or null if it is not allowed.
async function findFile(url) {
  try {
    const path = decodeURIComponent(url.split(/[?#]/)[0]);
    if (/[\0:\\]/.test(path)) return null;
    // realpath gives the true location, so links and Windows short names cannot sneak past the checks.
    const root = await realpath(ROOT);
    const file = await realpath(join(root, path.endsWith('/') ? `${path}index.html` : path));
    const inside = relative(root, file);
    const parts = inside.split(sep);
    if (isAbsolute(inside) || !PUBLIC.has(parts[0]) || parts.some((part) => part.startsWith('.'))) return null;
    return Object.hasOwn(TYPES, extname(file).toLowerCase()) ? file : null;
  } catch {
    return null;
  }
}

// Files are packed once and then kept, until they change on the disk.
const PACKERS = {
  br: (body) => promisify(brotliCompress)(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
  gzip: (body) => promisify(gzip)(body, { level: 9 }),
};
const SETTLED = 3000;
const kept = new Map(); // by file: { when, tag, body, br, gzip }
async function readKept(file) {
  const { mtimeMs, ctimeMs, size } = await stat(file);
  const when = `${mtimeMs} ${ctimeMs} ${size}`;
  const old = kept.get(file);
  if (old?.when === when) return old;
  const body = await readFile(file);
  const tag = `W/"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`;
  const found = old?.tag === tag ? old : { body, tag };
  found.when = Date.now() - Math.max(mtimeMs, ctimeMs) < SETTLED ? '' : when; // just written: it may change again in the same moment, so look again next time
  kept.set(file, found);
  return found;
}
// How the browser wants it: 'br', 'gzip' or null.
const packerFor = (accepts = '') => Object.keys(PACKERS).find((name) => accepts.split(',').some((one) => one.trim() === name || (one.trim().startsWith(`${name};`) && !/q=0(\.0*)?$/.test(one.trim())))) ?? null;

// The page may only use its own files, and no other site may show it in a frame.
const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};
// Far more than a group of friends needs, and little enough for this PC to survive.
const MAX_CONNECTIONS = 500;
const MAX_WORKING = 400;
const MAX_PER_VISITOR = 20; // so nobody can take all the places
const MAX_PER_CONNECTION = 10;
const QUIET = 60_000;
const KEEP = 95_000; // longer than tunnels keep a quiet connection, so they never use one that just closed
const HTTPS_ONLY = { 'Strict-Transport-Security': 'max-age=31536000' };

export async function createGameServer(usersDir, { publicOrigin = null, ...options } = {}) {
  const answerApi = await createApi(usersDir, options);
  // Slow or stuck connections are dropped, so they cannot pile up.
  const limits = { headersTimeout: 10_000, requestTimeout: 30_000, connectionsCheckingInterval: 5000 };
  const { clientIpHeader = '' } = options;
  let working = 0;
  let warned = false;
  const perVisitor = new Map();
  const perSocket = new WeakMap();
  const server = createServer(limits, (req, res) => {
    // Browsers wait for an answer before they ask again on the same connection. A pile of requests is an attack.
    const mine = (perSocket.get(req.socket) ?? 0) + 1;
    if (mine > MAX_PER_CONNECTION) return req.socket.destroy();
    perSocket.set(req.socket, mine);
    const site = siteOf(req, publicOrigin);
    if (site && site.origin === publicOrigin && !toldAddress(req, clientIpHeader) && !warned) {
      warned = true;
      console.error(`The tunnel does not send a visitor address in ${clientIpHeader || 'CLIENT_IP_HEADER'}. All visitors share one allowance, so one of them could block the rest.`);
    }
    const visitor = addressOf(req, clientIpHeader);
    const theirs = (perVisitor.get(visitor) ?? 0) + 1;
    perVisitor.set(visitor, theirs);
    working++;
    res.once('close', () => {
      working--;
      const left = perVisitor.get(visitor) - 1;
      if (left) perVisitor.set(visitor, left); else perVisitor.delete(visitor);
      perSocket.set(req.socket, perSocket.get(req.socket) - 1);
    });
    if (working > MAX_WORKING || theirs > MAX_PER_VISITOR) {
      res.writeHead(503, { 'Retry-After': 5, Connection: 'close' });
      return res.end();
    }
    answer(req, res, site, answerApi).catch((error) => {
      console.error('Game server:', error.code ?? error.name);
      res.destroy();
    });
  });
  server.maxConnections = MAX_CONNECTIONS;
  server.keepAliveTimeout = KEEP;
  server.timeout = QUIET; // also drops visitors who ask for things but never read the answers
  return server;
}

async function answer(req, res, site, answerApi) {
  const send = (status, type, body, extra = {}) => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache', ...HEADERS, ...(site?.secure ? HTTPS_ONLY : {}), ...extra });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (!site) return send(403, 'text/plain', 'Wrong address');
  if (req.url.startsWith('/api/')) {
    const [status, data, extra] = await answerApi(req, site);
    return send(status, TYPES['.json'], JSON.stringify(data), { 'Cache-Control': 'no-store', ...extra });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Not allowed');
  const file = await findFile(req.url);
  let found = null;
  try { found = file && await readKept(file); } catch { /* it went away just now */ }
  if (!found) return send(404, 'text/plain', 'Not found');
  const about = { ETag: found.tag, Vary: 'Accept-Encoding' };
  const type = TYPES[extname(file).toLowerCase()];
  if (req.headers['if-none-match']?.split(',').some((tag) => tag.trim() === found.tag)) return send(304, type, undefined, about); // the browser has it
  const how = type === TYPES['.png'] ? null : packerFor(req.headers['accept-encoding']);
  if (!how) return send(200, type, found.body, about);
  found[how] ??= PACKERS[how](found.body); // a promise, so many visitors at once pack it only once
  let small = null;
  try { small = await found[how]; } catch { found[how] = undefined; } // next time again
  return small ? send(200, type, small, { ...about, 'Content-Encoding': how }) : send(200, type, found.body, about);
}

async function main() {
  const port = Number(process.env.PORT) || 8080;
  const publicOrigin = readPublicOrigin(process.env.PUBLIC_ORIGIN);
  if (publicOrigin && !process.env.CLIENT_IP_HEADER) {
    throw new Error('PUBLIC_ORIGIN also needs CLIENT_IP_HEADER, such as CF-Connecting-IP. Without it one stranger could block log ins for everybody. See README.md.');
  }
  const usersDir = usersFolder();
  if (!await holdFolder(usersDir)) throw new Error('Another game server or accounts command is using the same users folder. Close it first.');
  const server = await createGameServer(usersDir, { publicOrigin, clientIpHeader: process.env.CLIENT_IP_HEADER });
  await new Promise((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', done); // only this computer, a tunnel connects from here too
  }).catch((error) => {
    throw error.code === 'EADDRINUSE' ? new Error(`Port ${port} is already in use. Close the other program or set PORT to another number.`) : error;
  });
  console.log(`Lantern Squad is running at http://127.0.0.1:${port}/  (press Ctrl+C to stop)`);
  if (publicOrigin) console.log(`It also answers to ${publicOrigin}${publicOrigin.startsWith('https:') ? '' : '. Without https, passwords can be read along the way.'}`);
  console.log('A new account needs the invite code. To see it: npm run accounts -- code');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.code === 'accounts'
      ? 'users/accounts.json is missing or damaged, so the game did not start and nothing was changed. See "If something breaks" in README.md.'
      : error.message);
    process.exitCode = 1;
  });
}
