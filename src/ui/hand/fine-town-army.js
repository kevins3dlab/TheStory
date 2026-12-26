// The buildings of the army: Barracks, Training Yard, Camp, Heroes' Lodge and Forge, painted by hand. v is the level. tall: how high it reaches.
import { dot } from './fine.js';
import { BARK, BLUE, BRASS, EMBER, GREEN, IRON, PLASTER, PURPLE, RED, SLATE, STEEL, STONE, STRAW, TEAL, U, WOOD } from './town-kit.js';

const SAND = ['#6a4a34', '#a87e4e', '#cda468', '#e4c48a', '#f6dca8'];

function shield(p, x, y, z, ramp, s = 1) {
  p.on(x, y, z, () => p.cel('M-4 -4 C-2 -5 2 -5 4 -4 C4 1 3 4 0 6 C-3 4 -4 1 -4 -4 Z', STEEL, { w: 0.9, inside() { p.paint('M-2.900 -3 C-1 -3.800 1 -3.800 2.900 -3 C2.900 1 2 3 0 4.600 C-2 3 -2.900 1 -2.900 -3 Z', ramp, 3); p.paint('M0 -4 H4 V6 H0 Z', ramp, 2); p.paint('M-.8 -4 H.8 V6 H-.8 Z M-3.500 -1.500 H3.500 V0 H-3.500 Z', BRASS, 3); } }), s);
}
const sword = (p) => { p.cel('M-1.100 -4 L-1.100 -14 L0 -17 L1.100 -14 V-4 Z', STEEL, { w: 0.8, sh: 'M0 -18 H2 V-3 H0 Z' }); p.cel('M-3 -4 H3 V-2.600 H-3 Z', BRASS, { w: 0.6 }); p.line('M0 -2.500 V0', p.tone(RED)[2], 1.4); };
function dummy(p, x, y, v) { // a straw figure
  p.on(x, y, 0, () => {
    p.fill(dot(1, 0, 6, 2.4), 'rgba(70,40,30,.3)');
    p.cel('M-1.200 0 V-14 H1.200 V0 Z', BARK, { w: 0.9 });
    p.cel('M-9 -12 C-5 -14 5 -14 9 -12 L9.500 -9 C5 -10 -5 -10 -9.500 -9 Z', STRAW, { w: 0.9, inside: () => p.line('M-8 -11 h4 M5 -11 h3 M-7 -10 h3', p.tone(STRAW)[1], 0.5) }); p.line('M-7 -13 V-9.500 M7 -13 V-9.500', p.tone(RED)[2], 1);
    p.cel('M-4 -4 C-6 -9 -4 -13 0 -13 C4 -13 6 -9 4 -4 L2.600 -1.500 L1.500 -4 L0 -1.800 L-1.500 -4 L-2.600 -1.500 Z', STRAW, { w: 0.9, sh: 'M1 -14 C3 -9 2 -5 0 -2 H7 V-14 Z', inside: () => { p.line('M-3 -11 l1 4 M-1 -12 v4 M2 -11 l-1 4 M-3 -6 l1 2.500 M2 -6 v2', p.tone(STRAW)[1], 0.5); p.line('M-5 -6.500 H5', p.tone(BARK)[1], 1.2); } });
    p.cel(dot(0, -16, 3.6), STRAW, { w: 0.9, sh: 'M1 -21 C3 -17 2 -14 0 -12 H5 V-21 Z', inside: () => p.line('M-2.300 -17 l1.400 1.400 M-.9 -17 L-2.300 -15.600 M1 -17 l1.400 1.400 M2.400 -17 L1 -15.600 M-1.500 -14 q1.500 1 3 0', p.tone(BARK)[0], 0.7) });
    if (v >= 3) p.cel('M-4.300 -17 C-4 -22 4 -22 4.300 -17 C2 -18.500 -2 -18.500 -4.300 -17 Z', v >= 5 ? BRASS : IRON, { w: 0.8, sh: 'M1 -22 H5 V-16 H1 Z' });
  });
}
function fire(p, x, y, s = 1) {
  p.on(x, y, 0, () => {
    p.fill(dot(0, 1, 11, 4.6), 'rgba(50,30,40,.45)');
    for (const [a, b] of [[-9, -0.5], [-5.5, -2.8], [0, -3.6], [5.5, -2.8], [9, -0.5]]) p.cel(dot(a, b, 2.2, 1.7), STONE, { w: 0.7 });
    p.cel('M-8 1 L6 -4 L8 -1 L-6 4 Z', BARK, { w: 0.9, inside: () => p.line('M-6 1.500 L6 -2.600', p.tone(BARK)[4], 0.6) }); p.cel('M-7 -4 L-5 -6 L8 1 L6 4 Z', WOOD, { w: 0.9, inside: () => p.line('M-5 -4.500 L6 1.500', p.tone(WOOD)[4], 0.6) });
    p.cel('M-5 0 C-8 -6 -5 -9 -3 -13 C-2 -10 -1 -9 0 -8 C0 -12 2 -15 4 -17 C4 -12 8 -9 5 0 Z', EMBER, { w: 0.8, inside: () => { p.paint('M-3.500 0 C-5 -5 -2 -7 0 -10 C1 -7 5 -5 4 0 Z', EMBER, 4); if (!p.later) p.fill('M-2 0 C-2.500 -3 -.5 -4 .5 -6 C1.500 -3.500 2.500 -2 2 0 Z', '#fffbe0'); } });
    for (const [a, b] of [[-6, 2.6], [-1, 4], [5, 3]]) p.cel(dot(a, b, 2.3, 1.7), STONE, { w: 0.7, sh: `M${a} ${b - 2} h3 v4 h-3 Z` });
    if (!p.later) p.fill([[-6, -15], [3, -21], [7, -14]].map(([a, b]) => dot(a, b, 0.6)).join(' '), '#ffb850');
  }, s);
}
function tent(p, x, y, s, ramp, v) { // its open side looks to the right
  const m = y + s / 2, z = s * 0.95, back = p.dim(ramp), gold = v >= 4 ? BRASS : BARK;
  p.cel(p.path([p.P(x, y), p.P(x + s, y), p.P(x + s, m, z), p.P(x, m, z)]), back);
  p.cel(p.path([p.P(x + s, y + s), p.P(x + s, m, z), p.P(x + s, y)], [-0.06, -0.06]), back);
  p.cel(p.path([p.P(x + s, m + s * 0.24), p.P(x + s, m, z * 0.78), p.P(x + s, m - s * 0.24)]), ['#1c1430', '#241a38', '#241a38', '#30244a', '#30244a'], { w: 0.6, inside: () => { if (!p.later) p.fill(p.path([p.P(x + s, m + s * 0.2), p.P(x + s, m, z * 0.5), p.P(x + s, m - s * 0.2)]), '#a8542c'); } });
  p.cel(p.path([p.P(x + s, m + s * 0.24), p.P(x + s, m, z * 0.78), p.P(x + s, m + s * 0.34)], [0.1]), ramp, { w: 0.7 }); // the cloth is pulled aside
  const on = (t, u) => p.P(x + s * t, y + s - (s / 2) * u, z * u);
  p.cel(p.path([on(0, 0), on(1, 0), on(1, 1), on(0, 1)], [0.03, 0.05, 0, 0.05]), ramp, { inside() {
    for (const t of [0.18, 0.58]) p.paint(p.path([on(t, 0), on(t + 0.2, 0), on(t + 0.2, 1), on(t, 1)]), PLASTER, 3);
    for (const t of [0.18, 0.38, 0.58, 0.78]) p.ink(p.way([on(t, 0), on(t, 1)]), ramp, 1, 0.5);
    p.line(p.way([on(0.1, 0), on(0.13, 0.5)]), p.tone(ramp)[4], 0.7); p.line(`${p.way([on(0.3, 0), on(0.27, 0.35)])} ${p.way([on(0.72, 0), on(0.7, 0.4)])}`, p.tone(ramp)[2], 0.7);
    p.fill(p.path([on(0, 0), on(1, 0), on(1, 0.13), on(0, 0.13)]), p.tone(v >= 4 ? BRASS : ramp)[v >= 4 ? 3 : 1]);
    if (v === 1) { const [a, b] = on(0.46, 0.45); p.at(a, b, 0.4, () => { p.fill('M-3 -2.500 H3 V2.500 H-3 Z', p.tone(STRAW)[2]); p.line('M-3 -2.500 H3 V2.500 H-3 Z', p.tone(BARK)[1], 0.6); }); } // a patch
  } });
  for (const t of [0.05, 0.95]) p.rope([x + s * t, m + s * 0.26, z * 0.48], [x + s * t, y + s + 0.16, 0], 0, 0.5);
  p.post([x, m, z], [x, m, z + 0.1], gold, 1.2); p.post([x + s, m, z], [x + s, m, z + 0.12], gold, 1.2);
  if (v >= 4) p.ball(x + s, m, z + 0.15, 1.5, BRASS);
}

export const ARMY = {
  barracks: {
    tall: (v) => 1.7 + v * 0.05,
    draw(p, v) {
      const wall = 0.66 + v * 0.03, body = v >= 5 ? SLATE : v >= 3 ? STONE : v === 2 ? PLASTER : WOOD, tex = v >= 3 ? 'stone' : v === 2 ? 'beam' : 'logs';
      p.box(0.08, 0.18, 1.92, 1.58, 0, 0.08, SLATE, { tex: 'stone', top: STONE });
      if (v >= 4) { p.round(0.3, 0.36, 0.2, 0, wall + 0.6, STONE, { tex: 'stone' }); p.cone(0.3, 0.36, 0.3, wall + 0.58, 0.44, v >= 5 ? PURPLE : BLUE, { trim: BRASS }); }
      p.box(0.12, 0.22, 1.88, 1.53, 0.08, 0.24, SLATE, { tex: 'stone' });
      p.box(0.15, 0.25, 1.85, 1.5, 0.24, wall, body, { tex, shade: 0.2 });
      const look = { stone: v >= 3, shutters: v >= 2 ? RED : null };
      for (const x of [0.4, 1.36]) p.window('left', 1.51, x, x + 0.24, wall * 0.5, wall * 0.86, look);
      p.door('left', 1.53, 0.8, 1.2, wall * 0.93, 0.08, { wide: v >= 3 });
      p.window('right', 1.86, 0.74, 1.02, wall * 0.5, wall * 0.86, { ...look, shutters: null });
      if (v >= 3) for (const y of [0.45, 1.3]) p.banner('right', 1.87, y, wall * 0.95, wall * 0.46, 0.22, v >= 5 ? PURPLE : RED);
      p.gable(0.15, 0.25, 1.85, 1.5, wall, 0.7, BLUE, body, { tex, wood: v < 3, worn: v === 1 ? 0.35 : 0, trim: v >= 4 ? BRASS : BLUE });
      if (v >= 2) shield(p, 1.92, 0.875, wall + 0.28, RED, 1.05);
      if (v >= 3) p.dormer('left', 0.55, 1.28, wall + 0.17, 0.9, BLUE); if (v >= 4) p.dormer('left', 1.4, 1.28, wall + 0.17, 0.9, BLUE);
      if (v >= 5) { p.ball(1.99, 0.875, wall + 0.76, 2.4, BRASS); p.ball(0.01, 0.875, wall + 0.76, 2.4, BRASS); }
      p.flag(0.22, 1.74, 0, 1.3, v >= 5 ? PURPLE : RED, 0.85); if (v >= 4) p.flag(1.92, 1.66, 0, 1.05, v >= 5 ? PURPLE : RED, 0.65);
      if (v >= 2) p.lantern(1.2, 1.66, wall * 0.8, 0.12);
      p.post([1.24, 1.82, 0.3], [1.8, 1.82, 0.3], BARK, 1.1); // weapons, ready to take
      [1.3, 1.44, 1.58, 1.72].slice(0, v + 1).forEach((x) => {
        p.post([x, 1.9, 0], [x, 1.78, 0.5], WOOD, 0.9); p.on(x, 1.78, 0.5, () => p.cel('M-1.600 1 L0 -5 L1.600 1 L0 2 Z', STEEL, { w: 0.8, sh: 'M0 -6 H3 V3 H0 Z' }), 0.85);
      });
      [[0.42, RED], [0.62, BLUE]].slice(0, v >= 3 ? 2 : 1).forEach(([x, ramp]) => shield(p, x, 1.72, 0.14, ramp, 0.85));
      shield(p, 1.55, 1.9, 0.14, v >= 5 ? PURPLE : RED, 0.8);
      if (v < 3) p.barrel(1.9, 1.4, 0.5); p.tuft(0.1, 1.72, 0.5);
    },
  },
  yard: {
    tall: () => 1.05,
    draw(p, v) {
      if (v >= 3) p.box(0.04, 0.04, 1.96, 1.96, 0, 0.05, SLATE, { tex: 'stone' });
      p.cel(p.path([p.P(0.08, 0.08), p.P(1.92, 0.08), p.P(1.92, 1.92), p.P(0.08, 1.92)], [0.02, 0.02, 0.02]), SAND, { w: 0.8, sh: p.path([p.P(1.3, 1.94), p.P(1.94, 1.2), p.P(1.94, 1.94)]) });
      p.flat(0.01, () => { // steps in the sand, and the ring for a fight
        p.line('M8 24 l2 -1 M12 27 l2 -1 M17 25 l2 -1 M30 30 l2 1 M27 34 l2 1 M33 24 l1 2 M10 34 h3 M20 10 h3', p.tone(SAND)[1], 0.8);
        p.line(dot(25, 25, 9), p.tone(v >= 5 ? BRASS : PLASTER)[v >= 5 ? 2 : 4], v >= 3 ? 1.2 : 0.8); if (v >= 5) p.line('M25 19 L30 28 H20 Z', p.tone(BRASS)[2], 0.8);
      });
      const stone = v >= 4;
      const fence = (a, b) => { for (const z of [0.16, 0.28]) p.post([...a, z], [...b, z], WOOD, 1.1); for (let i = 0; i <= 4; i++) { const [x, y] = a.map((c, k) => c + ((b[k] - c) * i) / 4); if (stone && i % 2 === 0) { p.box(x - 0.08, y - 0.08, x + 0.08, y + 0.08, 0, 0.4, STONE); p.box(x - 0.1, y - 0.1, x + 0.1, y + 0.1, 0.4, 0.46, v >= 5 ? BRASS : SLATE); } else p.post([x, y, 0], [x, y, 0.36], BARK, 1.9); } };
      fence([0.12, 0.12], [1.88, 0.12]); fence([0.12, 0.12], [0.12, 1.88]);
      if (v >= 4) { p.flag(0.12, 0.12, 0.4, 0.6, v >= 5 ? PURPLE : RED, 0.8); p.flag(1.88, 0.12, 0.4, 0.5, v >= 5 ? PURPLE : RED, 0.7); }
      dummy(p, 0.62, 0.62, v); if (v >= 2) dummy(p, 1.3, 0.62, v);
      p.on(0.62, 1.5, 0, () => { // a target of straw
        p.fill(dot(1, 1, 7, 2.6), 'rgba(70,40,30,.3)');
        p.cel('M-5 1 L-1 -8 H1 L5 1 H3.600 L0 -6 L-3.600 1 Z', BARK, { w: 0.9 });
        for (const [r, c] of [[7, STRAW], [5.6, PLASTER], [3.9, v >= 5 ? PURPLE : RED], [1.8, v >= 3 ? BRASS : PLASTER]]) p.cel(dot(0, -10, r), c, { w: 0.6, sh: `M${r * 0.3} -18 H9 V-2 H${-r * 0.2} C${r * 0.6} -6 ${r * 0.7} -13 ${r * 0.3} -18 Z` });
        for (const [a, b] of [[8, -14], [6, -17.5]].slice(0, v >= 2 ? 2 : 1)) { p.line(`M${a - 7} ${b + 4} L${a} ${b}`, p.tone(BARK)[0], 1.1); p.line(`M${a - 1.500} ${b + 0.2} l3 -2.500 M${a - 1} ${b + 1.200} l3 -1`, p.tone(RED)[3], 0.8); }
      });
      p.post([1.26, 1.7, 0.3], [1.72, 1.24, 0.3], BARK, 1.2); for (const [x, y] of [[1.26, 1.7], [1.72, 1.24]]) p.post([x, y, 0], [x, y, 0.42], WOOD, 1.5); // swords to train with
      for (const t of [0.2, 0.5, 0.8].slice(0, Math.max(1, v - 1))) p.on(1.26 + 0.46 * t, 1.7 - 0.46 * t, 0.06, () => sword(p), 0.8);
      if (v >= 3) shield(p, 1.72, 1.3, 0.2, BLUE, 0.9);
      if (v < 5) p.barrel(1.76, 0.86, 0.5); if (v >= 2) p.sack(1.78, 1.04, 0.5);
      if (v >= 5) { p.box(1.72, 0.44, 1.9, 0.62, 0, 0.26, STONE); p.on(1.81, 0.53, 0.28, () => { p.cel('M-4 -9 H4 C4 -4 2 -3 1 -2.500 V-1 H3 V1 H-3 V-1 H-1 V-2.500 C-2 -3 -4 -4 -4 -9 Z', BRASS, { w: 0.9, sh: 'M1 -10 H5 V2 H1 Z' }); p.line('M-4 -8 C-7 -8 -6 -4 -3 -4.500 M4 -8 C7 -8 6 -4 3 -4.500', p.tone(BRASS)[1], 1); }, 0.75); }
      if (v >= 3) { p.post([0.9, 1.88, 0], [0.9, 1.88, 0.46], stone ? IRON : BARK, 1.6); p.lantern(0.9, 1.88, 0.58, 0.13); }
    },
  },
  camp: {
    tall: () => 1.15,
    draw(p, v) {
      p.flat(0, () => p.fill('M14 20 C22 14 36 18 38 26 C40 35 32 39 24 38 C14 38 8 28 14 20 Z', 'rgba(206,166,104,.7)')); // trodden earth
      const main = v >= 5 ? PURPLE : RED;
      if (v >= 3) tent(p, 0.12, 0.1, 0.56, v >= 4 ? TEAL : GREEN, v);
      tent(p, 0.76, 0.05, v === 1 ? 0.78 : 0.88, main, v);
      if (v >= 2) tent(p, 0.08, 0.98, 0.88, BLUE, v);
      else { p.logs(0.16, 1.1, 1, 0.5); p.sack(0.34, 1.5, 0.65); p.sack(0.52, 1.66, 0.55); }
      if (v >= 4) p.flag(1.64, 0.49, 0.94, 0.3, main, 0.7);
      p.shine(1.5, 1.5, 0.3, 1.2, 0.5, '255,150,60');
      if (v >= 2) { p.post([1.28, 1.72, 0], [1.42, 1.6, 0.62], BARK, 1.1); p.post([1.78, 1.32, 0], [1.6, 1.42, 0.62], BARK, 1.1); p.post([1.38, 1.62, 0.6], [1.64, 1.38, 0.6], BARK, 1); }
      fire(p, 1.5, 1.5, v >= 2 ? 0.8 : 1);
      if (v >= 2) p.on(1.5, 1.5, 0.56, () => { p.line('M0 -2 V-3', p.tone(IRON)[0], 0.8); p.cel('M-4.500 -2 H4.500 C5.500 3 3 5 0 5 C-3 5 -5.500 3 -4.500 -2 Z', IRON, { w: 0.9, sh: 'M1 -3 H6 V6 H-1 C2 3 2 0 1 -3 Z', hi: 'M-3.500 0 h1.500 v2 h-1.500 Z' }); p.fill(dot(0, -2, 4.3, 1.3), '#e8a04c'); }, 0.72); // soup
      p.post([1.2, 1.92, 0.08], [1.52, 1.92, 0.08], WOOD, 3); p.on(1.52, 1.92, 0.08, () => p.cel(dot(0, 0, 1.9), STRAW, { w: 0.7 })); // to sit on
      if (v >= 3) { p.crate(1.72, 1.02, 0.2); p.barrel(1.88, 0.96, 0.42); }
      if (v >= 4) shield(p, 1.02, 1.86, 0.16, main, 1);
      if (v >= 5) p.lanterns(3, [0.96, 1.42, 0.92], [1.64, 0.6, 0.98], 0.1, 6);
      p.tuft(0.2, 1.94, 0.5);
    },
  },
  lodge: {
    tall: () => 2.05,
    draw(p, v) {
      const fine = v >= 3 ? BRASS : PURPLE;
      p.box(0.12, 0.12, 1.88, 1.65, 0, 0.12, SLATE, { tex: 'stone', top: STONE }); p.slabs(0.12, 0.12, 1.88, 1.65, 0.12, STONE, 0.24);
      p.box(0.22, 0.22, 1.78, 1.53, 0.12, 0.3, STONE, { tex: 'stone' });
      p.box(0.25, 0.25, 1.75, 1.5, 0.3, 0.88, v >= 4 ? STONE : PLASTER, { tex: v >= 4 ? 'stone' : 'beam', shade: 0.2 });
      for (const x of [0.4, 1.37]) p.window('left', 1.51, x, x + 0.24, 0.46, 0.76, { flowers: RED });
      p.door('left', 1.53, 0.82, 1.2, 0.8, 0.12);
      for (const y of [0.48, 1.0]) p.window('right', 1.76, y, y + 0.26, 0.46, 0.76, { flowers: BLUE });
      p.chimney(0.42, 0.42, 0.26, 0.9, 1.86);
      p.gable(0.25, 0.25, 1.75, 1.5, 0.88, 0.92, PURPLE, PLASTER, { over: 0.18, tex: 'beam', wood: v < 2, trim: fine });
      p.window('right', 1.75, 0.74, 1.02, 1.06, 1.4);
      p.dormer('left', 1.02, 1.26, 1.1, 1.05, PURPLE);
      if (v >= 3) p.ball(1.93, 0.875, 1.86, 2.2, BRASS); if (v >= 4) p.ball(0.07, 0.875, 1.86, 2.2, BRASS);
      if (v >= 2) p.lantern(0.74, 1.66, 0.62, 0.13); if (v >= 5) p.lanterns(4, [0.2, 1.7, 0.84], [1.7, 1.7, 0.84], 0.11);
      p.right(1.95, () => p.at(-1.36 * U, -0.74 * U, 0, () => { p.line('M0 -4 H7', p.tone(IRON)[0], 1.2); p.cel('M1 -3 H8 V4 H1 Z', WOOD, { w: 0.8 }); p.fill('M4.500 -2 l1 2 h1.500 l-1.500 1 l.6 2 l-1.600 -1.200 l-1.600 1.200 l.6 -2 l-1.500 -1 h1.500 Z', p.tone(BRASS)[3]); })); // a star on the sign
      p.flag(1.86, 1.78, 0, 1.05, v >= 5 ? BLUE : RED, 0.8); p.bush(0.4, 1.75, 0.6, undefined, RED); p.ivy('left', 1.53, 0.3, 0.85, 6); p.pot(1.3, 1.78, 0.7, BRASS); p.cat(0.7, 0.875, 1.84, 0.45);
    },
  },
  forge: {
    tall: () => 1.9,
    draw(p, v) {
      p.box(0.12, 0.15, 0.62, 0.65, 0, 1.6, SLATE, { tex: 'stone' }); for (const z of v >= 4 ? [1.42, 1.12] : [1.2]) p.band(0.11, 0.14, 0.63, 0.66, z, z + 0.07, v >= 3 ? BRASS : IRON); p.box(0.06, 0.09, 0.68, 0.71, 1.6, 1.74, STONE);
      p.flat(1.745, () => { p.fill('M3 3.500 H11.500 V12 H3 Z', '#1d1630'); if (!p.later) p.fill('M4.500 5 H10.500 V11 H4.500 Z', '#e0582c'); });
      p.shine(0.37, 0.4, 1.8, 0.8, 0.55, '255,120,50');
      p.box(0.27, 0.27, 1.68, 1.38, 0, 0.16, SLATE, { tex: 'stone' });
      p.box(0.3, 0.3, 1.65, 1.35, 0.16, 0.7, SLATE, { tex: 'stone', shade: 0.18 });
      p.left(1.38, () => { // the open fire
        const s = p.tone(STONE), d = 'M9 0 V-8 Q16.500 -17 24 -8 V0 Z'; p.line(d, s[0], 5); p.line(d, s[4], 3.2); p.line('M7.400 -3 h1.600 M7.400 -6 h1.600 M24 -3 h1.600 M24 -6 h1.600 M10.500 -10 l-1.200 -1.200 M13.500 -12 l-.8 -1.600 M16.500 -12.600 v-1.800 M19.500 -12 l.8 -1.600 M22.500 -10 l1.200 -1.200', s[2], 0.6);
        p.fill(d, p.later ? '#3c4c5c' : '#a8341c'); if (p.later) return;
        p.fill('M10.500 0 V-6 Q16.500 -13.500 22.500 -6 V0 Z', '#f0702c'); p.fill('M12 0 C12 -5 14 -5 14.500 -9 C16.500 -7 17 -6 18 -8.500 C20 -5 21 -4 21 0 Z', '#ffb850'); p.fill('M14 0 C14 -3 15.500 -4 16 -5.500 C18 -3.500 19 -3 19 0 Z', '#fff0b0'); p.line('M10 -1 H23', '#3a1c24', 1.4);
      });
      p.window('right', 1.66, 0.66, 0.96, 0.34, 0.6, { stone: true });
      p.gable(0.3, 0.3, 1.65, 1.35, 0.7, 0.58, RED, SLATE, { tex: 'stone', wood: v < 2, trim: v >= 3 ? BRASS : RED });
      if (v >= 4) p.banner('right', 1.67, 1.18, 0.66, 0.3, 0.2, v >= 5 ? PURPLE : RED); if (v >= 5) { p.ball(1.79, 0.825, 1.34, 2.2, BRASS); p.ball(0.16, 0.825, 1.34, 2.2, BRASS); }
      if (v >= 2) p.lantern(1.24, 1.5, 0.52, 0.12);
      p.right(1.81, () => p.at(-0.825 * U, -1.0 * U, 0, () => p.cel('M-3 -3 C-3 3 3 3 3 -3 H1.400 C1.400 .5 -1.400 .5 -1.400 -3 Z', STEEL, { w: 0.9 }), 1.1)); // a horseshoe
      p.post([1.84, 1.5, 0.42], [1.84, 0.9, 0.42], BARK, 1.2); for (const y of [0.9, 1.5]) p.post([1.84, y, 0], [1.84, y, 0.5], WOOD, 1.4);
      for (const y of [1.05, 1.3]) p.on(1.86, y, 0.02, () => sword(p), 0.62);
      p.round(1.46, 1.68, 0.15, 0, 0.2, BARK, { top: STRAW });
      p.on(1.46, 1.68, 0.22, () => { p.cel('M-10 -7 C-7 -8 -4 -8 -3 -8 H7 V-4 C4 -4 3 -3 3 -1 L5 1 H-4 L-2 -1 C-2 -4 -6 -4 -10 -7 Z', STEEL, { sh: 'M1 -7 V2 H9 V-7 Z M-9 -6 C-4 -5 -2 -3 -2 0 H2 V-5 Z', inside: () => p.line('M-9 -7.200 H6.500', p.tone(STEEL)[4], 0.8) }); if (!p.later) p.line('M-1 -8.600 H4', '#ff8a3a', 1.6); p.at(4, -10, -0.5, () => { p.line('M0 0 H7', p.tone(BARK)[0], 2); p.line('M0 0 H7', p.tone(WOOD)[4], 1); p.cel('M-2 -2.500 H1.500 V2.500 H-2 Z', IRON, { w: 0.8 }); }); });
      p.barrel(0.3, 1.66, 0.6); p.on(0.72, 1.78, 0, () => { p.cel('M-6 1 L-4 -4 L0 -5.500 L4 -4 L6 1 C2 3 -2 3 -6 1 Z', ['#1a1628', '#2a2638', '#3a364c', '#524e66', '#8a88a0'], { w: 0.8, inside: () => p.line('M-3 -2 l2 -1 l1 2 M2 -2 l2 1', '#8a88a0', 0.6) }); }, 0.9); // coal
    },
  },
};
