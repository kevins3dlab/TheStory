// What a camp of the Ash Crows has and a kingdom has not: their flag, cracks and ruins. Drawn by hand.
// Everything is drawn with the pen of town-kit.js: (0, 0) is the back corner of what it belongs to, and U is half a place.
import { pen } from './pen.js';
import { random } from './scenery.js';
import { BARK, SLATE, STONE, U, WOOD } from './town-kit.js';

const CLOTH = ['#180e20', '#38182c', '#5c2234', '#8c3038', '#c85a48'];
export const SMOKE = ['#3a3450', '#5c5870', '#8a869a', '#b4b0bc', '#dcd8dc'];
export const DUST = ['#8a6e58', '#b0967a', '#cdb594', '#e6d4b2', '#fff4dc'];
export const FIRE = ['#6a1a14', '#c43a18', '#f07020', '#ffb43a', '#fff0a0'];

// A torn flag with a crow, on a pole that is stuck in the ground at (0, 0). wave: 0 or 1.
export function paintFlag(ctx, wave) {
  const p = pen(ctx, { lw: 1.2 }), by = wave ? 2.4 : 0;
  p.fill('M-7 0 a9 3.6 0 1 0 18 0 a9 3.6 0 1 0 -18 0 Z', 'rgba(24,30,66,.25)');
  p.cel('M-1.8 1 L-1.4 -74 H1.4 L1.8 1 Z', BARK, { sh: 'M.2 -76 H4 V3 H.2 Z' });
  p.cel(`M1 -72 C12 ${-(76 - by)} 24 ${-(66 + by)} 38 ${-(71 - by)} L33 ${-(60 - by)} L39 ${-(50 - by)} L30 ${-(49 - by)} L27 ${-(42 - by)} C18 ${-(39 + by)} 10 ${-(45 - by)} 1 -41 Z`, CLOTH, { sh: `M0 -52 C12 ${-(54 - by)} 24 ${-(48 + by)} 40 ${-(54 - by)} V-34 H0 Z`, hi: `M3 -70 C10 ${-(73 - by)} 18 ${-(68 + by)} 26 ${-(68 - by)} L24 ${-(65 - by)} C17 -66 10 ${-(70 - by)} 3 -67 Z` });
  p.at(16, -57.5 + by * 0.4, by * 0.03, () => { // the crow: wings up, looking back
    p.fill('M-1 7 L-4 2 C-10 1 -12 -4 -12 -9 L-8 -6 L-7 -10 L-4 -6 C-3 -8 -1 -9 1 -8.500 L4 -7 L1.500 -5.500 C5 -7 8 -9 9 -11 L10 -7 L12 -8 C12 -2 8 1 4 2 L1 7 L0 4 Z', '#f0dcc4');
  });
  p.cel('M-3 -74 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 Z', SLATE, { w: 0.9 });
}

// Cracks over the picture of a building that is there already, only where something is drawn. how: 1 a few, 2 many and burnt.
export function paintCracks(ctx, size, tall, how, seed) {
  const q = random(seed * 977 + 5);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const p = pen(ctx);
  const [wide, top] = [size * U, -tall * U];
  if (how > 1) { p.fill(`M${-wide} ${top * 0.55} L${-wide * 0.2} ${top * 0.3} L${wide * 0.3} ${top * 0.6} L${wide} ${top * 0.2} V${size * U} H${-wide} Z`, 'rgba(30,16,36,.34)'); }
  for (let i = 0; i < how * 3 + size; i++) {
    let [x, y] = [(q() - 0.5) * wide * 1.5, top * 0.75 + q() * (size * U - top) * 0.72];
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 4; k++) { x += (q() - 0.5) * 9; y += 3 + q() * 5; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
    p.line(d, '#1c1230', 2.6); p.line(d, '#5a2c30', 0.9);
  }
  ctx.restore();
}

// What is left of a building or of a piece of wall: burnt ground, stones and broken beams.
export function paintRuin(ctx, size, seed, wall = false) {
  const p = pen(ctx, { lw: 1.1 }), q = random(seed * 613 + 9);
  const P = (x, y) => [(x - y) * U, ((x + y) / 2) * U];
  const [mx, my] = P(size / 2, size / 2), wide = size * U * 0.92;
  if (!wall) for (const [k, color] of [[1, 'rgba(60,40,52,.4)'], [0.78, 'rgba(42,26,40,.5)']]) p.fill(`M${mx - wide * k} ${my} C${mx - wide * k * 0.7} ${my - wide * k * 0.62} ${mx + wide * k * 0.6} ${my - wide * k * 0.56} ${mx + wide * k} ${my} C${mx + wide * k * 0.6} ${my + wide * k * 0.6} ${mx - wide * k * 0.6} ${my + wide * k * 0.56} ${mx - wide * k} ${my} Z`, color);
  const pieces = Array.from({ length: wall ? 5 : 5 + size * 5 }, () => { const r = Math.sqrt(q()) * 0.44 * size, a = q() * 6.3; return [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r]; }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  pieces.forEach(([x, y], i) => {
    const [a, b] = P(x, y), s = (wall ? 0.75 : 0.9) + q() * 0.7;
    if (!wall && i % 3 === 1) p.at(a, b, (q() - 0.5) * 1.6, () => p.cel('M-13 -2 L10 -2.600 L14 .2 L9 2.400 L-13 2 L-10 0 Z', i % 2 ? WOOD : BARK, { sh: 'M-14 .4 H15 V4 H-14 Z' }));
    else p.at(a, b, (q() - 0.5) * 0.5, () => p.cel('M-6 1.500 L-5 -4 L0 -6.500 L5 -4.500 L6.500 1 C3 3.500 -3 3.600 -6 1.500 Z', i % 2 ? STONE : SLATE, { sh: 'M0 -7 L2 -1 L0 4 H9 V-7 Z' }), s);
  });
}

// ---------- the things to throw into a raid ----------
const LAMP = { iron: ['#22203c', '#4c4a70', '#7a7aa4', '#b4b8d8', '#ffffff'], glass: ['#8a4408', '#e08a1c', '#ffc23a', '#ffe88a', '#ffffff'], horn: ['#4a2418', '#8c5a34', '#cc9a5c', '#f2d294', '#fff6dc'], band: ['#5a200c', '#a8441a', '#e0701f', '#ffa040', '#ffe0a0'] };
// Both stand on (0, 0) and are about 60 high.
export function paintItem(ctx, item) {
  const p = pen(ctx);
  if (item === 'lantern') {
    p.line('M-9 -52 C-9 -66 9 -66 9 -52', LAMP.iron[0], 5); p.line('M-9 -52 C-9 -66 9 -66 9 -52', LAMP.iron[3], 2.4);
    p.cel('M-14 -40 H14 L17 -10 H-17 Z', LAMP.glass, { w: 1.8, sh: 'M4 -42 H20 V-8 H-19 C-2 -12 5 -22 4 -42 Z', hi: 'M-10 -36 h6 l-1 14 h-7 Z' });
    p.cel('M0 -35 C7 -27 8 -21 5 -15 C3 -12 -3 -12 -5 -15 C-8 -21 -3 -26 0 -35 Z', LAMP.glass.slice(0, 2).concat(['#ffffff', '#ffffff', '#ffffff']), { w: 0.6 });
    p.line('M-7 -40 L-8 -10 M7 -40 L8 -10', LAMP.iron[1], 2);
    p.cel('M-19 -40 L-11 -53 H11 L19 -40 Z', LAMP.iron, { w: 1.8, sh: 'M2 -55 H22 V-38 H-20 V-43 H6 Z', hi: 'M-9 -50 h8 l-2 4 h-9 Z' });
    p.cel('M-20 -11 H20 L17 -1 H-17 Z', LAMP.iron, { w: 1.8, sh: 'M-22 -6 H22 V1 H-22 Z' });
  } else {
    p.cel('M-25 -20 C-20 -4 4 0 16 -14 C23 -22 24 -34 22 -44 L36 -52 C42 -30 36 -8 18 2 C-2 12 -26 4 -31 -16 Z', LAMP.horn, { w: 1.9, sh: 'M-32 -14 C-20 4 6 6 22 -8 C32 -18 36 -34 34 -50 L44 -54 V8 H-32 Z', hi: 'M-14 -7 C-4 -3 6 -6 13 -12 L11 -15 C4 -9 -4 -8 -12 -10 Z' });
    p.cel('M17 -43 C20 -52 33 -60 42 -57 C42 -50 29 -41 20 -40 Z', LAMP.band, { w: 1.7, sh: 'M18 -40 C28 -44 38 -50 43 -58 V-38 Z' });
    p.cel('M-33 -23 L-23 -25 L-21 -17 L-31 -13 Z', LAMP.band, { w: 1.5 });
    p.cel('M4 -8 L11 -14 L20 -3 L12 3 Z', LAMP.band, { w: 1.4 });
    p.line('M-25 -14 C-22 22 10 24 15 0', LAMP.band[0], 2.6);
  }
}
