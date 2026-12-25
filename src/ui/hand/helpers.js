// Those who fight along, drawn by hand: Burr the frost badger, the toadlings and Old Croaker. They face right, with their feet at (0, 0).
// Each is a function (p, m), like the monsters in beasts.js. m: sq pressed down, step: the legs apart, up: off the ground, open: the mouth
import { pen } from './pen.js';
import { oval } from './bits.js';

export const HELPER_POSES = {
  idle: { sq: 0, step: 0, up: 0, open: 0 }, idle2: { sq: 1, step: 0, up: 0, open: 0 },
  walk1: { sq: 0, step: 1, up: 1, open: 0 }, walk2: { sq: 1.3, step: -1, up: 0, open: 0 },
  ready: { sq: 2.4, step: 0, up: 0, open: 0 }, strike: { sq: -1, step: 0.8, up: 2, open: 1 },
};
export function helperPoseAt({ time = 0, walking = false, swing = 0 }) {
  const p = 1 - swing;
  if (swing > 0 && p < 0.14) return 'ready';
  if (swing > 0 && p < 0.65) return 'strike';
  if (walking) return time * 7 % 2 < 1 ? 'walk1' : 'walk2';
  return time % 1 < 0.5 ? 'idle' : 'idle2';
}

const COAT = ['#1e2034', '#40465e', '#646c86', '#8f98b0', '#ccd4e2'];
const BLACK = ['#0c0c18', '#1a1a2c', '#2a2b42', '#42455f', '#777c98'];
const WHITE = ['#3a3a50', '#9c9eb2', '#d0d4e0', '#fbfbff', '#ffffff'];
const ICE = ['#123a78', '#2a78c8', '#58b8f2', '#b4ecff', '#ffffff'];
const TOAD = ['#1c3a18', '#3a6a26', '#5c9434', '#8cc446', '#d4f084'];
const OLD_TOAD = ['#10302c', '#1f5048', '#327060', '#4f967a', '#9ed4a8'];
const BELLY = ['#5a5030', '#a89a68', '#d2c690', '#f4ecc0', '#fffbe0'];
const VENOM = ['#20480c', '#4a9a14', '#8edc28', '#d8ff66', '#ffffff'];
const MOSS = ['#2c3816', '#55682a', '#80983c', '#b4c85a', '#e4f094'];
const BONE = ['#4e4034', '#a4926e', '#d8c898', '#fff4d0', '#ffffff'];
const MAW = ['#3a1028', '#6a1a34', '#6a1a34', '#8a2440', '#ff8a8a'];

const pressed = (p, m, draw) => p.at(0, -m.up, 0, draw, 1 + m.sq * 0.014, 1 - m.sq * 0.026);

// ---------- Burr ----------
function badger(p, m) {
  const paw = (x, lift, cols) => p.at(x, -lift, 0, () => {
    p.cel('M-5 -11 L5 -11 L5 -4 C9 -4 11 -2 10.500 0 L-5.500 0 C-7 -3 -6 -7 -5 -11 Z', cols, { sh: 'M-7 -2.200 H12 V2 H-7 Z M-7 -12 H-1.500 V0 H-7 Z' });
    for (const c of [4, 7.500, 10.500]) p.fill(`M${c - 1.200} -1.600 L${c + 2.400} .8 L${c - 1.400} .8 Z`, WHITE[3]);
  });
  const s = m.step * 4;
  paw(-10 + s, m.step < 0 ? 2 : 0, [BLACK[0], BLACK[0], BLACK[0], BLACK[1], BLACK[2]]); paw(16 - s, m.step > 0 ? 2 : 0, [BLACK[0], BLACK[0], BLACK[0], BLACK[1], BLACK[2]]);
  paw(-18 - s, m.step > 0 ? 2.500 : 0, BLACK); paw(8 + s, m.step < 0 ? 2.500 : 0, BLACK); // the fur hangs over them, so they grow out of the body
  pressed(p, { ...m, up: m.up + 2 }, () => {
    p.cel('M-22 -18 C-30 -27 -38 -27 -43 -23 L-37 -21 L-43 -16 L-36 -15.500 L-38 -9 C-31 -8 -25 -10 -20 -13 Z', COAT, { sh: 'M-45 -17 C-34 -18 -28 -17 -20 -16 V-6 H-45 Z' });
    for (const [x, y, l, w, t] of [[-17, -25, 13, 4.4, -0.5], [-8, -28, 20, 5.2, -0.18], [2, -27, 15, 4.4, 0.18]]) p.at(x, y, t, () => p.cel(`M${-w} 4 L${-w} ${-l * 0.6} L0 ${-l} L${w} ${-l * 0.5} L${w} 4 Z`, ICE, { sh: `M.8 ${-l - 1} L${w + 2} ${-l * 0.5} V5 H.8 Z`, hi: `M${-w * 0.7} 0 V${-l * 0.55} L${-w * 0.2} ${-l * 0.75} V0 Z` }));
    p.cel('M-27 -10 C-31 -21 -21 -31 -6 -31 C11 -31 23 -25 24 -13 C24 -6 19 -5 14 -5.500 L11 -2.500 L7 -5 L2 -2 L-2 -5 L-7 -2 L-11 -5 L-16 -2 L-19 -5 C-24 -5 -26 -7 -27 -10 Z', COAT, {
      sh: 'M-32 -14 C-14 -8 8 -9 26 -14 V0 H-32 Z', deep: 'M-32 -9 C-14 -4 8 -5 26 -9 V0 H-32 Z', hi: 'M-20 -23 C-15 -28 -7 -29 0 -28.500 L-3 -25.500 C-9 -26 -14 -24 -18 -20 Z',
      inside: () => { p.line('M-21 -17 L-23 -13 M-13 -20 L-15 -15 M-4 -20 L-5 -15 M5 -20 L5 -15', COAT[1], 1.300); },
    });
  });
  p.at(17 + m.open * 5, -19 - m.up + m.sq, m.open ? -0.14 : m.sq * 0.03, () => {
    if (m.open) p.cel('M-3 4 C2 14 12 15 18 10 L19 2 Z', WHITE, { sh: 'M-4 9 H20 V17 H-4 Z', inside: () => { p.fill('M0 3 C4 11 12 12 16.500 8 L18 1 Z', MAW[1]); p.fill('M4 8 C8 6 12 6 14 8 L11 11 H6 Z', '#ff7a88'); } });
    p.cel('M-7 -13 C-11 -19 -7 -24 -2 -22 C2 -21 2 -17 1 -14 Z', BLACK, { sh: 'M-3 -24 H4 V-12 H-6 Z' }); p.fill('M-6 -16 C-7 -19 -5 -21 -3 -20 C-1 -19 -1 -17 -2 -15 Z', WHITE[2]);
    p.cel('M-13 2 L-10 -3 L-13.500 -6 C-11 -14 -4 -17 3 -17 C11 -17 17 -12 21 -7 C25.500 -6 27.500 -3 26 0 C24.500 4 17 6 11 6 L6 10 L4 6.500 L-1 10 L-3 6 L-9 8 L-8 3 Z', WHITE, { sh: 'M-14 4 C0 2 16 3 28 -2 V12 H-14 Z' });
    p.fill('M-13.500 -6 C-10 -14 -4 -15.500 1 -14.500 C9 -13 15 -8 19.500 -3.500 C15 -1.500 9 -2.500 4 -3 C-2 -3.500 -8 -1 -11.500 1.500 L-10 -3 Z', BLACK[1]);
    p.fill(oval(5.500, -8, 5, 4.600), '#ffffff'); p.fill(oval(6.800, -7.600, 3.700, 4.200), '#123a78'); p.fill('M3.500 -6.500 H10.300 C10 -3.800 4 -3.800 3.500 -6.500 Z', '#58c8ff'); p.fill('M4.200 -10.600 h2.300 v2.300 h-2.300 Z', '#ffffff');
    p.line('M-1.500 -14.500 L11.500 -10.800', BLACK[0], 3); // grumpy
    p.cel(oval(24.500, -5, 3.300, 2.700), BLACK, { w: 0.8, hi: oval(23.600, -6, 1.200, 0.700) });
    if (m.open) { for (const x of [10, 14.500, 19]) p.fill(`M${x - 1.700} 4.500 H${x + 1.700} L${x} 9 Z`, '#ffffff'); } else { p.line('M12 3 C16 4 20 3 22.500 .5', BLACK[1], 1.500); p.fill('M17 2.500 L20 1.800 L19 5.500 Z', '#ffffff'); }
  }, 1.060);
}

// ---------- The toads ----------
const cap = (p, x, y, s, turn) => p.at(x, y, turn, () => {
  p.cel('M-2.200 2 L-1.800 -7 H2 L2.600 2 Z', BONE, { w: 1, sh: 'M.4 -8 H4 V3 H0 Z' });
  p.cel('M-8.500 -6 C-8.500 -16 8.500 -16.500 9 -6 C4.500 -4 -4.500 -4 -8.500 -6 Z', VENOM, { sh: 'M3 -16 C7 -10 4 -7 -1 -5 L11 -3 V-16 Z', hi: 'M-5.500 -8 C-5 -11.500 -3 -13 -.5 -13 L-2.500 -9 Z', inside() { p.fill(oval(4.200, -8, 1.600, 1.300), '#ffffff'); p.fill(oval(0.500, -10.500, 1.100, 1), '#ffffff'); } });
}, s);
function toad(p, m, cols, old) {
  const s = m.step * 3;
  p.cel(`M${14 - s} 0 L${13 - s} -10 L${23 - s} -10 L${22 - s} -3 C${26 - s} -3 ${28 - s} -1.500 ${28 - s} 0 Z`, [cols[0], cols[1], cols[1], cols[1], cols[2]]); // the far front leg
  pressed(p, m, () => {
    if (old) { cap(p, -19, -32, 1.1, -0.45); cap(p, 0, -39, 0.75, 0.28); cap(p, -9, -39, 1.35, -0.1); } else { cap(p, -12, -30, 0.95, -0.25); cap(p, -3, -32, 0.62, 0.2); }
    // the body and the head are one lump, with two humps for the eyes
    p.cel('M-25 -5 C-30 -17 -26 -31 -12 -35 C-6 -36.500 -2 -36 1 -35 C2 -42 12 -43 14 -36.500 C17 -41.500 26 -40 26 -32.500 C30 -28 31 -19 28 -12 C27 -6 25 -2 20 -1 L-17 -1 C-21 -1 -24 -2 -25 -5 Z', cols, {
      sh: 'M-32 -16 C-20 -8 6 -4 32 -14 V2 H-32 Z', deep: 'M-32 -9 C-20 -3 6 -1 32 -7 V2 H-32 Z', hi: 'M-21 -22 C-20 -28 -15 -31.500 -9 -32 L-11 -28.500 C-15 -27 -18 -24 -19 -19 Z',
      inside() {
        p.fill('M4 -14 C12 -12 22 -13 30 -19 V2 H2 C-2 -4 -1 -10 4 -14 Z', BELLY[3]); p.fill('M2 -5 C12 -2 22 -3 30 -8 V2 H0 Z', BELLY[2]);
        for (const [x, y, r] of [[-17, -14, 2.600], [-9, -20, 2], [-10, -10, 1.700], [-21, -8, 1.600]]) { p.fill(oval(x, y, r), cols[1]); p.fill(oval(x - 0.300, y - 0.500, r * 0.650), cols[4]); }
        if (old) { p.fill('M-30 -20 C-24 -38 -10 -40 0 -38 L-3 -30 L-7 -33 L-9 -25 L-13 -30 L-16 -20 L-20 -26 L-23 -16 Z', MOSS[2]); p.fill('M-26 -26 C-20 -37 -10 -39 -3 -37 L-6 -33.500 L-10 -35 L-13 -31 L-17 -32 L-20 -27 Z', MOSS[3]); }
      },
    });
    for (const [x, y, k] of [[7.500, -34.500, 1], [20, -33.500, 0.920]]) p.at(x, y, 0, () => { // heavy golden eyes
      p.cel(oval(0, 0, 5.600, 5.400), ['#3a2408', '#c87a14', '#f0a820', '#ffdc4a', '#fff6b0'], { w: 1, sh: 'M-7 1.500 H7 V7 H-7 Z' });
      p.fill(oval(1, 0.800, 3.400, 2.500), '#1c1420'); p.fill('M-1.700 -1.500 h1.900 v1.900 h-1.900 Z', '#ffffff');
      p.cel('M-6.600 0 C-6.600 -8 6.600 -8 6.600 0 C4 -2 -3 -2.800 -6.600 0 Z', cols, { w: 1, hi: 'M-4 -3.500 C-2.500 -5.500 .5 -5.800 2 -5 L-1 -3.800 Z' });
    }, k);
    if (old) p.line('M9 -27.500 L14 -23.500 M13.500 -28 L9.500 -23', BELLY[3], 1.500); // an old scar
    if (m.open) p.cel('M-2 -21 C8 -18 20 -20 30 -25 C31 -14 25 -6 14 -6 C5 -6 -1 -13 -2 -21 Z', MAW, { inside() {
      p.fill('M6 -8 C10 -14 20 -14 24 -9 L18 -4 H10 Z', '#ff7a88'); if (old) for (const [x, y] of [[3, -19.500], [25, -22]]) p.fill(`M${x - 2.200} ${y - 2} L${x + 2.200} ${y - 2} L${x} ${y + 6} Z`, '#ffffff');
    } });
    else { p.line('M-1 -18 C5 -14.500 20 -15.500 29 -22.500', cols[0], 1.900); p.line('M-1 -18 C-2.500 -19 -3 -20.500 -2.500 -22', cols[0], 1.700); if (old) p.fill('M4 -16.500 L8 -15.700 L6 -10.500 Z M21 -17.800 L25 -20 L24.500 -13.500 Z', '#ffffff'); }
  });
  p.at(0, -Math.max(0, m.up - 1), 0, () => p.cel('M-26 0 C-28 -12 -19 -19 -11 -15 C-4 -12 -4 -6 -7 -3.500 C-3 -4 1 -2.500 1 0 Z', cols, { sh: 'M-29 -5 C-20 -3 -12 -4 -6 -8 L3 -4 V2 H-29 Z', hi: 'M-22 -9 C-21 -13 -17 -15 -13 -14 L-17 -11 Z' })); // the strong back leg
  p.cel(`M${4 + s} 0 L${4.500 + s} -7 C${4 + s} -14 ${14 + s} -14 ${13.500 + s} -7 L${13 + s} -4 C${17 + s} -4.500 ${20 + s} -2.500 ${20 + s} 0 Z`, cols, { sh: `M${2 + s} -2.500 H${22 + s} V2 H${2 + s} Z M${10.500 + s} -14 H${17 + s} V-3 H${9.500 + s} Z` });
}

export const HELPERS = {
  badger: { draw: badger, scale: 0.94 },
  toadling: { draw: (p, m) => toad(p, m, TOAD, false), scale: 0.78 },
  croaker: { draw: (p, m) => toad(p, m, OLD_TOAD, true), scale: 1.62 },
};
export function paintHelper(ctx, kind, pose) {
  const { draw, scale } = HELPERS[kind];
  ctx.save();
  ctx.scale(scale, scale);
  draw(pen(ctx, { lw: scale > 1.2 ? 1 : 1.25 }), HELPER_POSES[pose]);
  ctx.restore();
}
