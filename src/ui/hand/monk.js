// The monk, drawn by hand: a calm face, a long braid, a string of big beads and a staff longer than the body.
// simple: linen and a wooden staff. lantern: a white coat with teal and gold, beads of light and a staff with a lantern at each end.
import { face } from './body.js';
import { edge, gem, NIGHT, oval, strips, TRIM } from './bits.js';

const SKIN = ['#5e2c24', '#a8664a', '#cc8e66', '#eebc8c', '#ffdcb4'];
const HAIR = ['#0e1226', '#1c2440', '#2c3a60', '#445a88', '#86a4cc'];
const LINEN = ['#4e4650', '#9c8c88', '#ccbeb0', '#f2e8d8', '#ffffff'];
const TEAL = ['#08303a', '#0f5560', '#178088', '#2ab4ae', '#8cf0d8'];
const DEEP = ['#06222e', '#0c3c4a', '#125c68', '#1c8288', '#58c8bc'];
const WOOD = ['#33191a', '#64362a', '#8e5636', '#c08848', '#ecc080'];
const BEAD = ['#3a1614', '#6e2c1e', '#a04a28', '#d47c40', '#ffc488'];
const IRON = ['#22263a', '#4c5670', '#7c8aa4', '#b9c9da', '#f4faff'];
const JADE = ['#06504c', '#12907e', '#36ccaa', '#96ffdc', '#ffffff'];
const WRAP = ['#54464e', '#a08c8a', '#d0c0b0', '#f6ecdc', '#ffffff'];

// ---------- The staffs: held at (0, 0), they point to the right ----------
const FRONT = 48, BACK = 32;
const woodStaff = (p, x, y, a) => p.at(x, y, a, () => {
  p.cel(`M${-BACK} -2 L${FRONT} -2.300 V2.300 L${-BACK} 2 Z`, WOOD, { sh: `M${-BACK - 1} .4 H${FRONT + 1} V4 H${-BACK - 1} Z`, hi: `M22 -1.700 H36 V-.8 H22 Z M-22 -1.500 H-14 V-.7 H-22 Z` });
  for (const x of [-BACK, FRONT - 9]) p.cel(`M${x - 1} -3.200 H${x + 9} V3.200 H${x - 1} Z`, IRON, { w: 1, sh: `M${x - 2} .5 H${x + 10} V4 H${x - 2} Z`, hi: `M${x + 1} -2.400 H${x + 6} V-1.300 H${x + 1} Z` });
  p.cel('M12 -2.900 H20 V2.900 H12 Z', TEAL, { w: 0.9, sh: 'M11 .5 H21 V4 H11 Z', inside: () => p.line('M14 -4 L15.500 4 M17 -4 L18.500 4', TEAL[1], 0.8) });
});
const lamp = (p, x, way) => p.at(x, 0, 0, () => { // a little lantern in a golden cage
  p.cel('M-3 -3.400 L2 -5.500 L2 5.500 L-3 3.400 Z', TRIM, { w: 1, sh: 'M-4 .5 H3 V7 H-4 Z' });
  p.cel('M2 -5 C8 -9.500 15 -7 19 0 C15 7 8 9.500 2 5 Z', JADE, { sh: 'M1 1.500 C8 4 14 3 20 0 L12 10 H1 Z', hi: 'M4.500 -4 C8 -6.300 11.500 -5 14 -2.300 C10 -3.600 7 -3 4.500 -1.400 Z' });
  p.line('M2 -5 C8 -9.500 15 -7 19 0 C15 7 8 9.500 2 5', TRIM[0], 3); p.line('M2 -5 C8 -9.500 15 -7 19 0 C15 7 8 9.500 2 5', TRIM[3], 1.500);
  p.cel('M17 -2.600 L27 0 L17 2.600 L15 0 Z', TRIM, { w: 1, sh: 'M14 0 H28 L16 4 Z' });
}, way, 1);
const lampStaff = (p, x, y, a) => p.at(x, y, a, () => { // the Twin Dawn
  p.cel(`M${-BACK + 6} -2.400 H${FRONT - 6} V2.400 H${-BACK + 6} Z`, NIGHT, { sh: `M${-BACK} .4 H${FRONT} V4 H${-BACK} Z`, hi: 'M22 -1.800 H36 V-.9 H22 Z' });
  for (const x of [-20, -9, 11, 26]) p.cel(`M${x} -3.300 H${x + 4} V3.300 H${x} Z`, TRIM, { w: 0.9, sh: `M${x - 1} .5 H${x + 5} V4 H${x - 1} Z` });
  p.line('M16 0 H25 M-15 0 H-10', JADE[2], 1.400);
  lamp(p, FRONT - 7, 0.92); lamp(p, -BACK + 7, -0.72);
});

// ---------- The body ----------
const wraps = strips(WRAP, 3.9, 2.5);
const bracer = (p, x, y, t, L) => { wraps(p, x, y, t, L); p.at(x, y, t, () => { p.cel(`M1 -5 L${L - 2} -4.600 L${L} 0 L${L - 2} 4.600 L1 5 L3 0 Z`, DEEP, { sh: `M0 .6 H${L + 1} V6 H0 Z` }); p.line(`M${L - 2.500} -4.200 L${L - 0.600} 0 L${L - 2.500} 4.200`, TRIM[3], 1.100); }); };
const beads = (p, cols, r, light) => { // around the neck and down to the belt
  for (const [x, y] of [[-9.5, -28], [-7, -23.5], [-2.6, -20.2], [2.6, -18.8], [7.8, -20.2], [12, -23.5], [14.4, -28]]) p.cel(oval(x, y, r), cols, { w: 1, sh: `M${x - r} ${y + 0.6} H${x + r} V${y + r + 1} H${x - r} Z`, hi: oval(x - 0.9, y - 1.2, 1.1, 0.9) });
  if (light) gem(p, 2.6, -13.6, 3.6, 4.4, cols, 1);
};
function sash(p, w, cols, trim) { // the two long ends of the belt, blown back
  for (const [a, b, up] of [[0, 0, 0], [4, 5, 6]]) {
    const far = 25 + a + w * 1.2, y = -9 + b - w * 1.1;
    p.cel(`M-4 ${-19 + up * 0.4} C-12 ${-17 + up * 0.6} -17 ${-13 + b} -${far} ${y - 4} L-${far - 4} ${y} L-${far + 1} ${y + 4} C-17 ${-6 + b} -11 ${-11 + b * 0.6} -3 -13 Z`, cols, { sh: `M-2 -14 C-12 -12 -18 ${-8 + b} -${far + 2} ${y + 1} V6 H-2 Z` });
    if (trim) p.line(`M-${far} ${y - 4} L-${far - 4} ${y} L-${far + 1} ${y + 4}`, TRIM[3], 1.300);
  }
}
function belt(p, cols) {
  p.cel('M-9 -20 C-2 -17.800 7 -17.800 13 -20 L13.400 -13.600 C6 -11.400 -2 -11.400 -9.400 -13.600 Z', cols, { sh: 'M-10 -16 C0 -13.800 7 -13.800 14 -16 V-9 H-10 Z', inside: () => p.line('M-8 -17 C0 -15 7 -15 13 -17', cols[1], 0.9) });
}
const shorts = (p, cols, trim) => { // the top of the wide trousers
  p.cel('M-8 -18 L12.500 -18 C15 -14 16 -10 15.500 -6 L6 -5 L3.500 -10 L.5 -5 L-10 -6 C-10 -10 -9.500 -14 -8 -18 Z', cols, { sh: 'M-12 -18 H-3 C-4 -13 -4.500 -9 -5 -3 H-12 Z M4 -12 L6 -3 H10 L8 -14 Z', inside: () => p.line('M-5 -13 L-6 -7 M10 -14 L12 -7', cols[1], 1) });
  if (trim) edge(p, 'M-9.500 -6.600 L0 -5.800 M6.500 -5.800 L15 -6.600', 1);
};

// ---------- The head ----------
function visage(p, mood, sharp) {
  face(p, { eye: ['#1a1428', '#0e4c50', '#26a89c', '#b4ffe6'], brow: '#1c2440', mood, skin: SKIN, sharp, blush: '#e8906c', shadow: 'M-16 -76 H30 V-55 C27 -57 24 -58 21 -58 C14 -56 4 -56 -4 -58 C-7 -53 -8.500 -47 -9 -39 H-16 Z ' });
}
function braid(p, w, ring) { // long, from the back of the head, with a ring at its end
  const at = (i) => [-17 - i * 4.4 - w * i * 0.16, -46 + i * 6.2 - w * i * 0.55];
  for (let i = 5; i >= 0; i--) { const [x, y] = at(i), r = 5.8 - i * 0.45; p.cel(oval(x, y, r, r * 0.92), HAIR, { w: 1.1, sh: `M${x - 7} ${y + 1} H${x + 7} V${y + 8} H${x - 7} Z`, hi: `M${x - 3} ${y - 2} L${x} ${y - 4} L${x + 2} ${y - 2.600} L${x - 1} ${y - 1.400} Z` }); }
  const [x, y] = at(6);
  p.at(x, y, 0.62 + w * 0.05, () => { p.cel('M-3 0 L-4.500 11 L0 8 L2 13 L3.500 0 Z', HAIR, { w: 1, sh: 'M0 0 H5 V14 H0 Z' }); p.cel('M-4.200 -3.500 H4.200 V2 H-4.200 Z', ring, { w: 1, sh: 'M-5 -.4 H5 V3 H-5 Z' }); });
}
function hair(p, w) { // drawn back from the forehead, with loose strands that move
  p.cel('M-14 -38 C-21 -60 -10 -79 8 -79 C26 -79 34 -66 30.500 -48 C30 -55 27.500 -60 22 -64 L18.500 -66 L14 -62.500 L11 -66.500 C3 -65.500 -4 -60 -7 -52 C-8.500 -46 -9 -42 -9 -36 Z', HAIR, {
    sh: 'M-20 -40 C-18 -56 -14 -63 -8 -67 C-11 -57 -11 -48 -10 -34 H-18 Z M-8 -52 C-2 -64 6 -69 12 -69 L15 -66 L19 -69 C26 -65 30 -58 31 -50 L28 -54 L14 -60 Z', hi: 'M-9 -66 C-3 -73 5 -76 13 -75 L10 -72 L6 -73 L2 -69.500 L-1 -70.500 L-6 -63 Z M19 -73 C23 -71 26 -68 28 -64 L23 -68 Z',
    inside: () => p.line('M-10 -56 C-6 -66 0 -73 8 -78 M4 -66 C6 -71 8 -75 10 -78 M20 -66 C18 -71 15 -75 11 -78 M28 -58 C25 -67 19 -75 12 -78', HAIR[1], 1.100),
  });
  p.cel(`M13 -67 C5 -66 -2 -61 ${-4.5 - w * 0.3} -${51.5 - w * 0.2} C0 -55 3 -57 5 -57.500 C8 -60 11 -63 14 -66 Z`, HAIR, { w: 1, sh: 'M14 -65 C6 -63 1 -58 -5 -50 L6 -56 Z', hi: 'M7 -64.500 C3 -62.500 0 -60 -1.500 -57 C2 -60 5 -62 8 -63 Z' });
  p.cel(`M16 -67 C22 -66 26 -61 ${26.5 - w * 0.2} -54 C23 -59 19.500 -62 15.500 -64 Z`, HAIR, { w: 1, sh: 'M16 -65 C20 -64 24 -60 27 -53 L20 -60 Z' });
  p.cel(`M-10 -56 C-14 -50 -12 -40 -${16 + w * 0.3} -${27 - w * 0.2} C-9 -33 -7 -42 -7 -52 Z`, HAIR, { w: 1, sh: 'M-10 -56 L-12 -30 L-17 -26 V-56 Z' });
}
const knot = (p, cols, tie) => { // a bun with a pin through it, a bit to the back
  p.line('M-12 -91 L18 -83', cols[0], 4); p.line('M-12 -91 L18 -83', cols[3], 2); p.cel(oval(-12.5, -91.2, 2.8), cols, { w: 1, sh: 'M-16 -90.500 H-9 V-87 H-16 Z' });
  p.cel('M-3 -78 C-11 -82 -9 -95 4 -96 C16 -96.500 21 -84 12 -78 Z', HAIR, { sh: 'M4 -97 C13 -92 13 -84 2 -77 H20 V-97 Z', hi: 'M-4 -88 C-3 -92 0 -94 4 -94 L1 -91 L-1 -87 Z', inside: () => p.line('M-6 -80 C-2 -88 5 -91 13 -89 M1 -78 C4 -84 9 -86 15 -84', HAIR[1], 1.100) });
  p.cel('M-5 -80 C1 -77 8 -77 14 -80 L14.500 -76.500 C8 -73.500 1 -73.500 -5.500 -76.500 Z', tie, { w: 1, sh: 'M-6 -78 H15 V-73 H-6 Z' });
};

// ---------- Poses: both hands on the staff, the far one in front ----------
const rest = (dx, dy, a) => ({ far: [[19, -20 + dy], [22 + dx, -20 + dy], a], near: [[-11, -17 + dy], [3 + dx * 0.5, -13.5 + dy]] });
const poses = {
  idle: rest(0, 0, -0.36), idle2: rest(0, 1, -0.34), walk1: rest(0, 0, -0.42), walk2: rest(1, 0, -0.38), walk3: rest(0, 0, -0.32), walk4: rest(1, 0, -0.38),
  ready: { far: [[18, -17], [15, -20], -0.06], near: [[-18, -19], [-10, -16]] },
  strike: { far: [[24, -20], [35, -21], 0.12], near: [[2, -10], [14, -23]] }, hold: { far: [[22, -16], [33, -17], 0.3], near: [[2, -8], [15, -21]] },
  cast: { far: [[20, -30], [25, -36], -1.25], near: [[-14, -16], [8, -22]] }, // the staff stands, the other palm is held before the chest
  fallen: { far: [[17, -14], [24, -8], 0.1], near: [[-15, -14], [-17, -5]] },
};
const stance = {
  idle: { back: [[-7, -8], [-10, 0], 0], front: [[10, -8], [11, 0], 0] }, idle2: { back: [[-7.5, -7.5], [-10, 0], 0], front: [[10.5, -7.5], [11, 0], 0] },
  cast: { mood: 'shut' },
};
const shared = { farOver: true, poses, stance, wide: [5, 6.2, 5.4] };
const bare = [4, 3.7, 3.3];
export const simple = {
  ...shared, trousers: LINEN, boot: WOOD, top: WRAP,
  far: { sleeve: SKIN, hand: SKIN, cuff: wraps, w: bare, weapon: woodStaff }, near: { sleeve: SKIN, hand: SKIN, cuff: wraps, w: bare },
  back: (p, w) => sash(p, w * 0.8, TEAL),
  torso(p) {
    shorts(p, LINEN);
    p.cel('M-7 -33 L12 -33 C14.500 -27 13.500 -20 12.500 -15 L-8 -15 C-10 -21 -10 -28 -7 -33 Z', SKIN, { sh: 'M-11 -34 H-1 C-4 -27 -4 -20 -2 -14 H-11 Z M-11 -36 H15 V-28 C8 -25.500 0 -25.500 -11 -28 Z' });
    p.cel('M-8 -33 L4 -33 C9 -27 12 -21 13.500 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', TEAL, { sh: 'M-12 -34 H-3 C-5 -27 -5 -20 -3 -14 H-12 Z', inside: () => p.line('M0 -31 C4 -26 6 -21 7 -15 M-4 -28 C-2 -23 -1 -19 -1 -15', TEAL[1], 1) }); // over one shoulder
    p.line('M4.500 -33 C9 -27 12 -21 13.300 -16', LINEN[3], 1.500);
    belt(p, LINEN); beads(p, BEAD, 2.9);
  },
  head(p, w, mood) { braid(p, w, TEAL); knot(p, WOOD, TEAL); visage(p, mood, 0); hair(p, w); },
};
export const lantern = {
  ...shared, trousers: LINEN, boot: NIGHT, top: TRIM,
  far: { sleeve: DEEP, hand: SKIN, cuff: bracer, weapon: lampStaff },
  near: { sleeve: DEEP, hand: SKIN, cuff: bracer, shoulder: (p, x, y) => p.at(x, y, 0, () => { // two layers that point up like a temple roof
    p.cel('M-6 6 C-10 5 -14 2 -17 -3 C-11 -3 -8 -5 -5 -8 C0 -9 5 -6 6 -1 L3 6 C0 4 -3 4 -6 6 Z', LINEN, { sh: 'M-18 -1 C-8 1 0 0 7 1 V8 H-18 Z', hi: 'M-4 -6 C-1 -7.200 2 -6 3.500 -4 L-1 -4 Z' });
    p.line('M-16.300 -2.800 C-13 1.500 -9.500 4 -6 5 C-3 3 0 3 2.800 5', TRIM[3], 1.300);
    p.cel('M-5 -2 C-8 -3 -10 -5 -12 -9 C-7 -8.500 -5 -10 -2 -12 C2 -11 4.500 -8 4.500 -4 C1 -4.500 -2 -4 -5 -2 Z', TEAL, { w: 1, sh: 'M-13 -7 C-6 -5 0 -6 6 -6 V0 H-13 Z' });
  }) },
  back(p, w) { // the coat, open behind, and the ends of the belt
    p.cel(`M-7 -32 L9 -32 L9 -5 L3 -1 L-2 -5 L-8 ${1 - w * 0.2} L-14 -4 L-${21 + w * 0.6} ${-w * 0.7} L-${28 + w} -${7 + w * 1.2} C-20 -13 -14 -23 -7 -32 Z`, LINEN, {
      sh: `M-2 -33 L-7 -4 L-${17 + w * 0.6} 2 L10 6 V-33 Z`, inside: () => p.fill(`M-32 -${5 + w} L-20 -4 L-14 -9 L-8 -4 L-2 -10 L3 -6 L12 -11 V8 H-34 Z`, TEAL[2]) });
    edge(p, `M-${27 + w} -${6.5 + w * 1.1} L-${21 + w * 0.6} ${-0.8 - w * 0.7} L-14 -5 L-8 ${-w * 0.2} L-2 -6 L3 -2`, 1.200);
    sash(p, w, TEAL, true);
  },
  torso(p) {
    shorts(p, LINEN, true);
    p.cel('M-8 -33 L13 -33 C15.500 -27 14 -20 13 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', LINEN, { sh: 'M-12 -34 H-2 C-5 -27 -5 -20 -3 -14 H-12 Z M-12 -36 H17 V-28 C9 -25.500 -2 -25.500 -12 -28 Z' });
    p.cel('M-3 -33 L10 -33 L4.500 -15 L.5 -15 Z', DEEP, { w: 1, sh: 'M-4 -34 H11 L8 -26 H-1 Z' });
    edge(p, 'M-3.500 -33 L2.400 -15.500 M10.500 -33 L4.500 -15.500', 1.200);
    belt(p, TEAL);
    p.cel('M-3 -9 L2.600 -15 L8 -9 L7 -1 L2.600 3 L-2 -1 Z', DEEP, { sh: 'M2.600 -16 H10 V5 H2.600 Z' }); edge(p, 'M-2.600 -8.600 L-1.600 -1.400 L2.600 2.200 L6.600 -1.400 L7.600 -8.600', 1.100); // a flap below the belt
    beads(p, JADE, 3.2, true);
  },
  head(p, w, mood) {
    braid(p, w, TRIM);
    p.at(5, -86, 0, () => { // rays of a rising sun behind the bun
      for (const [a, l] of [[-1.25, 15], [-0.84, 19], [-0.42, 22], [0, 25], [0.42, 22], [0.84, 19], [1.25, 15]]) p.at(0, 0, a, () => p.cel(`M-2.800 -8 L0 ${-l} L2.800 -8 Z`, TRIM, { w: 1, sh: `M.2 ${-l - 1} L4 -7 H.2 Z` }));
      p.line('M-12.500 -2 C-12 -16 12 -16 12.500 -2', TRIM[0], 5); p.line('M-12.500 -2 C-12 -16 12 -16 12.500 -2', TRIM[3], 2.600);
    });
    knot(p, TRIM, TRIM); visage(p, mood, 1); hair(p, w);
    edge(p, 'M-13 -58 C-6 -66 4 -68 12 -65 C20 -68 27 -65 31 -58', 1.900); // a circlet
    p.cel('M12 -73 L18 -65 L12 -58 L6 -65 Z', TRIM, { w: 1.1, sh: 'M12 -74 H20 V-57 H12 Z' }); gem(p, 12, -65.3, 3.6, 4.6, JADE, 0.9);
  },
};
export { lampStaff as staff };
