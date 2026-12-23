// Starts and stops everything needed to play. "Start game.cmd" and "Stop game.cmd" use this.
//   node tools/play.js start [--local]    the game, and the link for friends if Tailscale is ready
//   node tools/play.js stop
// The link only lives as long as this program does. Nothing keeps running after a stop or a closed window.
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { connect, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const HEADER = 'X-Forwarded-For'; // where Tailscale puts the visitor's address

// A private line between start and stop. Only programs on this computer can reach it.
export const stopLine = (root = ROOT, port = PORT) => {
  const id = createHash('sha256').update(`${root.toLowerCase()} ${port}`).digest('hex').slice(0, 24);
  return process.platform === 'win32' ? `\\\\.\\pipe\\lantern-stop-${id}` : join(tmpdir(), `lantern-stop-${id}.sock`);
};

function findTailscale() {
  const usual = join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Tailscale', 'tailscale.exe');
  return existsSync(usual) ? usual : 'tailscale';
}

// The public address from "tailscale status --json", or why there is none.
export function readStatus(text) {
  let status;
  try { status = JSON.parse(text); } catch { return { why: 'Tailscale gave an answer this program does not understand.' }; }
  if (status?.BackendState !== 'Running') return { why: 'Tailscale is installed, but not connected. Open it, sign in, and start the game again.' };
  const name = String(status.Self?.DNSName ?? '').replace(/\.$/, '').toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name)) return { why: 'Tailscale has no web address for this PC. Turn on MagicDNS in the Tailscale admin page.' };
  return { origin: `https://${name}` };
}

const askTailscale = (program) => new Promise((done) => {
  execFile(program, ['status', '--json'], { timeout: 10_000, windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (error, text) => {
    if (error?.code === 'ENOENT') done({ why: 'Tailscale is not installed, so there is no link for friends.' });
    else done(readStatus(text));
  });
});

async function start(local) {
  const tailscale = findTailscale();
  const { origin, why } = local ? { why: 'Started for this PC only.' } : await askTailscale(tailscale);
  const env = { ...process.env, PORT: String(PORT) };
  delete env.PUBLIC_ORIGIN;
  delete env.CLIENT_IP_HEADER;
  if (origin) Object.assign(env, { PUBLIC_ORIGIN: origin, CLIENT_IP_HEADER: HEADER });

  const children = [];
  let stopping = false;
  const line = createServer((socket) => { socket.end(); stop(0); });
  function stop(code) {
    if (stopping) return;
    stopping = true;
    line.close();
    for (const child of children.reverse()) child.kill(); // the link first, then the game
    console.log('The game is stopped.');
    process.exitCode = code;
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => stop(0));

  const game = spawn(process.execPath, [join(ROOT, 'serve.js')], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  children.push(game);
  game.once('exit', () => { if (!stopping) { console.log('The game server ended by itself. See the message above.'); stop(1); } });
  const running = await new Promise((done) => {
    let seen = '';
    game.stdout.on('data', (part) => {
      process.stdout.write(part);
      seen = (seen + part).slice(-2000);
      if (seen.includes('is running at')) done(true);
    });
    game.once('exit', () => done(false));
  });
  if (!running || stopping) return;
  line.on('error', () => console.log('"Stop game" will not work this time. Press Ctrl+C here instead.'));
  line.listen(stopLine());

  if (origin) {
    // Without --bg the link ends together with this program.
    const link = spawn(tailscale, ['funnel', String(PORT)], { stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
    children.push(link);
    link.once('error', () => console.log('The link for friends could not be started. You can still play on this PC.'));
    link.once('exit', () => { if (!stopping) console.log('\nThe link for friends ended. You can still play on this PC. Start the game again to get it back.'); });
    console.log(`\nLink for friends and your phone: ${origin}/`);
  } else console.log(`\n${why}`);
  console.log('To stop: double-click "Stop game", press Ctrl+C, or close this window.\n');
  if (process.platform === 'win32' && !process.env.NO_BROWSER) spawn('cmd', ['/c', 'start', '', `http://127.0.0.1:${PORT}/`], { stdio: 'ignore', windowsHide: true });
}

const stopGame = () => new Promise((done) => {
  const socket = connect(stopLine());
  socket.resume();
  socket.once('close', (failed) => { if (!failed) done(true); });
  socket.once('error', () => done(false));
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, option] = process.argv.slice(2);
  if (command === 'start') await start(option === '--local');
  else if (command === 'stop') console.log(await stopGame() ? 'The game is stopped.' : 'The game was not started with "Start game", or it is already stopped.');
  else console.log('Use: node tools/play.js start [--local]   or   node tools/play.js stop');
}
