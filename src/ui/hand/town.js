// The buildings of the kingdom, painted by hand. Our own art, no image files. Lights burn only in buildings that really work.
// How each one looks is in the files fine-town-*.js: { tall(v), draw(p, v) } for its level v. Here they get their shadow and their scaffold.
import { BUILDINGS, WALL } from '../../data/kingdom.js';
import { ARMY } from './fine-town-army.js';
import { GUARDS } from './fine-town-guard.js';
import { HALLS } from './fine-town-hall.js';
import { WORKS } from './fine-town-work.js';
import { STRAW, tools, U, WOOD } from './town-kit.js';

const ART = { ...HALLS, ...WORKS, ...ARMY, ...GUARDS };
const artOf = (b) => ART[b.wall ? 'wall' : b.kind ?? b.id];
const seedOf = new Map([...BUILDINGS, WALL].map((b, i) => [b.id, i + 3]));

export const tallOf = (b, level = 1) => artOf(b).tall(level ?? 1);

// A soft shadow on the land, away from the light.
function shadow(p, size) {
  for (const [by, dark] of [[0.34, 0.12], [0.16, 0.16]]) p.fill(p.path([[0.05, size], [0.05, 0.05], [size, 0.05], [size + by, 0.1 + by], [size + by, size + by], [0.1 + by, size + by]].map(([x, y]) => p.P(x, y))), `rgba(24, 30, 66, ${dark})`);
}

// Poles and planks around a building that is being worked on. They grow with the work.
function scaffold(p, size, tall, work) {
  const high = Math.max(0.6, tall * (0.6 + 0.35 * work));
  const [a, b] = [0.02, size - 0.02], decks = size > 2 ? 3 : 2;
  for (let i = 1; i <= decks; i++) { const z = (high * i) / (decks + 0.25); p.post([a, b, z], [b, b, z], STRAW, 2.6); p.post([b, b, z], [b, a, z], WOOD, 2.6); }
  for (const [x, y] of [[a, b], [(a + b) / 2, b], [b, b], [b, (a + b) / 2], [b, a]]) p.post([x, y, 0], [x, y, high], WOOD, 2);
  p.post([a, b, 0], [(a + b) / 2, b, high * 0.44], STRAW, 1.6);
  for (const [x, y] of [[a, b], [b, b], [b, a]]) for (let i = 1; i <= decks; i++) p.on(x, y, (high * i) / (decks + 0.25), () => { p.line('M-2 -1.300 L2 1.300 M-2 1.300 L2 -1.300', p.tone(STRAW)[0], 1.700); p.line('M-2 -1.300 L2 1.300 M-2 1.300 L2 -1.300', p.tone(STRAW)[4], 0.700); }); // tied with ropes
  p.lantern(b, b, high + 0.08, 0.17);
}

// view: { half, at(x, y, z) } from kingdom-paint.js. state: level (1 to 5), later: does nothing yet.
//   work: null, or how far an upgrade is, from 0 to 1.
//   joins: only for walls, see there.
export function drawBuilding(ctx, view, b, place, { level = 1, later = false, work = null, joins } = {}) {
  ctx.save();
  ctx.translate(...view.at(place.x, place.y, 0));
  ctx.scale(view.half / U, view.half / U);
  const p = tools(ctx, { later, seed: seedOf.get(b.id) });
  shadow(p, b.size);
  artOf(b).draw(p, level ?? 1, joins);
  if (work !== null) scaffold(p, b.size, tallOf(b, level), work);
  ctx.restore();
}
