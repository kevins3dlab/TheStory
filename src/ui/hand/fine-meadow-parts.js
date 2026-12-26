// Finely drawn parts that several creatures of the Sunken Meadow share: eyes, arms with joints, feathers, moss, reeds. What a surface is made of: fine.js.
import { reach } from './pen.js';
import { arms, BONE, GIVE, LEAF, MOSS, WOOD, oval } from './beast-kit.js';
import { dot, groove, grooves, tufts } from './fine.js';

export const cross = (p, x, y, r, color, w = 2) => p.line(`M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}`, color, w);

// One eye with an eyelid. way: 1 for the eye in front, -1 for the other. inner, outer: how low the lid hangs next to the nose and at the side, from -1 to 1.
// size: of the iris, look: where it looks, pupil: 'round', 'slit' or 'bar'.
export function eye(p, x, y, rx, ry, m, { way = 1, rim = '#1c1026', white = '#fff6da', iris, dark = '#150c1e', size = 0.74, look = -0.16, pupil = 'round', lid, inner = -0.2, outer = -0.7 }) {
  if (m.out) return cross(p, x, y, rx * 0.66, rim, 2);
  p.fill(oval(x, y, rx + 1, ry + 1), rim);
  p.cel(oval(x, y, rx, ry), [rim, rim, rim, white, white], { w: 0.2, inside() {
    const ix = x + look * rx, iy = y + ry * 0.08, w = rx * size, h = ry * size;
    p.fill(oval(ix, iy, w + 0.5, h + 0.5), dark); p.fill(oval(ix, iy, w, h), iris[0]);
    p.fill(oval(ix, iy + h * 0.3, w * 0.82, h * 0.66), iris[1]); p.fill(oval(ix, iy + h * 0.62, w * 0.55, h * 0.3), iris[2]);
    p.fill(pupil === 'slit' ? `M${ix} ${iy - h * 0.95} Q${ix + w * 0.5} ${iy} ${ix} ${iy + h * 0.9} Q${ix - w * 0.5} ${iy} ${ix} ${iy - h * 0.95} Z` : pupil === 'bar' ? oval(ix, iy, w * 0.72, h * 0.3) : oval(ix, iy, w * 0.46, h * 0.5), dark);
    const [a, b] = [y + outer * ry, y + inner * ry], [l, r] = way > 0 ? [a, b] : [b, a];
    const edge = `${x - rx - 1} ${l} Q${x} ${(l + r) / 2 - ry * 0.14} ${x + rx + 1} ${r}`;
    p.line(`M${x - rx - 1} ${l + 1.2} Q${x} ${(l + r) / 2 - ry * 0.14 + 1.2} ${x + rx + 1} ${r + 1.2}`, 'rgba(24,14,44,.38)', 1.6);
    p.fill(oval(ix - w * 0.42, iy - h * 0.4, w * 0.3, h * 0.28), '#ffffff'); p.fill(dot(ix + w * 0.4, iy + h * 0.38, w * 0.13), '#ffffff');
    if (lid) { p.fill(`M${edge} V${y - ry - 2} H${x - rx - 1} Z`, lid[2]); p.fill(`M${x - rx} ${y - ry - 1} H${x + rx * 0.3} L${x - rx * 0.2} ${y - ry * 0.7} Z`, lid[3]); }
    p.line(`M${edge}`, rim, 1.3);
  } });
}

// One bone of an arm or leg, thicker at its root. inside gets how long it is.
export function bone(p, [x1, y1], [x2, y2], a, b, cols, inside) {
  const l = Math.hypot(x2 - x1, y2 - y1), turn = Math.atan2(y2 - y1, x2 - x1), low = Math.cos(turn) < -0.01 ? -1 : 1; // low: the side away from the light
  p.at(x1, y1, turn, () => p.cel(`M0 ${-a} C${l * 0.35} ${-a * 1.06} ${l * 0.6} ${-b * 0.92} ${l} ${-b} C${l + b * 1.1} ${-b} ${l + b * 1.1} ${b} ${l} ${b} C${l * 0.6} ${b * 0.92} ${l * 0.35} ${a * 1.06} 0 ${a} C${-a} ${a} ${-a} ${-a} 0 ${-a} Z`, cols, {
    w: 0.95, sh: `M${-a} ${low * a * 0.15} L${l + b * 1.2} ${low * b * 0.1} V${low * (a + 2)} H${-a} Z`, hi: `M${l * 0.12} ${-low * a * 0.72} L${l * 0.8} ${-low * b * 0.7} L${l * 0.8} ${-low * b * 0.4} L${l * 0.12} ${-low * a * 0.36} Z`, inside: () => inside?.(l, low),
  }));
}
// An arm of two bones with an elbow. The same lengths as link() in beast-kit.js, and known to the same test.
export function jointed(p, x1, y1, x2, y2, w, cols, reaches, inside) {
  const away = Math.hypot(x2 - x1, y2 - y1), rest = reaches / GIVE;
  arms.push([away, rest]);
  if (arms.length > 200) arms.length = 0;
  const half = rest * Math.min(GIVE, Math.max(1, away / (rest - 0.2))) / 2;
  const [elbow, hand] = reach([x1, y1], [(x1 + x2) / 2, Math.max(y1, y2) + 20], [x2, y2], half, half);
  bone(p, elbow, hand, w * 0.46, w * 0.4, cols, inside);
  bone(p, [x1, y1], elbow, w * 0.62, w * 0.52, cols, inside);
}

// The outlines of small things that are drawn very often. They are read only once, which is a lot faster.
const read = new Map();
const once = (d) => read.get(d) ?? read.set(d, new Path2D(d)).get(d);
// Small feathers like the tiles of a roof. at: [x, y, size, turn], the upper ones first. They are drawn from below, so each lies on the next one.
export function plumes(p, at, [, deep, shade, base, light], { bare = false } = {}) {
  for (let i = at.length - 1; i >= 0; i--) {
    const [x, y, s = 1, turn = 0] = at[i];
    p.at(x, y, turn, () => {
      p.fill(once('M-3.300 -3 C-3.900 1.500 -2 4.800 .2 6 C2.300 4.600 3.900 1.500 3.300 -3 Z'), bare ? shade : deep);
      p.fill(once('M-2.900 -3 C-3.300 1 -1.700 3.900 .1 4.900 C1.900 3.700 3.200 1 2.800 -3 Z'), bare ? base : shade);
      if (bare) return;
      p.fill(once('M-2.900 -3 C-3.200 .8 -1.600 3.300 -.1 4.200 C.6 2 .9 0 .9 -3 Z'), base);
      p.line(once('M-1.800 -1.500 C-1.900 .5 -1.200 2 -.4 3'), light, 0.5);
    }, s);
  }
}
// One long feather of a wing or tail, from its root upwards. mark(l, w) draws on it.
export function quill(p, x, y, l, w, turn, cols, mark) {
  p.at(x, y, turn, () => p.cel(`M-1.200 1 C${-w * 1.05} ${-l * 0.3} ${-w * 1.15} ${-l * 0.72} ${w * 0.1} ${-l} C${w * 1.1} ${-l * 0.76} ${w} ${-l * 0.3} 1.200 1 Z`, cols, {
    w: 0.9, sh: `M.3 2 L${w * 0.2} ${-l} H${w * 1.4} V2 Z`, hi: `M${-w * 0.7} ${-l * 0.45} C${-w * 0.85} ${-l * 0.65} ${-w * 0.6} ${-l * 0.8} ${-w * 0.15} ${-l * 0.9} C${-w * 0.45} ${-l * 0.75} ${-w * 0.5} ${-l * 0.6} ${-w * 0.45} ${-l * 0.42} Z`,
    inside() {
      let barbs = '';
      for (let k = 0.24; k < 0.86; k += 0.13) barbs += `M${-w * 0.12} ${-l * k} L${-w * 0.8} ${-l * (k + 0.1)} M${w * 0.15} ${-l * k} L${w * 0.85} ${-l * (k + 0.1)} `;
      p.line(barbs, cols[1], 0.4);
      mark?.(l, w);
      groove(p, [0, 0, w * 0.1, -l * 0.5, w * 0.1, -l * 0.95, 0.7], cols[1], cols[4]);
    },
  }));
}

// A hanging cover of moss: its shape, then rows of tufts in it.
export const mossy = (p, d, at, sh, cols = MOSS) => p.cel(d, cols, { sh, inside: () => tufts(p, at, cols) });
export const reed = (p, x, y, h, turn, s = 1) => p.at(x, y, turn, () => {
  p.cel(`M-.800 0 C-1 ${-h * 0.3} -5 ${-h * 0.62} -5.500 ${-h * 0.95} C-2.500 ${-h * 0.7} -.5 ${-h * 0.4} .8 0 Z`, LEAF, { w: 0.8, inside: () => p.line(`M0 0 C-1 ${-h * 0.4} -3 ${-h * 0.65} -5 ${-h * 0.9}`, LEAF[4], 0.4) }); // its long leaf
  p.line(`M0 0 V${-h}`, LEAF[0], 2.700); p.line(`M0 0 V${-h}`, LEAF[2], 1.300); p.line(`M-.300 0 V${-h}`, LEAF[4], 0.5);
  p.line(`M0 ${-h - 7} V${-h - 11}`, WOOD[1], 1.100);
  p.cel(`M-2.200 ${-h + 2} V${-h - 6} C-2 ${-h - 9} 2 ${-h - 9} 2.200 ${-h - 6} V${-h + 2} C1 ${-h + 3} -1 ${-h + 3} -2.200 ${-h + 2} Z`, WOOD, { w: 0.900, sh: `M.4 ${-h - 9} H3 V${-h + 4} H.4 Z`, inside() { let d = ''; for (let k = 0; k < 4; k++) d += `M-1.600 ${-h - 5.500 + k * 2} l1 .5 M.4 ${-h - 6 + k * 2} l1 .5 `; p.line(d, WOOD[0], 0.5); p.line(`M-1.300 ${-h - 6} V${-h}`, WOOD[4], 0.5); } });
}, s);
// A small flower of five leaves.
export const flower = (p, x, y, s, cols, heart = '#ffd65a') => p.at(x, y, 0.2, () => {
  for (let k = 0; k < 5; k++) p.at(0, 0, k * 1.257, () => { p.fill('M0 .5 C-3.200 -1.500 -2.600 -5.600 0 -5.200 C2.600 -5.600 3.200 -1.500 0 .5 Z', cols[0]); p.fill('M0 0 C-2.300 -1.500 -1.900 -4.800 0 -4.500 C1.900 -4.800 2.300 -1.500 0 0 Z', cols[3]); p.line('M0 -1 V-3', cols[2], 0.5); });
  p.fill(dot(0, 0, 1.500), cols[0]); p.fill(dot(0, 0, 1.100), heart);
}, s);
export const toadstool = (p, x, y, s, turn, cols) => p.at(x, y, turn, () => {
  p.cel('M-2.800 2 C-2 -2 -2.200 -5 -1.800 -8 H2 C2 -5 2.400 -2 3.200 2 Z', BONE, { sh: 'M.6 -9 H4 V3 H0 Z', inside: () => p.line('M-1 -5 V0', BONE[1], 0.5) });
  p.cel('M-8 -7.500 C-3 -9.500 4 -9.500 8.500 -7.500 C5 -4.500 -4 -4.500 -8 -7.500 Z', BONE, { w: 0.8, sh: 'M-9 -8 H10 V-6.500 H-9 Z', inside: () => p.line('M-5 -8 L-3 -5.500 M-1.500 -8 L-1 -5 M2 -8 L1.500 -5 M5 -8 L3.800 -5.500', BONE[1], 0.5) }); // the gills
  p.cel('M-9 -7 C-9 -15 9 -15.500 9.500 -7 C5 -8.800 -5 -8.800 -9 -7 Z', cols, { sh: 'M3 -16 C7 -11 5 -9 1 -7 H11 V-16 Z', deep: 'M7 -14 C9 -11 8 -9 6 -7 H11 V-14 Z', hi: 'M-6.500 -9.500 C-5.500 -12 -3.500 -13 -1.500 -13.200 L-4 -11 L-5 -9.500 Z', inside: () => { for (const [a, b, r] of [[1, -11, 1.800], [5.800, -9.800, 1.200], [-3.500, -9.300, 1], [4, -13, 0.8]]) { p.fill(oval(a, b + 0.3, r, r * 0.8), cols[1]); p.fill(oval(a, b, r, r * 0.75), BONE[3]); } } });
}, s);
// Drops and a streak of light on something wet.
export const wet = (p, list, light = '#ffffff') => { for (const [x, y, r] of list) { p.fill(oval(x, y, r, r * 0.7), light); p.fill(dot(x + r * 1.500, y + r * 0.9, r * 0.35), light); } };
export { groove, grooves };
