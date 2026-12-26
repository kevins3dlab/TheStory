// What the monsters of the Ember Wood share: their colours, fire, cracks with light in them, eyes and iron. How a drawing works: see beasts.js.
import { EMBER } from './beast-kit.js';
import { dot, groove, pits, rivet, shine } from './fine.js';

// ---------- Colours: line, deep, shade, base, light ----------
export const ASH = ['#1e1a30', '#3e3854', '#665e7e', '#9890aa', '#d8d0dc'];
export const PALE = ['#4a3448', '#a08494', '#d8c0c0', '#fff2e4', '#ffffff'];
export const TAR = ['#140e24', '#2a2044', '#463868', '#6a5890', '#b8a6d4'];
export const IRON = ['#1c1a2a', '#3c3a50', '#626078', '#9290a6', '#d2d0dc'];
export const BRASS = ['#3e2414', '#7c4c22', '#b67c34', '#e8b354', '#ffe8a0'];
export const SMOKE = ['#2a2440', '#4c4468', '#786e92', '#a89eba', '#e4dce8'];
export const RUST = '#8a4a34';
export const HOT = '255,130,40'; // the light of fire on what is around it

// ---------- Fire ----------
// m.sq moves the tongues a little, so a fire never stands quite still.
export const flame = (p, x, y, s, turn = 0, m = { sq: 0 }) => p.at(x, y, turn + m.sq * 0.045, () => {
  shine(p, 2, -10, 25, HOT, 0.34);
  p.cel('M-7 2 C-13 -6 -8 -13 -6 -21 C-2 -17 -2 -14 -1 -12 C2 -18 2 -25 6 -32 C8 -23 14 -16 12 -7 C11 -1 7 3 2 4 C-2 4 -5 4 -7 2 Z', EMBER, { w: 0.9 / Math.sqrt(s), sh: 'M6 -34 C8 -24 11 -17 9 -8 C8 -2 5 2 -2 5 H16 V-34 Z M-8 -20 C-9 -12 -11 -8 -6 3 H-14 V-20 Z', inside() {
    p.fill('M-5 2 C-9 -4 -6 -9 -5.500 -15 C-2.500 -12 -2 -9 -1 -7 C2.500 -12 3 -18 5.500 -25 C7 -16 10 -11 8.500 -5 C7.500 1 3 4 0 4 Z', '#ffc85c');
    p.fill('M-3.500 3 C-6 -2 -4 -5 -3.500 -9 C-1.500 -7 -1 -5 0 -3 C2.500 -7 3.500 -10 4.500 -15 C6.500 -9 7.500 -5 6 -1 C5 3 1 4 -1 4 Z', EMBER[4]);
    p.fill('M-1.500 4 C-3 0 -1 -2 0 -4 C1 -2 2 -3 3 -6 C5 -2 4.500 2 2 4 Z', '#fffdf0');
    p.line('M6.300 -28 C7 -20 11 -14 9.800 -7 M-6.500 -17 C-7.500 -11 -9 -8 -7 -3', '#fff0b0', 0.7);
  } });
  p.fill(dot(-1.500, -21.500 - m.sq * 2, 1.200), EMBER[3]); p.fill(dot(11, -25 - m.sq * 3, 1), EMBER[3]);
}, s, s * (1 + m.sq * 0.05));

// A crack with fire in it: wide in the middle, thin at its ends, with a burnt rim. pts: the corners it goes through.
export function crack(p, pts, w = 1.8, rim = EMBER[0], glow = 0.4) {
  const last = pts.length - 1;
  const shape = (more) => {
    const [left, right] = [[], []];
    pts.forEach(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(last, i + 1)]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const far = Math.hypot(dx, dy) || 1;
      const h = (i === 0 || i === last ? 0.08 : i % 2 ? 0.62 : 0.46) * w * more;
      left.push(`${(x - dy / far * h).toFixed(2)} ${(y + dx / far * h).toFixed(2)}`); right.unshift(`${(x + dy / far * h).toFixed(2)} ${(y - dx / far * h).toFixed(2)}`);
    });
    return `M${[...left, ...right].join(' L')} Z`;
  };
  const [mx, my] = pts[Math.ceil(last / 2)];
  if (glow) shine(p, mx, my, w * 4.500, HOT, glow);
  p.fill(shape(2.100), rim); p.fill(shape(1.250), EMBER[2]); p.fill(shape(0.600), EMBER[4]);
}
export const coals = (p, at) => { for (const [x, y, r] of at) { p.fill(dot(x, y, r + 0.5), '#3a0e16'); p.fill(dot(x, y, r), EMBER[1]); p.fill(dot(x - r * 0.15, y - r * 0.25, r * 0.72), EMBER[2]); p.fill(dot(x - r * 0.25, y - r * 0.45, r * 0.4), EMBER[4]); } };

// Short hair: every lock is thin at both ends, so a coat has no hard corners. at: see spread() in fine-parts.js.
export function hair(p, at, dark, light) {
  for (const [x, y, s = 1, turn = 0] of at) p.at(x, y, turn, () => {
    p.fill('M-1.800 -3.400 C-2.200 .4 -.6 3 1.800 5 C.9 2.200 .8 0 1.300 -3 C.3 -1.600 -.9 -1.800 -1.800 -3.400 Z', dark);
    p.fill('M-2.700 -3.600 C-3 -.4 -1.900 1.700 -.3 3.300 C-1.100 1 -1.300 -.8 -1 -3 Z', light);
  }, s);
}
export const tooth = (p, x, y, l, w) => { p.fill(`M${x - w - 0.6} ${y - 0.4} L${x} ${y + l + 0.9} L${x + w + 0.6} ${y - 0.4} Z`, '#3a1a30'); p.fill(`M${x - w} ${y - 0.4} L${x} ${y + l} L${x + w} ${y - 0.4} Z`, '#fff8ea'); };

// ---------- Eyes ----------
// The outer corner is on the right, the other eye is turned around. Every face takes a shape, a lid and colours of its own.
export const EYES = {
  round: 'M-5.500 .5 C-5.500 -6 5.500 -6.500 5.800 -.5 C6 4.500 2.500 6.300 0 6.300 C-3 6.300 -5.500 4 -5.500 .5 Z',
  fox: 'M-7 3 C-4.500 -3.500 2 -6.500 8 -5.500 C7.500 1 4 5.400 0 5.400 C-2.500 5.400 -5 4.600 -7 3 Z',
  sharp: 'M-6.500 1 L6.800 -5 C7 1 3.500 5.500 -.5 5.200 C-3.500 5 -5.500 3.200 -6.500 1 Z',
};
// lid: [inner, outer, colour, lit edge]: how far down it comes. slit: a narrow pupil. white: around the iris.
export function eye(p, x, y, s, way, m, { shape = 'round', rim = '#1a0c1c', iris = ['#b84a12', '#ff9a2a', '#ffe28a'], white = null, slit = false, lid = null, size = 1, glow = 0, cross = '#ffe6a0' } = {}) {
  p.at(x, y, 0, () => {
    if (m.out) { const d = 'M-3 -1.700 L3 4.300 M3 -1.700 L-3 4.300'; p.line(d, rim, 4.200); return p.line(d, cross, 1.700); } // dazed: only a cross
    if (glow) shine(p, 0, 0, 10, HOT, glow);
    p.cel(EYES[shape], [rim, rim, rim, white ?? rim, '#fff'], { w: 1.300, inside() {
      const g = -0.9 * way;
      p.fill(dot(g, 0.4, 4.500 * size, 4.900 * size), iris[0]); p.fill(dot(g, 0.8, 3.900 * size, 4.200 * size), iris[1]);
      p.fill(`M${g - 3.400 * size} ${1.600 * size} C${g - 2 * size} ${5.600 * size} ${g + 2 * size} ${5.600 * size} ${g + 3.400 * size} ${1.600 * size} C${g + 1.500 * size} ${3 * size} ${g - 1.500 * size} ${3 * size} ${g - 3.400 * size} ${1.600 * size} Z`, iris[2]);
      p.fill(slit ? `M${g} ${-4 * size} C${g + 1.700 * size} -1 ${g + 1.700 * size} 2 ${g} ${4.200 * size} C${g - 1.700 * size} 2 ${g - 1.700 * size} -1 ${g} ${-4 * size} Z` : dot(g, 0.3, 1.900 * size, 2.400 * size), rim);
      p.fill(dot(g - 1.700 * way, -1.500, 1.300 * size), '#ffffff'); p.fill(dot(g + 1.600 * way, 2.300, 0.650 * size), '#ffffff');
      if (lid) { p.fill(`M-9 -9 H10 V${lid[1]} L-9 ${lid[0]} Z`, lid[2]); p.line(`M-9 ${lid[0] + 0.3} L10 ${lid[1] + 0.3}`, rim, 1); if (lid[3]) p.line(`M-9 ${lid[0] - 0.9} L10 ${lid[1] - 0.9}`, lid[3], 0.5); }
    } });
  }, s * way, s);
}
// Two eyes. x1 is the one in front.
export const eyePair = (p, x1, x2, y, s, m, look) => { eye(p, x1, y, s * 0.94, -1, m, look); eye(p, x2, y, s, 1, m, look); };

// ---------- Iron ----------
export const scratches = (p, list, cols = IRON) => { for (const [x, y, l, h] of list) { p.line(`M${x} ${y} l${l} ${h}`, cols[1], 0.7); p.line(`M${x + 0.3} ${y + 0.6} l${l} ${h}`, cols[4], 0.4); } };
export const rivets = (p, list, cols = BRASS, r = 1.100) => { for (const [x, y] of list) rivet(p, x, y, r, cols); };
export const worn = (p, list) => { for (const [x, y, r] of list) { p.fill(`M${x - r * 1.700} ${y + r * 0.2} L${x - r * 0.6} ${y - r * 0.9} L${x + r * 0.7} ${y - r * 0.6} L${x + r * 1.800} ${y + r * 0.1} L${x + r * 0.8} ${y + r * 0.5} L${x + r * 0.4} ${y + r * 1.900} L${x - r * 0.5} ${y + r * 0.9} Z`, 'rgba(138,74,52,.45)'); pits(p, [[x, y, r * 0.6]], RUST); } };
// The leg of a beetle: a thigh, a knee and a thin foot. It starts inside the body.
export const beetleLeg = (p, x, y, flip, cols, s = 1) => p.at(x, y, 0, () => {
  const f = -y / s;
  p.cel(`M5.500 -6 L11 -5 C13 -1 14 ${f - 4} 16 ${f} H9.500 C9.500 ${f - 3} 8 2 5.500 -1 Z`, cols, { w: 1, sh: `M7 -7 C9 0 10.500 ${f - 3} 11.500 ${f + 1} H8 L4 -2 Z`, inside: () => { groove(p, [11, -2, 12, 2, 13.500, f - 2, 0.5], cols[1], cols[4]); p.line(`M8 ${f - 2} H17`, cols[0], 0.8); } });
  p.cel('M-5 -2 C0 -9 7 -10 11.500 -6 C13 -3.500 11 -.5 8 -1 C5 -3 2 -2 -1 2 Z', cols, { w: 1, sh: 'M-3 3 C1 -4 6 -5 13 -2.500 V5 H-3 Z', hi: 'M1 -5 C4 -7.500 7 -7.500 9 -6 L8 -5 C6 -6 4 -5.500 2 -3.800 Z' });
  rivet(p, 9.300, -3.500, 1.200, cols);
}, s * flip, s);
