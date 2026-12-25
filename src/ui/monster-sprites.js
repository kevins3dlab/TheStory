// The monsters of the Ember Wood, the Cinder Stag, and what the giants there wear on their heads.
// Painted and moved like everybody else, see sprites.js. Monsters face left, their feet are at (0, 0).
import { GLOW, MONSTER_MOVES, beast, evilEye, faces, glow, hanging, lineOf, mix, shag, teeth } from './sprites.js';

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
beast('wear skull', (b) => {
  b.solid('M-13 3 Q-17 -14 0 -17 Q17 -14 13 3 L7 1 L5 6 L0 3 L-5 6 L-7 1 Z', '#e6dcc4', { sh: 2.4, li: 1.2, rim: 0 });
  for (const x of [-6, 6]) { b.oval(x, -5, 3.6, 4, '#2a1a2c'); b.shine(x, -5, 6, GLOW.violet, 0.9); }
  b.fill('M-1.500 0 L0 -3.500 L1.500 0 Z', '#2a1a2c');
  for (const s of [-1, 1]) b.solid(`M${s * 11} -10 Q${s * 22} -13 ${s * 21} -26 Q${s * 30} -11 ${s * 13} -3 Z`, '#bdae92', { sh: 1.2, li: 0.8, rim: 0, lw: 1.1 });
});

// ---------- Moving them ----------
// wear(x, y, turn, size) puts what a giant wears on its head. For everybody else it does nothing.
Object.assign(MONSTER_MOVES, {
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
