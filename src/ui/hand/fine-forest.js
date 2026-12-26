// The brushes for the Lantern Road: one tree, one fern, one stone, one lantern. Where they stand is in forest.js.
// Big plain shapes first, the fine detail inside them. The light comes from the upper left.
import { around, G, n, random } from './scenery.js';
import { dot, groove, pits, rivet, shine, tufts } from './fine.js';

export const BARK = ['#2f2134', '#4f3540', '#745149', '#98704f', '#c79c70'];
export const MOSS = ['#1d4a38', '#2c6a48', '#4a9150', '#80b956', '#c2de7c'];
export const LEAVES = ['#17443c', '#22644a', '#3d8a50', '#74b653', '#c0df78'];
const STONE = ['#4c3a44', '#77646a', '#9a8784', '#bda998', '#dccdb4'];
const IRON = ['#262640', '#40445e', '#5f6680', '#878fa6', '#c2cad8'];
const GLASS = ['#6a3a24', '#b8702c', '#eaa040', '#f9cb68', '#fff0b8'];

const LEAF = 'M-1 0 C-.5 -.62 .35 -.6 1 0 C.35 .5 -.5 .52 -1 0 Z';

// A soft line through points.
export function through(points) {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) d += ` Q${n(points[i][0])} ${n(points[i][1])} ${n((points[i][0] + points[i + 1][0]) / 2)} ${n((points[i][1] + points[i + 1][1]) / 2)}`;
  const last = points[points.length - 1];
  return `${d} L${n(last[0])} ${n(last[1])}`;
}

// One bunch of leaves, laid like roof tiles: the upper ones lie on the lower ones. cols: from the shadow to the light.
export function bunch(p, mid, y, rx, ry, cols, seed, { leaf = 4.6, many = 1, bright = 0, veins = false, edge = true } = {}) {
  around(mid, rx * 1.4, (x) => {
    const q = random(seed);
    p.fill(dot(x, y, rx * 0.93, ry * 0.9), cols[0]);
    const all = Array.from({ length: Math.round(many * 2.6 * rx * ry / (leaf * leaf)) }, () => {
      const a = q() * 6.283;
      const d = Math.sqrt(q());
      return [Math.cos(a) * d, Math.sin(a) * d, q(), q()];
    }).sort((a, b) => b[1] - a[1]);
    for (const [dx, dy, r1, r2] of all) {
      const light = bright - dx * 0.42 - dy * 0.8 + (r1 - 0.5) * 0.55;
      const tone = Math.min(cols.length - 1, light < -0.42 ? 1 : light < 0.2 ? 2 : light < 0.66 ? 3 : 4);
      const s = leaf * (0.75 + r2 * 0.5);
      p.at(x + dx * rx, y + dy * ry, Math.atan2(dy + 0.75, dx * 1.3) + (r1 - 0.5) * 1.1, () => {
        if (edge && tone > 1) p.at(0.1, 0.16, 0, () => p.fill(LEAF, cols[tone - 2]), 1.1);
        p.fill(LEAF, cols[tone]);
        if (veins && tone > 2) p.line('M-.8 0 Q0 -.14 .8 0', cols[tone - 1], 0.09);
      }, s);
    }
  });
}

// A big old trunk. Its top is above the picture. knots: [across -1 to 1, y, size].
// more(at): painted last on the bark. at(across, y) is a place on it.
export function trunk(p, mid, w, { lean = 0, seed = 1, knots = [], moss = 1, ivy = false, shelf = false, hollow = null, bark = BARK, green = MOSS, more = null } = {}) {
  around(mid, w * 2 + 20, (x) => {
    const q = random(seed);
    const base = G + 5;
    const at = (f, y) => [x + lean * (1 - y / base) + Math.sin(y * 0.024 + seed) * w * 0.06 + f * w * (0.4 + 0.07 * y / base + 0.6 * Math.exp((y - base) / 17)), y];
    const side = (f, wild = 0) => Array.from({ length: 18 }, (_, i) => at(f + (q() - 0.5) * wild, -10 + i * (base + 10) / 17));
    const area = (f1, f2, wild) => `${through(side(f1, wild))} ${through(side(f2, wild).reverse()).replace('M', 'L')} Z`;
    if (shelf) for (const [f, y, s] of [[1, 172, 1], [1, 184, 0.7], [0.98, 195, 0.9]]) p.at(...at(f, y), 0.05, () => p.cel('M-6 1 C-6 -5 8 -6 11 0 C8 3.500 -2 4 -6 1 Z', ['#5a3a30', '#93603f', '#bb8456', '#dbab78', '#f3d9a8'], { w: 0.7, sh: 'M-7 1 C0 2 8 1 12 -1 V5 H-7 Z', inside: () => p.line('M-4 -1 C0 -4 6 -3.500 9 -.5', '#f3d9a8', 0.8) }), s);
    p.cel(area(-1, 1, 0.07), bark, { w: 0.8, sh: area(0.12, 1.3, 0.16), deep: area(0.62, 1.3, 0.12), hi: area(-1.2, -0.86, 0.08), inside() {
      const rows = Math.round(w / 3.6);
      for (let i = 0; i < rows; i++) { // the bark: long grooves that break off and begin again
        const f = -0.92 + 1.84 * (i + 0.5) / rows;
        for (let y = -16 + q() * 20; y < base;) {
          const long = 16 + q() * 44;
          const [f1, f2, f3] = [f + (q() - 0.5) * 0.1, f + (q() - 0.5) * 0.24, f + (q() - 0.5) * 0.1];
          groove(p, [...at(f1, y), ...at(f2, y + long / 2), ...at(f3, Math.min(base + 4, y + long)), 0.6 + q() * 0.9].map(n), f < 0.2 ? bark[1] : bark[0], f < 0.15 ? bark[4] : bark[f < 0.6 ? 3 : 2]);
          if (q() < 0.4) groove(p, [...at(f, y + long * 0.4), ...at(f + 0.1, y + long * 0.46), ...at(f + 1.7 / rows, y + long * 0.38), 0.5].map(n), bark[1]);
          y += long * (0.8 + q() * 0.4);
        }
      }
      for (const [f, y, s] of knots) p.at(...at(f, y), 0.12, () => { // where a branch once was
        p.fill('M-6 1 C-7 -7 5 -10 7 -2 C9 7 -4 11 -6 1 Z', bark[1]);
        p.fill('M-5 .5 C-5.500 -6 4 -8 5.500 -1.500 C7 5.500 -3 9 -5 .5 Z', bark[3]);
        p.line('M-3.500 .5 C-3.600 -4 3 -5.500 4 -1 C5 4 -2 6 -3.500 .5 Z M-9 -7 C-4 -12 6 -12 10 -5 M-9 6 C-5 11 5 12 10 6', bark[1], 0.7);
        p.fill('M-1.800 .3 C-2 -2.200 1.800 -2.800 2.200 -.4 C2.500 2.200 -1.200 3 -1.800 .3 Z', bark[0]);
        p.line('M-4.500 -3 C-3 -6.500 2 -7 4 -4.500', bark[4], 0.6);
      }, s);
      more?.(at);
      if (hollow) p.at(...at(...hollow), 0, () => { // a dry hole where somebody small could live
        p.fill('M-8 14 C-11 2 -8 -13 1 -14 C10 -12 10 4 7 14 C3 18 -4 18 -8 14 Z', bark[1]);
        p.line('M-8 14 C-11 2 -8 -13 1 -14', bark[4], 0.8);
        p.fill('M-5.500 13 C-8 2 -5 -10 1 -11 C7 -9 7 4 5 13 C2 15 -3 15 -5.500 13 Z', bark[0]);
      });
    } });
    const cover = (many, from, up) => tufts(p, Array.from({ length: many }, () => [...at(from + q() * 0.75, base - Math.pow(q(), 1.6) * up), 0.7 + q() * 0.5, (q() - 0.5) * 0.5]).sort((a, b) => a[1] - b[1]), green);
    if (moss) p.fill(`${through(Array.from({ length: 9 }, (_, i) => at(-1.02, base - 38 * moss + i * 38 * moss / 8)))} ${through(Array.from({ length: 9 }, (_, i) => at(-0.98 + i * 0.13 + (q() - 0.5) * 0.16, base - 38 * moss + i * 38 * moss / 8)).reverse()).replace('M', 'L')} Z`, green[1]);
    if (moss) { cover(Math.round(w * 1.1 * moss), -1, 34 * moss); cover(6, 0.25, 9); }
    if (ivy) { // it climbs around the trunk, and its leaves get smaller towards the end
      const way = Array.from({ length: 30 }, (_, i) => at(-0.75 + Math.sin(i * 0.27) * 0.85 + i * 0.012, base - 6 - i * 5.6));
      p.line(through(way), LEAVES[0], 1.5);
      way.forEach(([a, b], i) => { for (const turn of [-1, 1]) if (q() < 0.85) p.at(a + turn * (1.5 + q() * 2.5), b + q() * 3, turn > 0 ? 0.5 + q() * 0.7 : 2 + q() * 0.7, () => {
        p.at(0.1, 0.12, 0, () => p.fill('M-1 0 L-.5 -.8 L.1 -.55 L1 0 L.1 .55 L-.5 .8 Z', LEAVES[0]), 1.15);
        p.fill('M-1 0 L-.5 -.8 L.1 -.55 L1 0 L.1 .55 L-.5 .8 Z', LEAVES[2 + (q() < 0.5)]);
        p.line('M-.9 0 H.7', LEAVES[1], 0.12);
      }, 4.2 - i * 0.07); });
    }
  });
}

// Fronds with little leaves on both sides, all as one shape each. cols: back, middle, front
export function fern(p, x, y, size, cols, seed, vein) {
  const q = random(seed);
  const order = [0, 6, 1, 5, 2, 4, 3]; // the outer ones lie behind
  order.forEach((k, i) => {
    const a = (k - 3) * 0.46 + (q() - 0.5) * 0.2;
    const long = size * (0.85 + q() * 0.3) * (1 - Math.abs(k - 3) * 0.04);
    const end = [Math.sin(a) * long, -Math.cos(a) * long + Math.abs(a) * long * 0.22];
    const bend = [Math.sin(a) * long * 0.4, -long * 0.72];
    const on = (t) => [2 * t * (1 - t) * bend[0] + t * t * end[0], 2 * t * (1 - t) * bend[1] + t * t * end[1]];
    let d = '';
    for (let j = 2; j <= 15; j++) {
      const t = j / 15;
      const [ax, ay] = on(t);
      const [bx, by] = on(Math.min(1, t + 0.02));
      const [px, py] = on(t - 0.03);
      const far = Math.hypot(bx - px, by - py) || 1;
      const [ux, uy] = [(bx - px) / far, (by - py) / far];
      const l = size * 0.2 * Math.sin(Math.min(1, (1.08 - t) * 1.5) * 1.57);
      for (const s of [-1, 1]) {
        const [tx, ty] = [ax + (ux * 0.6 - uy * s) * l, ay + (uy * 0.6 + ux * s) * l + l * 0.12];
        d += `M${n(ax - ux * l * 0.13)} ${n(ay - uy * l * 0.13)} Q${n((ax + tx) / 2 - ux * l * 0.12)} ${n((ay + ty) / 2 - uy * l * 0.12)} ${n(tx)} ${n(ty)} Q${n((ax + tx) / 2 + ux * l * 0.2)} ${n((ay + ty) / 2 + uy * l * 0.2)} ${n(ax + ux * l * 0.13)} ${n(ay + uy * l * 0.13)} Z `;
      }
    }
    p.at(x, y, 0, () => { p.fill(d, cols[i < 2 ? 0 : i < 5 ? 1 : 2]); p.line(`M0 0 Q${n(bend[0])} ${n(bend[1])} ${n(end[0])} ${n(end[1])}`, vein ?? cols[0], Math.max(0.5, size * 0.025)); });
  });
}

export function mushroom(p, x, y, s, [line, deep, shade, base, light], turn = 0) {
  p.at(x, y, turn, () => {
    p.cel('M-2 0 C-1.400 -3 -1.600 -5 -1.500 -7 H1.600 C1.500 -4 1.800 -2 2.400 0 Z', ['#5c4640', '#a08a78', '#cbb79c', '#ead9ba', '#fff4dc'], { w: 0.6, sh: 'M.4 -8 H4 V1 H0 Z' });
    p.cel('M-6 -5.500 C-6 -11 -2.500 -13 .5 -13 C4 -13 6.500 -10 6.500 -5.500 C3 -4 -3 -4 -6 -5.500 Z', [line, deep, shade, base, light], { w: 0.7, sh: 'M2 -14 C4 -10 3 -7 -6 -5.500 V-3 H8 V-14 Z', inside() { p.line('M-4.500 -8.500 C-3.500 -11 -1.500 -12 0 -12', light, 0.8); for (const [a, b, r] of [[-1.500, -9, 1], [2.500, -10.500, 0.8], [3.800, -7, 0.9], [-3.800, -6.500, 0.6]]) p.fill(dot(a, b, r, r * 0.75), '#f6e8cc'); } });
  }, s);
}

const SHAPES = ['M-8 3 L-8 -2 L-4 -7 L2 -7.500 L7 -4 L8 2 L4 6 L-4 6 Z', 'M-9 2 L-6 -5 L0 -6 L7 -5.500 L9 0 L6 5 L-3 5.500 Z', 'M-6 4 L-7 -3 L-3 -8 L3 -7 L6.500 -1 L6 4 L1 6.500 Z'];
// A stone in the earth, with chips, a crack and some lichen.
export function stone(p, x, y, s, kind, turn = 0) {
  p.at(x, y, turn, () => p.cel(SHAPES[kind % 3], STONE, { w: 0.7, sh: 'M2 -9 L10 -7 V8 H-5 L1 3 Z M-9 3.500 H9 V8 H-9 Z', hi: 'M-6.500 -1.500 L-3 -6 L1.500 -6.300 L-1 -3.500 Z', inside() {
    if (kind % 2) groove(p, [-2, 5, 0, 1.500, -1, -3, 0.7], STONE[1], STONE[4]); else groove(p, [3, -6, 2, -2, 5, 1, 0.7], STONE[1], STONE[4]);
    pits(p, kind % 3 ? [[3, 2, 0.8], [-4, 1, 0.7]] : [[-3, 3, 0.8], [0, -1, 0.6]], STONE[1], STONE[4]);
    if (kind % 4 === 1) { p.fill(dot(-5, 0, 1.200), MOSS[3]); p.fill(dot(-3.600, 1, 0.800), MOSS[2]); }
  } }), s);
}

// A lantern of the keepers, on its post: a round beam with iron bands. The flame is drawn by forest.js, because it moves.
export const FLAME = [23.6, -69]; // from the foot of the post
export function lantern(p, x, seed, flip) {
  p.at(x, G + 2, 0, () => {
    shine(p, FLAME[0], FLAME[1], 30, '255,226,140', 0.34);
    p.cel('M-3.400 2 C-2.600 -30 -3 -60 -2.600 -92 L0 -95 L2.700 -92 C2.500 -60 3 -30 3.600 2 Z', BARK, { w: 0.8, sh: 'M.6 -96 H5 V4 H.6 Z', deep: 'M2 -96 H5 V4 H2 Z', inside() {
      const q = random(seed);
      for (let y = -88; y < 0; y += 9 + q() * 8) groove(p, [-1.800 + q() * 3, y, -1.500 + q() * 3, y + 6, -1.800 + q() * 3, y + 12, 0.5].map(n), BARK[1], BARK[4]);
    } });
    p.cel('M-2 -87 C5 -99 21 -98 25.500 -88 L23.200 -86.500 C19 -93.500 8 -93.500 .5 -82 Z', BARK, { w: 0.8, sh: 'M3 -87 C11 -94.500 20 -92 24 -85 L28 -88 V-82 H1 Z', inside: () => p.line('M1 -88 C8 -96 18 -95.500 23 -90', BARK[4], 0.6) });
    p.cel('M2 -68 C8 -70 12 -76 13 -90 L15 -90.500 C15 -74 9 -66 2 -64.500 Z', BARK, { w: 0.7, inside: () => p.line('M3 -67.500 C9 -70 13 -77 13.500 -88', BARK[4], 0.5) });
    for (const y of [-84, -62, -16]) { // iron bands
      p.cel(`M-3.900 ${y} H4 V${y + 4.4} H-3.900 Z`, IRON, { w: 0.6, sh: `M.8 ${y - 1} H5 V${y + 6} H.8 Z`, inside: () => p.line(`M-3.500 ${y + 0.7} H3`, IRON[4], 0.45) });
      rivet(p, -1.200, y + 2.3, 0.8, IRON);
    }
    p.line('M23.600 -88 V-83', IRON[0], 1.700); p.line('M23.300 -88 V-83', IRON[3], 0.6);
    p.cel('M15.500 -78 H31.700 L30 -60.500 H17.200 Z', GLASS, { w: 0.9, sh: 'M25 -79 H33 V-59 H24 Z', hi: 'M17 -77 H20 L19.700 -62 H18.300 Z', inside() { shine(p, FLAME[0], FLAME[1] + 1, 8.500, '255,248,205', 0.9); p.line('M20 -78 L20.800 -60 M27.200 -78 L26.400 -60', IRON[1], 0.9); p.line('M15 -71.500 H32', IRON[1], 0.7); } });
    p.cel('M13.200 -77.500 C15 -82 20 -82.500 21.500 -85 H25.700 C27.500 -82.500 32.500 -82 34 -77.500 Z', IRON, { w: 0.8, sh: 'M24 -86 C26 -81 30 -80 35 -76 H22 Z', inside: () => p.line('M15.500 -79.200 C18 -81.500 21 -82 22.500 -84', IRON[4], 0.6) });
    p.cel('M16 -61.500 H31.300 L30 -57.500 H17.300 Z M22 -57.500 H25.200 L23.600 -54.500 Z', IRON, { w: 0.8, sh: 'M25 -62 H33 V-54 H24 Z' });
    for (const [a, b] of [[16.500, -78.600], [30.500, -78.600]]) rivet(p, a, b, 0.7, IRON);
    // stones around its foot
    stone(p, -5, -1.500, 0.62, seed + 1, 0.1); stone(p, 6, -1, 0.56, seed + 2, -0.2); stone(p, 0.5, 0.5, 0.6, seed, 0);
    tufts(p, [[-2.500, -7, 0.55, 0.2], [0.5, -6, 0.6]], MOSS);
    if (flip) { p.line('M-2 -58 C-7 -55 -7 -50 -5 -46', LEAVES[1], 0.8); for (const [a, b, t] of [[-5.500, -55, 2.600], [-7, -51, 2], [-5, -46, 1.500], [2.500, -52, 0.7], [-1, -48, 1.200]]) p.at(a, b, t, () => p.fill(LEAF, LEAVES[3]), 2.600); }
  });
}

// A hut of the lantern keepers, far away between the trees.
export function hut(p, x, y, s, lit) {
  const WALL = ['#6b5c62', '#9b8680', '#bba694', '#d5c3a8', '#eee2c6'];
  const ROOF = ['#6e4650', '#945a5c', '#b0706a', '#c98d7c', '#e6b698'];
  p.at(x, y, 0, () => {
    p.cel('M9 -30 V-49 H16 V-28 Z', STONE, { w: 0.7, sh: 'M13 -50 H18 V-26 H13 Z', inside: () => p.line('M9 -44 H16 M9 -39 H16 M12 -44 V-39 M14 -49 V-44', STONE[1], 0.6) });
    p.cel('M-19 0 L-20 -24 L-1 -42 L20 -24 L19 0 Z', WALL, { w: 0.7, sh: 'M6 -44 H22 V2 H6 Z M-22 -24 L-1 -42 L22 -22 V-18 L-1 -36 L-22 -18 Z', inside() {
      p.line('M-13 0 V-26 M-7 0 V-32 M-1 0 V-36 M5 0 V-32 M12 0 V-26', WALL[2], 0.6);
      p.line('M-20 -20 H20 M-18.500 0 V-22 M18.500 0 V-22 M-1 -42 V-20', BARK[2], 1.600);
      p.line('M-20 -1 H20', STONE[2], 3);
    } });
    p.cel('M-27 -20 L-2.500 -46 L1 -46.500 L27 -20 L23 -18.500 L-.5 -40 L-23 -17.500 Z', ROOF, { w: 0.7, sh: 'M-1 -48 L30 -18 H20 L-1 -40 Z', inside() { for (let i = 0; i < 7; i++) { p.line(`M${-24 + i * 3.500} ${-18 - i * 3.500} l-2.600 -3.300 M${24 - i * 3.500} ${-18 - i * 3.500} l2.600 -3.300`, ROOF[1], 0.7); } p.line('M-26 -20.500 L-2 -45.500', ROOF[4], 0.7); } });
    p.cel('M5.500 0 V-13 C6 -17 13 -17 13.500 -13 V0 Z', BARK, { w: 0.6, inside: () => p.line('M8 0 V-16 M11 0 V-16 M5 -10 H8 M5 -4 H8', BARK[1], 0.6) });
    p.cel('M-14 -8 V-15 H-5.500 V-8 Z', lit ? GLASS : ['#5b5560', '#77727c', '#8f8e96', '#a9b0b2', '#dfe8e0'], { w: 0.8, inside: () => p.line('M-9.800 -16 V-7 M-15 -11.500 H-5', BARK[2], 0.8) });
    p.line('M-15 -7.300 H-4.500', BARK[2], 1.200);
    for (const [a, b] of [[-19, 1], [-15, 2], [18, 1]]) p.fill(dot(a, b, 4, 3), '#6faa80');
  }, s);
}
