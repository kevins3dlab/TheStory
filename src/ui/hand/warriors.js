// The warriors of the kingdom, drawn by hand on the same body as the heroes: the militia with spear and shield, and the slinger.
// They are seen small and in crowds, so they have few and large shapes, and one colour each.
import { R } from './pen.js';
import { face as faceOf, figure } from './body.js';

const C = {
  iron: ['#262a48', '#58648c', '#8696b8', '#c2d2e4', '#ffffff'], blue: ['#14264e', '#234a8c', '#3468b8', '#4c92e0', '#a4d4ff'], leather: ['#2f1a22', '#5a3330', '#84503a', '#b57a48', '#e0ac6c'],
  wood: ['#371c1c', '#6a3a28', '#96582f', '#c98644', '#f0bd70'], cloth: ['#5c3a36', '#a5785c', '#cfa37c', '#f0d0a0', '#fff0d0'], green: ['#1c3a1c', '#38692c', '#58983a', '#86c44c', '#d2f08a'],
  scarf: ['#5a200c', '#a8441a', '#d86a24', '#ff9a3c', '#ffd08a'], hair: ['#3c1e16', '#6a3420', '#94502c', '#c07a40', '#e8b070'], gold: R.gold,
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
  back(p, w) { p.cel(`M-5 -33 C-14 -${32 + w * 0.4} -20 -${29 + w} -30 -${32 + w * 1.4} L-27 -${26 + w} L-34 -${22 + w * 1.4} C-22 -${19 + w} -12 -23 -2 -27 Z`, C.scarf, { sh: 'M-2 -28 C-14 -27 -24 -24 -36 -25 V-14 H0 Z' }); },
  torso(p) {
    tunic(p, C.green, C.leather);
    p.line('M-7 -31 L11 -17', C.leather[0], 4.600); p.line('M-7 -31 L11 -17', C.leather[3], 2.600);
    p.cel('M-14 -17 C-14 -20 -4 -20 -3 -17 L-3.500 -8 C-6 -5.500 -12 -5.500 -14 -8 Z', C.leather, { sh: 'M-8 -20 L-7 -4 H-1 V-20 Z' }); // the bag with stones
    p.cel('M-8 -33 C-4 -29 10 -29 14 -33 L16 -28 C9 -23 -4 -23 -11 -28 Z', C.scarf, { sh: 'M-12 -29 C-4 -25 8 -25 17 -30 V-22 H-12 Z' });
  },
  head(p, w, mood) {
    p.cel(`M-6 -66 C-20 -64 -24 -50 -20 -40 C-20 -36 -24 -33 -${27 + w * 0.5} -${32 + w * 0.5} C-20 -28 -12 -30 -5 -34 Z`, C.hair, { sh: 'M-10 -58 C-16 -48 -14 -40 -18 -28 L-2 -30 V-60 Z' });
    face(p, mood);
    p.cel('M-17 -44 C-23 -64 -10 -79 8 -79 C26 -79 36 -66 31 -49 C29 -53 27 -55 24 -56 C22 -52 19 -50 16 -50 C17 -53 17 -55 15 -57 C11 -52 5 -50 1 -50 C2 -53 2 -55 1 -57 C-4 -52 -8 -46 -10 -36 C-14 -37 -16 -40 -17 -44 Z', C.hair, { sh: 'M-22 -46 C-18 -58 -12 -62 -6 -64 C-10 -54 -10 -46 -10 -34 H-20 Z M26 -72 C28 -64 27 -58 25 -54 L34 -46 V-72 Z', hi: 'M-6 -66 C-2 -72 4 -74 10 -74 L8 -70 C3 -70 -2 -67 -4 -64 Z' });
    p.cel('M-18.500 -56 C-12 -66 26 -68 32.500 -58 L32 -65 C24 -75 -8 -74 -18 -64 Z', C.scarf, { sh: 'M-20 -58 C-10 -66 24 -68 34 -60 V-54 H-20 Z' });
    p.cel(`M-17 -62 L-${31 + w * 0.6} -${68 + w} L-27 -61 L-${33 + w * 0.6} -${54 + w} L-17 -57 Z`, C.scarf, { sh: 'M-15 -60 L-36 -59 V-50 H-15 Z' });
  },
  poses: {
    idle: { far: [[18, -20], [16, -13]], near: [[-14, -21], [-12, -14], 2.7] }, idle2: { far: [[18, -19], [16, -12]], near: [[-14, -20], [-12, -13], 2.72] },
    walk1: { far: [[18, -20], [20, -14]], near: [[-14, -21], [-16, -15], 2.85] }, walk2: { far: [[18, -20], [17, -13]], near: [[-14, -21], [-12, -14], 2.75] }, walk3: { far: [[16, -19], [12, -13]], near: [[-12, -20], [-7, -14], 2.7] }, walk4: { far: [[18, -20], [17, -13]], near: [[-14, -21], [-12, -14], 2.75] },
    ready: { far: [[20, -26], [28, -30]], near: [[-20, -34], [-22, -43], -2.5] }, strike: { far: [[16, -19], [12, -13]], near: [[8, -22], [23, -26], -0.12] }, hold: { far: [[16, -19], [12, -13]], near: [[8, -24], [20, -22], 0.7] },
    cast: { far: [[18, -26], [24, -33]], near: [[-16, -32], [-18, -42], -1.4] }, fallen: { far: [[17, -24], [22, -21]], near: [[-15, -14], [-18, -5], 3.1] },
  },
};

export const WARRIOR_LOOKS = { militia, slinger };
export const WARRIOR_POSES = ['idle', 'idle2', 'walk1', 'walk2', 'walk3', 'walk4', 'ready', 'strike', 'hold'];
const WALK = ['walk1', 'walk2', 'walk3', 'walk4'];
export function warriorPoseAt({ time = 0, walking = false, swing = 0 }) {
  const p = 1 - swing;
  if (swing > 0 && p < 0.72) return p < 0.12 ? 'ready' : p < 0.44 ? 'strike' : 'hold';
  return walking ? WALK[Math.floor(time * 8) % 4] : time % 1.2 < 0.6 ? 'idle' : 'idle2';
}
export const paintWarrior = (ctx, kind, pose) => figure(ctx, WARRIOR_LOOKS[kind], pose, { lw: 1.4 });
