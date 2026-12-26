// The berserker, drawn by hand: broad, wild and barefaced, with a mane, war paint and an axe as long as the body.
// simple: a woodcutter's axe and a small fur. lantern: the skull of a beast with horns, and an axe that is hot inside.
import { face } from './body.js';
import { edge, gem, NIGHT, strips, TRIM } from './bits.js';

const MANE = ['#1b1932', '#353154', '#524d76', '#7c77a2', '#b9b5d6'];
const SKIN = ['#6e2c24', '#b0644a', '#d08a62', '#efb686', '#ffdcb0'];
const FUR = ['#4a342e', '#8a6a58', '#b8987c', '#e6d0ac', '#fff4d8'];
const DARK_FUR = ['#1c1626', '#3a2e44', '#5a4a62', '#837088', '#bfa9b8'];
const HIDE = ['#2c1820', '#54302e', '#7e4c36', '#ac7444', '#dca86a'];
const IRON = ['#22263a', '#4c5670', '#7c8aa4', '#b9c9da', '#f4faff'];
const WOOD = ['#33191a', '#64362a', '#8e5636', '#be8248', '#e8b878'];
const BONE = ['#4e3434', '#a4846e', '#d6bc98', '#fff0d0', '#ffffff'];
const HEAT = ['#4a0a0e', '#d4260e', '#ff6a1e', '#ffc860', '#fff8d8'];
const PAINT = '#46bff0';

// ---------- The axes: held at (0, 0), pointing to the right, the edge looks down ----------
const plainAxe = (p) => {
  p.cel('M-17 -1.700 L48 -2.100 L48 2.100 L-17 1.700 Z', WOOD, { sh: 'M-18 .3 H50 V3 H-18 Z', inside: () => p.line('M-12 -3 L-10 3 M-8 -3 L-6 3 M7 -3 L9 3 M11 -3 L13 3', WOOD[0], 1) });
  p.cel('M33 -2 L36 -12 L45 -9.500 L45 -2 Z', IRON, { sh: 'M41 -13 H47 V0 H38 Z', hi: 'M37 -9.500 L42 -8 L41.500 -6.500 L36.500 -7.500 Z' });
  p.cel('M32 1 C32 9 27 15 19 18.500 C29 27.500 48 27.500 59 17.500 C52 14 48 9 47 1 Z', IRON, {
    sh: 'M30 0 H49 L51 8 C44 12 36 12 29 9 Z', hi: 'M19 18.500 C30 25.500 47 25.500 59 17.500 L55 15.500 C46 21.500 32 21.500 23.500 16.500 Z', inside: () => p.line('M36 8 L38.500 13 M43 7.500 L42 11', IRON[1], 1),
  });
  p.cel('M31 -3.800 H48.500 V4.200 H31 Z', IRON, { sh: 'M30 .5 H50 V6 H30 Z', hi: 'M32.500 -2.800 H40 V-1.500 H32.500 Z' });
  p.line('M35.500 -2.500 V3 M44 -2.500 V3', PAINT, 1.500);
};
const greatAxe = (p) => {
  p.cel('M-21 -2 L54 -2.500 L54 2.500 L-21 2 Z', NIGHT, { sh: 'M-22 .3 H56 V4 H-22 Z', inside: () => p.line('M-13 -3 L-11 3 M-9 -3 L-7 3 M8 -3 L10 3 M12 -3 L14 3 M16 -3 L18 3', TRIM[3], 1.300) });
  p.cel('M-20 -3 L-28 0 L-20 3 L-18 0 Z', IRON, { sh: 'M-29 .3 H-17 V4 H-29 Z' });
  p.cel('M35 -3 C35 -10 31 -15 23 -18.500 L33 -19.500 L35 -28 L42 -19.500 C49 -19 56 -21 62 -26 C61 -16 56 -9 54 -3 Z', NIGHT, { sh: 'M44 -30 L64 -28 V0 H41 Z', hi: 'M25 -18.300 L34 -18 L35.500 -25 L41 -17.500 C49 -16.500 56 -18.500 61 -23 L59 -18 C52 -14.500 44 -13.500 37 -15 Z' });
  p.cel('M33 2 C33 11 28 18 15 23.500 L26 25.500 L22 34 C39 40 60 35 73 20 L64 20.500 L68 12 C60 11.500 56 8 55 2 Z', NIGHT, {
    sh: 'M31 0 H57 L60 10 C50 16 38 16 28 13 Z', hi: 'M15 23.500 L26 25.500 L22 34 C39 40 60 35 73 20 L64 20.500 L66 16.500 C55 26 42 29 31 28 L32 22 L22 21 Z',
    inside() { for (const [c, w] of [[HEAT[1], 3.6], [HEAT[2], 2.2], [HEAT[4], 0.8]]) p.line('M44 6 L42 13 L47 17 L44 24 M47 17 L55 18 M42 13 L34 16', c, w); },
  });
  p.cel('M31 -5 H56 V5.200 H31 Z', IRON, { sh: 'M30 .6 H58 V7 H30 Z', hi: 'M33 -3.800 H50 V-2.400 H33 Z' });
  p.cel('M55 -4 L69 0 L55 4 Z', IRON, { sh: 'M54 .2 H70 L55 5 Z' });
  gem(p, 43.5, 0, 6.500, 6, HEAT, 1);
};
// flip: the edge looks up, so it does not come near the head when the axe rests on the shoulder.
const held = (draw) => (p, x, y, turn, flip) => p.at(x, y, turn, () => draw(p), 1, flip ? -1 : 1);

// ---------- The body ----------
const wrap = strips(HIDE, 4.4);
const guard = (p, x, y, t, L) => p.at(x, y, t, () => { // an iron guard over a strip of leather
  wrap(p, 0, 0, 0, L);
  p.cel(`M-2.500 -5 L${L - 2} -5.600 L${L} 0 L${L - 2} 5.600 L-2.500 5 L0 0 Z`, NIGHT, { sh: `M-4 .5 H${L + 1} V7 H-4 Z`, hi: `M0 -4 L${L - 4} -4.500 L${L - 4} -3 L1 -2.600 Z` });
  p.line(`M${L - 2.500} -5 L${L - 0.8} 0 L${L - 2.500} 5`, TRIM[3], 1.200);
});
const ARM = [4.8, 4.6, 3.9];
const legs = { trousers: HIDE, boot: HIDE, top: FUR };

function backFur(p, w, cols) {
  p.cel(`M-7 -32 L8 -32 L6 -8 L1 -2 L-3 -7 L-8 ${1 - w * 0.3} L-12 -6 L-${19 + w * 0.6} ${0 - w * 0.6} L-${19 + w * 0.5} -${8 + w * 0.5} L-${28 + w} -${7 + w * 1.2} C-22 -15 -16 -25 -7 -32 Z`, cols, {
    sh: `M-1 -33 L-8 -8 L-${16 + w * 0.6} ${0 - w * 0.5} L10 6 V-33 Z`, hi: `M-13 -25 C-17 -20 -21 -15 -${24 + w * 0.8} -${10 + w} C-20 -14 -16 -19 -13 -25 Z`, inside: () => p.line('M-8 -20 L-12 -12 M-13 -16 L-17 -10', cols[1], 1),
  });
}
function chest(p, belt) {
  p.cel('M-9 -18 L13 -18 L19 -6.500 L13 -9 L11 -3 L6 -8 L2 -2 L-3 -8 L-8 -3.500 L-10 -9 L-16 -6 Z', HIDE, { sh: 'M-17 -19 H-4 C-5 -12 -8 -7 -10 -2 H-17 Z M4 -16 L2 -1 L10 -1 L10 -14 Z M14 -16 L13 -5 H20 Z', inside: () => p.line('M-6 -14 L-8 -9 M9 -14 L11 -8', HIDE[1], 1) });
  p.cel('M-9 -33 L14 -33 C17 -27 15 -20 12.500 -15 L-8.500 -15 C-12 -21 -12 -28 -9 -33 Z', SKIN, { sh: 'M-13 -34 H-3 C-6 -27 -5 -20 -3 -14 H-13 Z M-13 -36 H18 V-27 C9 -24 -2 -24 -13 -27 Z', inside: () => p.line('M3 -25 V-17 M-2 -21 C0 -19.500 2 -20 3 -21.500 C4 -20 7 -19.500 9 -21', SKIN[1], 1) });
  p.line('M-9 -30 L11 -17', HIDE[0], 5); p.line('M-9 -30 L11 -17', HIDE[3], 3);
  p.cel('M-9.500 -19.500 C-2 -17.500 7 -17.500 13.500 -19.500 L13.500 -14.500 C6 -12.500 -2 -12.500 -9.800 -14.500 Z', HIDE, { sh: 'M-11 -16.500 C0 -14 7 -14 15 -16.500 V-10 H-11 Z' });
  belt();
}
const ruff = (p, cols) => p.cel('M-15 -33 L-19 -29 L-14 -28 L-17 -22 L-10 -24 L-9 -18.500 L-3.500 -23 L0 -18 L4 -23 L9 -18.500 L11 -24 L18 -21 L17 -27 L22 -28 L18 -33 C8 -37 -6 -37 -15 -33 Z', cols, {
  sh: 'M-20 -36 H24 V-28.500 C10 -25 -4 -25 -20 -29 Z', hi: 'M-13 -25.500 L-9 -26 L-8.500 -22 Z M-2 -24 L1 -24 L0 -20 Z M12 -25.500 L15.500 -25.500 L15.500 -23 Z', inside: () => p.line('M-6 -25 L-7 -21.500 M6 -25 L7 -21.500 M14 -27 L16 -24', cols[1], 1),
});
const furShoulder = (p, x, y, cols) => p.at(x, y, 0, () => p.cel('M-8 6 L-14 5 L-10.500 1 L-16 -3 L-9.500 -4.500 L-9 -10 L-3.500 -7.500 L1 -11 L3.500 -6 L9 -5 L6 -1 L7.500 4 L2.500 3.500 L0 8 L-3 4.500 Z', cols, {
  sh: 'M-16 1.500 C-6 -1 2 -1 10 0 V10 H-16 Z', hi: 'M-8 -5 L-7 -8 L-3.500 -5.500 L0 -8 L2 -5 L-2 -3.500 Z', inside: () => p.line('M-6 -1 L-7 3 M-1 0 L-1.500 4 M3.500 -2 L4 1', cols[1], 1),
}));

// ---------- The head ----------
function mane(p, w) {
  p.cel(`M6 -80 C-10 -86 -26 -80 -33 -70 L-${43 + w * 0.6} -${72 + w} L-39 -61 C-43 -56 -48 -52 -${55 + w * 0.8} -${50 + w * 1.2} L-44 -46 C-45 -39 -48 -34 -${53 + w * 0.8} -${28 + w * 1.2} L-41 -32 C-40 -26 -41 -21 -${43 + w * 0.6} -${15 + w * 0.9} L-31 -23 L-${27 + w * 0.3} -${12 + w * 0.4} L-19 -23 L-2 -30 Z`, MANE, {
    sh: `M-8 -66 C-22 -60 -28 -50 -30 -40 L-${43 + w * 0.6} -${26 + w} L-44 -12 L0 -14 V-60 Z M-${56 + w} -${49 + w} L-34 -56 L-42 -44 Z`, deep: 'M-14 -58 C-22 -46 -20 -34 -28 -20 L-14 -20 L0 -30 V-56 Z',
    hi: 'M-6 -80 C-18 -80 -26 -74 -31 -66 C-25 -70 -20 -71 -16 -70 C-14 -74 -11 -77 -6 -80 Z', inside: () => p.line('M-24 -62 C-30 -56 -34 -50 -36 -44 M-22 -48 C-26 -40 -30 -34 -34 -30', MANE[1], 1.200),
  });
}
const FRINGE_SHADE = 'M-16 -76 H30 V-51 L27 -52.500 L22 -48.500 L18.500 -54.500 L13 -48.800 L9 -55 L3 -48.500 L-1 -53.500 L-6.500 -44 L-8.500 -36 H-16 Z ';
function visage(p, mood, sharp) {
  face(p, { eye: ['#1c1a34', '#15508c', '#36a4ec', '#c4f2ff'], brow: '#2a2544', mood, skin: SKIN, strong: 1, sharp, blush: null, shadow: FRINGE_SHADE });
  p.line('M-6.500 -39.300 L-1 -37.400 M-5 -36.300 L-.5 -34.900 M22 -37.800 L18.500 -36.300', '#c4283c', 2.2); // war paint. Red, because blue looks like tears
  if (mood === 'calm') p.fill('M9.700 -37.600 L10.800 -40.400 L12 -37.900 Z', '#ffffff'); // one tooth
}
function fringe(p, w) {
  p.cel(`M-18.500 -40 C-24 -60 -14 -76 0 -80 L-6 -89 L8 -82.500 L12 -92 L17 -82 L29 -86 L26.500 -76 C34 -68 35 -54 31.500 -41 L28 -54.500 L22 -50.500 L18.500 -57 L13 -51 L9 -57.500 L3 -50.500 L-1 -56 L-7 -46 L-8.500 -36 L-13.500 -${27 - w * 0.3} L-15.500 -35 Z`, MANE, {
    sh: 'M-24 -42 C-21 -56 -16 -62 -9 -66 C-12 -54 -11 -42 -12.500 -24 L-20 -28 Z M3 -50 L8 -60 L12 -62 L13 -50 Z M22 -49 L24 -60 L31 -64 L36 -52 L31 -38 Z', hi: 'M12 -80 C19 -80 25 -76 28 -70 L22 -74 L17 -71 Z',
    inside() { p.fill('M-4 -88 C-6 -76 -4 -66 -2 -55 L4 -50 C5 -62 6 -72 9 -83 Z', '#f0ecf6'); p.fill('M4 -84 C2 -74 3 -62 3 -50 L6 -54 C6 -64 8 -74 10 -82 Z', '#c6c0da'); p.line('M15 -78 C16 -70 15 -64 14 -58 M22 -74 C23 -68 22 -62 21 -57 M-12 -66 C-14 -58 -14 -50 -14 -42', MANE[1], 1.100); },
  });
}
const braid = (p) => {
  p.cel('M-15 -38 C-11 -37 -8.500 -34 -9 -30 C-7.500 -27 -8 -23 -10.500 -21 L-11 -14 L-15 -20 C-17.500 -23 -17.500 -27 -16 -30 C-17.500 -33 -17 -36 -15 -38 Z', MANE, { w: 1, sh: 'M-13 -39 L-18 -30 L-16 -14 H-20 V-39 Z', inside: () => p.line('M-17 -31 L-8 -29', MANE[0], 1.300) });
  p.cel('M-17 -24 L-8 -23 L-8.500 -19.500 L-16.500 -20.500 Z', BONE, { w: 0.900, sh: 'M-18 -22 H-7 V-18 H-18 Z' });
};
function band(p) {
  p.line('M-19.500 -55 C-8 -64.500 18 -66 33 -58', HIDE[0], 6.200); p.line('M-19.500 -55 C-8 -64.500 18 -66 33 -58', HIDE[3], 3.800);
  gem(p, 14, -63.5, 5, 6, IRON, 1);
}
function skull(p) { // the skull of a beast, worn like a hat: its teeth stand over the forehead
  p.cel('M-13 -64 C-24 -66 -34 -74 -35 -87 C-35 -96 -30 -103 -22 -108 C-26 -97 -23 -89 -15 -85 C-10 -82 -7 -78 -6 -72 Z', BONE, { sh: 'M-20 -62 C-32 -68 -38 -80 -35 -94 C-31 -82 -22 -75 -7 -72 V-60 Z', hi: 'M-30 -94 C-29 -98 -27 -101 -25 -103 C-28 -95 -26 -90 -23 -86 Z', inside: () => p.line('M-31 -79 L-23 -84 M-24 -71 L-17 -79', BONE[1], 1.400) });
  p.cel('M29 -66 C40 -69 49 -77 50 -89 C50 -98 46 -105 39 -110 C42 -99 38 -91 31 -87 C26 -84 23 -80 22 -74 Z', BONE, { sh: 'M27 -62 C42 -68 52 -80 48 -98 C44 -84 36 -77 22 -74 Z', hi: 'M44 -97 C44 -100 43 -103 42 -104 C44 -96 41 -91 37 -87 Z', inside: () => p.line('M47 -81 L39 -86 M39 -72 L33 -81', BONE[1], 1.400) });
  p.fill('M-26 -103 L-22 -108 C-24 -101 -23 -98 -22 -95 L-28 -94 Z M43 -105 L39 -110 C41 -103 40 -99 39 -96 L45 -96 Z', HEAT[2]);
  p.cel('M-17 -58 C-22 -74 -10 -88 8 -89 C27 -89 37 -75 32 -58 L28.500 -52.500 L25.500 -59 L21.500 -51 L17.500 -59.500 L13 -52.500 L8.500 -59.500 L4 -51.500 L0 -59 L-5 -50.500 L-9 -57.500 L-13 -49 Z', BONE, {
    sh: 'M-22 -60 C-20 -72 -14 -78 -8 -80 C-12 -72 -12 -64 -13 -48 H-20 Z M24 -86 C30 -78 30 -66 27 -56 L34 -52 L38 -70 Z M-18 -61 C0 -66 18 -66 34 -61 V-58.500 C18 -63 0 -63 -18 -58 Z', hi: 'M-6 -78 C0 -84 6 -85.500 12 -85 L10 -81 C4 -81.500 -1 -79 -6 -74 Z',
    inside: () => p.line('M9 -90 L8 -83 L10.500 -79 L9 -74 M-14 -72 L-9 -73', BONE[1], 1.200),
  });
  for (const [x, way] of [[-3, 1], [20, -1]]) p.at(x, -70.5, way * 0.22, () => { p.cel('M-7 -1 C-6 -6.500 5 -7 7 -2 C6 4 -5 4.500 -7 -1 Z', NIGHT, { w: 0.9 }); p.fill('M-3.500 -1 C-2.500 -3.800 3 -4 4 -1.500 C3 1.500 -2.500 1.600 -3.500 -1 Z', HEAT[1]); p.fill('M-1.700 -1.200 C-1 -2.800 1.800 -2.900 2.300 -1.500 C1.700 .2 -1 .2 -1.700 -1.200 Z', HEAT[3]); });
}

// ---------- Poses ----------
const poses = (rest) => ({
  idle: { far: [[19, -21], [20, -15]], near: [[-14, -21], [-14, -17], rest], pull: 1 }, idle2: { far: [[19, -20], [20, -14]], near: [[-14, -20], [-14, -16], rest + 0.03], pull: 1 },
  walk1: { far: [[19, -21], [22, -17]], near: [[-15, -21], [-15, -18], rest - 0.05], pull: 1 }, walk2: { far: [[19, -21], [20, -15]], near: [[-14, -21], [-14, -17], rest], pull: 1 }, walk3: { far: [[17, -20], [15, -14]], near: [[-14, -21], [-13, -17], rest + 0.05], pull: 1 }, walk4: { far: [[19, -21], [20, -15]], near: [[-14, -21], [-14, -17], rest], pull: 1 },
  ready: { far: [[14, -20], [18, -18]], near: [[-21, -32], [-24, -38], -2.45] },
  strike: { far: [[25, -15], [28.6, -19.5]], near: [[4, -12], [18, -16], -0.32], both: true }, hold: { far: [[24, -13], [26.7, -15.7]], near: [[2, -10], [16, -13], -0.24], both: true }, // both hands on the axe for the blow
  cast: { far: [[21, -24], [25, -30]], near: [[-22, -32], [-26, -41], -2.25], pull: 1 }, fallen: { far: [[17, -14], [23, -6]], near: [[-15, -14], [-18, -11], -2.72] },
});

export const simple = {
  ...legs,
  far: { sleeve: SKIN, hand: SKIN, cuff: wrap, w: ARM }, near: { sleeve: SKIN, hand: SKIN, cuff: wrap, w: ARM, weapon: held(plainAxe), shoulder: (p, x, y) => furShoulder(p, x, y, FUR) },
  back: (p, w) => backFur(p, w, FUR),
  torso(p) { chest(p, () => p.cel('M1 -20 h6 v6 h-6 Z', IRON, { sh: 'M0 -17 h8 v4 h-8 Z' })); ruff(p, FUR); },
  head(p, w, mood) { mane(p, w); visage(p, mood, 0); fringe(p, w); band(p); braid(p); },
  poses: poses(-2.05),
};
export const lantern = {
  ...legs, trousers: NIGHT, boot: NIGHT, top: DARK_FUR,
  far: { sleeve: SKIN, hand: SKIN, cuff: guard, w: ARM },
  near: { sleeve: SKIN, hand: SKIN, cuff: guard, w: ARM, weapon: held(greatAxe), shoulder(p, x, y) {
    furShoulder(p, x, y, DARK_FUR);
    p.at(x, y, 0, () => { // iron jaws over the fur
      p.cel('M-9 1 L-19 -9 L-10 -8 L-11 -16 L-3 -9.500 C3 -10 7 -6 7.500 -1 L4 3 L2.500 -.5 L-.5 4 L-3 0 L-6 4.500 Z', NIGHT, { sh: 'M-20 -8 C-8 -5 0 -5 9 -3 V6 H-12 Z', hi: 'M-7 -6.500 C-4 -8.500 1 -8 3 -5.500 L-1 -5 Z' });
      p.line('M-17.500 -8 L-8.500 .5 L-6 3.300 L-3 -1.200 L-.5 2.800 L2.500 -1.700 L4 1.700 L6.800 -1.200', TRIM[3], 1.200);
    });
  } },
  back: (p, w) => { backFur(p, w, DARK_FUR); },
  torso(p) {
    chest(p, () => { p.cel('M-3 -22 L11 -22 L12.500 -16 L8 -10 L4 -12.500 L0 -10 L-4.500 -16 Z', NIGHT, { sh: 'M4 -23 H14 V-8 H4 Z' }); edge(p, 'M-3.500 -16 L0 -11 L4 -13.500 L8 -11 L11.500 -16', 1); gem(p, 4, -17.5, 3.800, 3.800, HEAT, 0.900); });
    p.line('M-4 -23 C0 -26 -2 -29 1 -31 M12 -24 C9 -26 10 -29 8 -31', PAINT, 1.800);
    ruff(p, DARK_FUR);
  },
  head(p, w, mood) { mane(p, w); visage(p, mood, 1); fringe(p, w); skull(p); braid(p); },
  poses: poses(-2.12),
};
export const axe = held(greatAxe);
