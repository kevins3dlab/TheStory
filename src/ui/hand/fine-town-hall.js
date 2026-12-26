// The Lantern Hall and the Boss Gate, painted by hand. v is the level. tall: how high a building of this level reaches.
// Each one is put together from the back to the front, with the tools of town-kit.js.
import { dot } from './fine.js';
import { BLUE, BRASS, IRON, PLASTER, PURPLE, RED, ROCK, SLATE, STEEL, STONE, TEAL, U, WOOD } from './town-kit.js';

export const HALLS = {
  hall: { // the great lantern of the squad, on top of everything
    tall: (v) => 3.1 + v * 0.22,
    draw(p, v) {
      const wall = 1.05 + v * 0.07, fine = v >= 4 ? BRASS : RED;
      const body = v >= 5 ? ['#3a3050', '#6e6480', '#a79bab', '#dccfc8', '#fff4e0'] : v >= 3 ? STONE : PLASTER, tex = v >= 3 ? 'stone' : 'beam', how = { wood: v < 3, worn: v === 1 ? 0.3 : v === 2 ? 0.1 : 0, trim: fine };
      p.box(0.08, 0.08, 2.92, 2.92, 0, 0.16, SLATE, { tex: 'stone', top: STONE });
      p.slabs(0.08, 0.08, 2.92, 2.92, 0.16, STONE);
      if (v >= 5) p.flat(0.16, () => { p.line('M4 55 H55 V4', p.tone(BRASS)[2], 1.2); });
      const turret = (x, y, flag = v >= 5) => {
        p.round(x, y, 0.25, 0.1, wall + 0.5, STONE, { tex: 'stone' });
        p.round(x, y, 0.29, wall + 0.34, wall + 0.46, v >= 4 ? BRASS : SLATE);
        p.cone(x, y, 0.36, wall + 0.46, 0.75, v >= 5 ? PURPLE : BLUE, { trim: v >= 4 ? BRASS : null });
        if (flag) p.flag(x, y, wall + 1.1, 0.35, RED); else p.ball(x, y, wall + 1.22, 1.8, BRASS);
      };
      if (v >= 3) { turret(0.42, 0.42, false); turret(2.52, 0.42); turret(0.42, 2.52); }
      p.box(0.44, 0.44, 2.54, 2.54, 0.16, 0.34, SLATE, { tex: 'stone' }); // the foot of the house
      p.box(0.48, 0.48, 2.5, 2.5, 0.34, wall, body, { tex, shade: 0.24 });
      const look = { stone: v >= 3, shutters: v === 2 ? RED : null, flowers: v >= 2 ? [RED, RED, PURPLE, BLUE][v - 2] : null };
      for (const t of [0.68, 2]) { p.window('left', 2.5, t, t + 0.3, wall * 0.5, wall * 0.88, look); p.window('right', 2.5, t, t + 0.3, wall * 0.5, wall * 0.88, look); }
      p.box(1.02, 2.5, 1.98, 2.86, 0.14, 0.22, STONE); p.box(1.12, 2.5, 1.88, 2.74, 0.22, 0.3, STONE); // steps
      if (v >= 3) p.flat(0.305, () => p.fill('M26 50 H34 V54.700 H26 Z', p.tone(RED)[3]));
      p.door('left', 2.54, 1.24, 1.76, wall * 0.95, 0.3, { wide: v >= 3 });
      if (v >= 2) p.banner('right', 2.54, 1.5, wall * 0.92, wall * 0.4, 0.36, v >= 5 ? PURPLE : RED);
      if (v === 1) { p.barrel(2.72, 1.9, 0.55, 0.16); p.barrel(2.76, 1.64, 0.5, 0.16); }
      if (v >= 2) p.ivy('left', 2.54, 0.56, wall * 0.9, 3 + v);
      p.hip(0.26, 0.26, 2.74, 2.74, wall, 0.74, RED, 0.46, how);
      if (v >= 2) { p.dormer('left', 1.5, 2.32, wall + 0.24, 1.05, RED); p.dormer('right', 2.32, 1.5, wall + 0.24, 1.05, RED); }
      if (v >= 4) for (const [x, y] of [[0.26, 2.74], [2.74, 2.74], [2.74, 0.26]]) p.ball(x, y, wall + 0.05, 2.1, BRASS);
      const top = wall + 0.74, second = 0.36 + v * 0.09;
      p.shine(1.5, 1.5, top + second + 0.7, 2.2 + v * 0.1, 0.6 + v * 0.05); // the great lantern lights the sky behind the roof
      p.box(1, 1, 2, 2, top - 0.06, top + second, body, { tex, shade: 0.14, green: 0 });
      const own = { stone: v >= 3 };
      for (const t of [1.14, 1.6]) { p.window('left', 2, t, t + 0.26, top + 0.12, top + second * 0.82, own); p.window('right', 2, t, t + 0.26, top + 0.12, top + second * 0.82, own); }
      p.hip(0.82, 0.82, 2.18, 2.18, top + second, 0.4, RED, 0.42, how);
      if (v >= 4) for (const [x, y] of [[0.82, 2.18], [2.18, 2.18], [2.18, 0.82]]) p.ball(x, y, top + second + 0.04, 1.9, BRASS);
      const up = top + second + 0.4;
      p.box(1.22, 1.22, 1.78, 1.78, up - 0.02, up + 0.07, v >= 2 ? BRASS : WOOD);
      greatLantern(p, up + 0.07, v);
      if (v >= 2) p.lanterns(v, [0.5, 2.82, wall * 0.98], [2.2, 2.82, wall * 0.98]);
      if (v >= 4) for (const [x, y] of [[0.94, 2.84], [2.06, 2.84]]) { p.box(x - 0.09, y - 0.09, x + 0.09, y + 0.09, 0.16, 0.5, STONE); p.lantern(x, y, 0.64, 0.12); }
      p.bush(0.4, 2.84, 0.55, undefined, v >= 3 ? RED : null); p.bush(2.86, 0.7, 0.5); if (v >= 3) p.bush(2.86, 2.5, 0.4, undefined, BRASS);
      if (v === 2) p.pot(2.78, 2.1, 0.7);
      if (v >= 2) p.cat(2.3, 2.84, 0.17, 0.42);
    },
  },
  bossGate: { // an old arch, and cold light behind it
    tall: (v) => (v ? 2.05 + v * 0.12 : 1.05),
    draw(p, v) {
      p.box(0.08, 0.3, 1.92, 1.75, 0, 0.12, SLATE, { tex: 'stone' });
      p.slabs(0.08, 0.3, 1.92, 1.75, 0.12, SLATE, 0.28);
      if (!v) { // a ruin
        p.box(0.2, 0.72, 0.62, 1.22, 0.12, 0.78, STONE, { tex: 'stone' }); p.box(0.22, 0.74, 0.44, 1.2, 0.78, 0.98, STONE, { tex: 'stone' }); p.box(1.4, 0.72, 1.82, 1.22, 0.12, 0.42, STONE, { tex: 'stone' }); p.box(1.42, 0.74, 1.6, 1.0, 0.42, 0.56, STONE, { tex: 'stone' });
        p.ivy('left', 1.22, 0.36, 0.95, 7); p.ivy('right', 1.82, 0.9, 0.44, 3);
        p.on(1.02, 1.42, 0.12, () => { p.fill(dot(1, 1, 10, 4), 'rgba(24,16,48,.3)'); p.at(0, -2, 0.5, () => bell(p, true), 0.8); }); // its bell lies in the grass
        p.box(0.72, 0.8, 1.02, 1.08, 0.12, 0.3, ROCK, { tex: 'stone' }); p.rock(1.62, 1.55, 0.8, ROCK); p.rock(0.5, 1.6, 0.6, ROCK); p.rock(1.25, 1.02, 0.4, ROCK); p.bush(1.6, 0.72, 0.5); p.tuft(0.9, 1.7, 0.8); p.tuft(1.3, 1.66, 0.6);
        return;
      }
      const high = 1.25 + v * 0.1, stone = v >= 5 ? ['#2a1848', '#453a66', '#6c5f92', '#9d90ba', '#dcd2ee'] : v >= 4 ? SLATE : STONE, metal = v >= 4 ? BRASS : v >= 2 ? STEEL : null;
      const pillar = (x) => {
        p.box(x - 0.04, 0.74, x + 0.4, 1.28, 0.12, 0.3, SLATE, { tex: 'stone' });
        p.box(x, 0.78, x + 0.36, 1.24, 0.3, high, stone, { tex: 'stone', shade: 0.2 });
        if (metal) for (const z of [0.44, high * 0.76]) p.band(x - 0.015, 0.765, x + 0.375, 1.255, z, z + 0.065, metal);
      };
      pillar(1.5);
      p.left(1.12, () => { // the way through
        const [a, b] = [0.48 * U, 1.52 * U], [t, g] = [-high * U, -0.12 * U], m = (a + b) / 2;
        const door = (by, up) => `M${a + by} ${g} V${t + 8 + up} Q${m} ${t - 4 + up * 1.7} ${b - by} ${t + 8 + up} V${g} Z`;
        p.fill(`M${a} ${t} H${b} V${g} H${a} Z`, p.later ? '#4a6070' : '#0e2a4a');
        if (p.later) return;
        ['#17587c', '#1f7a96', '#34a8b8', '#5ed4d0', '#a8f8ea'].forEach((color, i) => p.fill(door(i * 1.7, i * 2.2), color));
        p.line(`M${m - 5} ${g - 3} q4 -5 0 -10 q-4 -5 2 -9 M${m + 5} ${g - 2} q-4 -6 1 -10 q3 -4 -1 -7`, '#ffffff', 0.9); p.line(`M${m - 1} ${g - 1} q3 -4 0 -8 q-3 -4 1 -9`, '#e4fffa', 1.3);
        p.fill([[-6, 9], [4, 14], [-2, 18], [7, 7], [-7, 16]].map(([x, y]) => dot(m + x, g - y, 0.6)).join(' '), '#ffffff');
        p.line(`M${a} ${g} V${t + 6} Q${m} ${t - 5} ${b} ${t + 6} V${g}`, p.tone(stone)[1], 2.4); p.line(`M${a + 1} ${g} V${t + 7} Q${m} ${t - 3} ${b - 1} ${t + 7} V${g}`, '#8ff0e4', 0.6);
        if (v >= 3) for (let i = 0; i < 5; i++) p.line(`M${a + 0.4} ${g - 3 - i * 4.600} l1.600 -1 l-1 -1.400 M${b - 0.4} ${g - 3 - i * 4.600} l-1.600 -1 l1 -1.400`, '#8ff0e4', 0.7); // signs that glow
      });
      p.shine(1, 1.15, high * 0.5, 1.6, 0.4 + v * 0.03, '84,228,240');
      p.flat(0.125, () => p.fill('M11 23 H29 L31 34 H9 Z', p.later ? 'rgba(0,0,0,0)' : 'rgba(120,240,230,.3)'));
      pillar(0.14);
      if (v >= 3) for (const x of [0.32, 1.68]) p.banner('left', 1.25, x, high * 0.92, high * 0.46, 0.22, v >= 5 ? PURPLE : TEAL);
      p.box(0.02, 0.54, 1.98, 1.44, high, high + 0.08, stone);
      p.box(0.06, 0.58, 1.94, 1.4, high + 0.08, high + 0.25, SLATE, { tex: 'stone', top: STONE });
      if (metal) p.box(0.04, 0.56, 1.96, 1.42, high + 0.2, high + 0.25, metal, { top: STONE });
      if (v >= 2) for (const x of [0.12, 1.56]) { p.hip(x, 0.68, x + 0.34, 1.3, high + 0.25, 0.42, v >= 5 ? PURPLE : TEAL, 0, { trim: v >= 4 ? BRASS : undefined }); if (v >= 4) p.ball(x + 0.17, 0.99, high + 0.72, 1.6, BRASS); }
      p.box(0.72, 0.8, 1.28, 1.24, high + 0.25, high + 0.31, metal ?? WOOD);
      p.on(1, 1.02, high + 0.3, () => bell(p), 0.85 + v * 0.05); // the sign of the bell
      for (const x of v >= 4 ? [0.2, 1.8] : [1.8]) { p.post([x, 1.62, 0.12], [x, 1.62, 0.5], v >= 4 ? IRON : undefined); p.lantern(x, 1.62, 0.62, 0.14); }
      if (v >= 5) { p.lantern(0.2, 1.5, high * 0.95, 0.13); p.lantern(1.95, 1.45, high * 0.95, 0.13); }
      p.ivy('right', 1.87, 0.98, high, 3 + v); p.bush(0.2, 1.8, 0.45); p.tuft(1.4, 1.8, 0.7); if (v < 3) p.rock(0.6, 1.74, 0.35, ROCK);
    },
  },
};

function bell(p, old = false) {
  const r = old ? ['#2a2a34', '#4c5a4c', '#6e8464', '#94a878', '#ccd8a0'] : BRASS;
  p.cel('M-2.500 -14 a2.500 2.500 0 1 1 5 0 Z', r, { w: 0.7 });
  p.cel(dot(0, 1.5, 1.8), r, { w: 0.7 });
  p.cel('M-9 0 C-7 -3 -7 -7 -6 -11 C-5 -16 5 -16 6 -11 C7 -7 7 -3 9 0 C5 3 -5 3 -9 0 Z', r, { w: 1, sh: 'M1 -16 C4 -9 3 -3 0 3 H11 V-16 Z', deep: 'M4 -16 C6 -9 6 -3 5 3 H11 V-16 Z', hi: 'M-5 -4 C-4 -9 -4 -11 -1 -13 L-2 -4 Z', inside() {
    const t = p.tone(r);
    p.line('M-9 -2.600 C-4 .4 4 .4 9 -2.600 M-8 -4.400 C-3 -2 3 -2 8 -4.400', t[1], 0.6); p.line('M-6.500 -10.500 C-3 -9 3 -9 6.500 -10.500', t[1], 0.8);
    p.fill('M0 -8.500 C1.500 -7 1.500 -6 0 -4.800 C-1.500 -6 -1.500 -7 0 -8.500 Z', t[1]); // a drop
    if (old) p.line('M3 1 l-1.500 -4 l1.500 -2 l-1 -3', t[0], 0.8);
  } });
}

// The lantern on the roof stands on z. It grows with every level, and from level 3 on it has a frame of gold.
function greatLantern(p, z, v) {
  const s = 0.8 + v * 0.06, gold = v >= 3, cap = v >= 2 ? BRASS : ['#4a2028', '#7a3a30', '#a85c3c', '#d08a50', '#f4c890'], lit = !p.later;
  const [glass, core] = lit ? [['#7a2c14', '#d0602c', '#f49a38', '#ffc650', '#fff6d0'], '#fff6d0'] : [['#3c5060', '#5a7080', '#6c828e', '#8ca0a8', '#a8b8bc'], '#a8b8bc'];
  if (v >= 5) p.on(1.5, 1.5, z, () => { for (let i = 0; i < 9; i++) p.at(0, -9, -2 + i * 0.5, () => p.cel('M-1.200 -12 L0 -19 L1.200 -12 Z', BRASS, { w: 0.6 })); }, s); // rays of gold
  p.shine(1.5, 1.5, z + 0.42, 0.9, 0.8);
  p.on(1.5, 1.5, z, () => {
    p.cel('M-7 0 H7 L6 -3 H-6 Z', cap, { w: 0.9, sh: 'M1 -4 H8 V1 H1 Z' });
    p.cel('M-7 -3 C-13 -7 -13 -13 -7 -17 H7 C13 -13 13 -7 7 -3 Z', glass, { w: 1.2, sh: 'M3 -18 C8 -13 8 -7 3 -2 H14 V-18 Z', inside() {
      p.fill(dot(-1, -9.5, 6.5, 6), p.tone(glass)[4]); p.fill('M-1 -14.500 C2.500 -11 3 -9 2 -6.500 C1 -4.600 -3 -4.600 -4 -6.500 C-5 -9 -2 -11 -1 -14.500 Z', core);
      p.line('M-12 -13 Q0 -10.500 12 -13 M-12 -7 Q0 -4.500 12 -7 M-4 -17 C-7 -13 -7 -7 -4 -3 M4 -17 C7 -13 7 -7 4 -3', p.tone(glass)[1], 0.7);
    } });
    if (gold) { const frame = 'M-7 -3 C-13 -7 -13 -13 -7 -17 M7 -3 C13 -7 13 -13 7 -17 M0 -3 V-17', b = p.tone(BRASS); p.line(frame, b[0], 2.2); p.line(frame, b[3], 1.2); }
    p.cel('M-13 -16 C-8 -18 -4 -21 0 -27 C4 -21 8 -18 13 -16 C8 -13 -8 -13 -13 -16 Z', cap, { w: 1.1, sh: 'M1 -28 C3 -20 5 -17 6 -12 H15 V-28 Z', hi: 'M-9 -16.500 C-5 -18.500 -2 -21 -1 -23 L-2.500 -16.200 Z', inside: () => p.line('M-5 -14 C-3 -17 -1 -21 0 -26 M5 -14 C3 -17 1 -21 0 -26 M-12 -15 C-6 -13.500 6 -13.500 12 -15', p.tone(cap)[1], 0.6) });
    p.cel(dot(0, -27.5, v >= 5 ? 2.4 : 1.7), BRASS, { w: 0.8, hi: dot(-0.6, -28.2, 0.6) });
  }, s);
}
