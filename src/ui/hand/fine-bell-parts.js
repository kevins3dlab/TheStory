// What the Drowned Bell is made of, and what grew on it: see fine-bell.js.
import { oval } from './beast-kit.js';
import { dot, groove, grooves, pits, shine } from './fine.js';

export const BRONZE = ['#2a1826', '#6a4432', '#a4783a', '#d8ac4c', '#fdeaa2'];
export const GREEN = ['#1c4a48', '#2c766c', '#48a48c', '#7ed0a8', '#c8f4cc'];
export const DEEP = ['#08182e', '#0f3450', '#1a5e7a', '#2f98aa', '#9cf4e8'];
export const ICY = ['#0f3450', '#4aa8c0', '#a4ecf0', '#e4fffc', '#ffffff'];
export const COLD = '#6ff6ea';
const PLATE = ['#1f263e', '#3e4a70', '#66769c', '#9aacc8', '#e4f2f8'];
const SHELL = ['#4a2c44', '#9c706e', '#d2aa98', '#fbe8d0', '#ffffff'];
const KELP = ['#123630', '#1f6448', '#349058', '#6cc060', '#c4ec84'];
const HEMP = ['#38221c', '#6a4630', '#a47a48', '#d4ae6e', '#f8e6b4'];
const IRON = ['#1f2340', '#3e4668', '#65719a', '#98a6c8', '#e0eaf8'];
const CORAL = ['#5a1a24', '#a83a34', '#dc6440', '#ff9a62', '#ffd8a4'];

// Green rust: a dark edge, the green, and dry flakes on it.
export function patina(p, d, flakes) {
  p.fill(d, GREEN[1]);
  p.at(-0.5, -0.8, 0, () => p.fill(d, GREEN[2]));
  for (const [x, y, r] of flakes) { p.fill(`M${x - r * 1.700} ${y} L${x - r * 0.4} ${y - r * 1.300} L${x + r * 1.400} ${y - r * 0.5} L${x + r} ${y + r} L${x - r * 0.6} ${y + r * 1.200} Z`, GREEN[3]); p.fill(dot(x - r * 0.5, y - r * 0.4, r * 0.4), GREEN[4]); }
}

export function hand(p, x, y, s, turn) { // of water, its fingers end in claws of ice. It points to the left
  p.at(x, y, turn, () => {
    for (const [a, long, by] of [[0.5, 14, 0], [0.08, 17, 0], [-0.36, 15, 0], [-1.25, 9, 2]]) p.at(by, 0, a, () => {
      p.cel(`M-2 -3.600 C${-long * 0.6} -5.600 ${-long} -3 ${-4 - long} 3.600 C${-long} 1.600 ${-long * 0.6} 2.600 -2 3.600 Z`, DEEP, { w: 0.9, sh: `M0 1 L${-6 - long} 1 V6 H0 Z`, inside() {
        p.fill(`M${-long * 0.66} -8 L${-long * 0.74} -1 L${-long * 0.6} 6 H${-8 - long} V-8 Z`, ICY[1]); p.fill(`M${-long * 0.72} -8 L${-long * 0.8} -1 L${-long * 0.66} 6 H${-8 - long} V-8 Z`, ICY[3]); p.fill(`M${-long * 0.7} .8 L${-6 - long} 2 V7 H${-long * 0.6} Z`, ICY[2]);
        p.line(`M${-long * 0.36} -3.700 Q${-long * 0.44} -1 ${-long * 0.36} 2`, DEEP[1], 0.7); p.line(`M${-long * 0.8} -2.600 L${-long * 1.050} -.8`, '#ffffff', 0.7);
      } });
    });
    p.cel('M8 -5.500 C3 -8.500 -4 -8 -7 -4 C-9 0 -7 5 -3 6 C2 7.500 7 7 9 4.500 C11.500 1 11 -3.500 8 -5.500 Z', DEEP, { sh: 'M-8 2 C-2 4 5 2 12 -3 V8 H-8 Z', hi: oval(-2, -4.300, 2.900, 1.300), inside() {
      p.line('M-5.500 1.500 C-2 3 3 2 7 -1.500 M-3 4.500 C0 5 3 4.500 5.500 3', DEEP[4], 0.7); p.line('M-6.500 -1.500 C-5 -.5 -5 1 -6 2.500', DEEP[1], 0.8);
      p.line(dot(3.500, -2.800, 1.200), ICY[2], 0.5); p.fill(dot(3.100, -3.200, 0.45), '#ffffff');
    } });
  }, s);
}

const curve = ([x0, y0, x1, y1, x2, y2, x3, y3], t) => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]; };
// A wet rope along a curve. torn: its end has come apart.
export function rope(p, c, w, torn = false) {
  const d = `M${c[0]} ${c[1]} C${c.slice(2).join(' ')}`, long = Math.hypot(c[6] - c[0], c[7] - c[1]);
  if (torn) { const [x, y] = [c[6], c[7]]; for (const [a, b] of [[-2.600, 5], [-0.8, 6.500], [1, 5.500], [2.800, 4.500]]) { p.line(`M${x} ${y - 1} Q${x + a * 0.3} ${y + b * 0.5} ${x + a} ${y + b}`, HEMP[0], 1.700); p.line(`M${x} ${y - 1} Q${x + a * 0.3} ${y + b * 0.5} ${x + a} ${y + b - 0.3}`, HEMP[3], 0.8); } }
  p.line(d, HEMP[0], w + 1.700); p.line(d, HEMP[2], w); p.at(-0.3, -0.5, 0, () => p.line(d, HEMP[3], w * 0.55));
  let twist = '', lit = '';
  for (let i = 0.5, n = Math.round(long / 2.300); i < n; i++) {
    const [x, y] = curve(c, i / n), [a, b] = curve(c, Math.min(1, i / n + 0.03)), t = Math.atan2(b - y, a - x) + 0.95, [i1, j1] = [Math.cos(t) * w * 0.62, Math.sin(t) * w * 0.62];
    twist += `M${(x - i1).toFixed(2)} ${(y - j1).toFixed(2)} L${(x + i1).toFixed(2)} ${(y + j1).toFixed(2)} `; lit += `M${(x - i1 * 0.6 + 0.8).toFixed(2)} ${(y - j1 * 0.6).toFixed(2)} l${(i1 * 0.6).toFixed(2)} ${(j1 * 0.6).toFixed(2)} `;
  }
  p.line(twist, HEMP[1], 0.8); p.line(lit, HEMP[4], 0.5);
}
export function chain(p) {
  const ring = 'M-3 0 a3 4.200 0 1 0 6 0 a3 4.200 0 1 0 -6 0 Z';
  for (const [x, y, a] of [[8, -80, 0.5], [13, -76, 1.2]]) p.at(x, y, a, () => { p.line(ring, IRON[0], 3.300); p.line(ring, IRON[2], 1.800); p.line('M-3.200 .5 C-3.400 -3 -1.500 -4.500 .5 -4.400', IRON[4], 0.7); p.line('M2.900 1 C2.700 2.500 2 3.500 1 4', '#a4603c', 0.9); });
}
export function kelp(p, d, ribs, way) {
  p.cel(d, KELP, { w: 0.9, sh: way > 0 ? 'M16 -72 C22 -62 18 -52 26 -38 H30 V-72 Z' : 'M-14 -66 C-17 -60 -18 -52 -23 -40 H-12 V-66 Z', inside() {
    for (const [x1, y1, cx, cy, x2, y2] of ribs) { groove(p, [x1, y1, cx, cy, x2, y2, 0.7], KELP[1], KELP[4]); let v = ''; for (const t of [0.2, 0.4, 0.6, 0.8]) { const x = x1 + (x2 - x1) * t + (cx - (x1 + x2) / 2) * 2 * t * (1 - t), y = y1 + (y2 - y1) * t + (cy - (y1 + y2) / 2) * 2 * t * (1 - t); v += `M${x} ${y} l2.200 2.200 M${x} ${y} l-2 2.300 `; } p.line(v, KELP[1], 0.5); }
  } });
}
export const barnacle = (p, x, y, s, a) => p.at(x, y, a, () => {
  p.line('M-1 -4 C-2 -6 -3.500 -6 -4 -7.500 M0 -4 C0 -6 .5 -7 0 -8.500 M1 -4 C2 -6 3 -6 3.800 -7.200', SHELL[0], 1.300); p.line('M-1 -4 C-2 -6 -3.500 -6 -4 -7.500 M0 -4 C0 -6 .5 -7 0 -8.500 M1 -4 C2 -6 3 -6 3.800 -7.200', '#ffb0a0', 0.6); // it feels around
  p.cel('M-5 2.800 C-4.500 -.5 -3.500 -2.500 -2.600 -3.800 H2.600 C3.500 -2.500 4.500 -.5 5 2.800 Z', SHELL, { w: 0.85, sh: 'M.8 -4.500 H6 V4 H1.800 Z', inside: () => grooves(p, [[-1.700, -3.500, -2.700, 0, -3, 3, 0.6], [0, -3.500, -0.3, 0, -0.2, 3, 0.6], [1.700, -3.500, 2.500, 0, 2.900, 3, 0.6]], SHELL[1], SHELL[4]) });
  p.fill(oval(0, -3.700, 2.700, 1.200), SHELL[0]); p.fill(oval(0, -3.800, 2.200, 0.9), SHELL[3]); p.fill(oval(0.1, -3.600, 1.600, 0.6), DEEP[0]);
}, s);
export const mussel = (p, x, y, s, a) => p.at(x, y, a, () => p.cel('M0 3 C-3 0 -3 -4 0 -5.500 C3 -4 3 0 0 3 Z', ['#12142e', '#262c58', '#3a4680', '#6276b4', '#c0d4f4'], { w: 0.8, sh: 'M.4 4 V-6 H4 V4 Z', inside: () => p.line('M-1.800 -1 Q0 -3 1.800 -1 M-1.300 1 Q0 -.6 1.300 1 M-1.400 -3 L-1.800 -1.500', '#c0d4f4', 0.45) }), s);
export const seaStar = (p, x, y, s, a) => p.at(x, y, a, () => {
  let d = ''; for (let i = 0; i < 5; i++) { const t = i * 1.2566 - 1.57, o = t + 0.628, f = (v, r) => `${(Math.cos(v) * r).toFixed(2)} ${(Math.sin(v) * r).toFixed(2)}`; d += `${i ? 'L' : 'M'}${f(t - 0.2, 5)} Q${f(t, 6.200)} ${f(t + 0.2, 5)} Q${f(t + 0.35, 3)} ${f(o, 2.300)} Q${f(o + 0.28, 3)} ${f(t + 1.0566, 5)} `; }
  p.cel(`${d}Z`, CORAL, { w: 0.85, sh: 'M1 -7 C2 -1 1 3 -4 7 H8 V-7 Z', inside() { for (let i = 0; i < 5; i++) p.at(0, 0, i * 1.2566, () => { p.fill(dot(0, -2, 0.55), CORAL[4]); p.fill(dot(0, -3.700, 0.45), CORAL[4]); }); p.fill(dot(0, 0, 0.7), CORAL[4]); } });
}, s);

export function stonePlates(p) { // thick plates over everything but the face
  const plate = (d, sh, hi, cuts, spots) => p.cel(d, PLATE, { sh, hi, w: 1.200, inside() { grooves(p, cuts, PLATE[0], PLATE[4]); pits(p, spots, PLATE[1], PLATE[4]); } });
  plate('M-14 -63 L-8 -76 L8 -76 L16 -63 L9 -53 L0 -57 L-10 -52 Z', 'M3 -78 L6 -64 L2 -55 L18 -50 V-78 Z', 'M-11 -64 L-6 -73 L1 -73 L-3 -64 Z', [[-9, -61, -5, -59, -6, -55, 0.9], [5, -74, 7, -69, 11, -67, 0.9], [7, -69, 6, -65, 8, -61, 0.7], [-2, -65, 0, -62, -1, -58, 0.7]], [[-7, -57, 0.8], [11, -61, 0.9], [2, -60, 0.7]]);
  plate('M13 -62 L22 -57 L27 -40 L25 -27 L13 -26 L13 -38 L10 -48 Z', 'M17 -63 L19 -44 L15 -25 H30 V-63 Z', 'M13 -58 L16 -57 L17 -48 L13 -47 Z', [[22, -56, 19, -50, 22, -45, 0.9], [14, -36, 18, -35, 20, -30, 0.9], [24, -40, 21, -38, 22, -34, 0.7]], [[16, -43, 0.8], [23, -30, 0.8], [15, -29, 0.7]]);
  plate('M-14 -61 L-22 -54 L-26 -38 L-24 -27 L-19 -25 L-20 -38 L-14 -49 Z', 'M-24 -34 L-15 -36 V-22 H-26 Z', 'M-15 -57 L-20 -52 L-23 -40 L-19 -44 Z', [[-24, -41, -21, -37, -22, -32, 0.9], [-15, -57, -17, -52, -15, -49, 0.7]], [[-20, -34, 0.8], [-18, -45, 0.7]]);
  plate('M-26 -25 L-13 -21 L-3 -19 L-4 -4 L-20 -1 L-39 -8 Z', 'M-36 -8 L-12 -10 L-4 -18 V2 H-38 Z', 'M-24 -22 L-14 -19 L-19 -15 L-28 -16 Z', [[-31, -13, -26, -13, -23, -8, 1], [-9, -19, -11, -14, -8, -9, 0.9], [-23, -8, -19, -7, -18, -2, 0.8]], [[-15, -6, 0.9], [-29, -8, 0.8], [-7, -15, 0.8]]);
  plate('M-1 -19 L13 -24 L27 -26 L39 -8 L20 -1 L-1 -4 Z', 'M12 -25 L16 -12 L4 -2 L22 2 L42 -6 V-28 Z', 'M2 -17 L11 -20 L12 -16 L3 -13 Z', [[20, -25, 19, -19, 23, -14, 1], [23, -14, 21, -9, 23, -3, 0.9], [23, -14, 28, -14, 31, -11, 0.7], [4, -4, 6, -8, 4, -11, 0.8]], [[13, -7, 0.9], [30, -7, 0.8], [9, -12, 0.8]]);
  for (const [x, y] of [[-24, -5], [8, -5.500], [22, -51], [-9, -71]]) { p.fill(dot(x, y, 1.700), GREEN[1]); p.fill(dot(x - 0.2, y - 0.3, 1.200), GREEN[2]); p.fill(dot(x + 2, y + 0.8, 0.8), GREEN[3]); } // lichen
  for (const [x, y, a, l] of [[0, -74, 0, 11], [21, -52, 0.8, 10], [-21, -49, -0.8, 10], [28, -20, 1.100, 10], [-29, -17, -1.100, 10]]) p.at(x, y, a, () => {
    p.cel('M-6 3 L-4.500 -.5 L-1 -1.500 L4 -1 L6 3 Z', PLATE, { w: 0.9, sh: 'M0 -3 H7 V4 H1 Z' });
    p.cel(`M-4 2 C-3 ${-l * 0.4} -1 ${-l * 0.8} .6 ${-l} C2 ${-l * 0.6} 3.500 ${-l * 0.3} 4 2 Z`, SHELL, { w: 0.9, sh: `M.8 3 V${-l - 1} H6 V3 Z`, hi: `M-2.600 1 L-.8 ${-l * 0.6} L-.6 1 Z`, inside() { for (const k of [0.1, 0.32, 0.54]) p.line(`M-4 ${-l * k + 0.5} Q0 ${-l * k + 2} 4 ${-l * k + 0.5}`, SHELL[1], 0.7); } });
  });
}
export function crackOpen(p) { // a wide crack from the crown to the rim, beside the face
  const crack = 'M3 -71 L11 -63 L8 -55 L18 -46 L15 -37 L22 -27 L17 -17 L23 -8 L16 -5 L11 -15 L16 -26 L10 -36 L13 -45 L4 -54 L6 -62 L-1 -71 Z';
  shine(p, 19, -38, 25, '111,246,234', 0.45);
  p.at(0.9, 0.9, 0, () => p.line(crack, BRONZE[4], 3.200)); p.line(crack, BRONZE[0], 3.200);
  p.cel(crack, ['#126a7a', '#1f9cab', '#30c4c8', COLD, '#ffffff'], { w: 1, sh: 'M-2 -72 L5 -62 L2 -54 L12 -45 L9 -36 L15 -26 L10 -15 L15 -4 L17.500 -5 L12.300 -15 L17.400 -26 L11.500 -36 L14.500 -45.500 L5.500 -54.500 L7.500 -62.500 L1 -72 Z', inside() {
    p.fill('M4 -67 L8.500 -62 L6 -54.500 L15.500 -45.500 L12.500 -36.500 L19 -26.500 L14 -16 L18 -8 L13 -16 L17.500 -26 L11.500 -36.500 L14 -45 L5 -54 L7 -62 Z', '#ffffff');
    for (const [x, y, r] of [[16, -44, 0.9], [18.500, -28, 0.8], [17, -13, 0.9], [9, -60, 0.7]]) p.line(dot(x, y, r), '#1f9cab', 0.5);
  } });
  grooves(p, [[10, -61, 14, -62, 17, -66, 1], [5, -54, 3, -56, 0, -57, 0.9], [21.500, -25, 25, -25, 28, -21, 1], [11, -15, 7, -13, 5, -9, 1], [18, -46, 20, -46, 21, -48, 0.8]], BRONZE[0], BRONZE[4]);
  for (const [x, y, a, s] of [[23, -52, 0.4, 1], [27, -36, 1.300, 0.8], [26, -21, 0.9, 0.7]]) p.at(x, y, a, () => p.cel('M-3.500 2.500 L-.5 -4 L3 -.5 L.5 1.500 Z', BRONZE, { w: 0.9, sh: 'M0 -4 H4 V4 H0 Z', hi: 'M-2.400 1.300 L-.7 -2.500 L-.2 -1 Z' }), s); // splinters fly off
}
