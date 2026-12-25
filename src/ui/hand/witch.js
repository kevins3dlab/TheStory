// The witch, drawn by hand: bent and wild where the mage is tall and tidy. The hat hangs forward, and mushrooms grow on it.
// simple: a mossy hat and a branch with a light. lantern: a hat with an eye, and a crook of thorns that carries a lamp of poison.
import { face } from './body.js';
import { edge, gem, NIGHT, oval, strips, TRIM } from './bits.js';

const PLUM = ['#2a0c34', '#4e1c5c', '#793684', '#ac5cb0', '#e2a6da'];
const DARK = ['#190a26', '#2c143e', '#48225e', '#6c3a86', '#a874c0'];
const MOSS = ['#1a2c1c', '#33502c', '#50783c', '#7aa44c', '#bcd67c'];
const LEAF = ['#122a26', '#1f4a3a', '#326e48', '#549a58', '#a0d480'];
const HAIR = ['#140c24', '#2a1a40', '#42295e', '#61407f', '#9a78b8'];
const VENOM = ['#20480c', '#4a9a14', '#8edc28', '#d8ff66', '#ffffff'];
const SKIN = ['#74404e', '#c8949a', '#e8c4b6', '#ffecdc', '#fffaf0'];
const WOOD = ['#2e1a20', '#55333a', '#7c5048', '#a87858', '#dcb088'];
const BONE = ['#4e4034', '#a4926e', '#d8c898', '#fff4d0', '#ffffff'];
const RAG = ['#3c2c30', '#74605a', '#a48e7c', '#d4c0a0', '#f4e6c4'];
const EYE = ['#1a1430', '#2c6a14', '#86d828', '#ecff9c'];

const mushroom = (p, x, y, s, turn = 0) => p.at(x, y, turn, () => {
  p.cel('M-2 1 L-1.600 -6 H1.800 L2.400 1 Z', BONE, { w: 0.9, sh: 'M.4 -7 H3 V2 H0 Z' });
  p.cel('M-7.500 -5 C-7.500 -14 7.500 -14.500 8 -5 C4 -3.500 -4 -3.500 -7.500 -5 Z', VENOM, { w: 1, sh: 'M2.500 -14 C6 -9 4 -6 -1 -4.500 L10 -2 V-14 Z', hi: 'M-5 -7 C-4.500 -10 -2.500 -11.500 -.5 -11.500 L-2.500 -8 Z', inside() { p.fill(oval(3.800, -7, 1.400, 1.100), '#ffffff'); p.fill(oval(0.500, -9, 1, 0.900), '#ffffff'); } });
}, s);

// ---------- The staffs: held at (0, 0), pointing to the right ----------
const branch = (p, x, y, a) => p.at(x, y, a, () => {
  p.cel('M-20 -1 L-8 -2.200 L2 -1.200 L14 -3 L26 -1.600 L37 -3.200 C38 -10 44 -14 54 -12.500 L50 -10 C45 -9 42.500 -5 42.500 0 C42.500 5 46 9.500 52 10 L57 13 C46 14.500 37 9 36 3 L26 2.200 L15 .8 L3 2.600 L-8 1.400 L-21 2.600 Z', WOOD, {
    sh: 'M-22 .6 H40 C41 6 46 10 58 11 V16 H-22 Z', hi: 'M4 -.6 L14 -2 L24 -.6 L14 -.8 Z', inside: () => p.line('M-4 -1 L-2 1 M18 -1.500 L21 .5 M31 -1.500 L33 .5', WOOD[1], 1),
  });
  p.cel('M12 -3 C10 -8 13 -12 18 -13 C20 -8 18 -4 14 -2.500 Z', LEAF, { w: 0.9, sh: 'M15 -14 L13 -2 H21 V-14 Z' });
  p.cel(oval(50.5, 0, 6.200), VENOM, { w: 1, sh: 'M48 7 C54 5 56 -1 53 -7 H59 V8 Z', hi: oval(48.500, -2.200, 1.800, 1.500) });
});
const crook = (p, x, y, a) => p.at(x, y, a, () => { // the Night Lamp: black thorn wood, bent like a shepherd's crook
  const wood = 'M-23 1 L-10 -1.200 L4 .8 L20 -1.200 L36 .4 C52 0 66 4 66 16 C66 26 53 28 51 19';
  for (const [tx, ty, t, l] of [[12, -1, -0.4, 9], [27, 1, 2.7, 8], [41, -1, -0.2, 10], [57, 3, 0.35, 11], [66, 13, 1.25, 11], [62, 23, 2.2, 9]]) p.at(tx, ty, t, () => p.cel(`M-3 1.500 L1.500 ${-l} L3.200 1.500 Z`, NIGHT, { w: 1.1, hi: `M-1 0 L1 ${-l + 3} L.8 0 Z` }));
  p.line(wood, NIGHT[0], 7.200); p.line(wood, NIGHT[2], 4.800); p.at(-0.2, -0.9, 0, () => p.line(wood, NIGHT[4], 1.400));
  for (const d of [-14, 9, 33]) p.line(`M${d} -3 L${d + 1.500} 3 M${d + 4} -3 L${d + 5.500} 3`, TRIM[3], 1.300);
  p.at(51, 18, -a, () => { // the lamp hangs straight down
    p.line('M0 0 V7', TRIM[0], 3); p.line('M0 0 V7', TRIM[3], 1.300);
    p.cel('M-6 9 C-10 13 -10.500 21 -7 26 H7 C10.500 21 10 13 6 9 Z', VENOM, { w: 1.2, sh: 'M1 8 C5 14 5 21 1 27 H12 V8 Z', hi: 'M-7 14 C-6.500 12 -5 11 -4 11 L-5 17 L-7 19 Z', inside() { p.fill('M-3.500 15 L-1 17.500 L-3 19 Z M4 15 L1.500 17.500 L3.500 19 Z M-3 22 L-1.200 20.700 L.3 22 L1.800 20.700 L3.500 22 L.3 24 Z', VENOM[0]); } });
    p.cel('M-8 10 L-5 5.500 H5 L8 10 Z M-8.500 25 H8.500 L5 29.500 H-5 Z', TRIM, { w: 1, sh: 'M1 4 H10 V31 H1 Z' });
    p.line('M-7.800 11 C-10 16 -9.800 21 -7.600 25 M7.800 11 C10 16 9.800 21 7.600 25', TRIM[2], 1.200);
  });
});

// ---------- The body ----------
const wide = (cols, trim) => (p, x, y, t, L) => p.at(x, y, t, () => { // a torn sleeve
  p.cel(`M-2 -4 L${L - 1} -6.200 L${L + 2.500} -3 L${L - 0.500} -.5 L${L + 2} 3 L${L - 1.500} 4 L${L - 3} 9 L${L - 5} 5 L-2 4.200 Z`, cols, { sh: `M-3 .8 L${L + 3} 1 V10 H-3 Z` });
  if (trim) p.line(`M${L - 1} -5.600 L${L + 1.600} -3 L${L - 1.200} -.5 L${L + 1.200} 2.600 L${L - 2} 3.600 L${L - 3} 7.400`, trim, 1.100);
});
function rags(p, w, cols, trim) {
  const d = `M-6 -32 L8 -32 L4 -6 L-1 -1 L-4 -7 L-9 ${1 - w * 0.3} L-12 -7 L-${19 + w * 0.5} ${-1 - w * 0.5} L-${18 + w * 0.5} -${9 + w * 0.5} L-${29 + w} -${9 + w * 1.2} C-22 -16 -15 -24 -6 -32 Z`;
  p.cel(d, cols, { sh: `M-1 -33 L-8 -6 L-${17 + w * 0.5} ${0 - w * 0.5} L10 4 V-33 Z`, hi: `M-12 -24 C-17 -18 -21 -14 -${25 + w * 0.8} -${11 + w} C-20 -13 -15 -18 -12 -24 Z` });
  if (trim) p.line(`M-${27 + w} -${9.500 + w * 1.1} L-${18.500 + w * 0.5} -${10.500 + w * 0.5} L-${18.300 + w * 0.5} ${-3.500 - w * 0.5} L-12 -9.500 L-9 -${1.500 + w * 0.3}`, trim, 1.200);
}
function dress(p, w, cols, trim) {
  p.cel(`M-7 -33 L12 -33 C14 -26 15 -17 19 -7 L14.500 -8.500 L12 -2.500 L8 -7 L4 -1.500 L0 -7 L-4.500 -2 L-7 -7.500 L-12 -${3 - w * 0.2} L-${14 + w * 0.2} -8 C-11 -16 -10 -26 -7 -33 Z`, cols, {
    sh: 'M-16 -36 H-2 C-4 -24 -6 -14 -8 0 H-18 Z M-11 -36 H15 V-28 C8 -25.500 0 -25.500 -11 -28 Z M11 -20 L10 0 H21 L16 -14 Z M3 -16 L1 0 L5 0 L6 -14 Z', inside: () => p.line('M-3 -14 L-5 -7 M8 -14 L9 -8', cols[1], 1.100),
  });
  if (trim) edge(p, `M18 -8 L14 -9.800 L11.800 -4.300 L8 -8.500 L4 -3.200 L0 -8.500 L-4.500 -3.800 L-7 -9.200 L-11.500 -5`, 0.9);
}
function belt(p) {
  p.cel('M-9 -20 C-2 -18 7 -18 14.500 -20 L15 -16 C7 -14 -2 -14 -9.500 -16 Z', WOOD, { sh: 'M-10 -17.700 C-2 -15.500 7 -15.500 16 -17.700 V-13 H-10 Z' });
  p.at(-3, -14, 0.1, () => { // a flask that bubbles
    p.cel('M-1.800 -4 H1.800 V-1 C5.500 0 6.500 4 5 7 C3 9.500 -3 9.500 -5 7 C-6.500 4 -5.500 0 -1.800 -1 Z', VENOM, { w: 1, sh: 'M1 -5 C3.500 1 3 6 -1 10 H8 V-5 Z', hi: 'M-3.600 2.500 C-3.200 1.300 -2.300 .8 -1.600 .8 L-3 4.500 Z' });
    p.cel('M-2.600 -5.800 H2.600 V-3.200 H-2.600 Z', WOOD, { w: 0.9 });
  });
}
const shawl = (p, cols) => p.cel('M-9 -32 C-5 -29 10 -29 15 -32 L19 -27.500 L15 -27 L16 -22 L10.500 -24 L8.500 -18.500 L4 -22.500 L0 -18 L-2.500 -23 L-8 -19 L-8.500 -24.500 L-14.500 -23 L-12.500 -27.500 Z', cols, { sh: 'M-13 -36 H20 V-28.500 C10 -25.500 -3 -25.500 -13 -29 Z', inside: () => p.line('M-5 -26 L-6 -22 M3 -26 V-22 M10 -26.500 L11 -24', cols[1], 1) });

// ---------- The head ----------
function backHair(p, w) {
  p.cel(`M0 -68 C-16 -68 -25 -60 -27 -48 L-${35 + w * 0.6} -${45 + w * 0.8} L-28 -40 C-29 -34 -33 -29 -${39 + w * 0.8} -${26 + w} L-29 -27 C-28 -21 -31 -16 -${36 + w * 0.6} -${11 + w * 0.7} L-24 -16 L-${23 + w * 0.3} -${5 + w * 0.3} L-15 -17 L-11 -10 L-4 -30 Z`, HAIR, {
    sh: `M-8 -54 C-20 -46 -18 -34 -25 -26 L-${34 + w * 0.6} -10 L-10 -6 L0 -26 V-58 Z`, deep: 'M-8 -44 C-14 -34 -12 -26 -20 -14 L-8 -12 L0 -28 Z', hi: 'M-23 -56 C-25 -50 -26 -46 -30 -43 L-27 -42 C-23 -46 -21 -52 -20 -58 Z',
    inside: () => p.line(`M-20 -50 C-22 -40 -26 -34 -${32 + w * 0.6} -${28 + w * 0.8} M-17 -38 C-19 -30 -23 -22 -${28 + w * 0.5} -${15 + w * 0.6}`, VENOM[2], 1.700),
  });
}
function visage(p, mood, sharp) {
  face(p, { eye: EYE, brow: HAIR[0], mood, skin: SKIN, sharp, blush: '#e79ab4', shadow: 'M-16 -76 H30 V-54 C28 -53 26 -52 23.500 -50.500 C22 -54 20 -56 17 -57 C15 -53 12 -51 8 -49.500 C8 -53 7 -55 5 -56 C1 -52 -5 -47 -8.500 -39 H-16 Z ' });
  if (mood === 'calm') { p.line('M8.800 -37.600 C10.800 -36 14 -36.300 16.300 -39.600', '#7a1c5c', 1.900); p.fill('M14.300 -37.700 L15.900 -38.700 L15.500 -35.800 Z', '#ffffff'); } // one corner up, one small tooth
  if (mood !== 'out') p.line('M-6.500 -38.200 L-3.500 -36.300 M-4.800 -39 L-1.800 -37.100', VENOM[1], 1.200);
}
const frontHair = (p, w) => p.cel(`M-19 -46 C-19 -62 -8 -69 8 -69 C24 -69 34 -62 33 -46 C33 -38 35 -33 ${38 - w * 0.4} -${28 - w * 0.2} L31.500 -30.500 L${31 - w * 0.4} -22 C28 -30 27.500 -40 28 -50 C27 -52 26 -53.500 25 -54.500 C24.500 -53 23.500 -52 22 -51.500 C21 -56 19 -58.500 16 -60 C15 -56 12 -53 7.500 -51.500 C7.500 -55 6.500 -57.500 4.500 -59 C0 -55 -5 -50 -8.500 -43 C-9.500 -34 -9 -27 -${12 + w * 0.3} -16 L-15.500 -23 L-${21 + w * 0.3} -19 C-19 -28 -19 -38 -19 -46 Z`, HAIR, {
  sh: 'M-22 -44 C-20 -56 -15 -60 -10 -62 C-12 -52 -12 -40 -12.500 -14 L-22 -18 Z M-22 -74 H38 V-60 C20 -63 0 -63 -22 -57 Z M6 -50 C9 -54 9.500 -58 8 -62 L14 -61 L14 -53 Z M30 -56 C32 -46 32 -36 35 -26 L40 -28 V-56 Z', inside: () => p.line('M-16.500 -44 C-17 -36 -16 -30 -16.500 -24 M31 -48 C31 -42 32 -37 33.500 -33', VENOM[2], 1.500),
});
function hatShape(p, w, cols, patch) { // the brim hangs, the tip falls forward
  const tip = w * 0.5;
  p.cel(`M-15 -61 C-13 -72 -17 -80 -13 -89 C-10 -96 -14 -101 -8 -107 C0 -115 9 -109 18 -113 C28 -${117 + tip} ${38 + tip} -112 ${42 + tip} -${101 + tip * 0.6} C36 -106 30 -105 24 -101 C20 -98 16 -98 15 -96 C21 -88 23 -76 30 -64 C16 -57 0 -57 -15 -61 Z`, cols, {
    sh: `M10 -112 C6 -104 12 -98 16 -90 C20 -80 20 -70 19 -58 L34 -60 L20 -92 L22 -100 L44 -98 V-108 C34 -112 24 -106 14 -104 Z M-18 -92 C-12 -88 -4 -88 2 -91 C-3 -84 -10 -83 -17 -84 Z M-17 -76 C-10 -72 -4 -72 2 -74 C-4 -68 -10 -67 -16 -68 Z`,
    hi: 'M-9 -90 C-8 -97 -10 -100 -6 -104 C-3 -107 1 -107 4 -106 C-1 -103 -4 -100 -4 -94 L-6 -86 Z', inside: () => p.line('M-12 -87 C-4 -83 6 -84 13 -89 M-7 -103 C0 -100 8 -101 13 -98 M22 -112 C22 -108 24 -104 27 -102', cols[1], 1.200),
  });
  patch?.();
}
const brim = (p, w, cols) => p.cel(`M-${38 + w * 0.3} -${49 + w * 0.4} L-36 -57 C-28 -65 -10 -63 8 -63 C24 -63 36 -68 50 -63 L55 -57 L47 -58 L45 -54 L38 -57 C28 -56.500 20 -57 8 -57 C-6 -57 -16 -55 -23 -52 L-26 -47 L-30 -50 Z`, cols, {
  sh: 'M-42 -50 C-28 -58 -8 -59.500 8 -59.500 C24 -59.500 36 -61 56 -59 V-46 H-42 Z', hi: 'M-28 -59 C-20 -62 -12 -61.500 -4 -61.500 L-8 -60.300 C-14 -60.500 -20 -60 -28 -59 Z',
});
const drop = (p, x, y, s) => p.at(x, y, 0, () => { p.line('M0 -4 V1', BONE[2], 1.200); p.cel('M0 0 C4.500 4.500 4.500 9.500 0 11 C-4.500 9.500 -4.500 4.500 0 0 Z', VENOM, { w: 1, sh: 'M1 0 C2 5 2 8 -1 12 H6 V0 Z', hi: oval(-1.500, 6, 1, 1.300) }); }, s);

function simpleHat(p, w) {
  hatShape(p, w, MOSS, () => {
    p.cel('M-13 -83 L-3 -86 L-1 -76 L-11 -74 Z', PLUM, { w: 1, sh: 'M-7 -87 L-4 -72 H2 V-88 Z' });
    p.line('M-14.500 -79 H-11 M-8 -86.500 V-83 M-3.500 -81 H.5 M-6 -76.500 V-73', RAG[4], 1.200);
  });
  drop(p, 41.500 + w * 0.5, -98 - w * 0.3, 1);
  p.cel('M-15.500 -69 C0 -64 16 -65 27.500 -71 L31 -63.500 C16 -57.500 0 -57 -16 -61 Z', PLUM, { sh: 'M-17 -65 C0 -60.500 18 -62 32 -67 V-56 H-17 Z' });
  brim(p, w, MOSS);
  mushroom(p, 19, -62, 1, 0.12); mushroom(p, 29, -62, 0.72, 0.4); mushroom(p, -21, -58, 0.85, -0.35);
}
function eyeHat(p, w) {
  hatShape(p, w, DARK);
  drop(p, 41.500 + w * 0.5, -98 - w * 0.3, 1.15);
  // a crown of thorns and glowing mushrooms
  mushroom(p, -14, -66, 0.95, -0.4); mushroom(p, 29, -68, 1.05, 0.42); mushroom(p, 22, -73, 0.7, 0.1); mushroom(p, -7, -71, 0.7, -0.1);
  brim(p, w, DARK);
  edge(p, `M-${36 + w * 0.3} -${50.5 + w * 0.4} L-30 -51.800 L-26 -49 L-23 -53.500 C-14 -57 -4 -58.500 8 -58.500 C20 -58.500 28 -58 38 -58.700 L44.500 -56 L47 -59.700 L53 -58.800`, 1.200);
  p.cel('M-17 -68 L-9 -64.500 L-7 -70 L-2 -63 L26 -64 L28 -71 L33 -67 L31 -60.500 C16 -56 -2 -56 -16 -60.500 Z', TRIM, { sh: 'M-18 -63.500 C0 -59.500 18 -60 33 -64 V-55 H-18 Z' });
  // the eye that never sleeps
  p.cel('M-7 -73 C-2 -84 19 -85 25 -74 C19 -64 -1 -63 -7 -73 Z', TRIM, { w: 1.3, sh: 'M-8 -73 C0 -66 18 -66 26 -74 V-62 H-8 Z', hi: 'M-3 -76 C1 -81 8 -82 13 -81 L8 -79 C4 -79 0 -78 -3 -76 Z' });
  p.cel('M-3 -73.500 C2 -80.500 16 -81 21 -74 C15 -67.500 2 -67 -3 -73.500 Z', VENOM, { w: 1, sh: 'M-4 -80 H22 V-76.500 C14 -80 4 -79 -4 -74 Z' });
  p.fill('M9.500 -80 C12.300 -76.500 12.300 -71 9.500 -67.500 C6.700 -71 6.700 -76.500 9.500 -80 Z', NIGHT[0]); p.fill(oval(7, -76, 1.400, 1.300), '#ffffff');
}

// ---------- Poses: bent over the staff, the free hand like a claw ----------
const poses = (rest, down) => ({
  idle: { far: [[20, -21], [27, -18], rest], near: [[-14, -21], [-9, -15]] }, idle2: { far: [[20, -20], [27, -17], rest + 0.01], near: [[-14, -20], [-9, -14]] },
  walk1: { far: [[20, -21], [26, -18], rest + 0.06], near: [[-15, -21], [-15, -14]] }, walk2: { far: [[20, -21], [26, -18], rest + 0.02], near: [[-14, -21], [-10, -14]] }, walk3: { far: [[20, -21], [26, -18], rest - 0.02], near: [[-12, -20], [-4, -15]] }, walk4: { far: [[20, -21], [26, -18], rest + 0.02], near: [[-14, -21], [-10, -14]] },
  ready: { far: [[16, -19], [24, -18], -1.3], near: [[-16, -24], [-20, -30]] }, strike: { far: [[27, -22], [35, -22], -0.42], near: [[-13, -26], [-21, -31]] }, hold: { far: [[27, -22], [34, -21], -0.46], near: [[-13, -25], [-20, -28]] },
  cast: { far: [[22, -29], [28, -32], -1.24], near: [[-18, -32], [-23, -39]] }, fallen: { far: [[17, -16], [24, -15], down], near: [[-15, -14], [-17, -5]] },
});
const bent = { idle: { lean: 0.1, head: [0, 0, -0.05] }, idle2: { lean: 0.11, head: [0, 1, -0.04] } };
const cuff = wide(PLUM);
export const simple = {
  trousers: DARK, boot: WOOD, top: MOSS, stance: bent, poses: poses(-0.98, -0.2),
  far: { sleeve: PLUM, hand: SKIN, cuff, weapon: branch }, near: { sleeve: PLUM, hand: SKIN, cuff, shoulder: (p, x, y) => p.at(x, y, 0, () => p.cel('M-7 5 L-11 2 L-7 0 C-6 -6 3 -7 5 -1 L6 4 L2 3 L0 7 L-3 4 Z', LEAF, { sh: 'M-12 1 C-4 -1 2 -1 7 0 V8 H-12 Z' })) },
  back: (p, w) => rags(p, w, LEAF),
  torso(p, w) { dress(p, w, PLUM); belt(p); shawl(p, LEAF); },
  head(p, w, mood) { backHair(p, w); visage(p, mood, 0); frontHair(p, w); simpleHat(p, w); },
};
const darkCuff = wide(DARK, TRIM[3]);
export const lantern = {
  trousers: NIGHT, boot: NIGHT, top: TRIM, stance: bent, poses: poses(-1.16, -0.7),
  far: { sleeve: DARK, hand: SKIN, cuff: darkCuff, weapon: crook },
  near: { sleeve: DARK, hand: SKIN, cuff: darkCuff, shoulder: (p, x, y) => p.at(x - 1, y + 2, 0, () => { // the skull of a bird
    p.cel('M-5 -3 L-12 -12 L-3 -8 L-1 -15 L4 -6 Z', LEAF, { sh: 'M-13 -8 L6 -5 V0 H-8 Z' });
    p.cel('M6 -5 C1 -10 -7 -8 -8 -2 L-19 5 C-12 6 -7 5 -4 3 C1 5 6 2 6 -5 Z', BONE, { sh: 'M-20 4 C-8 1 0 0 7 -3 V8 H-20 Z', hi: 'M-5 -4 C-3 -6.500 0 -6.800 2 -6 L-2 -4 Z' });
    p.fill(oval(-2, -2, 2.400, 2.200), NIGHT[0]); p.fill(oval(-2.200, -2, 1.200, 1.100), VENOM[3]);
  }) },
  back: (p, w) => { rags(p, w * 1.2, DARK, TRIM[3]); },
  torso(p, w) { dress(p, w, DARK, true); belt(p); shawl(p, LEAF); edge(p, 'M-13 -24.500 L-8 -26 L-7.500 -21.500 L-2.300 -25 L0 -20.500 L4 -24.500 L8 -21 L10 -25.800 L14.800 -24', 0.9); gem(p, 4, -27, 3.600, 4, VENOM, 0.9); },
  head(p, w, mood) { backHair(p, w); visage(p, mood, 1); frontHair(p, w); eyeHat(p, w); },
};
export { crook };
