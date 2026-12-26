// The brushes for the Ember Wood, above the ground: kilns, huts, baskets of fire, burnt trees and glowing cracks. Where they stand is in ember.js.
// The light comes from the upper left, from a low sun behind the smoke.
import { around, G, n, random } from './scenery.js';
import { dot, groove, grooves, pits, rivet, shine } from './fine.js';
import { trunk } from './fine-forest.js';

export const GLOW = ['#7c2a2a', '#c2502e', '#e88a48', '#f6bd74', '#ffe6b4'];
export const CHAR = ['#20152a', '#34243c', '#513848', '#6f4f58', '#a0757a'];
const SOD = ['#46304a', '#644458', '#835a64', '#a57774', '#cda08c'];
const TIMBER = ['#2c1e32', '#473348', '#644a58', '#846670', '#b0908c'];
const IRON = ['#1b1728', '#302c3e', '#4a4658', '#6c687a', '#a29ca8'];

// A crack with fire in it. points: where it bends. It is widest in the middle, and what is around it is a little lit.
export function crack(p, points, w = 1.2, { soft = 1, fork = true, seed = 1 } = {}) {
  const q = random(seed);
  const way = [];
  points.forEach(([x, y], i) => { // small bends between the big ones
    way.push([x, y]);
    const next = points[i + 1];
    if (next) for (const t of [0.35, 0.7]) way.push([x + (next[0] - x) * t + (q() - 0.5) * w * 2.6, y + (next[1] - y) * t + (q() - 0.5) * w * 1.6]);
  });
  const line = (k) => {
    const sides = [1, -1].map((s) => way.map(([x, y], i) => { const at = Math.sin((i + 0.25) / (way.length - 0.5) * 3.14); return `${n(x + s * k * at * 0.9)} ${n(y + s * k * at * 0.35)}`; }));
    return `M${sides[0].join(' L')} L${sides[1].reverse().join(' L')} Z`;
  };
  const plain = `M${way.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L')}`;
  p.line(plain, `rgba(232,110,56,${0.16 * soft})`, w * 7); p.line(plain, `rgba(232,110,56,${0.2 * soft})`, w * 3.6);
  p.fill(line(w * 1.5), CHAR[0]); p.fill(line(w), GLOW[1]); p.fill(line(w * 0.6), GLOW[2]); p.fill(line(w * 0.26), GLOW[3]);
  if (fork) for (let i = 2; i < way.length - 2; i += 3) { const [x, y] = way[i]; const s = q() < 0.5 ? -1 : 1; groove(p, [x, y, x + s * w * 2.4, y + w * 2, x + s * w * 4.4, y + w * (3 + q() * 3), w * 0.4].map(n), GLOW[1]); }
}

// A big burnt tree with some of its branches. It still glows inside.
export function burnt(p, mid, w, lean, seed, places) {
  for (const [y, side, long, up] of [[66, 1, 60, 42], [40, -1, 64, 34], [106, -1, 36, 28], [92, 1, 32, 32]]) around(mid, 120, (x) => {
    const q = random(seed + y);
    const from = x + lean * (1 - y / (G + 5));
    const [h, k] = [side * long * (0.8 + q() * 0.4), w * 0.17];
    p.cel(`M${n(from)} ${n(y - k)} C${n(from + h * 0.4)} ${n(y - k)} ${n(from + h * 0.7)} ${n(y - up * 0.5)} ${n(from + h)} ${n(y - up)} C${n(from + h * 0.8)} ${n(y - up * 0.3)} ${n(from + h * 0.5)} ${n(y + k)} ${n(from)} ${n(y + k * 2.4)} Z`, CHAR, { w: 0.7, sh: `M${n(from)} ${y} C${n(from + h * 0.4)} ${y + 2} ${n(from + h * 0.7)} ${n(y - up * 0.3)} ${n(from + h)} ${n(y - up)} V${y + 30} H${n(from)} Z`, inside() {
      for (let i = 0; i < 4; i++) groove(p, [from + h * i * 0.13, y - k * 0.4 + i, from + h * (0.25 + i * 0.12), y - i * 2, from + h * (0.42 + i * 0.13), y - up * (0.06 + i * 0.13), 0.7].map(n), CHAR[1], CHAR[4]);
    } });
    for (const [a, tall, lean2] of [[0.55, 1.35, 0.06], [0.76, 1.55, 0.16], [0.36, 0.7, -0.04]]) { // twigs, broken off
      const [bx, by] = [from + h * a, y - up * a * a * 0.8];
      p.cel(`M${n(bx - k * 0.4)} ${n(by)} Q${n(bx + h * lean2)} ${n(by - up * 0.5)} ${n(bx + h * lean2 * 1.6)} ${n(y - up * tall)} L${n(bx + h * lean2 * 1.6 + 1.300)} ${n(y - up * tall + 2)} Q${n(bx + h * lean2 + k * 0.6)} ${n(by - up * 0.4)} ${n(bx + k * 0.6)} ${n(by + 1)} Z`, CHAR, { w: 0.6 });
    }
  });
  trunk(p, mid, w, { lean, seed, bark: CHAR, moss: 0, knots: places.knots, more(at) {
    const q = random(seed * 3);
    for (let i = 0; i < 46; i++) { // burnt wood breaks into little blocks
      const [f, y] = [q() * 1.7 - 0.9, q() * 240];
      const [a, b] = at(f, y);
      p.line(`M${n(a)} ${n(b)} q${n(2 + q() * 2)} ${n(q() * 2 - 1)} ${n(4 + q() * 3)} ${n(q() * 1.6 - 0.8)}`, f < 0.2 ? CHAR[1] : CHAR[0], 0.7);
      if (f < 0.1) p.line(`M${n(a + 0.5)} ${n(b + 1)} q2 .4 3.500 .2`, CHAR[4], 0.4);
    }
    for (let i = 0; i < 15; i++) p.fill(dot(...at(q() * 1.3 - 0.95, 206 + q() * 40).map(n), n(1 + q() * 2.200), n(0.6 + q())), 'rgba(178,160,166,.5)'); // ash
    places.cracks.forEach((list, i) => crack(p, list.map(([f, y]) => at(f, y)), w * (i ? 0.05 : 0.062), { seed: seed + i }));
  } });
}

// A mound of sods in which wood slowly turns into charcoal.
export function kiln(p, s, door, seed) {
  p.at(0, 0, 0, () => {
    p.cel('M-34 6 C-34 -22 -18 -44 0 -45 C18 -44 34 -22 34 6 Z', SOD, { w: 0.8, sh: 'M6 -47 C14 -30 14 -10 10 8 H38 V-47 Z', deep: 'M20 -47 C27 -28 27 -10 24 8 H38 V-47 Z', inside() {
      const q = random(seed);
      for (let r = 0; r < 9; r++) { // the sods lie in rings
        const y = 3 - r * 5.2;
        const half = 34 * Math.sqrt(Math.max(0, 1 - ((6 - y) / 52) ** 2));
        const many = Math.max(3, Math.round(half / 5));
        for (let i = 0; i < many; i++) {
          const a = -half + (i + (r % 2) * 0.5) * half * 2 / many;
          const w = half * 2 / many;
          p.fill(`M${n(a + 0.6)} ${n(y)} q${n(w * 0.45)} 2 ${n(w - 1.200)} 0 v-3.600 q${n(-w * 0.45)} 1.800 ${n(-w + 1.200)} 0 Z`, a > 12 ? SOD[1] : a > 1 ? SOD[2] : q() < 0.3 ? SOD[2] : '#ae807a');
          p.line(`M${n(a + 0.6)} ${n(y - 3.4)} v3.400 q${n(w * 0.45)} 2 ${n(w - 1.200)} 0`, a > 10 ? SOD[0] : SOD[1], 0.55);
          if (a < 0 && q() < 0.6) p.line(`M${n(a + 1.500)} ${n(y - 2.700)} h${n(w * 0.4)}`, SOD[4], 0.5);
        }
      }
      for (let i = 0; i < 8; i++) { const [a, b] = [q() * 50 - 27, q() * 34 - 32]; p.line(`M${n(a)} ${n(b)} l-1 -2.600 M${n(a + 1)} ${n(b)} l.4 -3 M${n(a + 2)} ${n(b)} l1.400 -2.200`, '#a05a58', 0.6); } // dry grass
    } });
    p.cel('M-6 -42 L-5 -55 H6 L7 -42 Z', SOD, { w: 0.7, sh: 'M1 -57 H9 V-40 H1 Z', inside: () => p.line('M-6 -47 H7 M-6 -51.500 H7 M-1 -51 V-47 M3 -47 V-42', SOD[1], 0.6) });
    p.cel('M-7 -56.500 H8 V-53.500 H-7 Z', SOD, { w: 0.6 });
    if (door) {
      shine(p, -3, -3, 22, '240,140,80', 0.4);
      for (let i = 0; i < 9; i++) { const a = 3.14 + i * 0.3927; p.at(-3 + Math.cos(a) * 11.500, -6 + Math.sin(a) * 12, a, () => p.cel('M-2.400 -2.300 H2.400 V2.300 H-2.400 Z', TIMBER, { w: 0.5, hi: 'M-2 -2 H-1 V2 H-2 Z' })); } // stones around the door
      p.fill('M-12 6 V-6 C-12 -17 6 -17 6 -6 V6 Z', GLOW[0]); p.fill('M-10 6 V-5 C-10 -13 4 -13 4 -5 V6 Z', GLOW[1]); p.fill('M-8 6 V-3 C-8 -9 2 -9 2 -3 V6 Z', GLOW[2]);
      p.line('M-12 2 L-6 -1 L0 2 L6 -.5 M-10 5 L-3 1 L5 5', CHAR[1], 2.200); // logs in the fire
    } else {
      p.cel('M-13 6 V-6 C-13 -15 5 -15 5 -6 V6 Z', TIMBER, { w: 0.7, inside: () => p.line('M-8 6 V-14 M-3 6 V-14 M1 6 V-14 M-13 -6 H5 M-13 1 H5', TIMBER[1], 0.8) });
      crack(p, [[12, -4], [15, -11], [13, -17], [17, -24]], 0.7, { fork: false, seed });
    }
  }, s);
}

export function hut(p, seed) {
  const q = random(seed);
  p.cel('M-26 6 V-20 H26 V6 Z', TIMBER, { w: 0.8, sh: 'M6 -22 H28 V8 H4 Z M-26 -20 H26 V-14 L-26 -16 Z', inside() {
    for (let y = -17; y < 6; y += 4.400) { p.line(`M-26 ${y} H26`, TIMBER[1], 0.7); p.line(`M-26 ${y + 1} H4`, TIMBER[4], 0.4); for (let i = 0; i < 4; i++) groove(p, [-24 + q() * 44, y + 2, -18 + q() * 40, y + 2.500, -10 + q() * 34, y + 2, 0.4].map(n), TIMBER[1]); } // beams, one on the other
    p.fill('M-18.500 -14 h13 v12 h-13 Z', TIMBER[0]); p.fill('M-17 -12.500 h10 v9 h-10 Z', '#dc9a62'); p.fill('M-17 -12.500 h10 v3.500 h-10 Z', '#e9b67a'); p.line('M-12 -13 v10 M-17 -8 h10', TIMBER[0], 1); p.line('M-19 -1.700 h14', TIMBER[4], 1);
    p.fill('M4 7 V-11 H15 V7 Z', TIMBER[0]); p.line('M7 7 V-9.500 M10 7 V-9.500 M12.700 7 V-9.500 M5.500 -6 H14', TIMBER[2], 1.100);
  } });
  p.cel('M-35 -15 L-4 -46 H2 L35 -15 L31 -12.500 H-31 Z', CHAR, { w: 0.8, inside() {
    for (let r = 0; r < 7; r++) for (let i = -9; i < 9; i++) { // shingles, some of them gone
      const [x, y] = [i * 4.400 + (r % 2) * 2.200, -44 + r * 4.800];
      p.fill(`M${n(x + 0.3)} ${n(y)} h3.800 v${n(5 + q())} l-1.900 .8 l-1.900 -.8 Z`, q() < 0.1 ? CHAR[1] : x > 6 ? CHAR[2] : q() < 0.24 ? '#7e5c62' : CHAR[3]);
      p.line(`M${n(x + 0.2)} ${n(y)} v5.500 l2 .8 l2 -.8`, CHAR[1], 0.5);
    }
  } });
  p.line('M-4 -46.500 H2', CHAR[4], 1.200);
  for (const [a, b] of [[23, 3], [28, 3], [33, 3], [25.500, -1.300], [30.500, -1.300], [28, -5.500]]) { p.fill(dot(a, b, 2.700), TIMBER[0]); p.fill(dot(a, b, 2.200), TIMBER[3]); p.line(dot(a, b, 1.100), TIMBER[2], 0.5); } // wood for the kiln
}

// An iron basket on three legs. The flames are drawn by ember.js, because they move.
export const FIRE = -57;
export function basket(p, x) {
  p.at(x, G, 0, () => {
    shine(p, 0, -62, 30, '255,170,100', 0.3);
    for (const d of ['M-10 5 L-2 -38', 'M10 5 L2 -38', 'M1 3 L0 -38']) { p.line(d, IRON[0], 3.800); p.line(d, IRON[2], 2.300); }
    p.line('M-10.500 5 L-2.500 -38', IRON[4], 0.6); p.line('M-6.500 -13 H6.500', IRON[0], 3); p.line('M-6 -13.300 H6', IRON[3], 1.400);
    p.cel('M-15 -56 H15 L9 -37 H-9 Z', IRON, { w: 0.9, sh: 'M2 -58 H18 V-35 H2 Z', deep: 'M9 -58 H18 V-35 H7 Z', inside() {
      for (const d of ['M-10.500 -52 h4 l1.300 10.500 h-3 Z', 'M-4 -52 h3.500 l.4 10.500 h-3 Z', 'M2.300 -52 h3.500 l-1 10.500 h-3 Z', 'M8.200 -52 h3 l-3 10.500 h-1.800 Z']) { p.fill(d, GLOW[0]); p.ctx.save(); p.ctx.clip(new Path2D(d)); p.fill('M-15 -49 q4 2 8 0 t8 0 t8 0 t8 0 V-40 H-15 Z', GLOW[1]); p.fill('M-15 -45.500 q4 1.500 8 0 t8 0 t8 0 t8 0 V-40 H-15 Z', GLOW[2]); p.ctx.restore(); }
      p.line('M-14 -55 L-8.500 -38', IRON[4], 0.6);
    } });
    p.cel('M-17 -59 H17 V-55 H-17 Z', IRON, { w: 0.8, sh: 'M3 -60 H18 V-54 H3 Z', inside: () => p.line('M-16 -58.200 H8', IRON[4], 0.6) });
    p.cel('M-10 -39 H10 L8 -35.500 H-8 Z', IRON, { w: 0.7, sh: 'M2 -40 H12 V-34 H2 Z' });
    for (const a of [-13, 0, 13]) rivet(p, a, -57, 0.8, IRON);
    for (const [a, r] of [[-9, 3], [-3, 3.800], [4, 3.400], [10, 2.800]]) { p.fill(dot(a, -59.500, r, r * 0.7), CHAR[0]); p.fill(dot(a - 0.5, -60, r * 0.7, r * 0.45), GLOW[1]); } // coals
  });
}

// Pieces of charcoal and burnt stone, with edges that catch the light.
const COALS = ['M-8 4 L-9 -1 L-4 -7 L3 -6.500 L8 -2 L7 5 Z', 'M-9 4 L-6 -5 L1 -7 L7 -5 L9 2 L6 5 Z', 'M-6 5 L-8 -2 L-3 -8 L4 -7 L7 0 L6 5 Z'];
export function coal(p, x, y, s, kind, turn = 0, hot = false) {
  p.at(x, y, turn, () => p.cel(COALS[kind % 3], ['#1c1428', '#30243c', '#483a50', '#64536a', '#9c848c'], { w: 0.7, sh: 'M1 -9 L10 -7 V8 H-6 L2 1 Z', deep: 'M-10 3 H10 V9 H-10 Z', hi: 'M-7 -1.500 L-3.500 -6 L1 -6 L-2 -3 Z', inside() {
    grooves(p, [[-4, 5, -2, 1, -3, -3, 0.6], [2, -6, 3, -1, 6, 1, 0.6]], '#30243c', '#9c848c');
    pits(p, [[4, 2, 0.7], [-5, 2, 0.6]], '#30243c');
    if (hot) crack(p, [[-4, 4], [-1, 1], [0, -3], [4, -5]], 0.6, { fork: false, seed: kind + 2 });
  } }), s);
}
