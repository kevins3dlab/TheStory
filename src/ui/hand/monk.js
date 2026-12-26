// The monk, drawn by hand: a calm face, a long braid, a string of big beads, and fists instead of a weapon.
// simple: linen and wrapped fists. lantern: a white coat with teal and gold, beads of light and two big gauntlets that glow.
import { face } from './body.js';
import { grooves, rivet, stitches } from './fine.js';
import { edge, gem, NIGHT, oval, strips, TRIM } from './bits.js';

const SKIN = ['#5e2c24', '#a8664a', '#cc8e66', '#eebc8c', '#ffdcb4'];
const HAIR = ['#0e1226', '#1c2440', '#2c3a60', '#445a88', '#86a4cc'];
const LINEN = ['#4e4650', '#9c8c88', '#ccbeb0', '#f2e8d8', '#ffffff'];
const TEAL = ['#08303a', '#0f5560', '#178088', '#2ab4ae', '#8cf0d8'];
const DEEP = ['#06222e', '#0c3c4a', '#125c68', '#1c8288', '#58c8bc'];
const WOOD = ['#33191a', '#64362a', '#8e5636', '#c08848', '#ecc080'];
const BEAD = ['#3a1614', '#6e2c1e', '#a04a28', '#d47c40', '#ffc488'];
const JADE = ['#06504c', '#12907e', '#36ccaa', '#96ffdc', '#ffffff'];
const WRAP = ['#54464e', '#a08c8a', '#d0c0b0', '#f6ecdc', '#ffffff'];

// ---------- The fists: the hand is at (0, 0), the knuckles point to the right ----------
const wrapFist = (p, x, y, a) => p.at(x, y, a, () => {
  p.cel('M-5 -4.500 C-2 -6.500 4 -6.500 6 -4 C7.500 -1.500 7.500 2 6 4.500 C3 6.500 -2 6.500 -5 4.500 Z', WRAP, { sh: 'M-6 1 H9 V8 H-6 Z', inside: () => p.line('M-3 -7 L-.5 7 M0 -7 L2.500 7 M4 -7 L5.500 -2', WRAP[1], 0.8) });
  p.cel('M3.500 -5 C6.500 -5 8 -3 8 0 C8 3 6.500 5 3.500 5 C5 2 5 -2 3.500 -5 Z', TEAL, { w: 0.9, sh: 'M3 .8 H9 V6 H3 Z' });
});
const dawnFist = (p, x, y, a) => p.at(x, y, a, () => { // the Dawn Fists: dark iron, golden knuckles and a light on the back of the hand
  p.cel('M-13 -5.500 L-17 -9 L-9 -8 L-4 -9.500 C2 -10.500 8 -8.500 10 -5 L11 0 L10 5 C8 8.500 2 9 -4 8 L-12 5.500 L-10 0 Z', NIGHT, { sh: 'M-18 1 C-6 2 4 1.500 13 0 V11 H-14 Z', hi: 'M-6 -7.500 C-1 -8.800 4 -8 7 -5.500 L1 -5.800 Z', detail() { grooves(p, [[-7, 5, -1, 6.5, 6, 5, 0.6], [-8, -6, -9, -3, -7.5, -0.5, 0.5]], NIGHT[1], NIGHT[4]); rivet(p, -7.500, -4.500, 0.9, TRIM); rivet(p, -7.500, 4.500, 0.9, TRIM); } });
  p.line('M-11.500 -5 L-9 0 L-11 5', TRIM[0], 3.200); p.line('M-11.500 -5 L-9 0 L-11 5', TRIM[3], 1.500);
  for (const [kx, ky] of [[8.500, -5.500], [10.500, -1.800], [10.500, 2], [8.500, 5.400]]) p.cel(`M${kx - 3} ${ky - 2} L${kx + 1.500} ${ky - 1.700} L${kx + 5.500} ${ky} L${kx + 1.500} ${ky + 1.700} L${kx - 3} ${ky + 2} Z`, TRIM, { w: 0.9, sh: `M${kx - 4} ${ky + 0.3} H${kx + 7} V${ky + 3} H${kx - 4} Z` });
  p.cel(oval(-0.5, -0.5, 4.6), TRIM, { w: 1 }); p.cel(oval(-0.5, -0.5, 3), JADE, { w: 0.8, sh: 'M-4 .5 H3 V4 H-4 Z', hi: oval(-1.4, -1.5, 1.1) });
}, 0.88);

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
    p.cel(`M-4 ${-19 + up * 0.4} C-12 ${-17 + up * 0.6} -17 ${-13 + b} ${-(far)} ${y - 4} L${-(far - 4)} ${y} L${-(far + 1)} ${y + 4} C-17 ${-6 + b} -11 ${-11 + b * 0.6} -3 -13 Z`, cols, { sh: `M-2 -14 C-12 -12 -18 ${-8 + b} ${-(far + 2)} ${y + 1} V6 H-2 Z`, detail() { grooves(p, [[-6, -16 + up * 0.5, -14, -12 + b, -far + 3, y - 1, 0.9]], cols[1], cols[4]); } });
    if (trim) p.line(`M${-(far)} ${y - 4} L${-(far - 4)} ${y} L${-(far + 1)} ${y + 4}`, TRIM[3], 1.300);
  }
}
function belt(p, cols) {
  p.cel('M-9 -20 C-2 -17.800 7 -17.800 13 -20 L13.400 -13.600 C6 -11.400 -2 -11.400 -9.400 -13.600 Z', cols, { sh: 'M-10 -16 C0 -13.800 7 -13.800 14 -16 V-9 H-10 Z', inside: () => p.line('M-8 -17 C0 -15 7 -15 13 -17', cols[1], 0.9), detail() { grooves(p, [[-8, -18.5, -2, -16, 2, -15.5, 0.6], [5, -15.5, 9, -16.5, 13, -18.5, 0.6], [-8, -14.8, -3, -13.3, 1, -13, 0.5]], cols[1], cols[4]); } });
}
const shorts = (p, cols, trim) => { // the top of the wide trousers
  p.cel('M-8 -18 L12.500 -18 C15 -14 16 -10 15.500 -6 L6 -5 L3.500 -10 L.5 -5 L-10 -6 C-10 -10 -9.500 -14 -8 -18 Z', cols, { sh: 'M-12 -18 H-3 C-4 -13 -4.500 -9 -5 -3 H-12 Z M4 -12 L6 -3 H10 L8 -14 Z', inside: () => p.line('M-5 -13 L-6 -7 M10 -14 L12 -7', cols[1], 1), detail() { grooves(p, [[-5, -14, -7, -10, -8.5, -6.5, 0.7], [-1, -13, -2, -9, -3.5, -6, 0.6], [9, -14, 11, -10, 13.5, -7, 0.7]], cols[1], cols[4]); } });
  if (trim) edge(p, 'M-9.500 -6.600 L0 -5.800 M6.500 -5.800 L15 -6.600', 1);
};

// ---------- The head ----------
function visage(p, mood, sharp) {
  face(p, { eye: ['#1a1428', '#0e4c50', '#26a89c', '#b4ffe6'], brow: '#1c2440', mood, skin: SKIN, sharp, blush: '#e8906c', shadow: 'M-16 -76 H30 V-55 C27 -57 24 -58 21 -58 C14 -56 4 -56 -4 -58 C-7 -53 -8.500 -47 -9 -39 H-16 Z ' });
}
function braid(p, w, ring) { // long, from the back of the head, with a ring at its end
  const at = (i) => [-17 - i * 4.4 - w * i * 0.16, -46 + i * 6.2 - w * i * 0.55];
  for (let i = 5; i >= 0; i--) { const [x, y] = at(i), r = 5.8 - i * 0.45; p.cel(oval(x, y, r, r * 0.92), HAIR, { w: 1.1, sh: `M${x - 7} ${y + 1} H${x + 7} V${y + 8} H${x - 7} Z`, hi: `M${x - 3} ${y - 2} L${x} ${y - 4} L${x + 2} ${y - 2.600} L${x - 1} ${y - 1.400} Z`, detail() { grooves(p, [[x - r + 1, y - 2, x - 1, y + 1, x + 1, y + r, 0.7], [x + 1, y - r, x + 1, y - 1, x + r - 0.5, y + 1.500, 0.6]], HAIR[1], HAIR[4]); } }); }
  const [x, y] = at(6);
  p.at(x, y, 0.62 + w * 0.05, () => { p.cel('M-3 0 L-4.500 11 L0 8 L2 13 L3.500 0 Z', HAIR, { w: 1, sh: 'M0 0 H5 V14 H0 Z', detail() { grooves(p, [[-1, 1, -2, 6, -3, 10, 0.6], [1.5, 1, 1.5, 6, 1.5, 11, 0.6]], HAIR[1], HAIR[4]); } }); p.cel('M-4.200 -3.500 H4.200 V2 H-4.200 Z', ring, { w: 1, sh: 'M-5 -.4 H5 V3 H-5 Z' }); });
}
function hair(p, w) { // drawn back from the forehead, with loose strands that move
  p.cel('M-14 -38 C-21 -60 -10 -79 8 -79 C26 -79 34 -66 30.500 -48 C30 -55 27.500 -60 22 -64 L18.500 -66 L14 -62.500 L11 -66.500 C3 -65.500 -4 -60 -7 -52 C-8.500 -46 -9 -42 -9 -36 Z', HAIR, {
    sh: 'M-20 -40 C-18 -56 -14 -63 -8 -67 C-11 -57 -11 -48 -10 -34 H-18 Z M-8 -52 C-2 -64 6 -69 12 -69 L15 -66 L19 -69 C26 -65 30 -58 31 -50 L28 -54 L14 -60 Z', hi: 'M-9 -66 C-3 -73 5 -76 13 -75 L10 -72 L6 -73 L2 -69.500 L-1 -70.500 L-6 -63 Z M19 -73 C23 -71 26 -68 28 -64 L23 -68 Z',
    inside: () => p.line('M-10 -56 C-6 -66 0 -73 8 -78 M4 -66 C6 -71 8 -75 10 -78 M20 -66 C18 -71 15 -75 11 -78 M28 -58 C25 -67 19 -75 12 -78', HAIR[1], 1.100), detail() { grooves(p, [[-11, -42, -15, -60, -2, -74, 1.1], [-9, -50, -6, -64, 6, -75, 0.9], [25, -62, 21, -71, 12, -76.5, 0.9], [29.5, -52, 28.5, -66, 19, -75, 0.9]], HAIR[1], HAIR[4]); } });
  p.cel(`M13 -67 C5 -66 -2 -61 ${-4.5 - w * 0.3} ${-(51.5 - w * 0.2)} C0 -55 3 -57 5 -57.500 C8 -60 11 -63 14 -66 Z`, HAIR, { w: 1, sh: 'M14 -65 C6 -63 1 -58 -5 -50 L6 -56 Z', hi: 'M7 -64.500 C3 -62.500 0 -60 -1.500 -57 C2 -60 5 -62 8 -63 Z' });
  p.cel(`M16 -67 C22 -66 26 -61 ${26.5 - w * 0.2} -54 C23 -59 19.500 -62 15.500 -64 Z`, HAIR, { w: 1, sh: 'M16 -65 C20 -64 24 -60 27 -53 L20 -60 Z' });
  p.cel(`M-10 -56 C-14 -50 -12 -40 ${-(16 + w * 0.3)} ${-(27 - w * 0.2)} C-9 -33 -7 -42 -7 -52 Z`, HAIR, { w: 1, sh: 'M-10 -56 L-12 -30 L-17 -26 V-56 Z' });
}
const knot = (p, cols, tie) => { // a bun with a pin through it, a bit to the back
  p.line('M-12 -91 L18 -83', cols[0], 4); p.line('M-12 -91 L18 -83', cols[3], 2); p.cel(oval(-12.5, -91.2, 2.8), cols, { w: 1, sh: 'M-16 -90.500 H-9 V-87 H-16 Z' });
  p.cel('M-3 -78 C-11 -82 -9 -95 4 -96 C16 -96.500 21 -84 12 -78 Z', HAIR, { sh: 'M4 -97 C13 -92 13 -84 2 -77 H20 V-97 Z', hi: 'M-4 -88 C-3 -92 0 -94 4 -94 L1 -91 L-1 -87 Z', inside: () => p.line('M-6 -80 C-2 -88 5 -91 13 -89 M1 -78 C4 -84 9 -86 15 -84', HAIR[1], 1.100), detail() { grooves(p, [[-5, -82, -5, -90, 3, -94, 0.9], [14, -81, 15, -88, 9, -93, 0.8], [1, -79, 4, -84, 12, -85, 0.7]], HAIR[1], HAIR[4]); } });
  p.cel('M-5 -80 C1 -77 8 -77 14 -80 L14.500 -76.500 C8 -73.500 1 -73.500 -5.500 -76.500 Z', tie, { w: 1, sh: 'M-6 -78 H15 V-73 H-6 Z' });
};

// ---------- Poses: a guard below the chin, then one, two: first the far fist, then the near one ----------
const guard = (dx, dy) => ({ far: [[20, -18 + dy], [24 + dx, -23 + dy], -0.35], near: [[-9, -15 + dy], [4 + dx, -17 + dy], -0.3] });
const poses = {
  idle: guard(0, 0), idle2: guard(-0.5, 1), walk1: guard(1, 0), walk2: guard(0, 0), walk3: guard(-1, 0.5), walk4: guard(0, 0),
  ready: { far: [[14, -15], [17, -19], -0.1], near: [[-20, -24], [-17, -17], -0.2] },
  strike: { far: [[30, -22], [40, -23], 0], near: [[-8, -13], [-1, -17], -0.3] },
  hold: { far: [[14, -8], [21, -9], -0.1], near: [[4, -6], [30, -13], 0.06] },
  cast: { far: [[22, -16], [17, -15], -0.7], near: [[-13, -14], [4, -13], -0.5] }, // both fists together before the chest
  fallen: { far: [[17, -14], [24, -8], 0.4], near: [[-15, -14], [-17, -5], 2.4] },
  // moves of their own, see MOVES
  crouch: { far: [[20, -12], [21, -15], -0.2], near: [[-16, -10], [-10, -4], 0.4] },
  upper: { far: [[25, -36], [30, -52], -1.35], near: [[-16, -22], [-9, -16], 0.3] },
  cross: { far: [[13, -12], [19, -15], -0.3], near: [[8, -14], [34, -19], 0] },
  kick: { far: [[14, -10], [6, -12], 2.7], near: [[-22, -22], [-23, -14], 1.2] },
  sweep: { far: [[17, -18], [21, -24], -0.6], near: [[-18, -14], [-20, -3], 1.5] },
  fly: { far: [[16, -16], [10, -18], 2.8], near: [[-18, -26], [-25, -28], 2.9] },
  dive: { far: [[24, -14], [25, -2], 1.45], near: [[8, -10], [15, -1], 1.5] },
  shield: { far: [[23, -18], [24, -26], -1.1], near: [[2, -12], [13, -21], -0.9] },
};
const stance = {
  idle: { back: [[-8, -8], [-11, 0], 0], front: [[11, -8], [12, 0], 0] }, idle2: { back: [[-8.5, -7], [-11, 0], 0], front: [[11.5, -7], [12, 0], 0] },
  ready: { body: [-5, 2], lean: -0.06, head: [0, 1, 0.02], mood: 'calm' },
  strike: { body: [9, 2], lean: 0.24, head: [1, 1, -0.14], back: [[-2, -6], [-7, 0], 0.15], front: [[20, -10], [20, 0], 0], wind: 5, mood: 'shout' },
  hold: { body: [12, 2], lean: 0.4, head: [2, 2, -0.26], back: [[1, -6], [-5, 0], 0.25], front: [[24, -9], [23, 0], 0], wind: 7, mood: 'shout' },
  cast: { mood: 'shut' },
  crouch: { body: [-4, 7], lean: 0.12, head: [0, 1, 0], back: [[-13, -7], [-13, 0], 0], front: [[10, -8], [9, 0], 0], wind: 1, mood: 'calm' },
  upper: { body: [6, -13], lean: -0.1, head: [0, 0, -0.1], back: [[-3, -10], [-5, -4], 0.6], front: [[17, -16], [10, -8], 0.5], wind: -4, mood: 'shout' },
  cross: { body: [11, 2], lean: 0.3, head: [2, 1, -0.18], back: [[0, -6], [-6, 0], 0.2], front: [[23, -10], [22, 0], 0], wind: 6, mood: 'shout' },
  kick: { body: [3, 0], lean: -0.42, head: [2, 1, 0.34], back: [[-3, -8], [1, 0], 0], front: [[18, -24], [34, -23], -1.2], wind: 5, mood: 'shout' },
  sweep: { body: [-5, 8], lean: -0.2, head: [2, 1, 0.16], back: [[-13, -9], [-8, 0], 0], front: [[14, -7], [31, -1], -0.25], wind: 6, mood: 'shout' },
  fly: { body: [6, -16], lean: -0.62, head: [3, 1, 0.5], back: [[4, -10], [-5, -12], 0.7], front: [[20, -26], [36, -24], -1.15], wind: 8, mood: 'shout' },
  dive: { body: [6, 8], lean: 0.72, head: [2, 1, -0.44], back: [[-7, -9], [-12, 0], 0.15], front: [[18, -9], [14, 0], 0], wind: -4, mood: 'shout' },
  shield: { body: [-3, 3], lean: 0.02, head: [0, 1, 0], back: [[-10, -7], [-13, 0], 0], front: [[10, -8], [11, 0], 0], wind: 1, mood: 'calm' },
};
// Which drawings follow each other. combo: the normal attacks take turns, and the third one is a kick.
export const MOVES = {
  combo: [['ready', 'strike', 'idle'], ['ready', 'cross', 'hold'], ['crouch', 'kick', 'shield']],
  risingFist: ['crouch', 'upper', 'upper', 'hold'],
  lowSweep: ['crouch', 'sweep', 'sweep', 'crouch'],
  flyingKick: ['crouch', 'fly', 'fly', 'crouch'],
  echoFist: ['ready', 'strike', 'strike', 'strike'],
  deepBreath: ['cast'],
  counterStance: ['shield'],
  beadStrike: ['ready', 'cross', 'cross', 'hold'],
  mountainBreaker: ['upper', 'dive', 'dive', 'dive'],
};
const shared = { farOver: true, poses, stance, wide: [5, 6.2, 5.4] };
const bare = [4, 3.7, 3.3];
export const simple = {
  ...shared, trousers: LINEN, boot: WOOD, top: WRAP,
  far: { sleeve: SKIN, hand: SKIN, cuff: wraps, w: bare, over: wrapFist }, near: { sleeve: SKIN, hand: SKIN, cuff: wraps, w: bare, over: wrapFist },
  back: (p, w) => sash(p, w * 0.8, TEAL),
  torso(p) {
    shorts(p, LINEN);
    p.cel('M-7 -33 L12 -33 C14.500 -27 13.500 -20 12.500 -15 L-8 -15 C-10 -21 -10 -28 -7 -33 Z', SKIN, { sh: 'M-11 -34 H-1 C-4 -27 -4 -20 -2 -14 H-11 Z M-11 -36 H15 V-28 C8 -25.500 0 -25.500 -11 -28 Z', detail() { p.line('M9 -24 L12 -23', SKIN[1], 0.8); } });
    p.cel('M-8 -33 L4 -33 C9 -27 12 -21 13.500 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', TEAL, { sh: 'M-12 -34 H-3 C-5 -27 -5 -20 -3 -14 H-12 Z', inside: () => p.line('M0 -31 C4 -26 6 -21 7 -15 M-4 -28 C-2 -23 -1 -19 -1 -15', TEAL[1], 1), detail() { grooves(p, [[-6, -30, -5, -22, -6, -16, 0.7], [1, -29, 6, -23, 9, -16, 0.7]], TEAL[1], TEAL[4]); stitches(p, 3, -31, 10.500, -17, 6, TEAL[4], 1.200); } }); // over one shoulder
    p.line('M4.500 -33 C9 -27 12 -21 13.300 -16', LINEN[3], 1.500);
    belt(p, LINEN); beads(p, BEAD, 2.9);
  },
  head(p, w, mood) { braid(p, w, TEAL); knot(p, WOOD, TEAL); visage(p, mood, 0); hair(p, w); },
};
export const lantern = {
  ...shared, trousers: LINEN, boot: NIGHT, top: TRIM,
  far: { sleeve: DEEP, hand: SKIN, cuff: bracer, over: dawnFist },
  near: { sleeve: DEEP, hand: SKIN, cuff: bracer, over: dawnFist, shoulder: (p, x, y) => p.at(x, y, 0, () => { // two layers that point up like a temple roof
    p.cel('M-6 6 C-10 5 -14 2 -17 -3 C-11 -3 -8 -5 -5 -8 C0 -9 5 -6 6 -1 L3 6 C0 4 -3 4 -6 6 Z', LINEN, { sh: 'M-18 -1 C-8 1 0 0 7 1 V8 H-18 Z', hi: 'M-4 -6 C-1 -7.200 2 -6 3.500 -4 L-1 -4 Z', detail() { grooves(p, [[-4, 3, -9, 0, -14, -2.5, 0.6], [-1, 2, -3, -3, -3, -6.5, 0.6], [2, 2, 2, -2, 1, -5.5, 0.5]], LINEN[1], LINEN[4]); } });
    p.line('M-16.300 -2.800 C-13 1.500 -9.500 4 -6 5 C-3 3 0 3 2.800 5', TRIM[3], 1.300);
    p.cel('M-5 -2 C-8 -3 -10 -5 -12 -9 C-7 -8.500 -5 -10 -2 -12 C2 -11 4.500 -8 4.500 -4 C1 -4.500 -2 -4 -5 -2 Z', TEAL, { w: 1, sh: 'M-13 -7 C-6 -5 0 -6 6 -6 V0 H-13 Z', detail() { grooves(p, [[-3, -4, -6, -6, -10, -8, 0.6], [1, -5, 1, -8, -1, -10.5, 0.6]], TEAL[1], TEAL[4]); } });
  }) },
  back(p, w) { // the coat, open behind, and the ends of the belt
    p.cel(`M-7 -32 L9 -32 L9 -5 L3 -1 L-2 -5 L-8 ${1 - w * 0.2} L-14 -4 L${-(21 + w * 0.6)} ${-w * 0.7} L${-(28 + w)} ${-(7 + w * 1.2)} C-20 -13 -14 -23 -7 -32 Z`, LINEN, {
      sh: `M-2 -33 L-7 -4 L${-(17 + w * 0.6)} 2 L10 6 V-33 Z`, inside: () => p.fill(`M-32 ${-(5 + w)} L-20 -4 L-14 -9 L-8 -4 L-2 -10 L3 -6 L12 -11 V8 H-34 Z`, TEAL[2]), detail() { grooves(p, [[-5, -29, -10, -15, -14, -7, 1], [-2, -28, -4, -15, -3, -8, 0.9], [-8, -26, -15, -15, -23, -7, 0.9]], LINEN[1], LINEN[4]); for (const x of [-22, -16.500, -10, -4]) p.line(`M${x} -4.500 l1.500 -1.500 l1.500 1.500`, TRIM[3], 0.8); } });
    edge(p, `M${-(27 + w)} ${-(6.5 + w * 1.1)} L${-(21 + w * 0.6)} ${-0.8 - w * 0.7} L-14 -5 L-8 ${-w * 0.2} L-2 -6 L3 -2`, 1.200);
    sash(p, w, TEAL, true);
  },
  torso(p) {
    shorts(p, LINEN, true);
    p.cel('M-8 -33 L13 -33 C15.500 -27 14 -20 13 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', LINEN, { sh: 'M-12 -34 H-2 C-5 -27 -5 -20 -3 -14 H-12 Z M-12 -36 H17 V-28 C9 -25.500 -2 -25.500 -12 -28 Z', detail() { grooves(p, [[-7, -26, -5, -21, -1, -17, 0.7], [12.5, -27, 11.5, -21, 7, -17, 0.7]], LINEN[1], LINEN[4]); stitches(p, -5, -31, 0.500, -16.500, 7, TRIM[2], 1.100); } });
    p.cel('M-3 -33 L10 -33 L4.500 -15 L.5 -15 Z', DEEP, { w: 1, sh: 'M-4 -34 H11 L8 -26 H-1 Z', detail() { for (const y of [-24.500, -20.500]) p.line(`M2.200 ${y} L3.500 ${y - 1.500} L4.800 ${y} L3.500 ${y + 1.500} Z`, TRIM[3], 0.6); } });
    edge(p, 'M-3.500 -33 L2.400 -15.500 M10.500 -33 L4.500 -15.500', 1.200);
    belt(p, TEAL);
    p.cel('M-3 -9 L2.600 -15 L8 -9 L7 -1 L2.600 3 L-2 -1 Z', DEEP, { sh: 'M2.600 -16 H10 V5 H2.600 Z', detail() { p.line('M2.600 -8.500 L4.800 -5.500 L2.600 -2 L0.400 -5.500 Z', TRIM[3], 0.8); } }); edge(p, 'M-2.600 -8.600 L-1.600 -1.400 L2.600 2.200 L6.600 -1.400 L7.600 -8.600', 1.100); // a flap below the belt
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
export { dawnFist as fist };
