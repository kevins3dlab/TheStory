// The buildings of the kingdom, painted by hand. Our own art, no image files. Lights burn only in buildings that really work.
// Each one is put together from the back to the front, with the tools of town-kit.js. Inside a building x runs down to the right,
// y down to the left and z up, all in places of the land.
import { BUILDINGS, WALL } from '../../data/kingdom.js';
import { BARK, BLUE, BRASS, GREEN, MOSS, PLASTER, PURPLE, RED, SLATE, STEEL, STONE, STRAW, TEAL, tools, U, WOOD } from './town-kit.js';

const EMBER = ['#8a2a1c', '#d4502a', '#f08434', '#ffb850', '#ffeaa0'];
const ROCK = ['#33304a', '#5a5874', '#837e94', '#ada6ae', '#dcd6cc'];

// tall: how high a building of this level reaches. draw: v is the level.
const ART = {
  hall: { // the great lantern of the squad, on top of everything
    tall: (v) => 3.1 + v * 0.22,
    draw(p, v) {
      const wall = 1.05 + v * 0.07;
      const body = v >= 3 ? STONE : PLASTER, tex = v >= 3 ? 'stone' : 'beam';
      p.box(0.08, 0.08, 2.92, 2.92, 0, 0.16, SLATE, { tex: 'stone', top: STONE });
      const turret = (x, y, flag = v >= 5) => {
        p.round(x, y, 0.25, 0.1, wall + 0.5, STONE, { tex: 'stone' });
        p.cone(x, y, 0.36, wall + 0.46, 0.75, v >= 5 ? PURPLE : BLUE);
        if (flag) p.flag(x, y, wall + 1.1, 0.35, RED); else p.ball(x, y, wall + 1.22, 1.8, BRASS);
      };
      if (v >= 3) { turret(0.42, 0.42, false); turret(2.52, 0.42); turret(0.42, 2.52); }
      p.box(0.48, 0.48, 2.5, 2.5, 0.16, wall, body, { tex });
      for (const t of [0.66, 2]) { p.window('left', 2.5, t, t + 0.32, wall * 0.42, wall * 0.86); p.window('right', 2.5, t, t + 0.32, wall * 0.42, wall * 0.86); }
      p.box(1.12, 2.5, 1.88, 2.8, 0.14, 0.26, STONE, { tex: 'stone' }); // steps
      p.door('left', 2.5, 1.26, 1.74, wall * 0.92, 0.22);
      if (v >= 2) p.right(2.5, () => { // a hanging with the sign of the squad
        const [a, b] = [-1.7 * U, -1.3 * U], t = -wall * 0.95 * U, g = -wall * 0.32 * U;
        p.cel(`M${a} ${t} H${b} V${g} L${(a + b) / 2} ${g - 3} L${a} ${g} Z`, RED, { w: 0.9, sh: `M${(a + b) / 2} ${t} H${b + 1} V${g} H${(a + b) / 2} Z` });
        p.cel(`M${(a + b) / 2 - 2.2} ${t + 4} h4.400 v5 l-2.200 2 l-2.200 -2 Z`, BRASS, { w: 0.6 });
      });
      if (v >= 2) p.ivy('left', 2.5, 0.52, wall * 0.9, 3 + v);
      p.hip(0.26, 0.26, 2.74, 2.74, wall, 0.74, RED, 0.46);
      const top = wall + 0.74, second = 0.36 + v * 0.09;
      p.shine(1.5, 1.5, top + second + 0.7, 2.6, 0.85); // the great lantern lights the sky behind the roof
      p.box(1, 1, 2, 2, top - 0.06, top + second, body, { tex });
      for (const t of [1.16, 1.58]) { p.window('left', 2, t, t + 0.26, top + 0.12, top + second * 0.86); p.window('right', 2, t, t + 0.26, top + 0.12, top + second * 0.86); }
      p.hip(0.82, 0.82, 2.18, 2.18, top + second, 0.4, RED, 0.42);
      if (v >= 4) for (const [x, y] of [[0.82, 2.18], [2.18, 2.18], [2.18, 0.82]]) p.ball(x, y, top + second + 0.04, 2, BRASS);
      const up = top + second + 0.4;
      p.box(1.22, 1.22, 1.78, 1.78, up - 0.02, up + 0.07, BRASS);
      p.lantern(1.5, 1.5, up + 0.42, 0.42, 0.25);
      p.cone(1.5, 1.5, 0.34, up + 0.78, 0.34, BRASS);
      if (v >= 2) p.lanterns(v, [0.5, 2.82, wall * 0.98], [2.2, 2.82, wall * 0.98]);
      p.bush(0.4, 2.86, 0.55); p.bush(2.86, 0.7, 0.5);
    },
  },
  bossGate: { // an old arch, and cold light behind it
    tall: (v) => (v ? 2.05 + v * 0.12 : 1.05),
    draw(p, v) {
      p.box(0.08, 0.3, 1.92, 1.75, 0, 0.12, SLATE, { tex: 'stone' });
      if (!v) { // a ruin
        p.box(0.2, 0.72, 0.62, 1.22, 0.12, 0.98, STONE, { tex: 'stone' }); p.box(1.4, 0.72, 1.82, 1.22, 0.12, 0.5, STONE, { tex: 'stone' });
        p.ivy('left', 1.22, 0.36, 0.95, 6);
        p.box(0.82, 1.28, 1.2, 1.55, 0.12, 0.34, ROCK); p.rock(1.62, 1.55, 0.8, ROCK); p.rock(0.5, 1.6, 0.6, ROCK); p.bush(1.6, 0.72, 0.5);
        return;
      }
      const high = 1.25 + v * 0.1, stone = v >= 4 ? PURPLE.map((c, i) => [c, SLATE[1], SLATE[2], '#9c92b8', '#d6ccec'][i]) : STONE;
      p.box(1.5, 0.78, 1.86, 1.24, 0.12, high, stone, { tex: 'stone' });
      p.left(1.12, () => { // the way through
        const [a, b] = [0.48 * U, 1.52 * U], [t, g] = [-high * U, -0.12 * U], m = (a + b) / 2;
        p.fill(`M${a} ${t} H${b} V${g} H${a} Z`, p.later ? '#4a6070' : '#123a5c');
        if (p.later) return;
        p.fill(`M${a} ${g} V${t + 8} Q${m} ${t - 4} ${b} ${t + 8} V${g} Z`, '#1f7a96');
        p.fill(`M${a + 2.2} ${g} V${t + 11} Q${m} ${t + 1} ${b - 2.2} ${t + 11} V${g} Z`, '#3cbcc4');
        p.fill(`M${a + 4.6} ${g} V${t + 14} Q${m} ${t + 6} ${b - 4.6} ${t + 14} V${g} Z`, '#9cf4e6');
        p.line(`M${m - 3} ${g - 4} q3 -5 0 -9 q-3 -4 1 -7 M${m + 3} ${g - 2} q-3 -5 1 -8`, '#ffffff', 1);
      });
      p.shine(1, 1.15, high * 0.5, 1.6, 0.45, '84,228,240');
      p.box(0.14, 0.78, 0.5, 1.24, 0.12, high, stone, { tex: 'stone' });
      if (v >= 3) for (const x of [0.4, 1.6]) p.left(1.24, () => { const a = (x - 0.2 + (x > 1 ? 0.16 : 0)) * U, t = -high * 0.92 * U; p.cel(`M${a} ${t} h4.800 v14 l-2.400 -2.600 l-2.400 2.600 Z`, TEAL, { w: 0.8, sh: `M${a + 2.6} ${t} h4 v16 h-4 Z` }); });
      p.box(0.04, 0.56, 1.96, 1.42, high, high + 0.25, SLATE, { tex: 'stone', top: STONE });
      if (v >= 2) for (const x of [0.12, 1.56]) p.hip(x, 0.68, x + 0.34, 1.3, high + 0.25, 0.42, TEAL);
      p.on(1, 1.02, high + 0.25, () => { // the sign of the bell
        p.cel('M-9 0 C-7 -3 -7 -7 -6 -11 C-5 -16 5 -16 6 -11 C7 -7 7 -3 9 0 C5 3 -5 3 -9 0 Z', BRASS, { sh: 'M1 -16 C4 -9 3 -3 0 3 H11 V-16 Z', hi: 'M-5 -4 C-4 -9 -4 -11 -1 -13 L-2 -4 Z', inside: () => p.line('M-9 -3 C-4 0 4 0 9 -3', p.tone(BRASS)[1], 1.2) });
        p.cel('M-2 -14 a2 2 0 1 1 4 0 Z', BRASS, { w: 0.7 });
      }, 0.85 + v * 0.05);
      for (const x of v >= 4 ? [0.2, 1.8] : [1.8]) { p.post([x, 1.62, 0.12], [x, 1.62, 0.5]); p.lantern(x, 1.62, 0.62, 0.14); }
      if (v >= 5) { p.lantern(0.2, 1.5, high * 0.95, 0.13); p.lantern(1.95, 1.45, high * 0.95, 0.13); }
      p.ivy('right', 1.86, 0.98, high, 3 + v); p.bush(0.2, 1.8, 0.45);
    },
  },
  lumber: {
    tall: (v) => 1.3 + v * 0.1,
    draw(p, v) {
      const wall = 0.52 + v * 0.05;
      if (v >= 4) { p.box(0.08, 0.06, 0.66, 0.62, 0, wall * 1.7, WOOD, { tex: 'plank' }); p.hip(0, -0.02, 0.76, 0.72, wall * 1.7, 0.42, GREEN); }
      p.box(0.25, 0.32, 1.5, 1.05, 0, wall, v >= 3 ? STONE : WOOD, { tex: v >= 3 ? 'stone' : 'logs' });
      p.door('left', 1.05, 0.72, 1.1, wall * 0.95);
      p.window('right', 1.5, 0.52, 0.84, wall * 0.35, wall * 0.9);
      p.gable(0.25, 0.32, 1.5, 1.05, wall, 0.56, GREEN, WOOD, { tex: 'plank' });
      if (v >= 2) p.lantern(1.66, 1.14, wall * 0.75, 0.14);
      if (v >= 5) p.lanterns(3, [0.25, 1.22, wall * 1.05], [1.45, 1.22, wall * 1.05]);
      p.logs(0.1, 1.32, Math.min(3, 1 + Math.ceil(v / 2)), 0.85 + v * 0.03);
      p.round(1.56, 1.6, 0.2, 0, 0.26, BARK, { top: STRAW }); // a block with an axe in it
      p.post([1.56, 1.6, 0.36], [1.76, 1.26, 0.78], WOOD, 1.6);
      p.on(1.56, 1.6, 0.36, () => p.cel('M-1 -4 L5 -1 C4 3 1 5 -4 4 C-2 2 -1 0 -1 -4 Z', STEEL, { w: 0.9, sh: 'M-4 4 C1 3 3 1 5 -1 V6 H-4 Z' }));
    },
  },
  quarry: {
    tall: (v) => 1.15 + v * 0.12,
    draw(p, v) {
      p.cel(p.path([p.P(0.06, 0.06), p.P(1.94, 0.06), p.P(1.94, 1.94), p.P(0.06, 1.94)], [0.02, 0.02, 0.02]), ['#6a5a5c', '#8c7c78', '#a89a90', '#c2b4a4', '#dcd0bc'], { w: 0.8 });
      const cliff = (x, y, s, h) => p.on(x, y, 0, () => { // rock with flat broken sides
        p.cel(`M-23 6 L-21 -8 L-13 ${-h * 0.75} L-4 ${-h} L9 ${-h * 0.92} L18 ${-h * 0.5} L24 -4 L23 6 L2 14 Z`, ROCK, {
          sh: `M3 ${-h - 2} L6 ${-h * 0.5} L0 14 H28 V${-h} Z`, deep: `M15 ${-h} L14 -4 L17 14 H28 V${-h} Z`, hi: `M-13 ${-h * 0.75} L-4 ${-h} L9 ${-h * 0.92} L4 ${-h * 0.74} L-7 ${-h * 0.7} Z`,
          inside() { p.line(`M-21 -8 L-8 -4 L-4 4 M-13 ${-h * 0.5} L-2 ${-h * 0.42} M10 ${-h * 0.6} L20 ${-h * 0.3}`, p.tone(ROCK)[1], 1); p.paint(`M-16 ${-h * 0.62} L-4 ${-h - 2} L12 ${-h - 1} L8 ${-h * 0.86} L2 ${-h * 0.8} L-3 ${-h * 0.86} L-8 ${-h * 0.72} Z`, MOSS, 3); },
        });
      }, s);
      cliff(1.12, 0.34, 0.72, 20 + v * 2); cliff(0.6, 0.62, 0.95, 21 + v * 2);
      const blocks = [[1.35, 1.35, 0], [0.95, 1.45, 0], [1.35, 0.98, 0], [1.33, 1.35, 0.3], [0.94, 1.44, 0.3], [1.34, 0.98, 0.3]].slice(0, v + 1); // more with every level
      for (const [x, y, z] of blocks.sort((a, b) => a[2] - b[2] || a[0] + a[1] - b[0] - b[1])) p.box(x, y, x + 0.34, y + 0.34, z + 0.02, z + 0.31, STONE);
      const high = 0.95 + v * 0.12; // the crane
      p.post([0.32, 1.66, 0], [0.45, 1.5, high], WOOD, 3); p.post([0.66, 1.4, 0], [0.45, 1.5, high], WOOD, 2.6);
      p.post([0.18, 1.74, high * 0.86], [1.15, 1.05, high * 1.08], v >= 3 ? STEEL : BARK, 3);
      p.line(`M${p.P(1.1, 1.08, high * 1.06).join(' ')} L${p.P(1.1, 1.08, 0.74).join(' ')}`, p.tone(STRAW)[1], 1.4);
      p.box(0.98, 0.96, 1.22, 1.2, 0.52, 0.74, STONE);
      p.lantern(0.2, 1.76, high * 0.7, 0.13);
      const post = (x, y) => { p.post([x, y, 0], [x, y, 0.42]); p.lantern(x, y, 0.54, 0.13); };
      if (v >= 3) post(1.78, 0.85);
      if (v >= 5) { post(1.84, 1.84); p.ball(0.45, 1.5, high + 0.05, 2.2, BRASS); }
      p.rock(0.75, 1.82, 0.45, ROCK);
    },
  },
  store: {
    tall: (v) => 1.6 + v * 0.14,
    draw(p, v) {
      const wall = 0.75 + v * 0.09, body = v >= 4 ? STONE : v >= 2 ? PLASTER : WOOD, tex = v >= 4 ? 'stone' : v >= 2 ? 'beam' : 'plank';
      p.box(0.12, 0.12, 1.88, 1.58, 0, 0.1, SLATE, { tex: 'stone', top: STONE });
      p.box(0.22, 0.22, 1.75, 1.45, 0.1, wall, body, { tex });
      p.left(1.45, () => { // a wide gate
        const [a, b] = [0.6 * U, 1.36 * U], [t, g] = [-wall * 0.84 * U, -0.08 * U], m = (a + b) / 2, k = p.tone(BARK);
        p.line(`M${a} ${g} V${t} H${b} V${g}`, k[0], 4.4); p.line(`M${a} ${g} V${t} H${b} V${g}`, k[4], 2.4);
        p.cel(`M${a} ${g} V${t} H${b} V${g} Z`, WOOD, { w: 0.7, sh: `M${m} ${t} H${b} V${g} H${m} Z` });
        p.line(`M${a} ${g} L${m} ${t} M${b} ${g} L${m} ${t}`, k[3], 1.8); p.line(`M${m} ${t} V${g}`, k[0], 1.2);
      });
      for (const y of [0.4, 0.95]) p.window('right', 1.75, y, y + 0.3, wall * 0.42, wall * 0.84);
      p.gable(0.22, 0.22, 1.75, 1.45, wall, 0.7, BLUE, body, { over: 0.16, tex });
      p.window('right', 1.75, 0.7, 0.97, wall + 0.12, wall + 0.42);
      if (v >= 2) p.lantern(0.4, 1.6, wall * 0.85, 0.14);
      if (v >= 3) p.lantern(1.58, 1.6, wall * 0.85, 0.14);
      if (v >= 5) { p.ball(1.91, 0.83, wall + 0.72, 2.6, BRASS); p.ball(0.06, 0.83, wall + 0.72, 2.6, BRASS); }
      p.crate(0.16, 1.62, 0.32); if (v >= 3) p.crate(0.54, 1.68, 0.26); // what did not fit inside
      if (v >= 4) p.barrel(1.38, 1.8, 0.55);
      p.barrel(1.74, 1.74, 0.6);
    },
  },
  barracks: {
    tall: () => 1.75,
    draw(p) {
      p.box(0.15, 0.25, 1.85, 1.5, 0, 0.74, STONE, { tex: 'stone' });
      for (const x of [0.36, 1.36]) p.window('left', 1.5, x, x + 0.28, 0.3, 0.64);
      p.door('left', 1.5, 0.8, 1.2, 0.68);
      p.window('right', 1.85, 0.7, 1.05, 0.3, 0.64);
      p.gable(0.15, 0.25, 1.85, 1.5, 0.74, 0.7, BLUE, STONE, { tex: 'stone' });
      p.flag(0.26, 1.78, 0, 1.3, RED);
      for (const x of [0.78, 1.22, 1.66]) { p.post([x, 1.88, 0], [x, 1.7, 0.62], WOOD, 1.5); p.on(x, 1.8, 0.24, () => { p.cel('M-4 -4 C-2 -5 2 -5 4 -4 C4 1 3 4 0 6 C-3 4 -4 1 -4 -4 Z', STEEL, { w: 0.9, sh: 'M0 -6 H6 V7 H0 Z' }); p.paint('M-1.300 -2 h2.600 v3 l-1.300 1.300 l-1.300 -1.300 Z', RED, 3); }); }
    },
  },
  yard: {
    tall: () => 1.05,
    draw(p) {
      p.cel(p.path([p.P(0.06, 0.06), p.P(1.94, 0.06), p.P(1.94, 1.94), p.P(0.06, 1.94)], [0.02, 0.02, 0.02]), ['#6a4a34', '#a07848', '#c89c60', '#e4c084', '#f6dca8'], { w: 0.9, sh: p.path([p.P(1.2, 1.94), p.P(1.94, 1.1), p.P(1.94, 1.94)]) });
      const fence = (a, b) => { p.post([...a, 0.24], [...b, 0.24], WOOD, 1.6); for (let i = 0; i <= 4; i++) { const at = a.map((c, k) => c + ((b[k] - c) * i) / 4); p.post([...at, 0], [...at, 0.36], BARK, 2.2); } };
      fence([0.12, 0.12], [1.88, 0.12]); fence([0.12, 0.12], [0.12, 1.88]);
      for (const [x, y] of [[0.62, 0.62], [1.36, 0.56]]) p.on(x, y, 0, () => { // straw figures
        p.cel('M-1.200 0 V-14 H1.200 V0 Z', BARK, { w: 0.9 }); p.cel('M-9 -12 C-5 -14 5 -14 9 -12 L9 -9 C5 -10 -5 -10 -9 -9 Z', STRAW, { w: 0.9 });
        p.cel('M-4 -4 C-6 -9 -4 -13 0 -13 C4 -13 6 -9 4 -4 L2 -2 L0 -4 L-2 -2 Z', STRAW, { sh: 'M1 -14 C3 -9 2 -5 0 -2 H7 V-14 Z' }); p.cel('M-3.600 -16 a3.600 3.600 0 1 0 7.200 0 a3.600 3.600 0 1 0 -7.200 0 Z', STRAW, { sh: 'M1 -21 C3 -17 2 -14 0 -12 H5 V-21 Z', inside: () => p.line('M-2 -17 l1.400 1.400 M-.6 -17 L-2 -15.600 M1 -17 l1.400 1.400 M2.400 -17 L1 -15.600', p.tone(BARK)[0], 0.7) });
      });
      p.on(0.72, 1.5, 0, () => { p.cel('M-5 1 L-1 -8 H1 L5 1 Z', BARK, { w: 0.9 }); for (const [r, c] of [[7, PLASTER], [4.6, RED], [2, PLASTER]]) p.cel(`M${-r} -10 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`, c, { w: 0.7 }); p.line('M0 -10 L8 -14', p.tone(BARK)[0], 1.2); });
      p.post([1.3, 1.66, 0], [1.72, 1.24, 0.6], WOOD, 1.6); p.on(1.6, 1.5, 0, () => p.cel('M-1.200 -3 L-1.200 -14 L0 -17 L1.200 -14 V-3 H3 V-1.500 H-3 V-3 Z', STEEL, { w: 0.8 }));
    },
  },
  camp: {
    tall: () => 1.15,
    draw(p) {
      const tent = (x, y, s, ramp) => {
        const m = y + s / 2, z = s * 0.95;
        p.cel(p.path([p.P(x, y), p.P(x + s, y), p.P(x + s, m, z), p.P(x, m, z)]), p.dim(ramp));
        p.cel(p.path([p.P(x + s, y + s), p.P(x + s, m, z), p.P(x + s, y)], [-0.06, -0.06]), p.dim(ramp));
        p.cel(p.path([p.P(x + s, m + s * 0.2), p.P(x + s, m, z * 0.75), p.P(x + s, m - s * 0.2)]), ['#1c1430', '#241a38', '#241a38', '#30244a', '#30244a'], { w: 0.6 });
        const front = [p.P(x, y + s), p.P(x + s, y + s), p.P(x + s, m, z), p.P(x, m, z)];
        p.cel(p.path(front, [0.03, 0.05, 0, 0.05]), ramp, { inside() { for (const t of [0.2, 0.6]) p.paint(p.path([p.P(x + s * t, y + s), p.P(x + s * (t + 0.18), y + s), p.P(x + s * (t + 0.18), m, z), p.P(x + s * t, m, z)]), PLASTER, 3); } });
        p.post([x, m, z], [x, m, z + 0.1], BARK, 1.4); p.post([x + s, m, z], [x + s, m, z + 0.1], BARK, 1.4);
      };
      tent(0.72, 0.05, 0.88, RED); tent(0.08, 0.98, 0.88, BLUE);
      p.shine(1.5, 1.5, 0.3, 1.3, 0.5, '255,150,60');
      p.on(1.5, 1.5, 0, () => {
        p.cel('M-8 1 L6 -4 L8 -1 L-6 4 Z', BARK, { w: 0.9 }); p.cel('M-7 -4 L-5 -6 L8 1 L6 4 Z', WOOD, { w: 0.9 });
        p.cel('M-5 0 C-8 -6 -5 -9 -3 -13 C-2 -10 -1 -9 0 -8 C0 -12 2 -15 4 -17 C4 -12 8 -9 5 0 Z', EMBER, { w: 0.8, inside: () => p.paint('M-3 0 C-4 -4 -1 -6 1 -9 C2 -6 4 -4 3 0 Z', EMBER, 4) });
      });
      p.rock(1.86, 1.36, 0.35); p.rock(1.3, 1.84, 0.35);
    },
  },
  lodge: {
    tall: () => 2.05,
    draw(p) {
      p.box(0.12, 0.12, 1.88, 1.65, 0, 0.12, SLATE, { tex: 'stone', top: STONE });
      p.box(0.25, 0.25, 1.75, 1.5, 0.12, 0.88, PLASTER, { tex: 'beam' });
      for (const x of [0.36, 1.36]) p.window('left', 1.5, x, x + 0.28, 0.36, 0.72);
      p.door('left', 1.5, 0.82, 1.2, 0.76, 0.12);
      for (const y of [0.5, 0.96]) p.window('right', 1.75, y, y + 0.28, 0.36, 0.72);
      p.box(0.42, 0.42, 0.68, 0.68, 0.9, 1.95, STONE, { tex: 'stone' });
      p.gable(0.25, 0.25, 1.75, 1.5, 0.88, 0.92, PURPLE, PLASTER, { over: 0.18, tex: 'beam' });
      p.window('right', 1.75, 0.74, 1.02, 1.04, 1.4);
      p.flag(1.84, 1.8, 0, 1.05, RED); p.bush(0.4, 1.75, 0.6); p.ivy('left', 1.5, 0.3, 0.85, 6);
    },
  },
  forge: {
    tall: () => 1.9,
    draw(p) {
      p.box(0.12, 0.15, 0.62, 0.65, 0, 1.6, SLATE, { tex: 'stone' }); p.box(0.06, 0.09, 0.68, 0.71, 1.6, 1.74, STONE);
      p.shine(0.37, 0.4, 1.8, 0.9, 0.6, '255,120,50');
      p.box(0.3, 0.3, 1.65, 1.35, 0, 0.7, SLATE, { tex: 'stone' });
      p.left(1.35, () => { const s = p.tone(STONE), d = 'M10 0 V-9 Q16.500 -17 23 -9 V0 Z'; p.line(d, s[0], 4.6); p.line(d, s[4], 2.8); p.fill(d, p.later ? '#3c4c5c' : '#f0702c'); });
      p.window('right', 1.65, 0.65, 0.98, 0.26, 0.58);
      p.gable(0.3, 0.3, 1.65, 1.35, 0.7, 0.58, RED, SLATE, { tex: 'stone' });
      p.round(1.46, 1.68, 0.15, 0, 0.2, BARK, { top: STRAW });
      p.on(1.46, 1.68, 0.22, () => p.cel('M-10 -7 C-7 -8 -4 -8 -3 -8 H7 V-4 C4 -4 3 -3 3 -1 L5 1 H-4 L-2 -1 C-2 -4 -6 -4 -10 -7 Z', STEEL, { sh: 'M1 -9 V2 H9 V-9 Z' }));
      p.barrel(0.3, 1.66, 0.6);
    },
  },
  watchtower: {
    tall: (v) => (v ? 2.9 + v * 0.15 : 1),
    draw(p, v) {
      if (!v) { // a stump with stones around it
        p.round(0.5, 0.5, 0.38, 0, 0.2, SLATE, { tex: 'stone' }); p.round(0.5, 0.5, 0.27, 0.18, 0.62, STONE, { tex: 'stone' });
        p.rock(0.2, 0.86, 0.5, ROCK); p.rock(0.84, 0.8, 0.42, ROCK); p.ivy('left', 0.74, 0.4, 0.5, 4);
        return;
      }
      const high = 1.7 + v * 0.15, wide = v >= 4 ? 0.31 : 0.27, roof = v >= 5 ? PURPLE : v >= 3 ? BLUE : RED;
      p.round(0.5, 0.5, 0.38, 0, 0.3, SLATE, { tex: 'stone' });
      const body = v >= 4 ? SLATE : STONE, ring = high * 0.72;
      p.round(0.5, 0.5, wide, 0.25, v >= 2 ? ring : high, body, { tex: 'stone' });
      if (v >= 2) { p.round(0.5, 0.5, wide + 0.03, ring, ring + 0.08, BRASS); p.round(0.5, 0.5, wide, ring + 0.08, high, body, { tex: 'stone' }); }
      p.on(0.72, 0.72, 0.9, () => { const d = 'M-3 6 V-3 Q0 -7 3 -3 V6 Z', k = p.tone(BARK); p.line(d, k[0], 3.2); p.line(d, k[3], 1.8); p.fill(d, p.later ? '#4a6070' : '#ffdc8a'); });
      p.round(0.5, 0.5, 0.43, high - 0.02, high + 0.21, v >= 4 ? STONE : WOOD, v >= 4 ? { tex: 'stone' } : {});
      for (const [x, y] of [[0.16, 0.5], [0.5, 0.16]]) p.post([x, y, high + 0.2], [x, y, high + 0.6], BARK, 1.8);
      p.lantern(0.5, 0.5, high + 0.43, 0.13 + v * 0.02);
      p.post([0.72, 0.72, high + 0.17], [0.72, 0.72, high + 0.57], BARK, 1.8);
      p.cone(0.5, 0.5, 0.5, high + 0.53, 0.66, roof);
      if (v >= 5) p.flag(0.5, 0.5, high + 1.12, 0.3, RED); else if (v >= 3) p.ball(0.5, 0.5, high + 1.2, 1.7, BRASS);
    },
  },
  cannon: {
    tall: (v) => (v ? 1.45 + v * 0.05 : 0.7),
    draw(p, v) {
      if (!v) { // only the round floor is left
        p.round(1, 1, 0.84, 0, 0.16, SLATE, { tex: 'stone', top: STONE });
        p.rock(0.6, 1.3, 0.7, ROCK); p.rock(1.4, 0.8, 0.55, ROCK); p.logs(0.75, 0.9, 1, 0.8); p.bush(1.55, 1.5, 0.45);
        return;
      }
      p.round(1, 1, 0.84, 0, 0.3, v >= 4 ? STONE : SLATE, { tex: 'stone', top: v >= 4 ? SLATE : STONE });
      if (v >= 2) p.round(1, 1, 0.72, 0.29, 0.35, BRASS);
      p.round(1, 1, 0.54, 0.3, 0.46, v >= 4 ? STEEL : WOOD);
      p.on(0.95, 0.95, 0.46, () => {
        p.cel('M10 -2 L17 -16 L21 -14 L17 0 Z', BARK, { w: 1 });
        p.at(1, -13, -0.36, () => { // the barrel looks to the front left
          p.cel('M-26 -7 C-18 -9 -4 -11 8 -11 C17 -11 20 -5 20 0 C20 6 16 11 8 11 C-4 11 -18 9 -26 7 Z', v >= 5 ? ['#24123a', '#46246a', '#683a96', '#9462c4', '#d0aaf0'] : ['#1c1a34', '#34365a', '#4c5078', '#7078a0', '#aeb6d8'], { sh: 'M-28 2 C-8 5 8 5 22 0 V13 H-28 Z', hi: 'M-22 -5 C-8 -8 0 -8 8 -8 L6 -5 C-4 -5 -14 -4 -22 -3 Z' });
          for (const [x, h] of [[-27, 8.5], [-9, 10.6], [6, 12]]) p.cel(`M${x} ${-h} h5 V${h} h-5 Z`, BRASS, { w: 0.9, sh: `M${x - 1} 2 h7 V${h + 1} h-7 Z` });
          p.fill('M-29 0 a2.600 6.400 0 1 0 5.200 0 a2.600 6.400 0 1 0 -5.200 0 Z', '#141226'); if (!p.later) p.fill('M-28 1 a1.600 4 0 1 0 3.200 0 a1.600 4 0 1 0 -3.200 0 Z', '#ff8a3a');
        });
        p.cel('M-3 -11 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 Z', WOOD, { sh: 'M6 -21 C10 -12 8 -5 4 -2 H15 V-21 Z', inside: () => p.line('M5 -19 V-3 M-3 -11 H13', p.tone(BARK)[1], 1.6) }); p.cel('M3 -11 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z', BRASS, { w: 0.7 });
      });
      for (const [x, y, z] of [[0.42, 1.7, 0.12], [0.68, 1.84, 0.12], [0.58, 1.78, 0.32], [0.9, 1.92, 0.12], [0.8, 1.88, 0.32]].slice(0, 2 + v)) p.ball(x, y, z, 2.9, v >= 5 ? RED : SLATE); // more to fire with every level
      if (v >= 3) { p.post([1.76, 1.5, 0], [1.76, 1.5, 0.5], v >= 5 ? BRASS : WOOD, 2); p.lantern(1.76, 1.5, 0.62, 0.14); }
    },
  },
  wall: {
    tall: (v) => 1.05 + v * 0.05,
    // joins: on which sides more wall stands: at the back left, back right, front right and front left.
    draw(p, v, joins = []) {
      const [bl, br, fr, fl] = joins;
      const body = v >= 4 ? SLATE : STONE, cap = v >= 5 ? PURPLE : v >= 4 ? STONE : SLATE, up = 0.57 + v * 0.05;
      const run = (x0, y0, x1, y1) => {
        p.box(x0, y0, x1, y1, 0, up, body, { tex: 'stone' });
        if (v >= 2) p.box(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, up - 0.13, up - 0.05, v >= 5 ? BRASS : v >= 3 ? STEEL : WOOD); // a band that holds it together
      };
      const tooth = (x, y) => p.box(x - 0.13, y - 0.13, x + 0.13, y + 0.13, up, up + 0.18, v >= 4 ? cap : STONE);
      if (bl && fr && !br && !fl) { run(0, 0.25, 1, 0.75); for (const x of [0.2, 0.7]) { tooth(x, 0.4); tooth(x, 0.62); } return; } // straight on
      if (br && fl && !bl && !fr) { run(0.25, 0, 0.75, 1); for (const y of [0.2, 0.7]) { tooth(0.4, y); tooth(0.62, y); } return; }
      if (bl) run(0, 0.25, 0.2, 0.75);
      if (br) run(0.25, 0, 0.75, 0.2);
      const top = up + 0.2;
      p.box(0.14, 0.14, 0.86, 0.86, 0, top, body, { tex: 'stone' }); // a corner or an end: a small tower
      p.box(0.08, 0.08, 0.92, 0.92, top, top + 0.1, v >= 2 ? (v >= 5 ? BRASS : v >= 3 ? STEEL : WOOD) : SLATE, { top: STONE });
      for (const [x, y] of [[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]]) p.box(x - 0.13, y - 0.13, x + 0.13, y + 0.13, top + 0.1, top + 0.26, v >= 4 ? cap : STONE);
      if (v >= 3) p.lantern(0.5, 0.5, top + 0.24, 0.12);
      if (fr) run(0.86, 0.25, 1, 0.75);
      if (fl) run(0.25, 0.86, 0.75, 1);
    },
  },
};
const artOf = (b) => ART[b.wall ? 'wall' : b.kind ?? b.id];
const seedOf = new Map([...BUILDINGS, WALL].map((b, i) => [b.id, i + 3]));

export const tallOf = (b, level = 1) => artOf(b).tall(level ?? 1);

// A soft shadow on the land, away from the light.
function shadow(p, size) {
  for (const [by, dark] of [[0.34, 0.12], [0.16, 0.16]]) p.fill(p.path([[0.05, size], [0.05, 0.05], [size, 0.05], [size + by, 0.1 + by], [size + by, size + by], [0.1 + by, size + by]].map(([x, y]) => p.P(x, y))), `rgba(24, 30, 66, ${dark})`);
}

// Poles and planks around a building that is being worked on. They grow with the work.
function scaffold(p, size, tall, work) {
  const high = Math.max(0.6, tall * (0.6 + 0.35 * work));
  const [a, b] = [0.02, size - 0.02], decks = size > 2 ? 3 : 2;
  for (let i = 1; i <= decks; i++) { const z = (high * i) / (decks + 0.25); p.post([a, b, z], [b, b, z], STRAW, 2.6); p.post([b, b, z], [b, a, z], WOOD, 2.6); }
  for (const [x, y] of [[a, b], [(a + b) / 2, b], [b, b], [b, (a + b) / 2], [b, a]]) p.post([x, y, 0], [x, y, high], WOOD, 2);
  p.post([a, b, 0], [(a + b) / 2, b, high * 0.44], STRAW, 1.6);
  p.lantern(b, b, high + 0.08, 0.17);
}

// view: { half, at(x, y, z) } from kingdom-paint.js. state: level (1 to 5), later: does nothing yet.
//   work: null, or how far an upgrade is, from 0 to 1.
//   joins: only for walls, see there.
export function drawBuilding(ctx, view, b, place, { level = 1, later = false, work = null, joins } = {}) {
  ctx.save();
  ctx.translate(...view.at(place.x, place.y, 0));
  ctx.scale(view.half / U, view.half / U);
  const p = tools(ctx, { later, seed: seedOf.get(b.id) });
  shadow(p, b.size);
  artOf(b).draw(p, level ?? 1, joins);
  if (work !== null) scaffold(p, b.size, tallOf(b, level), work);
  ctx.restore();
}
