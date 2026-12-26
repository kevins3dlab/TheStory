// What grows and lies on the land of the kingdom: trees, grass, flowers, stones, fields and a pond. Where it goes is in land.js.
import { dot } from './fine.js';
import { mix, n } from './fine-town-stuff.js';
import { pen } from './pen.js';
import { random } from './scenery.js';
import { BARK, MOSS, PLASTER, STONE, STRAW, U, WOOD } from './town-kit.js';

const PINE = ['#0f3634', '#1a5846', '#2c7e50', '#4ea656', '#a2d670'];
const LEAVES = [['#123c34', '#1e6448', '#33904e', '#62b44e', '#bce474'], ['#1c4430', '#33703e', '#529c44', '#8ac24c', '#dcee84'], ['#163e3a', '#1f665a', '#2f8c6c', '#58b482', '#b4e8a8']];
const EARTH = ['#5a3a34', '#7a5240', '#96684c', '#b0825c', '#cda478'];
const PETALS = [['#ff9cc0', '#ffd8e4'], ['#ffd65a', '#fff2b0'], ['#ffffff', '#ffd65a'], ['#b99cf4', '#efe2ff']];

// ---------- trees: lists of [path, colour, width of a line or nothing], standing on (0, 0) ----------

function pine(seed) {
  const q = random(seed), ops = [[dot(1.5, 0.6, 9, 3.4), 'rgba(20,52,46,.34)'], ['M-1.900 1.600 L-1.500 -7 H1.500 L2.100 1.600 L.6 1 Z', BARK[0], 1.6], ['M-1.900 1.600 L-1.500 -7 H1.500 L2.100 1.600 L.6 1 Z', BARK[2]], ['M-1 1 V-7', BARK[4], 0.6]];
  const tiers = [[-4.5, 12, 14], [-11.5, 10.2, 13], [-18.5, 7.8, 11.5], [-25.5, 5.2, 11]];
  for (const [b, w0, h] of tiers) {
    const w = w0 * (0.94 + q() * 0.12), teeth = Math.round(w * 0.62), foot = [];
    for (let i = 0; i <= teeth * 2; i++) { const t = i / teeth - 1; foot.push([n(t * w), n(b + (1 - t * t) * 1.7 + (i % 2 ? -0.7 : 1.3 + q() * 0.9))]); } // the ends of the branches
    const tip = n(b - h), line = (list) => list.map(([x, y]) => `L${x} ${y}`).join(' ');
    const all = `M0 ${tip} Q${n(-w * 0.3)} ${n(b - h * 0.42)} ${foot[0].join(' ')} ${line(foot.slice(1))} Q${n(w * 0.3)} ${n(b - h * 0.42)} 0 ${tip} Z`;
    const right = foot.slice(Math.round(teeth * 1.2)), low = foot.slice(Math.round(teeth * 1.65));
    ops.push([all, PINE[0], 1.9], [all, PINE[2]]);
    ops.push([`M0 ${tip} L${foot[0].join(' ')} ${line(foot.slice(1, Math.round(teeth * 0.95)))} Z`, PINE[3]]);
    ops.push([`M0 ${tip} ${line(right)} Q${n(w * 0.3)} ${n(b - h * 0.42)} 0 ${tip} Z ${low.length > 2 ? `M${n(w * 0.3)} ${n(b - h * 0.4)} ${line(low)} Z` : ''}`, PINE[1]]);
    let needles = '', dark = '';
    for (let i = 0; i < 7; i++) { const t = 0.25 + q() * 0.7, a = -w * t * (0.25 + q() * 0.6); needles += `M${n(a)} ${n(b - h * (1 - t) * 0.86)} l-1.300 1.700`; dark += `M${n(-a * 0.8 - 1)} ${n(b - h * (1 - t) * 0.8)} l1.300 1.700`; }
    ops.push([needles, PINE[4], 0.6], [dark, PINE[0], 0.5]);
  }
  return ops;
}
function leafy(seed, cols, birch = false) {
  const q = random(seed), blobs = [[-6.5, -13, 6.6], [6.5, -13, 6.6], [0, -12, 7], [-4.5, -20, 7], [4.8, -20.5, 6.8], [0, -25, 6]].map(([x, y, r]) => [x + (q() - 0.5) * 2, y + (q() - 0.5) * 2, r * (0.92 + q() * 0.16)]);
  const trunk = 'M-2.200 1.800 C-1.500 -2 -1.400 -5 -1.300 -10 H1.500 C1.500 -5 1.700 -2 2.600 1.800 L.4 1 Z', all = blobs.map(([x, y, r]) => dot(n(x), n(y), n(r), n(r * 0.92))).join(' ');
  const ops = [[dot(1.5, 0.6, 10, 3.8), 'rgba(20,52,46,.34)'], [trunk, BARK[0], 1.6], [trunk, birch ? '#e6d8c4' : BARK[2]], [birch ? 'M-1.400 -2 h1.600 M0 -5 h1.500 M-1.300 -7 h1' : 'M-.8 1 C-.4 -3 -.6 -5 -.5 -8 M.8 0 V-5', birch ? BARK[0] : BARK[4], 0.7], [all, cols[0], 2], [all, cols[2]]];
  const tones = ['', '', '', ''];
  for (const [x, y, r] of blobs) for (let i = 0; i < 17; i++) {
    const a = q() * 6.283, d = Math.sqrt(q()) * r * 0.98, [lx, ly] = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.92], s = 1.3 + q() * 0.9;
    const light = -Math.cos(a) * d / r * 0.55 - Math.sin(a) * d / r * 0.8 - (ly + 17) * 0.035 - lx * 0.03 + (q() - 0.5) * 0.7; // each bunch has its own light side
    tones[light < -0.42 ? 0 : light < 0.12 ? 1 : light < 0.62 ? 2 : 3] += `M${n(lx - s)} ${n(ly + 0.3)} Q${n(lx - s * 0.2)} ${n(ly - s)} ${n(lx + s)} ${n(ly - 0.2)} Q${n(lx + s * 0.1)} ${n(ly + s * 0.9)} ${n(lx - s)} ${n(ly + 0.3)} Z`;
  }
  [cols[1], mix(cols[2], cols[1], 0.35), cols[3], mix(cols[3], cols[4], 0.62)].forEach((c, i) => ops.push([tones[i], c]));
  return ops;
}
const stump = () => [[dot(1, 0.6, 7, 2.8), 'rgba(20,52,46,.34)'], ['M-5 1.500 L-4 -5 H4 L5.500 1.500 L2 .8 L0 2.300 L-2.500 1 Z', BARK[0], 1.7], ['M-5 1.500 L-4 -5 H4 L5.500 1.500 L2 .8 L0 2.300 L-2.500 1 Z', BARK[2]], ['M1 -5 H4 L5.500 1.500 L2 .8 Z', BARK[1]], ['M-3 -3 V0 M-1 -2.500 V.5', BARK[4], 0.5], [dot(0, -5, 4, 1.9), BARK[0], 1.2], [dot(0, -5, 4, 1.9), STRAW[3]], [`${dot(0, -5, 2.5, 1.2)} ${dot(-0.2, -5, 1, 0.5)}`, STRAW[1], 0.45], ['M4 -1 a2 1.300 0 0 1 3.600 0 Z M4.400 1 a2 1.300 0 0 1 3.200 0 Z', '#e8a05c'], [dot(-4, 0, 1.8, 1.2), MOSS[3]]];

let kinds = null; // made when the first land is painted
const put = (p, ops) => { for (const [d, color, w] of ops) if (w) p.line(d, color, w); else p.fill(d, color); };
const WIDE = 16, HIGH = 40, LOW = 6; // around the foot of a tree
// Gives { tree(x, y, kind, size), done() }. kind: from 0 to 1. Each kind is painted once at this sharpness and then only copied, for there are hundreds.
export function forester(p, sharp) {
  kinds ??= [pine(3), pine(8), pine(21), leafy(5, LEAVES[0]), leafy(12, LEAVES[0]), leafy(31, LEAVES[2]), leafy(17, LEAVES[1], true), stump()].map((ops) => ops.map(([d, color, w]) => [new Path2D(d), color, w]));
  const fine = sharp * 1.15; // the biggest ones stay sharp too
  const pictures = typeof document === 'undefined' ? null : kinds.map((ops) => {
    const el = Object.assign(document.createElement('canvas'), { width: Math.ceil(WIDE * 2 * fine), height: Math.ceil((HIGH + LOW) * fine) }), c = el.getContext('2d');
    c.scale(fine, fine); c.translate(WIDE, HIGH);
    put(pen(c), ops);
    return el;
  });
  return {
    tree(x, y, kind, size) {
      const i = kind > 0.97 ? 7 : Math.floor((kind / 0.97) * 6.99);
      if (pictures) p.ctx.drawImage(pictures[i], x - WIDE * size, y - HIGH * size, (pictures[i].width / fine) * size, (pictures[i].height / fine) * size);
      else p.at(x, y, 0, () => put(p, kinds[i]), size);
    },
    done() { for (const el of pictures ?? []) el.width = el.height = 0; }, // some phones only give the memory back this way
  };
}

// ---------- small things. All of one colour together ----------

export const bladesOf = () => ({ dark: '', light: '' });
export function blades(to, x, y, r) { const l = 2 + r * 2.6, by = r > 0.5 ? 'dark' : 'light'; to[by] += `M${n(x - 1.4)} ${n(y)} l-.7 ${n(-l * 0.7)} M${n(x)} ${n(y)} l${n(r - 0.5)} ${n(-l)} M${n(x + 1.4)} ${n(y)} l.9 ${n(-l * 0.75)}`; }

export function flowers(p, x, y, r) {
  const [petal, heart] = PETALS[Math.floor(r() * PETALS.length)];
  let [stems, leaves, all, hearts] = ['', '', '', ''];
  for (let i = 0; i < 4; i++) {
    const [fx, fy, s] = [x + [-7, 0.5, 7, -1.5][i] + r() * 2, y + [0.5, -4, 2, 4][i] + r(), 1.1 + r() * 0.35];
    stems += `M${n(fx)} ${n(fy)} q.6 2 0 4.500`; leaves += `M${n(fx)} ${n(fy + 4)} q-2.800 -.4 -3 -2.400 q2.400 .2 3 2.400 q.6 -2 2.600 -2 q-.4 1.800 -2.600 2 Z`;
    for (let k = 0; k < 5; k++) all += `${dot(n(fx + Math.cos(k * 1.257) * s * 1.25), n(fy + Math.sin(k * 1.257) * s * 1.05), n(s))} `;
    hearts += `${dot(n(fx), n(fy), n(s * 0.75))} `;
  }
  p.line(stems, '#3f8a48', 0.8); p.fill(leaves, '#3f8a48'); p.line(all, 'rgba(40,60,90,.35)', 0.9); p.fill(all, petal); p.fill(hearts, heart);
}
export function pebble(p, x, y, r) {
  const s = 0.55 + r() * 0.45;
  p.at(x, y, 0, () => {
    p.fill(dot(1, 1.4, 7, 2.6), 'rgba(30,70,56,.32)');
    p.cel('M-6 1 L-5 -3.500 L-1 -6 L4 -4.500 L6 0 C4 3 -3 3.300 -6 1 Z', STONE, { w: 0.8, sh: 'M1 -7 L3 -2 L1 4 H8 V-7 Z', hi: 'M-4.300 -2.600 L-1 -5.200 L2 -4.300 L-1.500 -2.800 Z', inside: () => { p.line('M-2 2.500 L-1.500 .3 L0 -.6', STONE[1], 0.5); p.fill(`${dot(-3.6, 0.8, 1.500, 1)} ${dot(-2, 1.800, 1.200, 0.8)}`, MOSS[3]); } });
    p.cel('M5 2.300 L6 .3 L8.500 .5 L9 2.500 C8 3.500 6 3.500 5 2.300 Z', STONE, { w: 0.7, sh: 'M7.500 0 H10 V4 H7 Z' });
  }, s);
}
export function shrub(p, x, y, r) { // berries on some
  const s = 0.52 + r() * 0.16, berries = r() < 0.4, cols = LEAVES[r() < 0.6 ? 1 : 0];
  let [d1, d2, d3] = ['', '', ''];
  for (let i = 0; i < 24; i++) { const [a, b] = [-10 + r() * 20, -11 + r() * 13], d = `M${n(a - 2)} ${n(b)} Q${n(a)} ${n(b - 2.2)} ${n(a + 2)} ${n(b)} Q${n(a)} ${n(b + 1.7)} ${n(a - 2)} ${n(b)} Z`, l = b + a * 0.5 + r() * 5; if (l > 0) d1 += d; else if (l > -6) d2 += d; else d3 += d; }
  p.at(x, y, 0, () => {
    p.fill(dot(1.500, 2, 11, 3.6), 'rgba(30,70,56,.32)');
    p.cel('M-10 2 C-14 -3 -10 -9 -6 -8 C-5 -14 4 -15 6 -9 C11 -10 14 -3 10 2 C4 4 -4 4 -10 2 Z', cols, { w: 1, inside() { p.fill(d1, cols[1]); p.fill(d2, cols[2]); p.fill(d3, cols[4]); if (berries) p.fill([[-5, -3], [1, -7], [5, -3], [-1, 0]].map(([a, b]) => dot(a, b, 1.3)).join(' '), '#f0604e'); } });
  }, s);
}
export const mushrooms = (p, x, y) => p.at(x, y, 0, () => { for (const [a, b, s] of [[-3, 0, 1], [2.5, 1.500, 0.7]]) p.at(a, b, 0, () => { p.line('M0 0 V-4', BARK[0], 2.8); p.line('M0 0 V-4', PLASTER[4], 1.6); p.cel('M-4 -3.500 C-4 -8.500 4 -8.500 4 -3.500 Q0 -2.300 -4 -3.500 Z', ['#5a1a28', '#a8303a', '#c83c3c', '#ee6448', '#ffb088'], { w: 0.8, sh: 'M1 -9 H5 V-2 H0 Z' }); p.fill(`${dot(-1.6, -5.6, 0.7)} ${dot(1, -6.2, 0.6)} ${dot(2, -4.4, 0.5)}`, '#fff6e4'); }, s); }, 0.8);

// ---------- outside of the clearing: [what, x, y, size in x, size in y]. No trees grow there ----------
export const FARMS = [['wheat', 12, 27.4, 6, 5], ['greens', 19.6, 28, 4, 3.6], ['greens', 27.4, 9, 4, 5], ['wheat', 27.4, 15, 4.6, 5.4], ['pond', 28, 22.4, 4.4, 4]];
export const farmed = (x, y) => FARMS.some(([, a, b, w, h]) => x > a - 1.4 && y > b - 1.4 && x < a + w + 1.3 && y < b + h + 1.3);

export function farm(p, [kind, x0, y0, w, h], P) {
  const q = random(Math.round(x0 * 31 + y0)), at = (x, y) => P(x, y).map(n), corners = [at(x0, y0), at(x0 + w, y0), at(x0 + w, y0 + h), at(x0, y0 + h)], shape = `M${corners.map((c) => c.join(' ')).join(' L')} Z`;
  if (kind === 'pond') {
    const [cx, cy] = at(x0 + w / 2, y0 + h / 2), r = w * U * 0.72, water = (k, by = 0) => `M${n(cx - r * k)} ${n(cy + by)} C${n(cx - r * k * 0.9)} ${n(cy - r * k * 0.5 + by)} ${n(cx + r * k * 0.3)} ${n(cy - r * k * 0.62 + by)} ${n(cx + r * k * 0.86)} ${n(cy - r * k * 0.24 + by)} C${n(cx + r * k * 1.2)} ${n(cy + r * k * 0.2 + by)} ${n(cx + r * k * 0.2)} ${n(cy + r * k * 0.6 + by)} ${n(cx - r * k * 0.5)} ${n(cy + r * k * 0.42 + by)} C${n(cx - r * k * 0.85)} ${n(cy + r * k * 0.34 + by)} ${n(cx - r * k * 1.02)} ${n(cy + r * k * 0.2 + by)} ${n(cx - r * k)} ${n(cy + by)} Z`;
    p.fill(water(1.14), '#4f8a48'); p.fill(water(1.06), '#b89a6c'); p.fill(water(1), '#2f7c98'); p.fill(water(0.93, 2), '#4aa8b8'); p.fill(water(0.62, 3), '#6cc8cc');
    p.line([[-0.5, -0.1, 14], [0.1, 0.16, 18], [-0.2, 0.26, 10], [0.3, -0.12, 12]].map(([a, b, l]) => `M${n(cx + a * r)} ${n(cy + b * r)} q${l / 2} -2 ${l} 0`).join(' '), '#d8f8f0', 0.9);
    for (const [a, b, s] of [[-0.3, 0.12, 1], [-0.14, 0.2, 0.8], [0.42, 0.06, 1]]) p.at(cx + a * r, cy + b * r, 0, () => { p.fill('M0 0 L6 -1.500 A6.500 3.200 0 1 1 4 -2.600 Z', '#3c9450'); p.line('M0 0 L-5 1 M0 0 L-3 -2 M0 0 L1 2.500', '#8cd068', 0.5); if (s === 1) { p.fill('M-3 -1 L-4 -4 L-1.500 -3 L0 -6 L1.500 -3 L4 -4 L3 -1 Z', '#ffc4dc'); p.fill(dot(0, -2, 1), '#ffd65a'); } }, s);
    let reeds = '', heads = '';
    for (let i = 0; i < 16; i++) { const a = 2.5 + q() * 1.3, [x, y] = [cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.42], l = 9 + q() * 8; reeds += `M${n(x)} ${n(y)} q${n(q() * 3 - 1)} ${n(-l * 0.6)} ${n(q() * 4 - 2)} ${n(-l)}`; if (i % 3 === 0) heads += `M${n(x + 1)} ${n(y - l)} v3.500`; }
    p.line(reeds, '#2c6a40', 1.2); p.line(heads, BARK[2], 2);
    return;
  }
  p.line(shape, '#4c8a4c', 4); p.fill(shape, EARTH[2]);
  const rows = Math.round(h / 0.5);
  let furrows = '', light = '';
  for (let i = 0; i <= rows; i++) { const y = y0 + (h * i) / rows; furrows += `M${at(x0, y).join(' ')} L${at(x0 + w, y).join(' ')}`; light += `M${at(x0, y + 0.12).join(' ')} L${at(x0 + w, y + 0.12).join(' ')}`; }
  p.line(light, EARTH[3], 2); p.line(furrows, EARTH[1], 2.2);
  for (let i = 0; i < rows; i++) { // row after row, from the back to the front
    const y = y0 + (h * (i + 0.5)) / rows;
    let [a, b, c] = ['', '', ''];
    if (kind === 'wheat') {
      for (let x = x0 + 0.1; x < x0 + w - 0.05; x += 0.1) { const [px, py] = at(x + q() * 0.06, y + (q() - 0.5) * 0.24), l = 7 + q() * 3.500, by = 0.6 + q() * 1.600; a += `M${px} ${n(py + 1)} L${n(px + by)} ${n(py - l)}`; b += `M${n(px + by)} ${n(py - l)} l${n(by * 0.5)} -2.800`; if (q() < 0.4) c += `M${n(px + by - 0.5)} ${n(py - l - 0.6)} l${n(by * 0.4)} -1.800`; }
      p.line(a, '#c08c3c', 1.1); p.line(b, STRAW[2], 2.2); p.line(c, STRAW[4], 1);
    } else {
      for (let x = x0 + 0.25; x < x0 + w - 0.1; x += 0.42) { const [px, py] = at(x, y); a += `${dot(px, py - 1, 4.4, 3)} `; b += `${dot(px - 0.4, py - 2, 3, 2.1)} `; c += `M${n(px - 2.600)} ${n(py - 2)} q1.600 -2.200 3.400 -1.400 M${n(px)} ${n(py - 1)} q1 -1.600 2.600 -1.400`; }
      p.line(a, '#1c5a3c', 1.2); p.fill(a, '#3c9450'); p.fill(b, '#8ccc5c'); p.line(c, '#d4f090', 0.7);
    }
  }
  const post = ([x, y]) => { p.line(`M${x} ${y} v-8`, WOOD[0], 3); p.line(`M${x} ${y} v-8`, WOOD[3], 1.600); };
  for (const [a, b, many] of [[corners[3], corners[2], w], [corners[2], corners[1], h]]) { // a low fence in front
    const go = (up) => `M${a[0]} ${n(a[1] - up)} L${b[0]} ${n(b[1] - up)}`;
    for (const up of [3, 6.200]) { p.line(go(up), WOOD[0], 2.200); p.line(go(up), WOOD[4], 1); }
    for (let i = 0; i <= Math.round(many); i++) { const t = i / Math.round(many); post([n(a[0] + (b[0] - a[0]) * t), n(a[1] + (b[1] - a[1]) * t)]); }
  }
  if (kind === 'wheat') { const [x, y] = at(x0 + w * 0.5, y0 + h * 0.55); p.at(x, y, 0, () => { // a scarecrow
    p.line('M0 2 V-22 M-9 -17 H9', BARK[0], 2.8); p.line('M0 2 V-22 M-9 -17 H9', WOOD[3], 1.400);
    p.cel('M-8 -19 H8 L8.500 -14 L4 -14.500 L5 -5 L2 -7 L0 -4 L-2 -7 L-5 -5 L-4 -14.500 L-8.500 -14 Z', ['#1a2450', '#2c4888', '#3c6cb8', '#5a9ae2', '#a8daff'], { w: 0.9, sh: 'M1 -20 H10 V-3 H1 Z' });
    p.cel(dot(0, -23, 3.6), PLASTER, { w: 0.8 }); p.cel('M-6 -25 H6 L3 -27 L1 -32 L-3 -27 Z', STRAW, { w: 0.9, sh: 'M0 -33 H7 V-24 H0 Z' }); p.fill(`${dot(-1.200, -22.800, 0.6)} ${dot(1.400, -22.800, 0.6)}`, BARK[0]);
  }); }
}
