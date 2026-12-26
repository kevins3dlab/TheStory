// What a camp of the Ash Crows has and a kingdom has not: their flag, cracks and ruins. Drawn by hand.
// Everything is drawn with the pen of town-kit.js: (0, 0) is the back corner of what it belongs to, and U is half a place.
import { dot, grooves, pits, rivet, shine, stitches, tufts } from './fine.js';
import { n } from './fine-town-stuff.js';
import { pen } from './pen.js';
import { random } from './scenery.js';
import { BARK, MOSS, SLATE, STONE, STRAW, U, WOOD } from './town-kit.js';

const CLOTH = ['#180e20', '#38182c', '#5c2234', '#8c3038', '#c85a48'];
export const SMOKE = ['#3a3450', '#5c5870', '#8a869a', '#b4b0bc', '#dcd8dc'];
export const DUST = ['#8a6e58', '#b0967a', '#cdb594', '#e6d4b2', '#fff4dc'];
export const FIRE = ['#6a1a14', '#c43a18', '#f07020', '#ffb43a', '#fff0a0'];

// A torn flag with a crow, on a pole that is stuck in the ground at (0, 0). wave: 0 or 1.
export function paintFlag(ctx, wave) {
  const p = pen(ctx, { lw: 1.2 }), by = wave ? 2.4 : 0;
  p.fill('M-7 0 a9 3.6 0 1 0 18 0 a9 3.6 0 1 0 -18 0 Z', 'rgba(24,30,66,.25)');
  p.cel('M-1.8 1 L-1.4 -74 H1.4 L1.8 1 Z', BARK, { sh: 'M.2 -76 H4 V3 H.2 Z', inside: () => p.line('M-.6 -70 V-50 M-.4 -34 V-16 M-.7 -10 V-2', BARK[4], 0.5) });
  for (const y of [-71, -43]) { p.line(`M-2 ${y} H2 M-2 ${y + 1.5} H2`, STRAW[0], 1.6); p.line(`M-2 ${y} H2 M-2 ${y + 1.5} H2`, STRAW[3], 0.8); }
  p.cel('M-5 2 L-4 -2 L-1 -3.500 L2 -2.500 L6 2 C2 4 -2 4 -5 2 Z', STONE, { w: 0.8, sh: 'M1 -4 L2 5 H8 V-4 Z' });
  p.cel(`M1 -72 C12 ${-(76 - by)} 24 ${-(66 + by)} 38 ${-(71 - by)} L33 ${-(60 - by)} L39 ${-(50 - by)} L30 ${-(49 - by)} L27 ${-(42 - by)} C18 ${-(39 + by)} 10 ${-(45 - by)} 1 -41 Z`, CLOTH, { sh: `M0 -52 C12 ${-(54 - by)} 24 ${-(48 + by)} 40 ${-(54 - by)} V-34 H0 Z`, hi: `M3 -70 C10 ${-(73 - by)} 18 ${-(68 + by)} 26 ${-(68 - by)} L24 ${-(65 - by)} C17 -66 10 ${-(70 - by)} 3 -67 Z`, inside() {
    p.fill(`M11 -80 C14 -64 9 -54 13 -36 L17 -36 C13 -54 18 -64 15 -80 Z M26 -80 C29 -64 24 -54 28 -36 L31 -36 C28 -54 32 -64 29 -80 Z`, 'rgba(24,14,32,.22)'); // folds
    stitches(p, 3, -69, 3, -43, 9, CLOTH[4], 1.4); stitches(p, 5, -44 + by, 27, -45 + by, 8, CLOTH[4], 1.6);
    p.cel('M28 -52 L33 -53 L33.500 -48.500 L28.500 -47.500 Z', STRAW, { w: 0.6 }); // mended
  } });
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
  const wide = size * U;
  const spot = () => { const t = q() * 1.6 - 0.8; return [t * wide * 0.8, size * U * (1 - Math.abs(t) / 2) - (0.12 + q() * 0.62) * (tall * 0.72 * U)]; }; // on the walls and the roof, not in the air
  if (how > 1) for (let i = 0; i < 3 + size * 2; i++) { // soot
    const [x, y] = spot(), r = 6 + q() * 5 + size * 4, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(26,12,30,.6)'); g.addColorStop(0.55, 'rgba(26,12,30,.34)'); g.addColorStop(1, 'rgba(26,12,30,0)');
    p.fill(dot(x, y, r), g);
  }
  let [d, fine, holes, rims, glow] = ['', '', '', '', ''];
  for (let i = 0; i < how * 2 + size; i++) {
    let [x, y] = spot(), turn = 1.1 + q() * 0.9;
    d += `M${n(x)} ${n(y)}`;
    for (let k = 0; k < 4 + how; k++) {
      turn += (k % 2 ? 1 : -1) * (0.5 + q() * 0.7); const l = 2 + q() * 2.6;
      x += Math.cos(turn) * l; y += Math.abs(Math.sin(turn)) * l;
      if (y > size * U - Math.abs(x) / 2 - 2) break; // the wall ends here
      d += ` L${n(x)} ${n(y)}`;
      if (q() < 0.6) { const s = q() < 0.5 ? -1 : 1; fine += `M${n(x)} ${n(y)} l${n(s * (1.5 + q() * 2))} ${n(0.6 + q() * 1.6)} l${n(s * (0.6 + q()))} ${n(1 + q() * 1.5)}`; }
    }
  }
  for (let i = 0; i < size + (how - 1) * 2; i++) { // broken through, with torn edges
    const [x, y] = spot(), s = (2.6 + q() * 2) * (how > 1 ? 1.25 : 0.9);
    const hole = Array.from({ length: 9 }, (_, k) => { const a = k * 0.698, r = s * (k % 2 ? 0.62 : 1) * (0.85 + q() * 0.35); return `${k ? 'L' : 'M'}${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r * 0.8)}`; }).join(' ');
    holes += `${hole} Z `; rims += `M${n(x - s * 0.9)} ${n(y + s * 0.8)} L${n(x)} ${n(y + s * 1.05)} L${n(x + s * 0.9)} ${n(y + s * 0.7)}`; if (i % 2 === 0) glow += `M${n(x - s * 0.6)} ${n(y + s * 0.45)} l${n(s * 0.3)} ${n(-s * 0.7)} l${n(s * 0.25)} ${n(s * 0.35)} l${n(s * 0.3)} ${n(-s * 0.55)} l${n(s * 0.35)} ${n(s * 0.8)} l${n(-s * 0.5)} ${n(s * 0.25)} Z `;
  }
  p.at(0.6, 0.6, 0, () => { p.line(d, 'rgba(255,240,214,.5)', 0.9); p.line(rims, 'rgba(255,240,214,.55)', 0.8); });
  p.line(d, '#1c1230', 1.25); p.line(fine, '#1c1230', 0.65);
  p.line(holes, '#4a2a34', 1.6); p.fill(holes, '#1a1026');
  if (how > 1) { p.line(glow, '#b83a1c', 1); p.fill(glow, '#ffa23c'); }
  ctx.restore();
}

// What is left of a building or of a piece of wall: burnt ground, broken stones, beams and tiles.
export function paintRuin(ctx, size, seed, wall = false) {
  const p = pen(ctx, { lw: 0.9 }), q = random(seed * 613 + 9);
  const P = (x, y) => [(x - y) * U, ((x + y) / 2) * U];
  const [mx, my] = P(size / 2, size / 2), wide = size * U * 0.92;
  if (!wall) {
    for (const [k, color] of [[1, 'rgba(60,40,52,.38)'], [0.78, 'rgba(42,26,40,.46)']]) { let d = ''; for (let i = 0; i < 22; i++) { const a = i * 0.2856, r = wide * k * (i % 2 ? 0.86 : 1) * (0.92 + q() * 0.12); d += `${i ? 'L' : 'M'}${n(mx + Math.cos(a) * r)} ${n(my + Math.sin(a) * r * 0.5)}`; } p.fill(`${d} Z`, color); }
    // One corner still stands.
    const [a, b] = P(size * 0.34, size * 0.3), s = 0.7 + size * 0.16 + (seed % 3) * 0.05;
    p.at(a, b, 0, () => {
      p.cel('M-15 -1 L-15 -15 L-12 -14 L-11 -19 L-7 -16 L-5 -21 L0 -19 L0 7 Z', STONE, { sh: 'M-16 -4 L1 4 V8 L-16 0 Z', inside: () => { p.line('M-15 -11 L0 -4 M-15 -6 L0 1 M-11 -15 L0 -10 M-10 -9 V-4 M-5 -6.500 V-1.500 M-7.500 -13 V-8 M-3 -11 V-6 M-12 -4.500 V1 M-4 -1 V5', STONE[2], 0.7); tufts(p, [[-11, 0, 0.6], [-6, 3, 0.7]], MOSS); } });
      p.cel('M0 7 V-19 L4 -17 L5 -12 L9 -13 L10 -7 L14 -6 L14 0 Z', [STONE[0], STONE[1], STONE[1], STONE[2], STONE[3]], { inside: () => p.line('M0 -13 L14 -20 M0 -7 L14 -14 M0 -1 L14 -8 M5 -10 V-4 M9 -6 V0 M3 -3 V4', STONE[1], 0.7) });
      p.fill('M-15 -15 L-12 -14 L-11 -19 L-7 -16 L-5 -21 L0 -19 L4 -17 L5 -12 L9 -13 L4 -14 L0 -16 L-5 -18 L-7 -13 L-11 -16 L-12 -11 Z', 'rgba(26,12,30,.5)');
    }, s);
  }
  const chips = ['', '']; // tiles and splinters all over the place
  for (let i = 0; i < (wall ? 5 : 10 * size); i++) { const r = Math.sqrt(q()) * 0.5 * size, a = q() * 6.3, [x, y] = P(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r); chips[i % 2] += `M${n(x - 1.8)} ${n(y)} l1.600 -1.300 l${n(1.4 + q())} .7 l-1.200 1.500 Z `; }
  for (const [d, color] of [[chips[0], wall ? STONE[3] : '#b8503c'], [chips[1], SLATE[3]]]) { p.line(d, '#2a1c30', 1.1); p.fill(d, color); }
  const pieces = Array.from({ length: wall ? 6 : 4 + size * 5 }, () => { const r = Math.sqrt(q()) * 0.44 * size, a = q() * 6.3; return [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r + (wall ? 0 : size * 0.05)]; }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  pieces.forEach(([x, y], i) => {
    const [a, b] = P(x, y), s = (wall ? 0.7 : 0.72) + q() * 0.6;
    if (!wall && i % 3 === 1) { p.at(a, b, (q() - 0.5) * 1.6, () => { // a beam, burnt at one end
      const r = i % 2 ? WOOD : BARK;
      p.cel('M-13 -2 L10 -2.600 L14 -1 L12 .4 L14 1.600 L9 2.400 L-13 2 L-10.500 0 Z', r, { sh: 'M-14 .4 H15 V4 H-14 Z', inside: () => { p.fill('M5 -4 L8 -1 L6 1 L9 4 H16 V-4 Z', '#2a1a2a'); p.line('M-11 -.8 H1 M-7 .8 H4', r[1], 0.5); p.line('M-10 -1.700 H2', r[4], 0.5); p.fill('M10.500 -.8 h1.600 v1 h-1.600 Z', '#f07838'); } });
    }); return; }
    const r = i % 2 ? STONE : SLATE;
    p.at(a, b, (q() - 0.5) * 0.5, () => {
      if (i % 4 === 0) p.cel('M-6 1.500 V-3.500 L0 -6 L6 -3.500 V1.500 L0 4 Z', r, { sh: 'M0 -1 L6 -3.500 V2 L0 4.500 Z', hi: 'M-5 -3.400 L0 -5.500 L5 -3.500 L0 -1.500 Z', inside: () => p.line('M0 -1 V4 M-4 0 l1.500 1', r[1], 0.6) }); // a stone of the wall
      else p.cel('M-6 1.500 L-5 -4 L0 -6.500 L5 -4.500 L6.500 1 C3 3.500 -3 3.600 -6 1.500 Z', r, { sh: 'M0 -7 L2 -1 L0 4 H9 V-7 Z', hi: 'M-4.500 -3.500 L0 -6 L1 -4 L-2.500 -2 Z', inside() { p.line('M-3 2.500 L-2.500 0 L-4 -1.500', r[1], 0.6); pits(p, [[-1, 1, 0.6], [4, 0, 0.6]], r[1], r[4]); } });
    }, s);
  });
}

// ---------- the things to throw into a raid ----------
const LAMP = { iron: ['#22203c', '#4c4a70', '#7a7aa4', '#b4b8d8', '#ffffff'], glass: ['#8a4408', '#e08a1c', '#ffc23a', '#ffe88a', '#ffffff'], horn: ['#4a2418', '#8c5a34', '#cc9a5c', '#f2d294', '#fff6dc'], band: ['#5a200c', '#a8441a', '#e0701f', '#ffa040', '#ffe0a0'] };
// Both stand on (0, 0) and are about 60 high.
export function paintItem(ctx, item) {
  const p = pen(ctx);
  const { iron, glass, horn, band } = LAMP;
  if (item === 'lantern') {
    p.line('M-9 -52 C-9 -66 9 -66 9 -52', iron[0], 5); p.line('M-9 -52 C-9 -66 9 -66 9 -52', iron[3], 2.4); p.line('M-3 -62 C0 -63 3 -62.500 5 -61', iron[4], 1);
    p.cel('M-14 -40 H14 L17 -10 H-17 Z', glass, { w: 1.6, sh: 'M4 -42 H20 V-8 H-19 C-2 -12 5 -22 4 -42 Z', hi: 'M-10 -36 h4 l-1 14 h-5 Z', inside() { shine(p, 0, -23, 15, '255,255,236', 0.95); p.line('M-12 -17 L-12.500 -13 M12.500 -36 L13.500 -28', glass[4], 1); } });
    p.fill('M0 -37 C8 -27 9 -21 5.500 -14.500 C3 -11.500 -3 -11.500 -5.500 -14.500 C-9 -21 -3 -26 0 -37 Z', '#f08a24'); p.fill('M0 -32 C5.500 -25 6 -20 4 -15.500 C2 -13 -2 -13 -4 -15.500 C-6 -20 -2 -25 0 -32 Z', '#ffd65a'); p.fill('M0 -26 C3 -22 3 -18.500 2 -16 C1 -14.500 -1 -14.500 -2 -16 C-3 -18.500 -1 -22 0 -26 Z', '#ffffff');
    p.line('M-8 -40 L-9.500 -10 M8 -40 L9.500 -10', iron[0], 2.6); p.line('M-8.300 -40 L-9.800 -10 M7.700 -40 L9.200 -10', iron[2], 1.2); p.line('M-15 -25 H15', iron[1], 1.4);
    p.cel('M-19 -40 L-11 -53 H11 L19 -40 Z', iron, { w: 1.6, sh: 'M2 -55 H22 V-38 H-20 V-43 H6 Z', hi: 'M-9 -50.500 h8 l-1.500 2.500 h-8.500 Z', inside() { grooves(p, [[-5, -53, -7, -48, -9, -43, 0.8], [5, -53, 7, -48, 9, -43, 0.8]], iron[0], iron[4]); for (const x of [-14, 0, 14]) rivet(p, x, -42, 1, iron); } });
    p.cel('M-20 -11 H20 L17 -1 H-17 Z', iron, { w: 1.6, sh: 'M-22 -6 H22 V1 H-22 Z', inside() { p.line('M-18.500 -9.500 H16', iron[4], 0.9); for (const x of [-13, -4.500, 4.500, 13]) rivet(p, x, -6, 1.1, iron); } });
  } else {
    p.cel('M-25 -20 C-20 -4 4 0 16 -14 C23 -22 24 -34 22 -44 L36 -52 C42 -30 36 -8 18 2 C-2 12 -26 4 -31 -16 Z', horn, { w: 1.7, sh: 'M-32 -14 C-20 4 6 6 22 -8 C32 -18 36 -34 34 -50 L44 -54 V8 H-32 Z', hi: 'M-14 -7 C-4 -3 6 -6 13 -12 L11 -14 C4 -8.500 -4 -7 -13 -9 Z', inside() {
      grooves(p, [[-20, -8, -8, 4, 6, 0, 0.9], [-12, 1, 0, 6, 14, -1, 0.8], [26, -44, 30, -28, 24, -14, 0.9], [33, -44, 35, -30, 31, -16, 0.8], [22, -8, 27, -16, 28, -26, 0.7]], horn[1], horn[4]);
      p.line('M25 -40 l5 -2 l4 2.500 l3 -2 M26 -35.500 l5 -2 l4 2.500 l3 -1.500', horn[1], 1); // a pattern cut into it
      pits(p, [[-6, 3, 0.9], [2, 5, 0.7], [30, -20, 0.9]], horn[1], horn[4]);
    } });
    p.cel('M17 -43 C20 -52 33 -60 42 -57 C42 -50 29 -41 20 -40 Z', band, { w: 1.5, sh: 'M18 -40 C28 -44 38 -50 43 -58 V-38 Z', inside() { p.fill('M21 -44 C24 -50 33 -56 39 -55 C37 -50 28 -44 21 -44 Z', '#3a1620'); p.line('M20 -42 C28 -43 38 -50 41 -56', band[4], 0.8); } });
    for (const [d, dots] of [['M-33 -23 L-23 -25 L-21 -17 L-31 -13 Z', [[-29, -18], [-25, -20.500]]], ['M4 -8 L11 -14 L20 -3 L12 3 Z', [[9, -8.500], [14, -2.500]]]]) p.cel(d, band, { w: 1.4, sh: dots[0][0] < 0 ? 'M-32 -17 L-20 -20 V-12 H-32 Z' : 'M8 -3 L17 -8 L22 -2 L12 5 Z', inside: () => { for (const [x, y] of dots) rivet(p, x, y, 1.2, band); } });
    p.line('M-25 -14 C-22 22 10 24 15 0', band[0], 3.4); p.line('M-25 -14 C-22 22 10 24 15 0', band[1], 1.7); p.line('M-22 -2 l1 3 M-17 7 l2 2 M-9 13 l2.500 1 M0 14.500 h2.500 M8 11.500 l2 -1.500', band[4], 0.8); // a strap with stitches
  }
}
