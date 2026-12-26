// The warriors of the kingdom, drawn by hand on the same body as the heroes: the militia with spear and shield, the slinger,
// the shieldbearer behind a tower shield, and the wallbreaker with a powder keg.
// They are seen small and in crowds, so they have few and large shapes, and one colour each.
import { R } from './pen.js';
import { face as faceOf, figure } from './body.js';

const C = {
  iron: ['#262a48', '#58648c', '#8696b8', '#c2d2e4', '#ffffff'], blue: ['#14264e', '#234a8c', '#3468b8', '#4c92e0', '#a4d4ff'], leather: ['#2f1a22', '#5a3330', '#84503a', '#b57a48', '#e0ac6c'],
  wood: ['#371c1c', '#6a3a28', '#96582f', '#c98644', '#f0bd70'], cloth: ['#5c3a36', '#a5785c', '#cfa37c', '#f0d0a0', '#fff0d0'], green: ['#1c3a1c', '#38692c', '#58983a', '#86c44c', '#d2f08a'],
  scarf: ['#5a200c', '#a8441a', '#d86a24', '#ff9a3c', '#ffd08a'], hair: ['#3c1e16', '#6a3420', '#94502c', '#c07a40', '#e8b070'], gold: R.gold,
  plum: ['#24123e', '#4a2a74', '#6e44a4', '#9a6cd4', '#dcc0ff'], red: ['#4a1018', '#8c2028', '#c43a34', '#f0604a', '#ffb49a'], coal: ['#141420', '#2c2c40', '#46465e', '#686884', '#a4a4c0'], spark: ['#8a3408', '#e0701a', '#ffa82e', '#ffe070', '#ffffff'],
};

const spear = (p, x, y, a) => p.at(x, y, a, () => {
  p.cel('M-20 -1.600 H36 V1.600 H-20 Z', C.wood, { sh: 'M-21 .3 H37 V3 H-21 Z' });
  p.cel('M34 -2.600 H39 V2.600 H34 Z', C.leather, { w: 0.9 });
  p.cel('M37 -1.500 L43 -6 L57 0 L43 6 L37 1.500 Z', C.iron, { sh: 'M36 .5 H58 V8 H36 Z' });
});
const roundShield = (p, x, y) => {
  p.cel(`M${x - 11} ${y} a11 12 0 1 0 22 0 a11 12 0 1 0 -22 0 Z`, C.wood, { sh: `M${x + 3} ${y - 13} C${x + 7} ${y - 3} ${x + 3} ${y + 7} ${x - 8} ${y + 9} V${y + 14} H${x + 13} V${y - 13} Z`, inside: () => p.line(`M${x - 4} ${y - 13} V${y + 13} M${x + 4} ${y - 13} V${y + 13}`, C.wood[1], 1) });
  p.line(`M${x - 10} ${y} a10 11 0 1 0 20 0 a10 11 0 1 0 -20 0 Z`, C.iron[2], 2.2);
  p.cel(`M${x - 4} ${y} a4 4.200 0 1 0 8 0 a4 4.200 0 1 0 -8 0 Z`, C.gold, { w: 1, sh: `M${x - 5} ${y + 1} H${x + 5} V${y + 6} H${x - 5} Z` });
};
const sling = (p, x, y, a) => p.at(x, y, a, () => {
  p.line('M0 0 C10 -3 18 -3 25 -1 M0 0 C10 4 18 4 25 1', C.leather[0], 1.700);
  p.cel('M22 0 C22 -6 33 -6 33 0 C33 6 22 6 22 0 Z', C.leather, { w: 1 });
  p.cel('M25 -1 a3.500 3.500 0 1 0 7 0 a3.500 3.500 0 1 0 -7 0 Z', R.stone, { w: 1, hi: 'M26 -2.500 h2.500 v2 h-2.500 Z' });
});

const towerShield = (p, x, y) => {
  const [l, r, t, b] = [x - 13, x + 13, y - 21, y + 21];
  const shape = `M${l} ${t + 4} C${l + 7} ${t - 3} ${r - 7} ${t - 3} ${r} ${t + 4} L${r + 1} ${b - 8} C${r - 2} ${b} ${x + 5} ${b + 3} ${x} ${b + 5} C${x - 5} ${b + 3} ${l + 2} ${b} ${l - 1} ${b - 8} Z`;
  p.cel(shape, C.iron, { w: 1.9, sh: `M${x + 5} ${t - 6} H${r + 6} V${b + 8} H${x - 8} C${x + 3} ${b - 6} ${x + 6} ${y} ${x + 5} ${t - 6} Z`, hi: `M${l + 3} ${t + 7} C${l + 6} ${t + 4} ${l + 9} ${t + 4} ${l + 11} ${t + 3} L${l + 9} ${y} L${l + 4} ${y + 4} Z` });
  p.cel(`M${x - 8} ${t + 7} C${x - 4} ${t + 4} ${x + 4} ${t + 4} ${x + 8} ${t + 7} L${x + 8.5} ${b - 9} L${x} ${b - 1} L${x - 8.5} ${b - 9} Z`, C.plum, { w: 1.1, sh: `M${x + 1} ${t} H${x + 12} V${b + 3} H${x - 4} Z` });
  p.cel(`M${x} ${y - 11} L${x + 5} ${y - 1} L${x} ${y + 10} L${x - 5} ${y - 1} Z`, C.gold, { w: 1, sh: `M${x} ${y - 12} H${x + 7} V${y + 12} H${x} Z` });
};
const mace = (p, x, y, a) => p.at(x, y, a, () => {
  p.cel('M-7 -1.800 H20 V1.800 H-7 Z', C.leather, { sh: 'M-8 .3 H21 V3 H-8 Z' });
  p.cel('M17 -4 L20 -9 L25 -6 L30 -9 L33 -4 L37 0 L33 4 L30 9 L25 6 L20 9 L17 4 Z', C.iron, { sh: 'M16 1 H38 V10 H16 Z', hi: 'M20 -5 L25 -4 L30 -5 L29 -3 L21 -3 Z' });
});
const keg = (p, x, y, a) => p.at(x, y, a, () => {
  p.line('M22 -7 C27 -9 28 -4 32 -7', C.leather[0], 2);
  p.cel('M31 -10 L33 -15 L35 -11 L39 -13 L37 -9 L40 -6 L35 -6 L33 -2 L31.500 -6 L27 -7 Z', C.spark, { w: 0.9, hi: 'M32 -10 h4 v3 h-4 Z' });
  p.cel('M-4 -10 C2 -14 16 -14 22 -10 C26 -4 26 4 22 10 C16 14 2 14 -4 10 C-8 4 -8 -4 -4 -10 Z', C.wood, { w: 1.7, sh: 'M-8 3 C4 8 16 8 27 2 V15 H-8 Z', hi: 'M0 -9 C5 -11 12 -11 17 -9 L16 -6 C11 -8 5 -8 1 -6 Z', inside: () => { p.line('M0 -13 C-3 -5 -3 5 0 13 M18 -13 C21 -5 21 5 18 13', C.coal[1], 3.400); p.line('M9 -13 V13', C.wood[1], 1); } });
  p.cel('M5 -4 h8 v8 h-8 Z', C.red, { w: 0.9, sh: 'M9 -5 h6 v11 h-6 Z' });
});

const tunic = (p, cols, belt) => {
  p.cel('M-8 -19 L12 -19 C14 -14 15 -10 17 -6 C10 -3.500 -6 -3.500 -13 -6 C-11 -11 -9 -14 -8 -19 Z', cols, { sh: 'M-15 -20 H-3 L-5 -2 H-15 Z M10 -20 L11 -2 H19 Z' });
  p.cel('M-7 -33 L12 -33 C14 -27 13 -21 12 -15 L-8 -15 C-10 -21 -10 -28 -7 -33 Z', cols, { sh: 'M-11 -34 H-2 C-5 -27 -5 -20 -3 -14 H-11 Z M-11 -36 H15 V-29 C8 -26.500 0 -26.500 -11 -29 Z' });
  p.cel('M-8.500 -19 H12.500 V-15 H-8.500 Z', belt, { sh: 'M-9 -17 H13 V-14 H-9 Z' });
  p.cel('M1 -19.500 h5 v5 h-5 Z', C.gold, { w: 0.9 });
};
const SHADE = 'M-16 -76 H30 V-52 C24 -55 4 -55 -5 -51 C-8 -46 -9 -42 -9 -38 H-16 Z ';
const face = (p, mood) => faceOf(p, { eye: ['#3a1a14', '#4a2616', '#a0602c', '#f0b468'], brow: C.hair[1], mood, strong: 1, shadow: SHADE });

const militia = {
  trousers: C.leather, boot: C.leather, top: C.cloth, farOver: true,
  far: { sleeve: C.blue, hand: R.skin, over: (p, x, y) => roundShield(p, x + 2, y) },
  near: { sleeve: C.blue, hand: R.skin, weapon: spear },
  torso(p) { tunic(p, C.blue, C.leather); },
  head(p, w, mood) {
    p.cel('M-14 -58 C-21 -50 -21 -40 -16 -32 L-6 -33 L-4 -56 Z', C.hair, { sh: 'M-10 -58 C-14 -48 -14 -40 -10 -30 H-2 V-58 Z' });
    face(p, mood);
    p.cel('M-13 -58 C-13 -76 -6 -86 8 -86 C22 -86 30 -76 30 -58 Z', C.iron, { sh: 'M14 -88 C22 -78 23 -68 20 -56 H34 V-88 Z M-16 -62 H34 V-54 H-16 Z', hi: 'M-7 -66 C-6 -74 -1 -80 5 -81 L5 -76 C0 -75 -3 -71 -3 -66 Z' });
    p.cel('M-27 -53 C-18 -64 34 -65 45 -54 C38 -50 28 -53.500 8 -54 C-10 -54 -20 -49.500 -27 -53 Z', C.iron, { sh: 'M-30 -54 C-10 -58 28 -58 48 -55 V-48 H-30 Z', hi: 'M-14 -58.500 C-6 -60.500 4 -61 12 -61 L10 -59 C2 -59 -6 -58 -14 -58.500 Z' }); // a wide brim
    p.cel('M4 -88 C4 -93 12 -93 12 -88 L11 -84 H5 Z', C.gold, { w: 1 });
  },
  poses: {
    idle: { far: [[18, -22], [19, -16], 0], near: [[-14, -22], [-13, -15], -1.95] }, idle2: { far: [[18, -21], [19, -15], 0], near: [[-14, -21], [-13, -14], -1.93] },
    walk1: { far: [[18, -22], [20, -17], 0], near: [[-14, -22], [-14, -16], -2.05] }, walk2: { far: [[18, -22], [19, -17], 0], near: [[-14, -22], [-13, -15], -2.02] }, walk3: { far: [[18, -22], [19, -16], 0], near: [[-13, -21], [-11, -15], -2.05] }, walk4: { far: [[18, -22], [19, -17], 0], near: [[-14, -22], [-13, -15], -2.02] },
    ready: { far: [[14, -20], [19, -18], 0], near: [[-18, -24], [-21, -22], -0.08] }, strike: { far: [[18, -18], [13, -18], 0], near: [[8, -16], [23, -20], 0.02] }, hold: { far: [[18, -18], [13, -18], 0], near: [[6, -16], [20, -19], 0.06] },
    cast: { far: [[18, -22], [19, -16], 0], near: [[-14, -30], [-14, -38], -1.4] }, fallen: { far: [[17, -24], [22, -21], 0], near: [[-15, -14], [-18, -5], 3.1] },
  },
};

const slinger = {
  trousers: C.cloth, boot: C.leather, top: C.leather,
  far: { sleeve: C.green, hand: R.skin }, near: { sleeve: C.green, hand: R.skin, weapon: sling },
  back(p, w) { p.cel(`M-5 -33 C-14 ${-(32 + w * 0.4)} -20 ${-(29 + w)} -30 ${-(32 + w * 1.4)} L-27 ${-(26 + w)} L-34 ${-(22 + w * 1.4)} C-22 ${-(19 + w)} -12 -23 -2 -27 Z`, C.scarf, { sh: 'M-2 -28 C-14 -27 -24 -24 -36 -25 V-14 H0 Z' }); },
  torso(p) {
    tunic(p, C.green, C.leather);
    p.line('M-7 -31 L11 -17', C.leather[0], 4.600); p.line('M-7 -31 L11 -17', C.leather[3], 2.600);
    p.cel('M-14 -17 C-14 -20 -4 -20 -3 -17 L-3.500 -8 C-6 -5.500 -12 -5.500 -14 -8 Z', C.leather, { sh: 'M-8 -20 L-7 -4 H-1 V-20 Z' }); // the bag with stones
    p.cel('M-8 -33 C-4 -29 10 -29 14 -33 L16 -28 C9 -23 -4 -23 -11 -28 Z', C.scarf, { sh: 'M-12 -29 C-4 -25 8 -25 17 -30 V-22 H-12 Z' });
  },
  head(p, w, mood) {
    p.cel(`M-6 -66 C-20 -64 -24 -50 -20 -40 C-20 -36 -24 -33 ${-(27 + w * 0.5)} ${-(32 + w * 0.5)} C-20 -28 -12 -30 -5 -34 Z`, C.hair, { sh: 'M-10 -58 C-16 -48 -14 -40 -18 -28 L-2 -30 V-60 Z' });
    face(p, mood);
    p.cel('M-17 -44 C-23 -64 -10 -79 8 -79 C26 -79 36 -66 31 -49 C29 -53 27 -55 24 -56 C22 -52 19 -50 16 -50 C17 -53 17 -55 15 -57 C11 -52 5 -50 1 -50 C2 -53 2 -55 1 -57 C-4 -52 -8 -46 -10 -36 C-14 -37 -16 -40 -17 -44 Z', C.hair, { sh: 'M-22 -46 C-18 -58 -12 -62 -6 -64 C-10 -54 -10 -46 -10 -34 H-20 Z M26 -72 C28 -64 27 -58 25 -54 L34 -46 V-72 Z', hi: 'M-6 -66 C-2 -72 4 -74 10 -74 L8 -70 C3 -70 -2 -67 -4 -64 Z' });
    p.cel('M-18.500 -56 C-12 -66 26 -68 32.500 -58 L32 -65 C24 -75 -8 -74 -18 -64 Z', C.scarf, { sh: 'M-20 -58 C-10 -66 24 -68 34 -60 V-54 H-20 Z' });
    p.cel(`M-17 -62 L${-(31 + w * 0.6)} ${-(68 + w)} L-27 -61 L${-(33 + w * 0.6)} ${-(54 + w)} L-17 -57 Z`, C.scarf, { sh: 'M-15 -60 L-36 -59 V-50 H-15 Z' });
  },
  poses: {
    idle: { far: [[18, -20], [16, -13]], near: [[-14, -21], [-12, -14], 2.7] }, idle2: { far: [[18, -19], [16, -12]], near: [[-14, -20], [-12, -13], 2.72] },
    walk1: { far: [[18, -20], [20, -14]], near: [[-14, -21], [-16, -15], 2.85] }, walk2: { far: [[18, -20], [17, -13]], near: [[-14, -21], [-12, -14], 2.75] }, walk3: { far: [[16, -19], [12, -13]], near: [[-12, -20], [-7, -14], 2.7] }, walk4: { far: [[18, -20], [17, -13]], near: [[-14, -21], [-12, -14], 2.75] },
    ready: { far: [[20, -26], [28, -30]], near: [[-20, -34], [-22, -43], -2.5] }, strike: { far: [[16, -19], [12, -13]], near: [[8, -22], [23, -26], -0.12] }, hold: { far: [[16, -19], [12, -13]], near: [[8, -24], [20, -22], 0.7] },
    cast: { far: [[18, -26], [24, -33]], near: [[-16, -32], [-18, -42], -1.4] }, fallen: { far: [[17, -24], [22, -21]], near: [[-15, -14], [-18, -5], 3.1] },
  },
};

const shieldbearer = {
  trousers: C.coal, boot: C.iron, top: C.coal, farOver: true,
  far: { sleeve: C.iron, hand: C.iron, over: (p, x, y) => towerShield(p, x + 5, y + 2) }, near: { sleeve: C.iron, hand: C.iron, weapon: mace },
  torso(p) {
    tunic(p, C.plum, C.leather);
    p.cel('M-10 -33 C-3 -36 9 -36 15 -33 C16 -27 15 -23 13 -20 C6 -17 -3 -17 -9 -20 C-11 -24 -11 -29 -10 -33 Z', C.iron, { sh: 'M-13 -37 H-3 C-6 -28 -5 -22 -4 -16 H-13 Z M10 -37 C11 -28 10 -22 8 -16 H18 V-37 Z', hi: 'M-1 -32 C3 -33 7 -33 10 -32 L9 -28 C6 -29 2 -29 0 -28 Z' });
  },
  head(p, w, mood) {
    face(p, mood);
    p.cel('M-17 -46 C-22 -70 -8 -84 8 -84 C25 -84 35 -70 32 -47 L27 -45 C27 -53 26 -57 24 -60 C12 -63 -2 -62 -8 -58 C-9 -48 -9 -40 -7 -32 L-15 -33 C-17 -37 -17 -42 -17 -46 Z', C.iron, { sh: 'M18 -86 C26 -76 27 -68 24 -58 L36 -44 V-86 Z M-22 -44 C-14 -50 -12 -54 -9 -62 L-4 -30 H-20 Z', hi: 'M-8 -65 C-6 -73 0 -78 6 -79 L6 -74 C1 -73 -3 -69 -4 -64 Z' });
    p.cel('M-9 -64 C4 -69 18 -68 28 -62 L27 -56 C16 -62 2 -62 -9 -57 Z', C.gold, { w: 1.1, sh: 'M-10 -60 C4 -65 18 -64 29 -59 V-54 H-10 Z' });
    p.cel(`M5 -83 C2 -92 -8 -96 ${-(20 + w)} ${-(92 - w)} C${-(16 + w)} -88 -16 -84 ${-(24 + w)} ${-(80 - w)} C-14 -77 -4 -78 4 -80 L12 -83 Z`, C.plum, { sh: 'M-26 -82 C-14 -82 -4 -84 10 -84 V-74 H-26 Z' });
  },
  poses: {
    idle: { far: [[19, -22], [22, -18], 0], near: [[-15, -21], [-15, -14], 2.35] }, idle2: { far: [[19, -21], [22, -17], 0], near: [[-15, -20], [-15, -13], 2.38] },
    walk1: { far: [[19, -22], [23, -19], 0], near: [[-15, -21], [-17, -15], 2.45] }, walk2: { far: [[19, -22], [22, -18], 0], near: [[-15, -21], [-15, -14], 2.38] }, walk3: { far: [[19, -22], [22, -18], 0], near: [[-14, -20], [-12, -14], 2.35] }, walk4: { far: [[19, -22], [22, -18], 0], near: [[-15, -21], [-15, -14], 2.38] },
    ready: { far: [[17, -21], [20, -18], 0], near: [[-20, -33], [-25, -41], -2.2] }, strike: { far: [[16, -19], [14, -16], 0], near: [[10, -22], [27, -27], 0.05] }, hold: { far: [[16, -19], [14, -16], 0], near: [[9, -21], [24, -23], 0.45] },
    cast: { far: [[19, -24], [23, -23], 0], near: [[-15, -30], [-16, -40], -1.5] }, fallen: { far: [[17, -24], [22, -21], 0], near: [[-15, -14], [-18, -5], 3.1] },
  },
};

const wallbreaker = {
  trousers: C.leather, boot: C.coal, top: C.cloth,
  far: { sleeve: C.cloth, hand: C.leather }, near: { sleeve: C.cloth, hand: C.leather, weapon: keg },
  torso(p) {
    tunic(p, C.red, C.leather);
    p.line('M-6 -32 L-3 -18 M11 -32 L9 -18', C.leather[0], 4.400); p.line('M-6 -32 L-3 -18 M11 -32 L9 -18', C.leather[3], 2.500);
  },
  head(p, w, mood) {
    p.cel('M-14 -60 C-23 -52 -22 -40 -15 -31 L-5 -33 L-4 -58 Z', C.coal, { sh: 'M-10 -60 C-14 -48 -13 -40 -9 -30 H-1 V-60 Z' });
    face(p, mood);
    p.cel(`M-17 -48 L-25 -56 L-18 -59 L${-(25 + w)} -70 L-14 -69 L${-(15 + w * 0.6)} -82 L-5 -77 L1 -89 L8 -79 L19 -87 L20 -76 L32 -76 L28 -66 L36 -58 L29 -56 C25 -60 12 -62 2 -61 C-6 -60 -10 -50 -10 -38 C-15 -40 -16 -44 -17 -48 Z`, C.coal, { sh: 'M-26 -50 C-14 -58 -8 -66 -2 -66 C-8 -56 -9 -46 -9 -36 H-20 Z M22 -88 C24 -74 22 -66 20 -60 L38 -52 V-88 Z', hi: 'M-6 -72 L0 -80 L4 -74 L2 -70 Z' });
    p.line('M-15 -60 C-4 -67 18 -68 31 -61', C.leather[0], 6); p.line('M-15 -60 C-4 -67 18 -68 31 -61', C.leather[2], 3.600);
    for (const x of [6, 21]) p.cel(`M${x - 7.5} -65 a7.500 6.800 0 1 0 15 0 a7.500 6.800 0 1 0 -15 0 Z`, C.gold, { w: 1.2, inside: () => p.cel(`M${x - 4.500} -65 a4.500 4 0 1 0 9 0 a4.500 4 0 1 0 -9 0 Z`, C.spark, { w: 0.8 }) });
  },
  poses: {
    idle: { far: [[17, -23], [21, -26]], near: [[-9, -21], [2, -19], 0.05] }, idle2: { far: [[17, -22], [21, -25]], near: [[-9, -20], [2, -18], 0.05] },
    walk1: { far: [[17, -24], [21, -27]], near: [[-9, -22], [2, -20], -0.05] }, walk2: { far: [[17, -23], [21, -26]], near: [[-9, -21], [2, -19], 0.05] }, walk3: { far: [[17, -24], [21, -27]], near: [[-9, -22], [2, -20], 0.12] }, walk4: { far: [[17, -23], [21, -26]], near: [[-9, -21], [2, -19], 0.05] },
    ready: { far: [[17, -26], [20, -30]], near: [[-11, -24], [-2, -25], -0.3] }, strike: { far: [[18, -22], [28, -23]], near: [[6, -20], [17, -20], 0.1] }, hold: { far: [[18, -22], [26, -23]], near: [[6, -20], [15, -19], 0.15] },
    cast: { far: [[18, -26], [24, -33]], near: [[-9, -22], [2, -22], -0.1] }, fallen: { far: [[17, -24], [22, -21]], near: [[-15, -14], [-14, -8], 3.1] },
  },
};

export const WARRIOR_LOOKS = { militia, slinger, shieldbearer, wallbreaker };
export const WARRIOR_POSES = ['idle', 'idle2', 'walk1', 'walk2', 'walk3', 'walk4', 'ready', 'strike', 'hold'];
const WALK = ['walk1', 'walk2', 'walk3', 'walk4'];
export function warriorPoseAt({ time = 0, walking = false, swing = 0 }) {
  const p = 1 - swing;
  if (swing > 0 && p < 0.72) return p < 0.12 ? 'ready' : p < 0.44 ? 'strike' : 'hold';
  return walking ? WALK[Math.floor(time * 8) % 4] : time % 1.2 < 0.6 ? 'idle' : 'idle2';
}
export const paintWarrior = (ctx, kind, pose) => figure(ctx, WARRIOR_LOOKS[kind], pose, { lw: 1.4 });
