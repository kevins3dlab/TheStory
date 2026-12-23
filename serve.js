// Tiny local web server. Only this computer can reach it (127.0.0.1).
// Start with: npm start      Another port: set PORT first, e.g. PORT=9000
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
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
    if (isAbsolute(inside) || inside.split(sep).some((part) => part.startsWith('.'))) return null;
    return Object.hasOwn(TYPES, extname(file).toLowerCase()) ? file : null;
  } catch {
    return null;
  }
}

export const server = createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Not allowed');
  const file = await findFile(req.url);
  if (!file) return send(404, 'text/plain', 'Not found');
  try {
    send(200, TYPES[extname(file).toLowerCase()], await readFile(file));
  } catch {
    send(404, 'text/plain', 'Not found');
  }
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 8080;
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Close the other program or set PORT to another number.`
      : error.message);
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    console.log(`Lantern Squad is running at http://127.0.0.1:${port}/  (press Ctrl+C to stop)`);
  });
}
