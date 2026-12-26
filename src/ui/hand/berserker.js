// The berserker, drawn by hand: broad, wild and barefaced, with a mane, war paint and an axe as long as the body.
// simple: a woodcutter's axe and a small fur. lantern: the skull of a beast with horns, and an axe that is hot inside.
import { face } from './body.js';
import { edge, gem, NIGHT, strips, TRIM } from './bits.js';
import { dot, grooves, pits, rivet, shine, stitches, tufts } from './fine.js';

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
const PAINT_DARK = '#123a5c';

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
const GRIP = ['#170c18', '#3c1a26', '#6c2c30', '#a04a3a', '#d88858'];
const greatAxe = (p) => {
  p.cel('M-21 -2 L54 -2.500 L54 2.500 L-21 2 Z', NIGHT, { sh: 'M-22 .3 H56 V4 H-22 Z', inside() { p.line('M14 -1.200 H31', NIGHT[4], 0.7); grooves(p, [[14, 0.4, 22, 1, 31, 0.2, 0.5]], NIGHT[0]); } });
  p.cel('M-16 -2.700 H12 V2.700 H-16 Z', GRIP, { w: 0.9, sh: 'M-17 .5 H13 V4 H-17 Z', inside() { for (let x = -15; x < 13; x += 3.4) { p.line(`M${x} -3.500 L${x + 2.200} 3.500`, GRIP[0], 0.9); p.line(`M${x + 1} -2.400 L${x + 1.800} -.4`, GRIP[4], 0.6); } } }); // a grip of leather, wound around
  for (const x of [-17, 12.500]) p.cel(`M${x} -3.400 H${x + 2.600} V3.400 H${x} Z`, TRIM, { w: 0.8, sh: `M${x - 1} .5 H${x + 4} V5 H${x - 1} Z` });
  p.cel('M-20 -3 L-28 0 L-20 3 L-18 0 Z', IRON, { sh: 'M-29 .3 H-17 V4 H-29 Z', hi: 'M-25 -.6 L-20.500 -2.200 L-20 -.8 Z' });
  // The small blade at the back.
  p.cel('M35 -3 C35 -10 31 -15 23 -18.500 L33 -19.500 L35 -28 L42 -19.500 C49 -19 56 -21 62 -26 C61 -16 56 -9 54 -3 Z', NIGHT, { sh: 'M44 -30 L64 -28 V0 H41 Z', hi: 'M25 -18.300 L34 -18 L35.500 -25 L41 -17.500 C49 -16.500 56 -18.500 61 -23 L59 -18 C52 -14.500 44 -13.500 37 -15 Z',
    inside() { p.line('M38 -12 C44 -10.500 50 -11 55 -13.500', TRIM[2], 0.9); p.line('M35.700 -24.500 L41.300 -17.200 C49 -16.200 56 -18.200 61 -22.700', '#d8e4ff', 0.6); grooves(p, [[44, -10, 45, -7, 44, -4, 0.6], [49, -10, 50, -7, 49, -4, 0.6]], NIGHT[0], NIGHT[4]); } });
  // The big one: worn at the edge, with a golden line and signs, and hot inside.
  p.cel('M33 2 C33 11 28 18 15 23.500 L26 25.500 L22 34 C27 36 32 36.900 37 37.100 L38.500 34.800 L40.500 37 C48 36.500 55 33.700 61 30 L61.300 27 L64 28 C67 25.600 70 23 73 20 L64 20.500 L68 12 C60 11.500 56 8 55 2 Z', NIGHT, {
    sh: 'M31 0 H57 L60 10 C50 16 38 16 28 13 Z', deep: 'M31 0 H57 L57.500 5 C49 9.500 39 9.500 31.500 7 Z', hi: 'M15 23.500 L26 25.500 L22 34 C39 40 60 35 73 20 L64 20.500 L66 16.500 C55 26 42 29 31 28 L32 22 L22 21 Z',
    inside() {
      p.line('M23.500 33.200 C40 37.500 58 32.500 70.500 21', '#e6eeff', 0.9); // the sharp edge
      p.line('M30 26.200 C41 27.600 54 24 64 15.500', TRIM[1], 1.500); p.line('M30 25.800 C41 27.200 54 23.600 64 15.100', TRIM[3], 0.7);
      grooves(p, [[29, 30, 32, 31.500, 36, 31.300, 0.5], [44, 30.500, 48, 30.500, 52, 28.500, 0.5], [57, 26, 60, 24.500, 62.500, 22, 0.5]], NIGHT[2]);
      shine(p, 45, 15, 15, '255,90,20', 0.55);
      for (const [c, w] of [[HEAT[1], 3.2], [HEAT[2], 1.9], [HEAT[4], 0.7]]) p.line('M44 6 L42 13 L47 17 L44 23 M47 17 L55 18 L58 15 M42 13 L34 16 L32 19 M50 17.500 L51.500 12.500', c, w);
      pits(p, [[37, 20, 0.7], [54, 13, 0.7], [39, 9, 0.6]], NIGHT[0], NIGHT[4]);
    },
  });
  p.cel('M31 -5 H56 V5.200 H31 Z', IRON, { sh: 'M30 .6 H58 V7 H30 Z', hi: 'M33 -3.800 H50 V-2.400 H33 Z', inside() { p.line('M36.200 -6 V6 M50.800 -6 V6', IRON[1], 0.8); grooves(p, [[51.500, 3, 53, 1, 55, 2.500, 0.5]], IRON[1]); } });
  for (const [x, y] of [[33.500, -2.700], [33.500, 3], [53.500, -2.700], [53.500, 3]]) rivet(p, x, y, 0.9, TRIM);
  p.cel('M55 -4 L69 0 L55 4 Z', IRON, { sh: 'M54 .2 H70 L55 5 Z', hi: 'M56 -2.700 L64 -.6 L56 -.8 Z' });
  gem(p, 43.5, 0, 6.500, 6, HEAT, 1); p.line('M40.500 -.5 L43.500 -4 L43.500 4', HEAT[4], 0.5);
};
// Short, for one hand.
const hatchet = (p) => {
  p.cel('M-9 -1.700 L31 -2 L31 2 L-9 1.700 Z', NIGHT, { sh: 'M-10 .3 H32 V3 H-10 Z' });
  p.cel('M-7 -2.400 H7 V2.400 H-7 Z', GRIP, { w: 0.8, inside() { for (let x = -6; x < 8; x += 3) p.line(`M${x} -3 L${x + 1.800} 3`, GRIP[0], 0.8); } });
  p.cel('M-8.500 -2.600 L-13 0 L-8.500 2.600 Z', TRIM, { w: 0.8 });
  p.cel('M19 -2 L20 -11 L25 -8 L30 -2 Z', IRON, { sh: 'M25 -12 H32 V0 H23 Z' });
  p.cel('M17 1 C17 7 13 11 6 14 L14 15.500 L12 21 C24 24 36 20 43 11 L37 11 L39 6 C34 5.500 32 3.500 31.500 1 Z', NIGHT, { sh: 'M16 0 H33 L35 6 C29 10 21 10 15 8 Z', hi: 'M6 14 L14 15.500 L12 21 C24 24 36 20 43 11 L37 11 C31 17 23 18 17 17 L18 13.500 L11 13 Z', inside() {
    p.line('M13 20.200 C24 22.600 34 19 41 11.800', '#e6eeff', 0.8); p.line('M17 16 C24 17 31 14.500 36 9.500', TRIM[3], 0.7); for (const [c, w] of [[HEAT[1], 2.4], [HEAT[2], 1.4], [HEAT[4], 0.6]]) p.line('M25 3 L24 8 L27 10.500 L25 14 M24 8 L19 10', c, w); } });
  p.cel('M17 -3.200 H32 V3.300 H17 Z', IRON, { sh: 'M16 .4 H33 V5 H16 Z', hi: 'M18.500 -2.300 H27 V-1.200 H18.500 Z' }); gem(p, 24.500, 0, 3.700, 3.600, HEAT, 0.8);
};
// A charm on a cord always hangs straight down, whatever the axe does.
const charm = (p) => { p.line('M0 0 C-1 3 1 5 0 8', TRIM[1], 1.200); p.fill(dot(0, 8.500, 1.700), PAINT_DARK); p.fill(dot(-0.2, 8.200, 1.100), PAINT); p.cel('M-1.800 10 C-1.500 14 -.5 17 1.500 19 C2.300 16 2.300 13 1.800 10 Z', BONE, { w: 0.8, sh: 'M.5 9 H4 V20 H1 Z' }); };
// flip: the edge looks up, so it does not come near the head when the axe rests on the shoulder.
const held = (draw, hangs = null) => (p, x, y, turn, flip) => {
  p.at(x, y, turn, () => draw(p), 1, flip ? -1 : 1);
  if (hangs !== null) p.at(x + Math.cos(turn) * hangs, y + Math.sin(turn) * hangs, 0, () => charm(p));
};

// ---------- The body ----------
const wrap = strips(HIDE, 4.4);
const guard = (p, x, y, t, L) => p.at(x, y, t, () => { // an iron guard over a strip of leather
  wrap(p, 0, 0, 0, L);
  p.cel(`M-2.500 -5 L${L - 2} -5.600 L${L} 0 L${L - 2} 5.600 L-2.500 5 L0 0 Z`, NIGHT, { sh: `M-4 .5 H${L + 1} V7 H-4 Z`, hi: `M0 -4 L${L - 4} -4.500 L${L - 4} -3 L1 -2.600 Z` });
  p.line(`M${L - 2.500} -5 L${L - 0.8} 0 L${L - 2.500} 5`, TRIM[3], 1.200); rivet(p, 0.5, 0, 0.8, TRIM); p.line(`M2 -1.500 L${L - 4} 1.500`, NIGHT[4], 0.5);
});
const ARM = [4.8, 4.6, 3.9];
const legs = { trousers: HIDE, boot: HIDE, top: FUR };

function backFur(p, w, cols) {
  p.cel(`M-7 -32 L8 -32 L6 -8 L1 -2 L-3 -7 L-8 ${1 - w * 0.3} L-12 -6 L-${19 + w * 0.6} ${0 - w * 0.6} L-${19 + w * 0.5} -${8 + w * 0.5} L-${28 + w} -${7 + w * 1.2} C-22 -15 -16 -25 -7 -32 Z`, cols, {
    sh: `M-1 -33 L-8 -8 L-${16 + w * 0.6} ${0 - w * 0.5} L10 6 V-33 Z`, hi: `M-13 -25 C-17 -20 -21 -15 -${24 + w * 0.8} -${10 + w} C-20 -14 -16 -19 -13 -25 Z`, inside: () => tufts(p, [[-6, -26, 0.95, 0.5], [-12, -20, 1, 0.7], [-7, -18, 1, 0.4], [-18, -14, 1, 0.8], [-12, -12, 1.100, 0.5], [-20, -8, 1, 0.7], [-7, -9, 1, 0.3], [-14, -5, 1, 0.5]], [cols[1], cols[1], cols[2], cols[3], cols[4]]),
  });
}
function chest(p, belt) {
  p.cel('M-9 -18 L13 -18 L19 -6.500 L13 -9 L11 -3 L6 -8 L2 -2 L-3 -8 L-8 -3.500 L-10 -9 L-16 -6 Z', HIDE, { sh: 'M-17 -19 H-4 C-5 -12 -8 -7 -10 -2 H-17 Z M4 -16 L2 -1 L10 -1 L10 -14 Z M14 -16 L13 -5 H20 Z', inside() { grooves(p, [[-6, -15, -8, -11, -9, -6, 0.8], [-1, -14, -2, -9, -3, -5, 0.7], [9, -15, 11, -11, 11.500, -6, 0.8], [5, -13, 5.500, -9, 6, -6, 0.6], [14, -15, 16, -11, 17, -8, 0.7]], HIDE[0], HIDE[4]); } });
  p.cel('M-9 -33 L14 -33 C17 -27 15 -20 12.500 -15 L-8.500 -15 C-12 -21 -12 -28 -9 -33 Z', SKIN, { sh: 'M-13 -34 H-3 C-6 -27 -5 -20 -3 -14 H-13 Z M-13 -36 H18 V-27 C9 -24 -2 -24 -13 -27 Z', inside: () => p.line('M3 -25 V-17 M-2 -21 C0 -19.500 2 -20 3 -21.500 C4 -20 7 -19.500 9 -21', SKIN[1], 1) });
  p.line('M-9 -30 L11 -17', HIDE[0], 5); p.line('M-9 -30 L11 -17', HIDE[3], 3); stitches(p, -8.500, -30.700, 11, -18, 7, HIDE[4]); stitches(p, -9, -28.700, 10.500, -16, 7, HIDE[1]);
  p.cel('M-9.500 -19.500 C-2 -17.500 7 -17.500 13.500 -19.500 L13.500 -14.500 C6 -12.500 -2 -12.500 -9.800 -14.500 Z', HIDE, { sh: 'M-11 -16.500 C0 -14 7 -14 15 -16.500 V-10 H-11 Z', inside() { stitches(p, -9, -18.300, -3, -17.500, 3, HIDE[4]); stitches(p, 9, -17.600, 13, -18.200, 2, HIDE[4]); } });
  belt();
}
const ruff = (p, cols) => p.cel('M-15 -33 L-19 -29 L-14 -28 L-17 -22 L-10 -24 L-9 -18.500 L-3.500 -23 L0 -18 L4 -23 L9 -18.500 L11 -24 L18 -21 L17 -27 L22 -28 L18 -33 C8 -37 -6 -37 -15 -33 Z', cols, {
  sh: 'M-20 -36 H24 V-28.500 C10 -25 -4 -25 -20 -29 Z', hi: 'M-13 -25.500 L-9 -26 L-8.500 -22 Z M-2 -24 L1 -24 L0 -20 Z M12 -25.500 L15.500 -25.500 L15.500 -23 Z', inside: () => tufts(p, [[-12, -31.500, 0.85, 0.3], [-5, -32.500, 0.85, 0.1], [3, -32.500, 0.85], [11, -32, 0.85, -0.2], [17, -30, 0.8, -0.4], [-14, -26, 0.9, 0.4], [-8.500, -26.500, 0.95, 0.2], [-1, -26.500, 1], [6, -26.500, 1, -0.1], [13, -26, 0.9, -0.3]], [cols[1], cols[1], cols[2], cols[3], cols[4]]),
});
const furShoulder = (p, x, y, cols) => p.at(x, y, 0, () => p.cel('M-8 6 L-14 5 L-10.500 1 L-16 -3 L-9.500 -4.500 L-9 -10 L-3.500 -7.500 L1 -11 L3.500 -6 L9 -5 L6 -1 L7.500 4 L2.500 3.500 L0 8 L-3 4.500 Z', cols, {
  sh: 'M-16 1.500 C-6 -1 2 -1 10 0 V10 H-16 Z', hi: 'M-8 -5 L-7 -8 L-3.500 -5.500 L0 -8 L2 -5 L-2 -3.500 Z', inside: () => tufts(p, [[-7, -5.500, 0.8, 0.4], [0, -6.500, 0.8], [5, -4, 0.75, -0.3], [-9, 0, 0.85, 0.5], [-3, -1, 0.9, 0.1], [3, 0.500, 0.8, -0.2]], [cols[1], cols[1], cols[2], cols[3], cols[4]]),
}));

// ---------- The head ----------
function mane(p, w) {
  p.cel(`M6 -80 C-10 -86 -26 -80 -33 -70 L-${43 + w * 0.6} -${72 + w} L-39 -61 C-43 -56 -48 -52 -${55 + w * 0.8} -${50 + w * 1.2} L-44 -46 C-45 -39 -48 -34 -${53 + w * 0.8} -${28 + w * 1.2} L-41 -32 C-40 -26 -41 -21 -${43 + w * 0.6} -${15 + w * 0.9} L-31 -23 L-${27 + w * 0.3} -${12 + w * 0.4} L-19 -23 L-2 -30 Z`, MANE, {
    sh: `M-8 -66 C-22 -60 -28 -50 -30 -40 L-${43 + w * 0.6} -${26 + w} L-44 -12 L0 -14 V-60 Z M-${56 + w} -${49 + w} L-34 -56 L-42 -44 Z`, deep: 'M-14 -58 C-22 -46 -20 -34 -28 -20 L-14 -20 L0 -30 V-56 Z',
    hi: 'M-6 -80 C-18 -80 -26 -74 -31 -66 C-25 -70 -20 -71 -16 -70 C-14 -74 -11 -77 -6 -80 Z', inside: () => grooves(p, [[-10, -76, -24, -76, -34, -70, 0.9], [-12, -71, -26, -68, -38, -57, 1.1], [-16, -64, -30, -58, -46, -51, 1.2], [-14, -58, -28, -52, -38, -44, 1], [-15, -52, -28, -44, -46, -32, 1.3], [-14, -47, -26, -38, -36, -28, 1.1], [-14, -42, -24, -32, -36, -20, 1.2], [-12, -36, -20, -28, -27, -17, 1]], MANE[0], MANE[4]),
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
    inside() { p.fill('M-4 -88 C-6 -76 -4 -66 -2 -55 L4 -50 C5 -62 6 -72 9 -83 Z', '#f0ecf6'); p.fill('M4 -84 C2 -74 3 -62 3 -50 L6 -54 C6 -64 8 -74 10 -82 Z', '#c6c0da'); grooves(p, [[15, -79, 17, -68, 13, -54, 0.9], [22, -76, 25, -66, 22, -54, 0.9], [28, -70, 31, -60, 30, -48, 0.8], [-10, -70, -14, -58, -14.500, -42, 1], [-6, -62, -10, -54, -10, -40, 0.8], [10, -78, 11, -68, 9, -60, 0.7]], MANE[0], MANE[4]); grooves(p, [[0, -80, 0, -68, 1, -56, 0.6], [5, -80, 4, -68, 4.500, -56, 0.6]], '#a8a0c4'); },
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
  p.cel('M-13 -64 C-24 -66 -34 -74 -35 -87 C-35 -96 -30 -103 -22 -108 C-26 -97 -23 -89 -15 -85 C-10 -82 -7 -78 -6 -72 Z', BONE, { sh: 'M-20 -62 C-32 -68 -38 -80 -35 -94 C-31 -82 -22 -75 -7 -72 V-60 Z', hi: 'M-30 -94 C-29 -98 -27 -101 -25 -103 C-28 -95 -26 -90 -23 -86 Z', inside: () => grooves(p, [[-34, -84, -29, -84, -24.500, -89, 0.9], [-32, -78, -27, -79, -21.500, -84.500, 0.9], [-28.500, -73, -23, -75, -17.500, -82, 0.9], [-23, -68.500, -17, -72, -12, -79, 0.9], [-33, -90, -30, -90, -26, -93, 0.7]], BONE[1], BONE[4]) });
  p.cel('M29 -66 C40 -69 49 -77 50 -89 C50 -98 46 -105 39 -110 C42 -99 38 -91 31 -87 C26 -84 23 -80 22 -74 Z', BONE, { sh: 'M27 -62 C42 -68 52 -80 48 -98 C44 -84 36 -77 22 -74 Z', hi: 'M44 -97 C44 -100 43 -103 42 -104 C44 -96 41 -91 37 -87 Z', inside: () => grooves(p, [[49, -86, 44, -86, 38, -91, 0.9], [46.500, -79, 41, -81, 34, -87, 0.9], [41.500, -73.500, 36, -77, 30, -84, 0.9], [35, -69, 30, -73, 26, -79, 0.9]], BONE[1], BONE[4]) });
  p.fill('M-26 -103 L-22 -108 C-24 -101 -23 -98 -22 -95 L-28 -94 Z M43 -105 L39 -110 C41 -103 40 -99 39 -96 L45 -96 Z', HEAT[2]);
  p.cel('M-17 -58 C-22 -74 -10 -88 8 -89 C27 -89 37 -75 32 -58 L28.500 -52.500 L25.500 -59 L21.500 -51 L17.500 -59.500 L13 -52.500 L8.500 -59.500 L4 -51.500 L0 -59 L-5 -50.500 L-9 -57.500 L-13 -49 Z', BONE, {
    sh: 'M-22 -60 C-20 -72 -14 -78 -8 -80 C-12 -72 -12 -64 -13 -48 H-20 Z M24 -86 C30 -78 30 -66 27 -56 L34 -52 L38 -70 Z M-18 -61 C0 -66 18 -66 34 -61 V-58.500 C18 -63 0 -63 -18 -58 Z', hi: 'M-6 -78 C0 -84 6 -85.500 12 -85 L10 -81 C4 -81.500 -1 -79 -6 -74 Z',
    inside() {
      grooves(p, [[9, -90, 6.500, -84, 10.500, -80, 1.1], [10.500, -80, 11.500, -77, 8.500, -73.500, 0.9], [9.500, -81.500, 13, -82, 16, -79.500, 0.7], [7.800, -84.500, 4, -84, 2, -81.500, 0.6], [-16, -71, -13, -70, -9, -73.500, 0.8], [30, -72, 28, -70, 25.500, -72, 0.7], [25, -84, 23, -81, 25, -78, 0.6]], BONE[0], BONE[4]);
      pits(p, [[-8, -79, 0.8], [17, -86, 0.7], [27, -78, 0.8], [3, -77, 0.6], [15, -75, 0.6]], BONE[1], BONE[4]);
      for (const x of [-9, -1, 8.500, 17.500, 25.500]) p.line(`M${x} -62.500 L${x - 0.4} -59.500`, BONE[1], 0.8);
      p.line('M-13 -51 L-11 -55 M-5 -52.500 L-3 -56 M4 -53.500 L6 -57 M13 -54.500 L15 -57.500 M21.500 -53 L23 -56.500', BONE[0], 0.6);
    },
  });
  for (const [x, way] of [[-3, 1], [20, -1]]) p.at(x, -70.5, way * 0.22, () => { p.cel('M-7 -1 C-6 -6.500 5 -7 7 -2 C6 4 -5 4.500 -7 -1 Z', NIGHT, { w: 0.9 }); p.fill('M-3.500 -1 C-2.500 -3.800 3 -4 4 -1.500 C3 1.500 -2.500 1.600 -3.500 -1 Z', HEAT[1]); p.fill('M-1.700 -1.200 C-1 -2.800 1.800 -2.900 2.300 -1.500 C1.700 .2 -1 .2 -1.700 -1.200 Z', HEAT[3]); });
}

// ---------- Poses ----------
// Both hands on the axe: the near one high on the handle, the far one this much closer to its end.
const grip = (x, y, turn, elbow, far) => ({ near: [elbow, [x, y], turn], far: [far, [x - Math.cos(turn) * 12, y - Math.sin(turn) * 12]], both: true });
const poses = (rest) => ({
  idle: { ...grip(-9, -20.500, rest, [-18, -19], [17, -16]), pull: 1 }, idle2: { ...grip(-9, -19.500, rest + 0.03, [-18, -18], [17, -15]), pull: 1 },
  walk1: { ...grip(-10, -21, rest - 0.04, [-19, -20], [17, -17]), pull: 1 }, walk2: { ...grip(-9, -20.500, rest, [-18, -19], [17, -16]), pull: 1 }, walk3: { ...grip(-8, -20, rest + 0.04, [-17, -19], [17, -16]), pull: 1 }, walk4: { ...grip(-9, -20.500, rest, [-18, -19], [17, -16]), pull: 1 },
  ready: grip(-16, -31, -2.52, [-22, -26], [8, -18]),
  strike: { far: [[25, -15], [28.6, -19.5]], near: [[4, -12], [18, -16], -0.32], both: true }, hold: { far: [[24, -13], [26.7, -15.7]], near: [[2, -10], [16, -13], -0.24], both: true }, // both hands on the axe for the blow
  cast: { far: [[21, -24], [25, -30]], near: [[-22, -32], [-26, -41], -2.25], pull: 1 }, fallen: { far: [[17, -14], [23, -6]], near: [[-15, -14], [-18, -11], -2.72] },
});

export const simple = {
  ...legs,
  far: { sleeve: SKIN, hand: SKIN, cuff: wrap, w: ARM }, near: { sleeve: SKIN, hand: SKIN, cuff: wrap, w: ARM, weapon: held(plainAxe), shoulder: (p, x, y) => furShoulder(p, x, y, FUR) },
  back: (p, w) => backFur(p, w, FUR),
  torso(p) { chest(p, () => p.cel('M1 -20 h6 v6 h-6 Z', IRON, { sh: 'M0 -17 h8 v4 h-8 Z' })); ruff(p, FUR); },
  head(p, w, mood) { mane(p, w); visage(p, mood, 0); fringe(p, w); band(p); braid(p); },
  poses: poses(-2.46),
};
export const lantern = {
  ...legs, trousers: NIGHT, boot: NIGHT, top: DARK_FUR,
  far: { sleeve: SKIN, hand: SKIN, cuff: guard, w: ARM },
  near: { sleeve: SKIN, hand: SKIN, cuff: guard, w: ARM, weapon: held(greatAxe, 28), shoulder(p, x, y) {
    furShoulder(p, x, y, DARK_FUR);
    p.at(x, y, 0, () => { // iron jaws over the fur
      p.cel('M-9 1 L-19 -9 L-10 -8 L-11 -16 L-3 -9.500 C3 -10 7 -6 7.500 -1 L4 3 L2.500 -.5 L-.5 4 L-3 0 L-6 4.500 Z', NIGHT, { sh: 'M-20 -8 C-8 -5 0 -5 9 -3 V6 H-12 Z', hi: 'M-7 -6.500 C-4 -8.500 1 -8 3 -5.500 L-1 -5 Z', inside: () => grooves(p, [[-9, -7, -8, -4, -9, -1.500, 0.5], [2, -4, 3, -2.500, 2.500, -1, 0.5]], NIGHT[0], NIGHT[4]) });
      rivet(p, -5.500, -2.800, 0.9, TRIM); rivet(p, 0.5, -2.800, 0.9, TRIM);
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
  poses: poses(-2.5),
};
export const axe = held(greatAxe);
// Only for the sample: an axe in each hand.
export const twin = { ...lantern, far: { ...lantern.far, weapon: held(hatchet) }, near: { ...lantern.near, weapon: held(hatchet, 14) }, farOver: true, poses: { ...lantern.poses,
  idle: { far: [[19, -19], [23.5, -16], -0.55], near: [[-16, -20], [-17, -16], -2.2], pull: 1 },
  ready: { far: [[14, -20], [18, -18], 0.2], near: [[-21, -32], [-22, -38], -2.2] },
  strike: { far: [[4, -20], [8, -14], 2.6], near: [[4, -12], [18, -16], -0.2] } } };
