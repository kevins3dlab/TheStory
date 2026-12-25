// The monsters of Sunken Meadow and Ember Wood, the two big bosses that live there, and what the giants wear on their heads.
// Painted and moved like everybody else, see sprites.js. Monsters face left, their feet are at (0, 0).
import { GLOW, MONSTER_MOVES, beast, evilEye, faces, glow, hanging, lineOf, mix, shag, teeth } from './sprites.js';

// ---------- Mud Crab: a round shell with a garden on it, and one claw that is far too big ----------
const CRAB = '#c8694a';
const MUD = '#6d5a48';
beast('crab claw', (b) => { // the joint is at (0, 0), the claw reaches to the left
  b.line('M9 2 Q-5 -6 -9 1', lineOf(CRAB), 7.6); b.line('M9 2 Q-5 -6 -9 1', CRAB, 5.6);
  b.melt(10, 2, 3, 11);
  b.solid('M-7 5 Q-6 -8 -17 -12 Q-29 -13 -32 -3 L-24 -4 L-21 -1 L-30 2 Q-26 11 -15 10 Q-8 10 -7 5 Z', '#dd7d55', { sh: 3.2, li: 1.4, rim: 0, inside: () => { b.oval(-15, -6, 4.5, 2, '#ffd2a0', 0.7, -0.2); b.line('M-12 6 l3 -2 M-16 7.500 l2 -2.500 M-20 8 l1 -2.500 M-26 -9 L-22 -7 M-10 -3 L-8 0', '#7a2f2c', 0.8); b.line('M-13 -9 L-17 -4 L-14 -1', '#5a1f24', 0.8); } });
  teeth(b, [[-27, -3.5, -0.7], [-23, -2.5, -0.6]], 3, '#fff0d8');
});
beast('crab leg', (b) => { const d = 'M0 0 Q7 -7 11 0 L13 8'; b.line(d, lineOf(CRAB), 5); b.line(d, '#b0553f', 2.8); });
faces('mudCrab', (b, dazed) => {
  for (const [x, h] of [[-10, 0], [2, 1]]) { b.line(`M${x} -20 L${x - 1} ${-29 - h}`, lineOf(CRAB), 5); b.line(`M${x} -20 L${x - 1} ${-29 - h}`, CRAB, 2.8); }
  b.solid('M-23 -11 Q-24 -25 -2 -26.500 Q22 -26 23 -11 Q20 -3 0 -2.500 Q-20 -3 -23 -11 Z', CRAB, {
    sh: 4.6, li: 1.6, rim: 1,
    inside: () => {
      b.fill('M-24 -10 Q0 -16 24 -10 L22 0 H-22 Z', '#eda873', 0.75);
      for (const [x, y, r] of [[8, -19, 2.4], [14, -15, 1.6], [2, -21, 1.4]]) b.oval(x, y, r, r * 0.8, '#8c3d35', 0.55);
      b.line('M-21 -15 Q-10 -20 0 -20 M10 -9 L15 -7 M-19 -7 L-14 -5 M17 -20 L20 -16', '#7a2f2c', 0.65, 0.8); b.line('M-20 -16 Q-12 -24 0 -25', '#ffcf9e', 0.5, 0.7); for (const [x, y] of [[-16, -18], [-12, -20], [5, -16], [11, -12], [18, -12]]) b.oval(x, y, 0.6, 0.6, '#7a2f2c');
    },
  });
  b.solid(hanging([[-9, 5], [-3, 8], [4, 4], [11, 9], [18, 5]], -24, false), MUD, { sh: 1.6, li: 0.8, rim: 0, lw: 1.1 }); // mud that dried on
  b.line('M9 -25 Q7 -33 11 -36 M14 -24 Q15 -31 19 -32', '#466e3a', 2); b.oval(11, -37, 2, 2.6, '#9cc85a'); b.oval(19.5, -33, 2, 2.4, '#9cc85a');
  evilEye(b, -11, -30, 4, -1, { dazed, color: '#ffe05a' });
  evilEye(b, 1.5, -31, 4.4, 1, { dazed, color: '#ffe05a' });
  b.solid('M-15 -10 Q-6 -6 5 -10 Q3 -4 -5 -4 Q-13 -4 -15 -10 Z', '#3c1526', { sh: 0, li: 0, rim: 0, lw: 1 });
  teeth(b, [[-11, -8.6, -0.9], [-5, -7.6, -0.8], [1, -8.8, -0.9]], 3);
});

// ---------- Marsh Heron: far too thin, far too patient ----------
const FEATHER = '#6f8fa6';
beast('heron leg', (b) => { const d = 'M0 0 L3 12 L-1 25 M-1 25 L-7 27 M-1 25 L4 27'; b.line(d, '#2a2430', 3.4); b.line(d, '#d59a4e', 1.9); });
beast('heron wing', (b) => {
  b.solid('M-9 -5 Q4 -13 17 -4 L31 7 L22 6 L26 13 L16 9 L17 15 L7 9 Q-6 8 -9 -5 Z', '#56748e', { sh: 3, li: 1.2, rim: 0.9, inside: () => { b.line('M-3 -1 Q8 -3 20 5 M-1 3 Q8 3 15 9 M2 -6 Q12 -6 24 3 M-5 1 Q4 0 12 5 M-4 5 Q3 5 9 9', '#263850', 0.75); b.line('M0 -7 Q10 -9 18 -3 M-2 0 Q8 -1.500 18 5', '#a9c4d6', 0.4, 0.7); } });
  b.melt(-8, -1, 3, 11);
});
beast('heron body', (b) => {
  b.solid('M-13 -4 Q-14 -15 0 -16 Q15 -14 24 2 Q10 11 -3 9 Q-12 6 -13 -4 Z', FEATHER, { sh: 4, li: 1.4, rim: 1, inside: () => { b.fill('M-14 -2 Q-4 3 2 10 H-14 Z', '#d6e2dc', 0.8); b.line('M-10 0 L-9 4 M-7 2 L-6 6 M-3 4 L-2 8 M-11 -5 L-10 -1', '#8fa3a8', 0.6); } });
});
faces('heronHead', (b, dazed) => { // the lower end of the neck is at (0, 0)
  const neck = 'M1 2 Q13 -9 3 -18 Q-4 -25 1 -33';
  b.line(neck, lineOf(FEATHER), 9); b.line(neck, FEATHER, 6.6); b.line('M-1 1 Q10 -9 1 -18 Q-6 -25 -1 -32', '#dfe9e2', 2);
  b.melt(1, 4, 3, 11);
  b.solid('M4 -38 Q14 -43 25 -39 Q16 -37 21 -33 Q13 -36 7 -33 Z', '#2b3a55', { sh: 1, li: 0.7, rim: 0.7, lw: 1 }); // crest
  b.solid('M-9 -32 Q-10 -42 1 -42 Q10 -41 9 -33 Q5 -28 -3 -28 Q-8 -29 -9 -32 Z', '#dfe8e4', { sh: 2.2, li: 1, rim: 0 });
  b.solid('M-8 -36 L-33 -29.500 L-8 -31.500 Z', '#f0b04a', { sh: 1, li: 0.8, rim: 0, lw: 1.1, inside: () => b.line('M-10 -33.500 L-28 -30', '#7a4a1c', 0.5) });
  b.solid('M-8 -31.500 L-28 -28.500 L-7 -28 Z', '#c97f38', { sh: 0.8, li: 0, rim: 0, lw: 1.1 });
  evilEye(b, -3.5, -35.5, 3.6, 1, { dazed, color: '#ff5f4a', rgb: GLOW.ember });
  b.line('M-9 -40 L1 -37.500', '#2b3a55', 2.4);
});

// ---------- Bog Snail: a house with moss on the roof ----------
const SHELL = '#7f7a4c';
beast('snail shell', (b) => {
  b.solid('M-15 -5 Q-19 -29 3 -34 Q27 -34 27 -14 Q26 -2 14 -1 H-10 Z', SHELL, {
    sh: 5, li: 1.8, rim: 1.2,
    inside: () => {
      b.line('M5 -13 Q3 -19 9 -19.500 Q16 -19 15.500 -11.500 Q13 -4 4 -5 Q-6 -7 -5 -17 Q-2 -28 9 -28', '#453f33', 2.4);
      b.line('M6 -14 Q4 -18 9 -18.500 Q14.500 -18 14.500 -12', '#c9bd72', 0.8, 0.8); b.line('M-12 -8 Q-13 -18 -8 -24 M-9 -5 Q-10 -12 -7 -18 M18 -4 Q22 -10 21 -18 M22 -5 Q25 -12 24 -20 M-2 -4 L4 -2 M10 -3 L16 -3', '#453f33', 0.65, 0.85); b.line('M20 -26 L17 -22 L20 -19 L18 -16', '#2c281f', 0.8);
    },
  });
  b.solid(hanging([[-9, 9], [-2, 5], [6, 10], [14, 6], [22, 11]], -29, true), '#5f9244', { sh: 2.6, li: 1.3, rim: 0.8 });
  for (const [x, y, s] of [[2, -38, 1], [10, -40, 1.3], [17, -36, 0.9]]) { b.line(`M${x} ${y + 5} V${y}`, '#e8dcc0', 2.2 * s); b.solid(`M${x - 5 * s} ${y + 1} Q${x} ${y - 7 * s} ${x + 5 * s} ${y + 1} Z`, '#9a5fc0', { sh: 1, li: 0.8, rim: 0, lw: 1 }); }
});
faces('snailBody', (b, dazed) => {
  b.solid('M-28 0 Q-31 -9 -24 -16 Q-17 -20 -11 -13 Q-7 -7 6 -7 Q22 -8 33 0 Q2 3 -28 0 Z', '#b9a77a', { sh: 3.2, li: 1.3, rim: 0.8, inside: () => { b.fill('M-32 -3 Q0 -6 34 -2 V4 H-32 Z', '#e6d8a4', 0.8); for (const [x, y] of [[-4, -6], [4, -5], [-13, -9]]) b.oval(x, y, 1.6, 1, '#7d6b4e', 0.7); } });
  for (const [x, dx, y] of [[-24, -5, -27], [-17, 1, -29]]) { b.line(`M${x} -15 L${x + dx} ${y}`, lineOf('#b9a77a'), 4.2); b.line(`M${x} -15 L${x + dx} ${y}`, '#b9a77a', 2.2); }
  evilEye(b, -29, -27, 3.5, -1, { dazed, color: '#b9f06a', rgb: GLOW.venom });
  evilEye(b, -16, -29, 3.9, 1, { dazed, color: '#b9f06a', rgb: GLOW.venom });
  b.solid('M-28.500 -8 Q-22 -5 -14 -9 Q-17 -3 -23 -3.500 Q-28 -4 -28.500 -8 Z', '#34202e', { sh: 0, li: 0, rim: 0, lw: 1 });
  teeth(b, [[-25, -6.8, -0.7], [-19, -7, -0.7]], 2.8);
});

// ---------- Ash Cub: a small fox that has slept in the fire ----------
const ASH = '#6b6577';
beast('fox tail', (b) => { // the root is at (0, 0), it stands up behind
  b.shine(13, -17, 20, GLOW.ember, 0.7);
  b.solid('M-3 2 Q14 2 15 -9 Q16 -16 10 -20 Q20 -19 20 -27 Q29 -18 26 -7 Q22 9 3 8 Z', ASH, { sh: 3, li: 1.2, rim: 0, inside: () => b.fill('M8 -12 L28 -10 V-32 H6 Z', '#ff8a35') });
  b.fill('M17 -14 Q22 -19 21 -24 Q26 -17 22 -9 Z', '#ffe07a');
});
beast('fox leg', (b) => b.solid('M-3.500 -5 L3.500 -5 L2.500 4 L-5 4 Q-5 1 -2.500 0 Z', '#3b3444', { sh: 1.4, li: 0, rim: 0, lw: 1.1 }));
faces('ashCub', (b, dazed) => {
  b.solid('M-8 -20 Q8 -25 18 -16 Q22 -8 15 -5 H-8 Q-14 -11 -8 -20 Z', ASH, { sh: 3.4, li: 1.3, rim: 1, inside: () => { for (let i = 0; i < 18; i++) b.line(`M${-8 + (i * 7) % 25} ${-20 + (i * 5) % 14} l2.500 1.400`, i % 3 ? '#38323f' : '#b3abbd', 0.5, 0.8); b.line('M4 -17 l4 3 l-3 4 M12 -15 l2 4', '#ff7a30', 1.3); b.line('M4 -17 l4 3 l-3 4 M12 -15 l2 4', '#ffe08a', 0.45); } });
  for (const [x, lean] of [[-20, -4], [-3, 5]]) b.solid(`M${x - 5} -28 L${x + lean} -45 L${x + 7} -29 Z`, ASH, { sh: 1.8, li: 1, rim: 0.7, inside: () => b.fill(`M${x - 1.5} -29 L${x + lean} -40 L${x + 4} -29 Z`, '#ff8a4a') });
  b.solid(`M-22 -31 Q-11 -37 1 -30 Q6 -24 2 -18 L6 -14 L-2 -14 Q-8 -8 -16 -9 L-32 -14 Q-32 -18 -27 -19 Q-26 -27 -22 -31 Z`, ASH, { sh: 3.6, li: 1.4, rim: 0, inside: () => { b.fill('M-34 -17 Q-20 -20 -10 -13 L-6 -6 H-34 Z', '#d9d0d2', 0.95); b.line('M-14 -33 l1.500 3 M-10 -34 l1 3 M-6 -33 l1 3 M-1 -29 l0 3 M1 -25 l0 3 M-4 -18 l1 3 M-9 -15 l2 2.500 M-13 -13 l2 2', '#38323f', 0.55, 0.85); } });
  b.oval(-31, -16, 2.1, 1.7, '#1c1424');
  b.line('M-28 -11.500 Q-19 -9.500 -13 -13', '#2a1a2c', 1.4);
  teeth(b, [[-24, -11.6, -0.8], [-18, -11.4, -0.8]], 2.6);
  evilEye(b, -20.5, -22.5, 3.8, -1, { dazed, color: '#ff9a30', rgb: GLOW.ember });
  evilEye(b, -7.5, -22.5, 4.2, 1, { dazed, color: '#ff9a30', rgb: GLOW.ember });
});

// ---------- Tarling: hot tar that has learned to be angry ----------
const TAR = '#3a2f48';
beast('tar foot', (b) => b.solid('M-26 1 Q-24 -7 -15 -6 Q-8 -10 0 -7 Q10 -10 16 -6 Q26 -7 27 1 Q0 5 -26 1 Z', '#2a2136', { sh: 2, li: 1, rim: 0, light: '#7a6a92' }));
faces('tarling', (b, dazed) => {
  b.solid('M-20 0 Q-26 -13 -17 -24 Q-13 -29 -11 -36 Q-7 -41 -3 -35 Q0 -31 5 -33 Q9 -41 14 -35 Q15 -29 18 -23 Q26 -11 20 0 Q0 4 -20 0 Z', TAR, {
    sh: 5, li: 2, rim: 1.2, rimColor: '#ff8a3c', light: '#8b79a8',
    inside: () => { b.shine(0, 0, 22, GLOW.ember, 0.75); b.fill('M-16 -13 Q-18 -23 -11 -28 Q-13 -20 -12 -13 Z', '#ffffff', 0.28); b.line('M-18 -2 L-14 -6 L-15 -10 M20 -4 L16 -7 L18 -12 M10 -26 L12 -22 L9 -19', '#ff7a2c', 1); b.line('M-18 -2 L-14 -6 L-15 -10 M20 -4 L16 -7 L18 -12 M10 -26 L12 -22 L9 -19', '#ffe08a', 0.35); b.line('M-2 -34 Q2 -27 10 -29 M-8 -30 Q-5 -26 -1 -27', '#8b79a8', 0.6, 0.7); for (const [x, y, r] of [[13, -9, 3], [16, -18, 1.8], [8, -4, 1.8]]) { b.oval(x, y, r, r, '#ff8d35'); b.oval(x - 0.6, y - 0.6, r * 0.5, r * 0.5, '#ffe89a'); } },
  });
  evilEye(b, -11, -19, 4.4, -1, { dazed, color: '#ffa030', rgb: GLOW.ember });
  evilEye(b, 3.5, -19, 5, 1, { dazed, color: '#ffa030', rgb: GLOW.ember });
  b.solid('M-15 -11 Q-4 -7 8 -11 Q5 -1.500 -4 -2 Q-13 -2 -15 -11 Z', '#ff6a24', { sh: 0, li: 0, rim: 0, lw: 1.6, line: '#1b1226', inside: () => b.oval(-4, -3, 7, 3, '#ffd45a') });
  b.line('M-10 -10 V-4 M-3 -9 V-6 M3 -10 V-3', '#2a2136', 2.4); // strings of tar in its mouth
});

// ---------- Coal Beetle: a stove with legs ----------
const IRON = '#4b4656';
beast('beetle leg', (b) => { const d = 'M0 0 L6 -4 L9 7 L6 8'; b.line(d, '#17111f', 4.6); b.line(d, '#6d6478', 2.3); });
beast('beetle shell', (b) => {
  b.shine(7, -15, 26, GLOW.ember, 0.4);
  b.solid('M-12 -6 Q-13 -27 6 -31 Q28 -29 28 -8 Q20 -3 6 -3 Z', IRON, {
    sh: 5, li: 2, rim: 1.4, rimColor: '#ff9a4a', light: '#a79db4',
    inside: () => { b.line('M7 -31 Q3 -17 7 -3 M-9 -14 L-1 -19 L2 -12 M13 -26 L15 -18 L24 -15 M12 -10 L18 -11 L20 -5', '#ff7a2c', 2.2); b.line('M7 -31 Q3 -17 7 -3 M-9 -14 L-1 -19 L2 -12 M13 -26 L15 -18 L24 -15', '#ffdc7a', 0.7); for (const [x, y] of [[-6, -9], [-3, -23], [10, -27], [20, -21], [24, -9], [11, -6]]) { b.oval(x, y, 0.9, 0.9, '#1b1622'); b.oval(x - 0.25, y - 0.25, 0.4, 0.4, '#b9b0c6'); } b.line('M-10 -20 L-6 -17 M17 -27 L20 -24 M1 -8 L3 -5 M22 -13 L25 -12', '#1b1622', 0.6); },
  });
});
faces('beetleHead', (b, dazed) => {
  b.solid('M-20 -14 Q-35 -14 -38 -28 L-43 -33 L-36 -33 L-34 -39 Q-32 -22 -14 -19 Z', '#9a8fa6', { sh: 1.6, li: 1.2, rim: 0 }); // horn
  b.solid('M-27 -8 Q-27 -19 -14 -20 Q-4 -18 -5 -8 Q-10 -2 -18 -2.500 Q-26 -3 -27 -8 Z', '#393445', { sh: 3, li: 1.4, rim: 0, light: '#8d839c' });
  evilEye(b, -21.5, -11.5, 3.4, -1, { dazed, color: '#ff8a2a', rgb: GLOW.ember });
  evilEye(b, -11.5, -11.5, 3.8, 1, { dazed, color: '#ff8a2a', rgb: GLOW.ember });
  b.solid('M-25 -5 Q-33 -5 -32 2 L-27 -1 L-20 -2 Z', '#857b90', { sh: 1, li: 0.7, rim: 0, lw: 1.1 });
});

// ---------- Bogmaw: a catfish as big as a barn. Most of it is mouth ----------
const SCALE = '#5b7a62';
beast('maw tail', (b) => { // grows out of the back at (0, 0)
  b.solid('M-22 -12 Q8 -14 20 -34 Q30 -44 47 -45 Q39 -30 43 -18 Q36 -20 31 -14 Q30 6 8 17 L-22 18 Z', '#456353', { sh: 5, li: 2, rim: 1.4, glint: 0.12, inside: () => { b.line('M24 -32 L40 -40 M27 -26 L38 -26 M18 -24 Q10 -10 -8 -4 M25 -16 Q18 0 -4 6', '#263c38', 1.1); for (const [x, y] of [[2, -6], [10, -10], [4, 4], [13, -1], [18, -10]]) b.line(`M${x - 2.5} ${y} q2.500 3 5 0`, '#2f4a42', 0.6, 0.7); } });
  b.melt(-16, 3, 8, 26);
});
beast('maw fin', (b) => { // the root at (8, 1) melts into the side
  b.solid('M16 -12 Q-14 -15 -36 2 L-28 3 L-33 11 L-22 9 L-22 17 L-10 12 Q4 15 16 12 Z', '#64866a', { sh: 3.4, li: 1.6, rim: 1, glint: 0.2, inside: () => b.line('M8 -5 Q-14 -7 -30 3 M8 0 Q-14 -1 -27 8 M8 5 Q-8 4 -17 12', '#37564b', 1.1) });
  b.melt(13, 0, 5, 19);
});
beast('maw whisker', (b) => { const d = 'M0 0 Q-16 -7 -25 8 Q-30 22 -39 18'; b.line(d, lineOf(SCALE), 5.4); b.line(d, '#a9c08a', 3); b.melt(1, 0, 1, 8); });
faces('bogmaw', (b, dazed) => {
  b.solid('M-66 -12 Q-74 -46 -47 -68 Q-20 -88 20 -83 Q56 -76 66 -40 Q70 -14 58 2 Q0 12 -56 2 Q-65 -2 -66 -12 Z', SCALE, {
    sh: 11, li: 2.6, rim: 1.8, paint: b.fade(-86, 6, '#7da06f', '#5b7a62', '#37564f'),
    inside: () => {
      b.fill('M-70 -10 Q-10 -26 66 -4 V14 H-70 Z', '#cdbf8c', 0.85);
      for (const [x, y, r] of [[30, -58, 8], [46, -42, 6], [16, -70, 5], [48, -22, 5], [30, -36, 4], [-4, -76, 5]]) b.oval(x, y, r, r * 0.7, '#3c5a4c', 0.75);
      b.line('M22 -48 Q34 -34 26 -16 M34 -44 Q44 -32 38 -16', '#223631', 1.5);
      for (let i = 0; i < 40; i++) { const x = -20 + ((i * 37) % 82), y = -78 + ((i * 23) % 58); b.line(`M${x - 2.500} ${y} q2.500 3 5 0`, i % 4 ? '#2f4a42' : '#b4cf98', 0.6, 0.6); } // scales
      b.line('M46 -62 L52 -50 M50 -64 L56 -53', '#c98a78', 1, 0.8); // old scars
      b.line('M-50 0 Q-20 -8 10 -4 M-56 -6 Q-20 -15 20 -9', '#8d7f58', 0.7, 0.7);
    },
  });
  // The mouth, wide enough for a cart
  b.solid('M-65 -30 Q-32 -45 12 -31 Q13 -4 -22 0 Q-60 0 -65 -30 Z', '#2b0f22', { sh: 0, li: 0, rim: 0, lw: 2.4, inside: () => { b.oval(-24, -2, 27, 11, '#a8405a'); b.oval(-28, -5, 15, 4, '#e07a86', 0.7); } });
  teeth(b, [[-57, -32, -1], [-46, -36, -0.8], [-34, -38, -1.1], [-21, -38, -0.8], [-9, -36, -1.1], [3, -33, -0.9]], 8);
  teeth(b, [[-54, -9, 0.8], [-41, -2, 1], [-10, -2, 1], [2, -9, 0.8]], 7);
  b.line('M-67 -31 Q-32 -47 14 -32', '#9db97c', 4);
  // Moss, reeds and an old lamp post that it has swallowed around
  b.solid(hanging([[-25, 12], [-14, 7], [-3, 14], [9, 8], [21, 17], [33, 9], [44, 15]], -76, true), '#5d8a3c', { sh: 3.4, li: 1.6, rim: 1.2 });
  for (const [x, h, l] of [[4, 27, -3], [13, 34, 2], [22, 24, 5]]) { b.line(`M${x} -84 L${x + l} ${-84 - h}`, '#2f4a2c', 3.4); b.line(`M${x} -84 L${x + l} ${-84 - h}`, '#86ad4c', 1.7); b.solid(`M${x + l - 2.5} ${-82 - h} h5 v-11 q-2.500 -3 -5 0 Z`, '#8a5430', { sh: 1, li: 0.6, rim: 0, lw: 1 }); }
  const look = { dazed, color: '#ffe04a', core: '#fffbd0' };
  for (const [x, y, r] of [[-41, -63, 13], [-8, -69, 14]]) b.solid(`M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`, '#6d9068', { sh: 0, li: 1.6, rim: 0, lw: 0, deep: 0.12 }), b.line(`M${x - r} ${y + 3} Q${x - r} ${y} ${x - r} ${y} a${r} ${r} 0 0 1 ${r * 2} 0 l-0.500 4`, lineOf(SCALE), 1.2); // the lids have a line only on top, below they are the head
  evilEye(b, -42, -62, 8.6, -1, look);
  evilEye(b, -9, -68, 9.4, 1, look);
});

// ---------- The Cinder Stag: burnt wood that still walks, with a crown of fire ----------
const CHAR = '#4a3746';
beast('stag leg', (b) => { // the hip is at (0, 0), the thigh runs up into the body
  b.solid('M-15 -18 Q-18 4 -6 23 L-7 44 L-9 56 H4 L3 44 L6 24 Q18 6 14 -18 Z', CHAR, { sh: 3, li: 1.4, rim: 1, rimColor: '#ff9a4a', light: '#8d6f84', glint: 0.08, deep: 0.3, paint: b.fade(-14, 34, '#38283a', CHAR), inside: () => { b.line('M-9 -4 Q-6 12 -2 22 L-5 44 M8 -2 Q7 12 3 22 M-6 48 L0 50', '#1f1420', 0.9); b.line('M-1 0 L2 15 L-1 26 L1 40', '#ff7a2c', 1.7); b.line('M-1 0 L2 15 L-1 26 L1 40', '#ffd66a', 0.6); } });
  b.melt(0, -17, 6, 20);
  b.solid('M-10 52 H5 L6 60 H-12 Z', '#1f1624', { sh: 1, li: 0.8, rim: 0, light: '#6a5668' });
});
beast('stag antlers', (b) => { // between the ears at (0, 0)
  b.shine(0, -34, 56, GLOW.ember, 0.55);
  for (const d of ['M-4 0 Q-22 -10 -26 -32 Q-27 -44 -20 -54 M-15 -11 Q-28 -12 -36 -22 M-24 -25 Q-36 -31 -39 -43 M-26 -37 Q-16 -42 -13 -53', 'M6 0 Q24 -10 27 -32 Q28 -45 22 -55 M17 -11 Q31 -13 38 -23 M26 -26 Q38 -32 41 -45 M27 -38 Q17 -43 14 -54']) {
    b.line(d, '#1c1220', 8.4); b.line(d, '#6b4640', 5); b.line(d, '#ff9a3c', 1.8);
  }
});
beast('stag flames', (b) => {
  const flame = (x, y, s, turn) => b.at(x, y, turn, () => {
    b.fill(`M${-6 * s} 3 Q${-8 * s} ${-8 * s} ${-1 * s} ${-19 * s} Q${1 * s} ${-12 * s} ${5 * s} ${-13 * s} Q${9 * s} ${-3 * s} ${5 * s} 3 Z`, '#ff6a24');
    b.fill(`M${-3 * s} 2 Q${-4 * s} ${-5 * s} 0 ${-11 * s} Q${4 * s} ${-5 * s} ${3 * s} 2 Z`, '#ffd85a');
  });
  for (const [x, y, s, t] of [[-20, -53, 1, -0.1], [-36, -21, 0.8, -0.5], [-39, -42, 0.9, -0.3], [-13, -52, 0.8, 0.15], [22, -54, 1, 0.1], [38, -22, 0.8, 0.5], [41, -44, 0.9, 0.3], [14, -53, 0.8, -0.15]]) flame(x, y, s, t);
});
beast('stag body', (b) => {
  b.shine(8, -8, 58, GLOW.ember, 0.3);
  b.solid('M-34 -26 Q-14 -34 10 -29 Q34 -31 45 -16 Q52 2 42 14 Q22 11 6 14 Q-16 21 -32 12 Q-42 -8 -34 -26 Z', CHAR, {
    sh: 9, li: 2.2, rim: 1.8, rimColor: '#ff9a4a', light: '#94748a', paint: b.fade(-32, 20, '#66495a', '#4a3746', '#2c1f30'),
    inside: () => { const d = 'M-28 -2 L-16 -9 L-10 3 L4 -3 L8 9 M12 -22 L20 -11 L34 -13 L38 0 M-6 -28 L-2 -17 L8 -14'; b.line('M-34 -14 Q-20 -22 0 -22 M-34 6 Q-20 12 0 8 M18 -24 Q34 -24 42 -12 M12 10 Q28 6 42 8 M-22 -26 Q-8 -30 8 -26 M-10 12 Q4 14 12 4', '#1f1420', 0.9); b.line('M-32 -16 Q-20 -24 0 -24 M20 -26 Q34 -25 41 -14', '#b08aa0', 0.5, 0.6); b.line(d, '#ff6f26', 2.800); b.line(d, '#ffd66a', 1); },
  });
  b.solid(hanging([[40, 10], [46, 16], [51, 9]], -18, false), '#2c1f30', { sh: 1, li: 0.8, rim: 0 });
});
faces('stagHead', (b, dazed) => { // the lower end of the neck is at (0, 0)
  b.solid('M-18 6 Q-23 -20 -16 -38 L10 -40 Q12 -20 22 -2 Q8 18 -8 14 Z', CHAR, { sh: 6, li: 1.8, rim: 1.4, rimColor: '#ff9a4a', light: '#94748a', inside: () => { b.line('M-8 -30 L-4 -18 L-11 -8 L-3 4', '#ff6f26', 2.6); b.line('M-8 -30 L-4 -18 L-11 -8 L-3 4', '#ffd66a', 1); } });
  b.melt(14, 10, 8, 26); // the neck runs into the shoulders
  b.solid(shag(-4, 8, 15, 10, 9, 6, 3), '#6f5a68', { sh: 3, li: 1.4, rim: 0 }); // thick grey mane
  b.solid('M10 -43 Q24 -51 32 -44 Q22 -35 11 -36 Z', CHAR, { sh: 1.8, li: 1, rim: 0.8 });
  b.solid('M-16 -45 Q-29 -53 -36 -47 Q-29 -37 -17 -38 Z', '#5a4354', { sh: 1.8, li: 1, rim: 0 });
  b.solid('M-19 -48 Q-3 -56 11 -47 Q15 -36 5 -27 L-13 -8 Q-24 -4 -30 -10 Q-32 -18 -25 -27 Q-24 -40 -19 -48 Z', '#664b5a', { sh: 5, li: 2, rim: 0, light: '#a8879a', inside: () => b.fill('M-34 -20 Q-20 -22 -12 -10 L-14 0 H-34 Z', '#2c1f30', 0.8) });
  b.solid('M-15 -50 L-4 -53 L4 -48 L-6 -24 L-15 -18 Z', '#d8cdb4', { sh: 2.6, li: 1.2, rim: 0, inside: () => b.line('M-7 -46 L-9 -30 M-11 -46 L-7 -40 L-10 -36 M-1 -46 L-4 -38', '#7d6f64', 0.8) }); // a plate of bare bone
  b.oval(-27.5, -14.5, 1.6, 2.4, '#120a16'); b.oval(-21, -13, 1.4, 2.1, '#120a16');
  b.line('M-28 -8 Q-19 -6 -11 -14', '#120a16', 1.8);
  const look = { dazed, color: '#ff8420', core: '#fff0a0', rgb: GLOW.ember };
  evilEye(b, -20.5, -33, 5.4, -1, look);
  evilEye(b, 1.5, -35, 6, 1, look);
});

// ---------- What giants wear ----------
// The middle of the lower edge is at (0, 0). About 30 wide.
const GOLDEN = '#eeb441';
beast('wear crown', (b) => {
  b.solid('M-15 2 L-18 -14 L-9 -7 L-5 -20 L1 -8 L8 -20 L11 -7 L19 -13 L15 2 Q0 6 -15 2 Z', GOLDEN, { sh: 2.4, li: 1.4, rim: 0 });
  for (const [x, c] of [[-8, '#d8455a'], [0.5, '#59b7e0'], [9, '#d8455a']]) b.solid(`M${x - 2.4} -1 L${x} -4.500 L${x + 2.4} -1 L${x} 2.500 Z`, c, { sh: 0.6, li: 0.6, rim: 0, lw: 0.9 });
});
beast('wear horns', (b) => {
  for (const s of [-1, 1]) b.solid(`M${s * 5} 3 Q${s * 8} -6 ${s * 18} -7 Q${s * 27} -9 ${s * 25} -23 Q${s * 35} -8 ${s * 26} 2 Q${s * 17} 9 ${s * 7} 8 Z`, '#d9c9a4', { sh: 2, li: 1.2, rim: 0, inside: () => b.line(`M${s * 14} -6 l${s * 2} 8 M${s * 20} -7 l${s * 4} 7`, '#8e7a5e', 1.3) });
});
beast('wear candles', (b) => {
  b.solid('M-17 2 Q0 -5 17 2 Q0 8 -17 2 Z', '#8c6a3c', { sh: 1.2, li: 0.8, rim: 0 });
  for (const [x, h] of [[-11, 8], [-3.5, 13], [4.5, 10], [12, 7]]) {
    b.solid(`M${x - 2.6} 1 V${-h} H${x + 2.6} V1 Z`, '#f2e6c8', { sh: 1, li: 0.8, rim: 0, lw: 1 });
    b.shine(x, -h - 5, 10, GLOW.amber, 0.9);
    b.fill(`M${x - 2} ${-h - 1} Q${x - 2.5} ${-h - 5} ${x} ${-h - 9} Q${x + 2.5} ${-h - 5} ${x + 2} ${-h - 1} Z`, '#ffc948');
  }
});
beast('wear helm', (b) => {
  b.solid('M-18 3 Q-19 -14 0 -16 Q19 -14 18 3 Q0 -2 -18 3 Z', '#8c99ad', { sh: 3.2, li: 1.6, rim: 0, inside: () => b.line('M0 -16 V2', '#4b5468', 2.4) });
  b.solid('M-3.500 -14 L0 -29 L3.500 -14 Z', '#c3ccd8', { sh: 1, li: 0.8, rim: 0, lw: 1.1 });
  for (const x of [-13, -6.5, 6.5, 13]) b.oval(x, -1.5, 1.3, 1.3, '#e8c25a');
});
beast('wear mushrooms', (b) => {
  for (const [x, h, s, c] of [[-10, 7, 1, '#d8643c'], [10, 8, 1.1, '#d8643c'], [0, 13, 1.6, '#c2404a']]) {
    b.solid(`M${x - 2.4 * s} 3 L${x - 1.8 * s} ${-h} H${x + 1.8 * s} L${x + 2.4 * s} 3 Z`, '#efe2c6', { sh: 1, li: 0, rim: 0, lw: 1 });
    b.solid(`M${x - 8 * s} ${-h + 1} Q${x} ${-h - 13 * s} ${x + 8 * s} ${-h + 1} Q${x} ${-h + 4} ${x - 8 * s} ${-h + 1} Z`, c, { sh: 1.8, li: 1.1, rim: 0, lw: 1.2, inside: () => { b.oval(x - 2.5 * s, -h - 3.5 * s, 1.5 * s, 1.1 * s, '#fff2dc'); b.oval(x + 3 * s, -h - 2 * s, 1.1 * s, 0.9 * s, '#fff2dc'); } });
  }
});
beast('wear flames', (b) => {
  b.shine(0, -11, 25, GLOW.ember, 0.7);
  b.fill('M-15 4 Q-21 -9 -13 -19 Q-12 -11 -7 -11 Q-7 -25 1 -31 Q1 -19 7 -15 Q10 -19 12 -23 Q20 -9 15 4 Z', '#ff6a24');
  b.fill('M-9 4 Q-13 -4 -9 -10 Q-7 -5 -4 -6 Q-4 -15 1 -20 Q2 -10 7 -7 L9 -10 Q13 -2 9 4 Z', '#ffc845');
  b.fill('M-4 4 Q-5 -4 1 -10 Q6 -3 4 4 Z', '#fff3b8');
});
beast('wear spikes', (b) => {
  b.solid('M-18 3 Q0 -7 18 3 Q0 7 -18 3 Z', '#3c3444', { sh: 1, li: 0.8, rim: 0 });
  for (const [x, h, l] of [[-14, 12, -6], [-7, 18, -3], [1, 22, 0], [9, 17, 4], [15, 11, 7]]) b.solid(`M${x - 4} 0 L${x + l} ${-h} L${x + 4} 0 Z`, '#a9b2c2', { sh: 1.4, li: 1, rim: 0, lw: 1.2 });
});
beast('wear reeds', (b) => {
  for (const [x, h, l] of [[-12, 17, -7], [-6, 25, -3], [2, 29, 1], [9, 22, 5], [14, 15, 9]]) {
    b.line(`M${x} 2 Q${x} ${-h / 2} ${x + l} ${-h}`, '#2f4a2c', 3.4); b.line(`M${x} 2 Q${x} ${-h / 2} ${x + l} ${-h}`, '#8fb84f', 1.8);
    b.solid(`M${x + l - 2.4} ${-h + 1} v-8 q2.400 -3 4.800 0 v8 Z`, '#8a5430', { sh: 1, li: 0.6, rim: 0, lw: 1 });
  }
  b.solid('M-17 3 Q-8 -5 0 1 Q8 -5 17 3 Q0 8 -17 3 Z', '#5d8a3c', { sh: 1.4, li: 1, rim: 0 });
  b.oval(-9, 0, 2.6, 2.2, '#f2d25a'); b.oval(8, 0, 2.6, 2.2, '#f58bb0');
});
beast('wear skull', (b) => {
  b.solid('M-13 3 Q-17 -14 0 -17 Q17 -14 13 3 L7 1 L5 6 L0 3 L-5 6 L-7 1 Z', '#e6dcc4', { sh: 2.4, li: 1.2, rim: 0 });
  for (const x of [-6, 6]) { b.oval(x, -5, 3.6, 4, '#2a1a2c'); b.shine(x, -5, 6, GLOW.violet, 0.9); }
  b.fill('M-1.500 0 L0 -3.500 L1.500 0 Z', '#2a1a2c');
  for (const s of [-1, 1]) b.solid(`M${s * 11} -10 Q${s * 22} -13 ${s * 21} -26 Q${s * 30} -11 ${s * 13} -3 Z`, '#bdae92', { sh: 1.2, li: 0.8, rim: 0, lw: 1.1 });
});
beast('wear plume', (b) => {
  for (const [d, c] of [['M-2 2 Q-18 -8 -15 -28 Q-3 -20 2 0 Z', '#3f7fb8'], ['M4 2 Q22 -4 26 -21 Q9 -20 0 0 Z', '#3f7fb8'], ['M-3 2 Q-7 -18 4 -35 Q12 -16 4 2 Z', '#62b6d6']]) b.solid(d, c, { sh: 2, li: 1.2, rim: 0 });
  b.line('M1 0 Q-1 -16 4 -29 M-3 0 Q-12 -10 -13 -23 M5 0 Q15 -8 22 -18', '#d8f2f6', 1.2);
  b.solid('M-9 3 Q0 -4 9 3 Q0 8 -9 3 Z', GOLDEN, { sh: 1, li: 0.8, rim: 0 });
});

// ---------- Moving them ----------
// wear(x, y, turn, size) puts what a giant wears on its head. For everybody else it does nothing.
Object.assign(MONSTER_MOVES, {
  mudCrab({ k, time, reach, dazed, d, wear }) {
    const step = dazed ? 0 : Math.sin(time * 9);
    for (const [x, s] of [[8, 1], [14, -1], [20, 1]]) k.at(x, -8, s * step * 0.16, () => k.put('crab leg'));
    for (const [x, s] of [[-6, -1], [-12, 1]]) k.at(x, -8, s * step * 0.16, () => k.put('crab leg'), -1, 1);
    k.at(21, -13, 0.5 + step * 0.08, () => k.put('crab claw'), -0.6, 0.6);
    k.at(0, Math.abs(step) * -1.2, dazed ? 0.08 : 0, () => { wear(-4, -24, 0, 0.9); k.put(`mudCrab${d}`); });
    k.at(-17 - reach * 7, -14 - reach * 6, 0.12 + step * 0.05 + (dazed ? -0.4 : 0) + Math.sin(reach * 3) * 0.6, () => k.put('crab claw'), 1 + reach * 0.35, 1 + reach * 0.35);
  },
  marshHeron({ k, time, reach, dazed, d, wear }) {
    const step = dazed ? 0 : Math.sin(time * 6);
    k.at(7, -27, step * 0.2, () => k.put('heron leg'));
    k.at(-1, -27, -step * 0.2, () => k.put('heron leg'));
    k.at(2, -36 + Math.abs(step), -reach * 0.12, () => {
      k.put('heron body');
      k.at(-9, -5, -reach * 0.75 + (dazed ? -0.35 : Math.sin(time * 3) * 0.05), () => { k.put(`heronHead${d}`); wear(1, -41, 0.05, 0.62); }, 0.95, 0.72 + reach * 0.12);
      k.at(3, -5, dazed ? 0.35 : -Math.max(0, reach) * 0.7 + step * 0.05, () => k.put('heron wing'));
    });
  },
  bogSnail({ k, time, reach, dazed, d, wear }) {
    const crawl = dazed ? 0 : Math.sin(time * 4);
    k.at(0, 0, 0, () => k.put(`snailBody${d}`), 1 + crawl * 0.04 + reach * 0.16, 1 - crawl * 0.03);
    k.at(5 + crawl - reach * 6, -3, -reach * 0.2 + crawl * 0.02 + (dazed ? 0.1 : 0), () => { k.put('snail shell'); wear(9, -36, 0.05, 0.85); });
  },
  ashCub({ k, time, reach, dazed, d, wear }) {
    const run = dazed ? 0 : Math.sin(time * 10);
    k.at(15, -13, (dazed ? 0.7 : Math.sin(time * 4) * 0.18) - reach * 0.3, () => k.put('fox tail'));
    for (const [x, s] of [[-5, 1], [14, -1], [0, -1], [9, 1]]) k.at(x, -4 - Math.max(0, s * run), s * run * 0.35, () => k.put('fox leg'));
    k.at(-reach * 5, -Math.abs(run) * 1.5 - reach * 4, -reach * 0.22 + (dazed ? 0.07 : 0), () => { k.put(`ashCub${d}`); wear(-10, -33, -0.05, 0.75); });
  },
  tarling({ k, time, reach, dazed, d, wear }) {
    const wobble = dazed ? 0 : Math.sin(time * 5);
    k.at(0, 0, 0, () => k.put('tar foot'), 1 + wobble * 0.05, 1);
    k.at(-reach * 6, -1, -reach * 0.2 + (dazed ? 0.08 : 0), () => { k.put(`tarling${d}`); wear(1, -33, 0, 0.85); }, 1 - wobble * 0.045 + reach * 0.08, 1 + wobble * 0.045 - reach * 0.06);
  },
  coalBeetle({ k, time, reach, dazed, d, wear }) {
    const step = dazed ? 0 : Math.sin(time * 9);
    for (const [x, s] of [[-6, 1], [5, -1], [16, 1]]) k.at(x, -7, s * step * 0.22, () => k.put('beetle leg'));
    k.at(0, -Math.abs(step), -reach * 0.1 + (dazed ? 0.06 : 0), () => {
      k.at(-reach * 7, 0, -reach * 0.28, () => k.put(`beetleHead${d}`));
      k.put('beetle shell');
      wear(9, -29, 0.08, 0.85);
    });
  },
  bogmaw({ k, ctx, time, reach, dazed, d }) {
    const slow = dazed ? 0 : Math.sin(time * 1.7);
    k.at(0, 0, -reach * 0.1 + slow * 0.012 + (dazed ? 0.05 : 0), () => {
      k.at(54, -18, slow * 0.12 - reach * 0.2, () => k.put('maw tail'));
      k.put(`bogmaw${d}`);
      k.at(-55, -36, 0.1 + slow * 0.12 - reach * 0.6, () => k.put('maw whisker'));
      k.at(4, -34, -0.1 - slow * 0.1 + reach * 0.5, () => k.put('maw whisker'), -0.85, 0.85);
    }, 1 + slow * 0.012 + reach * 0.06, 1 - slow * 0.016 + reach * 0.04);
    k.at(27 - reach * 14, -25, -0.1 + slow * 0.1 + reach * 0.9, () => k.put('maw fin'), 1.1, 1.1);
    ctx.fillStyle = '#5c5140'; // it lies in its own mud
    ctx.beginPath(); ctx.ellipse(0, 3, 74, 6, 0, 0, 7); ctx.fill();
    if (dazed) return;
    ctx.strokeStyle = 'rgba(190,220,190,.7)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) { const t = (time * 0.7 + i / 3) % 1; ctx.beginPath(); ctx.arc([-60, 48, 14][i], 2 - t * 8, 1.5 + t * 3.5, 0, 7); ctx.globalAlpha *= 1 - t * 0.6; ctx.stroke(); }
  },
  cinderStag({ k, ctx, time, reach, dazed, d }) {
    const slow = dazed ? 0 : Math.sin(time * 2.4);
    const paw = dazed ? 0 : Math.sin(time * 5) * 0.12;
    glow(ctx, 0, -60, 90, 0.22, GLOW.ember);
    k.at(34, -58, paw, () => k.put('stag leg'), 0.92, 0.97); k.at(-14, -58, -paw, () => k.put('stag leg'), 0.92, 0.97);
    k.at(0, -70 + slow, -reach * 0.1, () => {
      k.put('stag body');
      k.at(-27, -14, 0.06 + slow * 0.03 - reach * 0.75 + (dazed ? -0.3 : 0), () => {
        k.at(-3, -49, 0, () => { k.put('stag antlers'); if (!dazed) k.at(0, 0, 0, () => k.put('stag flames'), 1, 1, Math.sin(time * 9) * 0.05); }, 0.92, 0.92 + (dazed ? 0 : Math.sin(time * 7) * 0.015));
        k.put(`stagHead${d}`);
      });
    });
    k.at(26, -58, -paw, () => k.put('stag leg')); k.at(-24 - reach * 8, -58, paw + reach * 0.5, () => k.put('stag leg'));
    if (dazed) return;
    const before = ctx.globalAlpha;
    for (let i = 0; i < 6; i++) { // sparks
      const age = (time * 0.6 + i / 6) % 1;
      ctx.globalAlpha = before * (1 - age);
      ctx.fillStyle = i % 2 ? '#ffb04a' : '#ff7a3a';
      ctx.fillRect(-60 + i * 20 + Math.sin(time * 3 + i) * 5, -90 - age * 55, 2.5, 2.5);
    }
    ctx.globalAlpha = before;
  },
});
