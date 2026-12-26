// The crabs of the Sunken Meadow with fine detail: Mud Crab, Pinch and Two-Claw Tom. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { BARK, BONE, GOLD, MOUTH, PETAL, SLATE, STONE, WOOD, oval, press } from './beast-kit.js';
import { dot, groove, grooves, pits, rivet, stitches } from './fine.js';
import { fang, spread, thorn } from './fine-parts.js';
import { bone, eye, flower, jointed, mossy, reed, wet } from './fine-meadow-parts.js';

const CRAB = ['#4a1424', '#8c2c30', '#cc5238', '#f58c50', '#ffd59c'];
const BLUE = ['#0e1e4a', '#1e4488', '#3674c0', '#66b0ec', '#d2f2ff'];
const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// A leg of two parts: a thigh, and a shin that ends in a point.
const leg = (p, x, flip, cols, s = 1) => p.at(x, -9 * s, 0, () => {
  p.cel('M9 -8 C13 -9 16 -6 16.500 -2 L17.500 9.500 C14 6 11.500 1 9 -2 Z', cols, { w: 0.9, sh: 'M13 -9 C14 -2 15 4 17 10 H9 V-2 Z', inside() { p.fill('M12 4 H20 V11 H12 Z', cols[0]); p.line('M14.500 -5 L15.500 1', cols[4], 0.6); } });
  p.cel('M-3 -4 C3 -9 9 -10 13 -7 C14 -4 12 -2 9 -2 C5 -3 2 0 0 4 Z', cols, { w: 0.9, sh: 'M-3 2 C3 -4 9 -5 14 -4 V5 H-3 Z', inside: () => groove(p, [10, -9, 9, -6, 10.500, -2, 0.6], cols[1], cols[4]) });
}, flip * s, s);
// The rings of an arm.
const rings = (p, cols) => (l) => grooves(p, [0.3, 0.62].map((k) => [l * k, -6, l * k + 1.4, 0, l * k, 6, 0.6]), cols[1], cols[4]);

// A claw. The wrist is at (0, 0) and it reaches to the left. open: from 0 to 1.
const claw = (p, x, y, s, turn, cols, open = 0.4, more, flip = 1) => p.at(x, y, turn, () => {
  p.at(-9, 2, -open * 0.55, () => p.cel('M3 -5 C-6 1 -14 1 -23 -4 C-22 7 -9 13 3 7 Z', cols, { sh: 'M-24 2 C-14 6 -4 5 5 0 V14 H-24 Z', deep: 'M-20 5 C-12 9 -4 8 5 4 V14 H-20 Z', inside() {
    p.fill('M-26 -6 H-19 C-18 -1 -18 2 -16 6 H-26 Z', cols[0]);
    for (const [a, l, w] of [[-17.500, 3.500, 1.700], [-13.500, 4.500, 2], [-9, 4, 1.900], [-5, 3, 1.700]]) p.fill(`M${a - w} -3 C${a - w} ${l * 0.4} ${a + w} ${l * 0.4} ${a + w} -3 Z`, BONE[2]), p.fill(`M${a - w} -4 C${a - w} ${l * 0.2} ${a + w * 0.4} ${l * 0.2} ${a + w * 0.4} -4 Z`, BONE[3]);
    pits(p, [[-10, 5, 0.7], [-5, 6.500, 0.6], [-3, 3, 0.6]], cols[1], cols[4]);
  } }));
  p.cel('M5 -2 C5 -11 -6 -17 -17 -16 C-29 -15 -37 -8 -36 3 C-31 -3 -25 -5 -18 -2 C-15 4 -12 9 -4 9 C2 8 5 4 5 -2 Z', cols, {
    sh: 'M-37 4 C-30 -8 -18 -8 -10 -2 C-4 2 2 0 7 -6 V11 H-38 Z', deep: 'M-15 1 C-10 5 -2 5 7 -1 V11 H-16 Z', hi: 'M-30 -8.500 C-26 -13 -19 -14.700 -12 -13.700 L-15 -11.600 C-20 -11.800 -25 -10.500 -29 -7 Z',
    inside() {
      p.fill('M-38 -5 L-33 -6.500 C-33 -3 -32 -1 -29 -.5 L-34 5 H-38 Z', cols[0]); p.line('M-34.500 -4 C-33.500 -6 -32.500 -7 -31.500 -8', cols[3], 0.6); // a dark, hard tip
      grooves(p, [[-26, -5.500, -21, -8, -14, -5, 0.8], [-9, -15, -6, -11, -7, -7, 0.8], [-12, 1, -8, 3.500, -3, 3, 0.7]], cols[1], cols[4]);
      pits(p, [[-5, -9, 1.200], [-10, -6, 0.9], [-1.500, -6.500, 0.8], [-6, -4, 0.7], [-13, -9.500, 0.7], [-2, -11, 0.7], [-17.500, -7.500, 0.6], [0, -2, 0.7]], cols[1], cols[4]);
      p.line('M-9 7 C-5 8.300 0 7.500 3 4', cols[3], 0.7); // light from the ground
      wet(p, [[-22, -12.500, 1]]);
    },
  });
  for (const [a, b, k] of [[-22, -15.700, -0.35], [-15, -16.400, -0.05], [-8, -15.300, 0.35]]) p.at(a, b, k, () => p.cel('M-1.700 .8 C-1.300 -2.600 1.300 -2.600 1.700 .8 Z', cols, { w: 0.7, sh: 'M.3 -3 H2 V1 H.3 Z' })); // knuckles
  p.cel('M1 -7.500 C4.500 -8 6.500 -5 6.500 -1 C6.500 3 5 6 1.500 6.500 C3 2 3 -3 1 -7.500 Z', cols, { w: 0.8, sh: 'M3 0 H8 V8 H0 Z', inside: () => p.line('M3.300 -6 C5 -4 5.300 -2 5 0', cols[4], 0.6) }); // the wrist lies around the arm
  more?.();
}, s * flip, s);
// The round bump that an eye sits in. It has no edge below: there it goes over into the shell.
const bump = (p, x, y, s, cols, inside) => {
  p.cel(oval(x, y, s, s * 1.040), cols, {
    sh: `M${x + s * 0.3} ${y - s * 1.200} C${x + s * 0.85} ${y - s * 0.3} ${x + s * 0.75} ${y + s * 0.6} ${x - s * 0.1} ${y + s * 1.200} H${x + s * 1.300} V${y - s * 1.200} Z`, hi: oval(x - s * 0.45, y - s * 0.72, s * 0.28, s * 0.13),
  });
  p.fill(`M${x - s * 0.8} ${y + s * 0.62} C${x - s * 0.5} ${y + s * 0.75} ${x + s * 0.5} ${y + s * 0.75} ${x + s * 0.8} ${y + s * 0.62} C${x + s * 0.8} ${y + s * 1.350} ${x - s * 0.8} ${y + s * 1.350} ${x - s * 0.8} ${y + s * 0.62} Z`, cols[3]);
  p.line(`M${x - s * 0.62} ${y + s * 0.86} C${x - s * 0.2} ${y + s * 1.100} ${x + s * 0.2} ${y + s * 1.100} ${x + s * 0.62} ${y + s * 0.86}`, cols[2], 0.9);
  inside?.();
};
// The mouth of a crab: small plates at its sides. teeth: [x, long], from above.
function maw(p, x, y, w, m, cols, teeth) {
  p.line(`M${x - w - 1.500} ${y - 2} C${x - w - 2.500} ${y} ${x - w - 1.500} ${y + 2} ${x - w} ${y + 3} M${x + w + 1.500} ${y - 2.500} C${x + w + 2.500} ${y} ${x + w + 1.500} ${y + 2} ${x + w} ${y + 3}`, cols[1], 0.9);
  if (m.out) return p.line(`M${x - w * 0.6} ${y + 2.500} C${x - w * 0.3} ${y - 0.5} ${x + w * 0.3} ${y - 0.5} ${x + w * 0.6} ${y + 2.500}`, cols[0], 1.500);
  const h = m.open ? w * 0.95 : w * 0.42;
  p.cel(`M${x - w} ${y - 1} C${x - w * 0.4} ${y + 1.200} ${x + w * 0.4} ${y + 1.200} ${x + w} ${y - 1.700} C${x + w * 0.9} ${y + h * 1.150} ${x - w * 0.9} ${y + h * 1.250} ${x - w} ${y - 1} Z`, [cols[0], MOUTH[1], MOUTH[0], MOUTH[1], '#fff'], { w: 1, inside() {
    if (m.open) { p.fill(oval(x, y + h * 0.85, w * 0.5, h * 0.32), '#d85a68'); p.fill(oval(x - w * 0.1, y + h * 0.75, w * 0.25, h * 0.12), '#ff9aa0'); }
    for (const [a, l] of teeth) { p.fill(`M${x + a - 1.500} ${y - 2} H${x + a + 1.500} L${x + a + 0.2} ${y + l} Z`, BONE[2]); p.fill(`M${x + a - 1.500} ${y - 2} H${x + a + 0.5} L${x + a + 0.1} ${y + l - 0.6} Z`, BONE[3]); }
  } });
  if (!m.open) p.line(`M${x - w * 0.4} ${y + h * 1.050 + 1.200} C${x - w * 0.1} ${y + h * 1.050 + 1.900} ${x + w * 0.2} ${y + h * 1.050 + 1.900} ${x + w * 0.45} ${y + h * 1.050 + 1}`, cols[2], 0.9);
}
const brow = (p, x1, y1, x2, y2, h, cols) => p.cel(`M${x1} ${y1} L${x2} ${y2} L${x2 - 0.5} ${y2 - h} C${(x1 + x2) / 2} ${(y1 + y2) / 2 - h * 1.300} ${x1 + (x2 - x1) * 0.25} ${y1 - h * 0.9} ${x1} ${y1} Z`, [cols[0], cols[0], cols[1], cols[2], cols[4]], { w: 0.7, hi: `M${x1} ${y1 - h * 0.7} L${x2} ${y2 - h} L${x2} ${y2 - h * 0.7} Z` });

// ---------- Mud Crab ----------
export function mudCrab(p, m) { // a garden on its back, and one claw that is far too big
  const [r, b] = both(m);
  for (const x of [15, 9]) leg(p, x, 1, CRAB, x > 10 ? 0.92 : 1);
  for (const x of [-14, -9]) leg(p, x, -1, CRAB, x < -10 ? 0.92 : 1);
  jointed(p, 15, -13, 25, -13, 5, CRAB, 10.2, rings(p, CRAB)); claw(p, 25, -14 - b * 3, 0.48, 0.55, CRAB, 0.5, null, -1);
  const hand = [-21 - r * 10 - b * 6, -13 - b * 10 - r * 2];
  jointed(p, -13, -12, ...hand, 7, CRAB, 18.6, rings(p, CRAB));
  press(p, m, () => {
    reed(p, 18, -27, 13, 0.36, 0.9); reed(p, 13, -30, 15, 0.1, 0.9);
    p.cel('M-23 -10 C-25 -25 -14 -33 2 -33 C18 -33 27 -24 25 -10 L22 -7.500 L19 -7 L15 -4.800 L11 -5.200 L7 -3.600 L2 -4.200 L-3 -3.600 L-8 -4.600 L-13 -5 L-17 -7 L-20 -7.500 Z', CRAB, {
      sh: 'M8 -35 C18 -24 18 -12 8 -1 H28 V-35 Z M-25 -9 C-8 -4 10 -5 27 -12 V0 H-25 Z', deep: 'M20 -27 C24 -20 22 -11 17 -3 H28 V-28 Z M-16 -5 C0 -3 12 -4 27 -9 V0 H-16 Z', hi: 'M-20 -18 C-18.500 -23 -16 -25.500 -13 -27 L-15 -22 L-17 -17 Z',
      inside() {
        pits(p, [[15, -14, 1.500], [19, -18, 1.100], [11, -10, 1], [20, -12, 0.9], [16, -8.500, 0.8], [8, -17, 0.8], [12, -19, 0.9], [-18, -10, 0.9], [-15.500, -7.500, 0.7], [5, -7.500, 0.7], [22, -15, 0.7]], CRAB[1], CRAB[4]);
        grooves(p, [[-21, -11, -10, -5.500, 4, -7, 0.7], [24, -13, 17, -7, 8, -6.500, 0.7]], CRAB[1], CRAB[4]); // the edge of the shell
        p.line('M22.500 -10 C24 -16 22.500 -22 19 -26', CRAB[3], 0.8); wet(p, [[-19, -15, 0.8]]);
      },
    });
    mossy(p, 'M-13 -31 C-4 -38 16 -37 24 -23 L22.500 -19.500 L20 -22 L18 -18 L15.500 -22.500 L13 -18.500 L10.500 -23.500 L8 -21 L5.500 -25.500 L2 -23.500 L0 -27 L-4 -25.500 L-7 -28 L-11 -27.500 Z', spread(6, 25, -34, -22, 5, 3.600, 0.95, (x) => x * 0.02), 'M4 -29 C12 -32 20 -29 26 -22 L16 -16 H0 Z');
    flower(p, 13.500, -30.500, 1.050, PETAL); flower(p, 19, -25, 0.62, BONE); p.cel('M5 -34.500 C3.500 -38 6 -40 8.500 -38.500 C10 -36 8.500 -34 5 -34.500 Z', STONE, { w: 0.8, sh: 'M7 -40 H11 V-33 H5 Z' }); // a pebble
    // Its own face: round, bright eyes on stalks, and it is very sure of itself.
    bump(p, -13.500, -28.500, 6.800, CRAB); bump(p, 0.500, -28.500, 7.400, CRAB, () => pits(p, [[6, -27, 0.6]], CRAB[1], CRAB[4]));
    for (const [x, rx, ry, way] of [[-14, 4.300, 4.900, 1], [0, 4.700, 5.300, -1]]) eye(p, x, -28.800, rx, ry, m, { way, rim: CRAB[0], iris: ['#1f7a52', '#4cc486', '#c8f8a8'], lid: CRAB, inner: -0.3, outer: -0.82 });
    if (!m.out) { brow(p, -19.500, -34.500, -9.500, -31.500, 2.600, CRAB); brow(p, 6, -35.300, -4.500, -31.700, 2.800, CRAB); }
    for (const x of [-15.500, 3.500]) p.fill(oval(x, -16.500, 2.200, 1.200), 'rgba(255,214,150,.5)');
    maw(p, -5.500, -14.500, 6.800, m, CRAB, [[-3.600, 3.600], [3, 3.800]]);
  });
  claw(p, ...hand, 0.86, 0.12 + b * 0.55 - r * 0.12, CRAB, m.out ? 0 : r ? 0.1 : 0.7 + b * 0.5);
}

// ---------- Pinch ----------
const PLANKS = ['M-33 -28.500 C-14 -33 20 -33.500 47 -31', 'M-32 -36 C-10 -42 24 -42 49 -40', 'M-26 -45 C-6 -49 24 -48 50 -49'];
export function pinch(p, m) { // lives under a boat that somebody turned over
  const [r, b] = both(m);
  for (const x of [30, 22, 13]) leg(p, x, 1, CRAB, 1.05);
  for (const x of [-18, -10]) leg(p, x, -1, CRAB, 1.05);
  const hand = [-29 - r * 9 - b * 5, -14 - b * 8 - r];
  jointed(p, -18, -13, ...hand, 8.500, CRAB, 20.4, rings(p, CRAB));
  bone(p, [29, -14], [38, -13 - b * 3], 4, 3.200, CRAB, rings(p, CRAB));
  press(p, m, () => {
    p.cel('M-24 -9 C-28 -24 -18 -32 0 -32 H28 C38 -28 38 -14 32 -8 L27 -6.500 L23 -4.500 L18 -5 L13 -3.400 L7 -4 L1 -3.200 L-5 -4 L-11 -4 L-16 -6 L-20 -6.500 Z', CRAB, {
      sh: 'M8 -34 C14 -22 12 -10 4 -1 H42 V-34 Z M-28 -8 C-10 -3 14 -4 40 -10 V0 H-28 Z', deep: 'M-28 -27 C-10 -31 20 -31 42 -26 V-34 H-28 Z M26 -28 C31 -20 28 -10 22 -2 H42 V-28 Z', hi: 'M-22.500 -13 C-23 -18 -21.500 -21 -19.500 -23 L-20 -12 Z',
      inside() {
        grooves(p, [[14, -26, 17, -17, 12, -7, 0.9], [23, -26, 26, -17, 21, -7, 0.8], [-22, -10, -8, -5, 6, -6.500, 0.7], [34, -12, 24, -6.500, 10, -6, 0.7]], CRAB[1], CRAB[4]);
        pits(p, [[18, -13, 1.500], [22, -17, 1], [9, -10, 1], [30, -16, 1.100], [28, -11, 0.8], [10, -19, 0.9], [18, -20, 0.8], [-21, -10.500, 0.8], [4, -8, 0.7], [15, -9, 0.7], [33, -20, 0.8]], CRAB[1], CRAB[4]);
        wet(p, [[-21, -19, 0.8], [15, -23, 0.7]], CRAB[4]);
      },
    });
    reed(p, 24, -46, 13, 0.25); reed(p, 29, -45, 9, 0.5);
    p.cel('M-33 -27 C-33 -44 -20 -53 -4 -53 L30 -51 C38 -51 44 -54 50 -58 C50 -44 48 -33 44 -23 C20 -28 -10 -30 -33 -27 Z', WOOD, {
      sh: 'M-34 -32 C-10 -37 20 -36 52 -32 V-20 H-34 Z', deep: 'M34 -53 C39 -44 38 -34 34 -22 H53 V-60 Z', hi: 'M-28 -38 C-25 -46 -17 -50 -8 -50.800 L-13 -48 C-19 -46 -23 -42 -25 -37 Z',
      inside() {
        // Planks, each with its own grain, nails, and the green that the water left.
        for (const d of PLANKS) { p.line(d, WOOD[0], 1.200); p.at(0, 1.100, 0, () => p.line(d, WOOD[4], 0.5)); }
        p.line('M-8 -46.500 V-39.500 M22 -40.500 V-33 M34 -47.500 V-41 M-19 -37.500 V-32', WOOD[0], 1);
        grooves(p, [[-28, -40, -20, -42.500, -11, -42.500, 0.5], [-4, -44, 6, -45.500, 16, -44, 0.5], [22, -45, 28, -45.500, 32, -44.500, 0.4], [-29, -33.500, -24, -35, -20, -34.500, 0.4], [-14, -36.500, 0, -38, 12, -36.500, 0.5], [-4, -34.500, 8, -35.500, 18, -34.500, 0.4], [26, -37, 34, -38, 44, -36.500, 0.5], [28, -34, 36, -34.500, 45, -33.500, 0.4], [-16, -48, -4, -50.500, 8, -49.800, 0.5], [38, -45, 43, -45.500, 48, -45.500, 0.4]], WOOD[1], WOOD[4]);
        p.fill(oval(-2, -42, 1.800, 1), WOOD[0]); p.line('M-5 -42 C-4 -44 0 -44 1.500 -42 C0 -40 -4 -40 -5 -42 Z', WOOD[1], 0.5); // a knot
        for (const [x, y] of [[-10, -41.500], [-6, -44.500], [20, -38.500], [24, -36], [32, -43], [36, -45.500], [-21, -35], [-17, -34]]) { p.fill(dot(x, y, 0.75), SLATE[1]); p.fill(dot(x - 0.2, y - 0.2, 0.3), SLATE[4]); }
        p.fill('M-36 -29 L-28 -31.500 L-22 -29.500 L-15 -32 L-6 -30 L4 -32.500 L12 -30.500 L22 -32 L30 -29.500 L40 -31 L48 -28 V-20 H-36 Z', 'rgba(48,96,70,.42)');
      },
    });
    p.cel('M3 -47.500 L18.500 -45.500 L16.500 -35.500 L2 -37.500 Z', BARK, { w: 1, sh: 'M10 -48 H20 V-34 H8 Z', inside() { grooves(p, [[5, -44, 10, -43.500, 16, -42.500, 0.5], [4, -41, 9, -40, 15, -39.500, 0.5]], BARK[0], BARK[4]); for (const [x, y] of [[5.300, -45.300], [16, -43.500], [4.300, -39.500], [14.500, -38]]) rivet(p, x, y, 0.9, SLATE); } }); // a patch
    p.cel('M-35 -25 C-34 -30 -10 -32 45 -26 L46 -21 C20 -26 -10 -27 -34 -22 Z', WOOD, { w: 1, sh: 'M-36 -24.500 C-10 -29 20 -28 47 -22.500 V-18 H-36 Z', inside() { p.line('M-33.500 -25.500 C-10 -29.800 20 -28.800 44 -25', WOOD[4], 0.6); stitches(p, -28, -25, -8, -27, 3, WOOD[0], 2.500); stitches(p, 6, -26.500, 40, -23.500, 5, WOOD[0], 2.500); } }); // the edge of the boat
    mossy(p, 'M-10 -52 C-3 -58 15 -57.500 23 -51 L21 -46.500 L18 -49 L15.500 -44 L12.500 -48.500 L9 -46.500 L6 -49.500 L2.500 -46 L-1 -49.500 L-5 -48 Z', spread(-7, 22, -54.500, -48.500, 5, 3.400, 0.95), 'M6 -55 L24 -53 L14 -44 Z');
    // Its own face: it looks out from under its roof, one eye more shut than the other.
    p.fill('M-25 -24 C-14 -29 6 -29 20 -25 L18 -22 C6 -25.500 -12 -25.500 -24 -21 Z', 'rgba(60,14,34,.45)');
    eye(p, -17, -17.500, 4.700, 5, m, { way: 1, rim: CRAB[0], iris: ['#16687a', '#3cb8b4', '#c0fff0'], lid: CRAB, inner: -0.05, outer: -0.45 });
    eye(p, -2.500, -17.800, 5.300, 5.800, m, { way: -1, rim: CRAB[0], iris: ['#16687a', '#3cb8b4', '#c0fff0'], lid: CRAB, inner: -0.35, outer: -0.8 });
    if (!m.out) { brow(p, -23, -23, -11.500, -19.700, 2.600, CRAB); brow(p, 4.500, -25.300, -8, -21.300, 2.900, CRAB); }
    maw(p, -10, -9.800, 6.800, m, CRAB, [[-3.800, 2.500], [-0.500, 3.300], [3.500, 2.600]]);
  });
  claw(p, 38, -13 - b * 3, 0.7, 0.45, CRAB, 0.5, null, -1);
  claw(p, ...hand, 1.02, 0.1 + b * 0.65 - r * 0.1, CRAB, m.out ? 0 : r ? 0.1 : 0.7 + b * 0.5);
}

// ---------- Two-Claw Tom ----------
export function twoClawTom(p, m) { // an old fighter, and both of them are the big one
  const [r, b] = both(m);
  for (const x of [26, 19, 11]) leg(p, x, 1, BLUE, 1.05);
  for (const x of [-18, -10]) leg(p, x, -1, BLUE, 1.05);
  const left = [-31 - r * 9, -17 - b * 19 + r * 2], right = [31 - r * 5, -18 - b * 19];
  jointed(p, -18, -14, ...left, 9.500, BLUE, 25.8, rings(p, BLUE)); jointed(p, 20, -14, ...right, 9.500, BLUE, 25.8, rings(p, BLUE));
  const band = () => p.cel('M-5.500 -17.300 C-3 -17.800 0 -16.500 2 -14.500 C5 -7 5.500 3 4 10.200 C1 11.500 -2 11.600 -5 11 C-3 2 -3 -8 -5.500 -17.300 Z', SLATE, { w: 1, sh: 'M-.5 -18 C2 -8 2 4 0 13 H8 V-18 Z', hi: 'M-4 -15.500 L-2.300 -15 C-1 -10 -.8 -5 -1 -1 L-2.200 -1 C-2.200 -7 -2.700 -11 -4 -15.500 Z', inside() { p.line('M1.500 -14.500 C4 -6 4.300 3 3 10', SLATE[4], 0.5); p.fill('M-6 6 L-2 7 L1 5.500 L6 7 V13 H-6 Z', 'rgba(138,74,52,.45)'); for (const [x, y] of [[0.3, -10], [1.200, -2], [0.6, 6]]) rivet(p, x, y, 1.100, GOLD); p.line('M-3 1 l2.500 1.500 M-2.800 3 l2 1.200', SLATE[1], 0.6); } });
  claw(p, ...right, 1.02, 0.35 - b * 0.5 + r * 0.1, BLUE, m.out ? 0 : 0.5 + b * 0.6, band, -1);
  press(p, m, () => {
    for (const [x, y, l, w, a] of [[-15, -34, 9, 4, -0.5], [20, -33, 12, 4.500, 0.600], [-4, -39, 13, 4.500, -0.15], [9, -39, 15, 4.500, 0.200]]) thorn(p, x, y, l, w, a, BONE, (len, wide) => grooves(p, [[-wide, -len * 0.25, 0, -len * 0.15, wide, -len * 0.25, 0.5], [-wide, -len * 0.5, 0, -len * 0.4, wide, -len * 0.5, 0.4]], BONE[1], '#ffffff'));
    p.cel('M-28 -11 C-31 -30 -18 -41 2 -41 C22 -41 34 -30 31 -11 L27 -8.500 L23 -7.500 L18 -5 L13 -5.500 L7 -3.800 L1 -4.400 L-5 -4 L-11 -5 L-16 -6.500 L-21 -7.500 Z', BLUE, {
      sh: 'M10 -43 C24 -28 22 -12 8 0 H36 V-43 Z M-32 -10 C-10 -4 14 -5 36 -14 V1 H-32 Z', deep: 'M24 -36 C30 -26 28 -12 20 -2 H36 V-36 Z M-18 -6 C0 -3 16 -4 36 -10 V1 H-18 Z', hi: 'M-24.500 -20 C-23 -29 -17 -35 -9 -37.500 L-14 -32.500 L-19 -27 L-21 -19 Z',
      inside() {
        grooves(p, [[8, -40, 19, -34, 24, -21, 1], [13, -27, 18, -22, 18, -14, 0.8], [-26, -12, -10, -6, 6, -7.500, 0.8], [30, -14, 21, -8, 9, -7, 0.8], [4, -40, 5, -37, 3, -34, 0.7]], BLUE[1], BLUE[4]);
        pits(p, [[14, -32, 1.100], [25, -16, 1], [10, -23, 0.9], [22, -12, 0.9], [27, -22, 0.8], [-23, -13, 0.9], [-19.500, -10, 0.8], [6, -9.500, 0.7], [17, -10, 0.8], [-9, -38, 0.7]], BLUE[1], BLUE[4]);
        p.line('M28.500 -12 C30 -20 28 -28 23 -34', BLUE[3], 0.9); wet(p, [[-15, -34.500, 0.9]]);
        for (const [a, s] of [[[9, -14.500, 13, -12, 18.500, -7.500], 0], [[16.500, -15.500, 14, -11, 10.500, -7], 0]]) { groove(p, [...a, 1.200], BLUE[1], BLUE[4]); p.line(`M${a[0]} ${a[1]} Q${a[2]} ${a[3]} ${a[4]} ${a[5] + s}`, '#c4e4f8', 0.8); } // an old scar
      },
    });
    for (const [x, y, s] of [[14, -34, 2.400], [20, -30, 3.400], [25, -23, 2.800], [22.500, -26, 1.700]]) { // barnacles
      p.cel(`M${x - s} ${y + s * 0.7} L${x - s * 0.5} ${y - s * 0.8} H${x + s * 0.5} L${x + s} ${y + s * 0.7} C${x + s * 0.4} ${y + s} ${x - s * 0.4} ${y + s} ${x - s} ${y + s * 0.7} Z`, BONE, { w: 0.8, sh: `M${x + s * 0.1} ${y - s} H${x + s * 1.200} V${y + s} H${x + s * 0.2} Z`, inside: () => p.line(`M${x - s * 0.3} ${y - s * 0.6} L${x - s * 0.55} ${y + s} M${x + s * 0.1} ${y - s * 0.6} L${x + s * 0.15} ${y + s} M${x + s * 0.35} ${y - s * 0.6} L${x + s * 0.65} ${y + s}`, BONE[1], 0.5) });
      p.fill(oval(x, y - s * 0.75, s * 0.52, s * 0.28), BONE[0]); p.line(`M${x - s * 0.4} ${y - s * 0.9} H${x + s * 0.3}`, BONE[4], 0.4);
    }
    // His own face: one burning eye under a thick brow, and an old plate of iron over the other.
    bump(p, -15.500, -30, 7.600, BLUE); bump(p, 0.500, -30, 8.200, BLUE);
    eye(p, -16, -30, 5, 5.700, m, { way: 1, rim: BLUE[0], iris: ['#a01c24', '#ee5a34', '#ffd27a'], lid: BLUE, inner: 0, outer: -0.6, size: 0.68 });
    if (!m.out) brow(p, -23, -36.500, -9.500, -31, 3.600, BLUE);
    p.line('M-20 -37 C-13 -38 -5 -36 2 -32 C10 -31 20 -26 28 -17', WOOD[0], 2.900); p.line('M-20 -37 C-13 -38 -5 -36 2 -32 C10 -31 20 -26 28 -17', WOOD[2], 1.500);
    p.cel('M-6.500 -34.500 C-2 -38.500 6 -38.500 8.500 -33.500 C8.500 -27 5 -23 1 -21.800 C-4 -23 -7 -28 -6.500 -34.500 Z', SLATE, { sh: 'M2 -38 C5 -32 3 -26 -1 -21 H10 V-39 Z', hi: 'M-4.500 -33.500 C-3 -35.500 -1 -36.300 1 -36.300 L-1.500 -33 L-3.500 -30 Z', inside() { grooves(p, [[-4, -27, 0, -29, 6.500, -28.500, 0.6], [0, -36, 2.500, -34, 2, -31.500, 0.6]], SLATE[1], SLATE[4]); p.fill('M-6 -26 L-2 -25 L2 -26.500 L7 -25 V-20 H-6 Z', 'rgba(138,74,52,.4)'); for (const [x, y] of [[-3.800, -32], [5.800, -32.500], [1, -24.500]]) rivet(p, x, y, 0.8, GOLD); } });
    maw(p, -8, -16, 9, m, BLUE, [[-6, 3], [-2.500, 4], [4.500, 4.200]]);
    fang(p, -17.500, -14, -6, 1.700, -0.2); // one tooth stands up from below
  });
  claw(p, ...left, 1.08, 0.12 + b * 0.8 - r * 0.15, BLUE, m.out ? 0 : r ? 0.1 : 0.6 + b * 0.6, band);
}
