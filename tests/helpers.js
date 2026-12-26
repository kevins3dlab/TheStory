// Shared by the tests: a game server on a spare port with a temporary users folder, and a small browser stand-in.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createGameServer } from '../serve.js';

export const CHEAP = { N: 16, r: 1, p: 1 }; // real password hashing is slow on purpose
export const PASSWORD = 'correct horse';

export const tempFolder = () => mkdtemp(join(tmpdir(), 'story-test-'));

// fair: the check of guard.js. Off here, because most tests just make up some progress.
export async function startWorld(options = {}) {
  const dir = await tempFolder();
  const world = { dir, port: 0, time: Date.now() };
  world.start = async () => {
    world.server = await createGameServer(dir, { hashing: CHEAP, now: () => world.time, fair: false, ...options });
    await new Promise((done) => { world.server.listen(world.port, '127.0.0.1', done); });
    world.port = world.server.address().port;
  };
  world.stop = () => new Promise((done) => { world.server.close(done); world.server.closeAllConnections(); });
  world.end = async () => { await world.stop(); await rm(dir, { recursive: true, force: true }); };
  world.invite = async () => (await readFile(join(dir, 'invite-code.txt'), 'utf8')).trim();
  world.file = (name) => readFile(join(dir, name), 'utf8');
  await world.start();
  return world;
}

// Keeps cookies like a browser. host and origin can be faked.
export function newClient(world, { host, origin, headers: always = {} } = {}) {
  const jar = new Map();
  const call = (method, path, body, extra = {}) => new Promise((done, fail) => {
    const home = host ?? `127.0.0.1:${world.port}`;
    const headers = { host: home, ...always };
    const sent = body === undefined || typeof body === 'string' ? body : JSON.stringify(body);
    if (sent !== undefined) Object.assign(headers, { origin: origin ?? `http://${home}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(sent) });
    if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
    Object.assign(headers, extra);
    for (const key of Object.keys(headers)) if (headers[key] === undefined) delete headers[key];
    const req = request({ host: '127.0.0.1', port: world.port, path, method, headers }, (res) => {
      let text = '';
      res.on('data', (part) => { text += part; });
      res.on('end', () => {
        for (const line of res.headers['set-cookie'] ?? []) {
          const [name, value] = line.split(';')[0].split('=');
          if (value) jar.set(name, value); else jar.delete(name);
        }
        let data = text;
        try { data = JSON.parse(text); } catch { /* plain text */ }
        done({ status: res.statusCode, headers: res.headers, data, text });
      });
    });
    req.on('error', fail);
    req.end(sent);
  });
  return {
    jar, call,
    signUp: async (name, password = PASSWORD) => call('POST', '/api/signup', { name, password, invite: await world.invite() }),
    logIn: (name, password = PASSWORD) => call('POST', '/api/login', { name, password }),
  };
}
