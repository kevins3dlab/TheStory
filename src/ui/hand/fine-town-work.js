// The Lumber Camp, the Stone Quarry and the Storehouse, painted by hand. v is the level. tall: how high a building of this level reaches.
import { dot, groove } from './fine.js';
import { n } from './fine-town-stuff.js';
import { BARK, BLUE, BRASS, GREEN, IRON, MOSS, PLASTER, PURPLE, RED, ROCK, SLATE, STEEL, STONE, STRAW, U, WOOD } from './town-kit.js';

const ground = (p, ramp, size = 2) => p.cel(p.path([p.P(0.06, 0.06), p.P(size - 0.06, 0.06), p.P(size - 0.06, size - 0.06), p.P(0.06, size - 0.06)], [0.02, 0.02, 0.02]), ramp, { w: 0.6 });
const EARTH = ['#6a5a5c', '#8c7c78', '#ab9a8c', '#c4b49e', '#dfd0b4'];
const GEM = ['#10365c', '#1c7ca8', '#3cbcd8', '#8cf0f0', '#ffffff'];

function axe(p, x, y, z, s = 1) {
  p.on(x, y, z, () => {
    p.line('M0 0 L9 -13', p.tone(BARK)[0], 2.8); p.line('M0 0 L9 -13', p.tone(WOOD)[4], 1.5); p.line('M6.500 -9.500 L9 -13', p.tone(RED)[3], 1.6);
    p.cel('M-1 -4 L5 -1 C4 3 1 5 -4 4 C-2 2 -1 0 -1 -4 Z', STEEL, { w: 0.9, sh: 'M-4 4 C1 3 3 1 5 -1 V6 H-4 Z', inside: () => p.line('M-3 3.400 C0 3 3 1.500 4 -.5', p.tone(STEEL)[4], 0.8) });
  }, s);
}
const saw = (p, s, metal) => { // a round blade
  let d = '';
  for (let i = 0; i < 24; i++) { const a = (i / 12) * Math.PI, r = i % 2 ? 7.4 : 9.4; d += `${i ? 'L' : 'M'}${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)} `; }
  p.at(0, 0, 0, () => p.cel(`${d}Z`, metal, { w: 1, sh: 'M2 -10 C5 -3 3 4 -4 10 H11 V-10 Z', hi: 'M-5 -3 L-2 -6 L0 -5 L-4 -1 Z', inside() { p.line(dot(0, 0, 4.4), p.tone(metal)[1], 0.6); p.fill(dot(0, 0, 2), p.tone(IRON)[1]); p.fill(dot(-0.4, -0.4, 0.9), p.tone(BRASS)[3]); } }), s);
};

export const WORKS = {
  lumber: {
    tall: (v) => 1.3 + v * 0.1,
    draw(p, v) {
      const wall = 0.52 + v * 0.05, roof = { wood: v < 4, worn: v === 1 ? 0.45 : v === 2 ? 0.15 : 0, trim: v >= 5 ? BRASS : GREEN };
      p.flat(0, () => p.fill('M6 24 C14 20 30 26 38 22 C41 30 38 38 30 39 C20 41 8 39 4 35 Z', 'rgba(222,178,108,.75)')); // sawdust
      if (v >= 4) { p.box(0.08, 0.06, 0.66, 0.62, 0, wall * 1.7, WOOD, { tex: 'plank', shade: 0.2 }); p.hip(0, -0.02, 0.76, 0.72, wall * 1.7, 0.42, GREEN, 0, roof); if (v >= 5) p.ball(0.38, 0.35, wall * 1.7 + 0.47, 1.7, BRASS); }
      if (v >= 3) p.chimney(1.02, 0.36, 0.22, wall, wall + 0.72);
      p.box(0.22, 0.29, 1.53, 1.08, 0, v >= 3 ? 0.24 : 0.09, v >= 3 ? STONE : SLATE, { tex: 'stone' });
      p.box(0.25, 0.32, 1.5, 1.05, v >= 3 ? 0.24 : 0.09, wall, WOOD, { tex: 'logs', shade: 0.16 });
      for (let z = v >= 3 ? 0.34 : 0.2, i = 0; z < wall - 0.05; z += 0.21, i++) p.on(1.5, 1.05, z, () => { p.cel(dot(-1.1, -0.4, 1.8), STRAW, { w: 0.7 }); p.line(dot(-1.1, -0.4, 0.9), p.tone(STRAW)[1], 0.4); }); // the ends of the logs
      p.door('left', 1.06, 0.66, 1.04, wall * 0.97);
      p.window('right', 1.51, 0.52, 0.82, wall * 0.42, wall * 0.9, { shutters: v >= 3 ? GREEN : null, flowers: v >= 5 ? RED : null });
      p.gable(0.25, 0.32, 1.5, 1.05, wall, 0.56, GREEN, WOOD, { tex: 'plank', ...roof });
      if (v >= 5) { p.ball(1.66, 0.68, wall + 0.6, 2.2, BRASS); p.ball(0.12, 0.68, wall + 0.6, 2.2, BRASS); }
      if (v >= 2) p.right(1.66, () => p.at(-0.69 * U, -(wall + 0.32) * U, 0, () => saw(p, 0.42 + (v >= 4 ? 0.08 : 0), v >= 5 ? BRASS : STEEL))); // the sign of the house
      if (v >= 2) p.lantern(1.66, 1.14, wall * 0.75, 0.14);
      if (v >= 5) p.lanterns(3, [0.25, 1.22, wall * 1.05], [1.45, 1.22, wall * 1.05]);
      p.logs(0.1, 1.32, Math.min(3, 1 + Math.ceil(v / 2)), 0.85 + v * 0.03);
      if (v >= 3) { p.rope([0.42, 1.24, 0.12], [0.42, 1.94, 0.1], -14, 0.9); p.rope([0.72, 1.24, 0.12], [0.72, 1.94, 0.1], -14, 0.9); }
      p.round(1.56, 1.6, 0.2, 0, 0.24, BARK, { top: STRAW }); // a block with an axe in it
      p.on(1.56, 1.6, 0.24, () => p.line(`${dot(0, 0, 3.6, 1.8)} ${dot(0, 0, 1.6, 0.8)}`, p.tone(STRAW)[1], 0.45));
      axe(p, 1.56, 1.6, 0.34, 0.8);
      p.on(1.3, 1.82, 0, () => p.fill('M-3 0 l4 -2 l1 1 l-4 2 Z M3 2 l3 -2 l1.500 1 l-3 1.600 Z', p.tone(STRAW)[3]));
      if (v === 1) p.tuft(0.3, 1.2, 0.7); if (v >= 2) p.hen(1.84, 1.2, 0.42); if (v >= 4) p.crate(1.66, 0.24, 0.26);
    },
  },
  quarry: {
    tall: (v) => 1.15 + v * 0.12,
    draw(p, v) {
      ground(p, EARTH);
      p.flat(0, () => { p.fill('M10 22 C18 18 34 20 37 28 C36 37 20 38 9 34 Z', p.tone(EARTH)[2]); p.line('M12 26 h5 M22 33 h6 M30 25 l3 2 M8 36 l4 1 M34 34 h3', p.tone(EARTH)[1], 0.7); });
      const cliff = (x, y, s, h, gems) => p.on(x, y, 0, () => { // rock with flat broken sides, cut in steps
        p.cel(`M-23 6 L-21 -8 L-13 ${-h * 0.75} L-4 ${-h} L9 ${-h * 0.92} L18 ${-h * 0.5} L24 -4 L23 6 L2 14 Z`, ROCK, {
          w: 1, sh: `M3 ${-h - 2} L6 ${-h * 0.5} L0 14 H28 V${-h} Z`, deep: `M15 ${-h} L14 -4 L17 14 H28 V${-h} Z`, hi: `M-13 ${-h * 0.75} L-4 ${-h} L9 ${-h * 0.92} L4 ${-h * 0.74} L-7 ${-h * 0.7} Z`,
          inside() {
            const r = p.tone(ROCK);
            p.fill(`M-20 -6 L-12 ${-h * 0.6} L-7 ${-h * 0.62} L-9 -3 Z M-3 ${-h * 0.56} L4 ${-h * 0.6} L3 -2 L-5 1 Z`, r[4]); p.fill(`M-9 -3 L-7 ${-h * 0.62} L-3 ${-h * 0.56} L-5 1 Z M8 ${-h * 0.5} L14 ${-h * 0.4} L12 2 L6 4 Z`, r[2]);
            for (const g of [[-21, -8, -14, -5, -5, -4, 0.9], [-4, 3, -2, -4, -3, -h * 0.55, 0.9], [6, 4, 8, -5, 7, -h * 0.52, 0.8], [10, -h * 0.6, 15, -h * 0.4, 20, -h * 0.3, 0.8], [-15, -h * 0.5, -10, -h * 0.4, -8, -h * 0.55, 0.7]]) groove(p, g, r[1], r[4]);
            p.line(`M-17 -4 v4 M-14 -3 v4 M-11 -2 v4 M0 2 v4 M3 0 v4`, r[1], 0.7); // marks of the drill
            p.fill(`M-16 ${-h * 0.62} L-4 ${-h - 2} L12 ${-h - 1} L8 ${-h * 0.86} L2 ${-h * 0.8} L-3 ${-h * 0.86} L-8 ${-h * 0.72} Z`, p.tone(MOSS)[2]);
            p.mossy(-13, 10, -h * 0.76, 6, 0.7);
            if (gems) for (const [a, b, k] of [[-12, -h * 0.34, 1], [0, -h * 0.3, 0.8], [11, -h * 0.2, 0.9], [-5, -h * 0.5, 0.7]].slice(0, gems)) p.at(a, b, 0.2, () => { p.cel('M-4 2 L-4.500 -2 L-3 -4 L-1.500 -1.500 L-1.500 -5 L.5 -7.500 L2 -5 L2 -2 L3.500 -3.500 L4.500 -1.500 L3.500 2 Z', v >= 5 ? BRASS : GEM, { w: 0.8, sh: 'M.5 -8 L.8 3 H6 V-8 Z M-3 -4 L-2.600 3 H-1.500 V-4 Z', hi: 'M-1 -5 L.3 -7 L.2 -1 L-1 0 Z' }); }, k);
          },
        });
      }, s);
      cliff(1.12, 0.34, 0.72, 20 + v * 2, 0); cliff(0.6, 0.62, 0.95, 21 + v * 2, v >= 5 ? 4 : v >= 4 ? 3 : v >= 3 ? 1 : 0);
      if (v >= 2) p.flat(0.01, () => { // rails, and a cart on them
        for (let x = 21; x < 39; x += 2.6) p.line(`M${n(x)} 11.500 v6`, p.tone(BARK)[2], 1.3);
        p.line('M20 12.800 H39 M20 16.200 H39', p.tone(IRON)[0], 1.3); p.line('M20 12.600 H39 M20 16 H39', p.tone(IRON)[4], 0.5);
      });
      if (v >= 2) p.on(1.62, 0.72, 0, () => {
        p.cel('M-7 -10 L0 -13.500 L8 -9.500 L7 -3 L1 0 L-5.500 -3.500 Z', v >= 4 ? IRON : WOOD, { w: 1, sh: 'M1 -6 L9 -10 V0 H1 Z', inside: () => p.line('M-7 -8 L1 -4 L8 -8 M1 -6 V0', p.tone(BARK)[1], 0.7) });
        p.cel('M-6 -10 L-3 -14 L1 -13 L3 -15 L7 -10 L1 -6.500 Z', v >= 5 ? BRASS : ROCK, { w: 0.8, sh: 'M1 -15 L3 -6 H8 V-15 Z' });
        for (const [a, b] of [[-3, -0.8], [4.6, -0.2]]) p.cel(dot(a, b, 1.9), IRON, { w: 0.7, hi: dot(a, b, 0.6) });
      });
      const blocks = [[1.35, 1.35, 0], [0.95, 1.45, 0], [1.35, 0.98, 0], [1.33, 1.35, 0.3], [0.94, 1.44, 0.3], [1.34, 0.98, 0.3]].slice(0, v + 1); // more with every level
      for (const [x, y, z] of blocks.sort((a, b) => a[2] - b[2] || a[0] + a[1] - b[0] - b[1])) {
        p.box(x, y, x + 0.34, y + 0.34, z + 0.02, z + 0.31, STONE);
        p.left(y + 0.34, () => { const [a, b] = [x * U, -(z + 0.31) * U]; p.line(`M${n(a + 1.2)} ${n(b + 1.6)} l1 1 M${n(a + 3)} ${n(b + 3.4)} l1.200 .8 M${n(a + 4.6)} ${n(b + 1.8)} v1.200`, p.tone(STONE)[2], 0.6); });
      }
      const high = 0.95 + v * 0.12, arm = v >= 3 ? STEEL : BARK; // the crane
      p.post([0.32, 1.66, 0], [0.45, 1.5, high], WOOD, 2.6); p.post([0.66, 1.4, 0], [0.45, 1.5, high], WOOD, 2.4); p.post([0.37, 1.6, high * 0.42], [0.58, 1.44, high * 0.42], BARK, 1.4);
      p.post([0.18, 1.74, high * 0.86], [1.15, 1.05, high * 1.08], arm, 2.6);
      p.rope([0.2, 1.72, high * 0.86], [0.5, 1.72, 0.08], 0, 0.7);
      p.line(`M${p.P(1.1, 1.08, high * 1.06).join(' ')} L${p.P(1.1, 1.08, 0.86).join(' ')}`, p.tone(STRAW)[0], 1.6); p.line(`M${p.P(1.1, 1.08, high * 1.06).join(' ')} L${p.P(1.1, 1.08, 0.86).join(' ')}`, p.tone(STRAW)[3], 0.8);
      for (const [x, y, z] of [[1.1, 1.08, high * 1.06], [0.45, 1.5, high]]) p.on(x, y, z, () => { p.cel(dot(0, 0, 2.6), v >= 5 ? BRASS : IRON, { w: 0.8 }); p.fill(dot(0, 0, 0.9), p.tone(IRON)[0]); });
      const [hx, hy] = p.P(1.1, 1.08, 0.88);
      p.box(0.98, 0.96, 1.22, 1.2, 0.52, 0.74, STONE); p.line(`M${hx} ${hy} L${p.P(0.98, 1.2, 0.74).join(' ')} M${hx} ${hy} L${p.P(1.22, 0.96, 0.74).join(' ')} M${hx} ${hy} L${p.P(1.22, 1.2, 0.74).join(' ')} V${n(p.P(1.22, 1.2, 0.52)[1])}`, p.tone(STRAW)[1], 0.9);
      p.lantern(0.2, 1.76, high * 0.7, 0.13);
      const post = (x, y) => { p.post([x, y, 0], [x, y, 0.42]); p.lantern(x, y, 0.54, 0.13); };
      if (v >= 3) post(1.84, 1.05);
      if (v >= 5) { post(1.84, 1.84); p.flag(0.45, 1.5, high, 0.3, PURPLE, 0.7); }
      p.rock(0.75, 1.82, 0.45, ROCK); p.rock(1.02, 1.88, 0.25, ROCK); if (v >= 2) p.barrel(0.14, 1.36, 0.5);
      p.on(1.78, 1.56, 0, () => { p.line('M-4 1 L4 -8', p.tone(BARK)[0], 2.4); p.line('M-4 1 L4 -8', p.tone(WOOD)[4], 1.2); p.cel('M-1 -10 C3 -11 7 -8 8 -4 C5 -7 2 -8 -1 -10 Z', STEEL, { w: 0.8 }); }); // a pick
      if (v >= 3) p.bird(1.1, 1.06, high * 1.1, 0.4);
    },
  },
  store: {
    tall: (v) => 1.6 + v * 0.14,
    draw(p, v) {
      const wall = 0.75 + v * 0.09, body = v >= 4 ? STONE : v >= 2 ? PLASTER : WOOD, tex = v >= 4 ? 'stone' : v >= 2 ? 'beam' : 'plank', trim = v >= 5 ? BRASS : BLUE;
      p.box(0.12, 0.12, 1.88, 1.58, 0, 0.1, SLATE, { tex: 'stone', top: STONE }); p.slabs(0.12, 0.12, 1.88, 1.58, 0.1, STONE, 0.24);
      p.box(0.19, 0.19, 1.78, 1.48, 0.1, v >= 2 ? 0.26 : 0.14, SLATE, { tex: 'stone' });
      p.box(0.22, 0.22, 1.75, 1.45, v >= 2 ? 0.26 : 0.14, wall, body, { tex, shade: 0.2 });
      p.left(1.48, () => p.fill(`M${0.56 * U} -2 H${1.4 * U} V-5.600 H${0.56 * U} Z`, p.tone(SLATE)[2]));
      p.door('left', 1.48, 0.6, 1.36, wall * 0.9, 0.1, { wide: true }); // a wide gate
      const look = { arch: v >= 2, stone: v >= 4, shutters: v >= 3 ? BLUE : null, flowers: v >= 4 ? RED : null };
      for (const y of [0.42, 0.98]) p.window('right', 1.76, y, y + 0.27, wall * 0.5, wall * 0.86, look);
      p.gable(0.22, 0.22, 1.75, 1.45, wall, 0.7, BLUE, body, { over: 0.16, tex, wood: v < 3, worn: v === 1 ? 0.35 : 0, trim });
      p.window('right', 1.75, 0.7, 0.97, wall + 0.14, wall + 0.42, { stone: v >= 4 });
      p.post([1.76, 0.835, wall + 0.52], [2.08, 0.835, wall + 0.52], BARK, 1.6); // a beam with a hook to pull things up
      p.line(`M${p.P(2.04, 0.835, wall + 0.5).join(' ')} V${n(p.P(2.04, 0.835, wall + 0.2)[1])}`, p.tone(STRAW)[1], 0.9);
      if (v >= 2) p.sack(2.04, 0.835, 0.5, wall + 0.02); else p.on(2.04, 0.835, wall + 0.2, () => p.line('M0 0 V2 a1.500 1.500 0 1 1 -2.500 .6', p.tone(IRON)[0], 1));
      if (v >= 3) p.dormer('left', 0.98, 1.24, wall + 0.17, 0.95, BLUE);
      if (v >= 2) p.lantern(0.42, 1.62, wall * 0.85, 0.14);
      if (v >= 3) p.lantern(1.58, 1.62, wall * 0.85, 0.14);
      if (v >= 5) { p.ball(1.91, 0.83, wall + 0.74, 2.6, BRASS); p.ball(0.06, 0.83, wall + 0.74, 2.6, BRASS); p.banner('left', 1.5, 0.4, wall * 0.8, wall * 0.36, 0.24, PURPLE); }
      p.crate(0.14, 1.6, 0.32); if (v >= 2) p.sack(0.62, 1.78, 0.62); if (v >= 3) p.crate(0.18, 1.62, 0.22, 0.28); // what did not fit inside
      if (v >= 4) p.barrel(1.38, 1.8, 0.55);
      if (v >= 5) p.crate(1.0, 1.7, 0.22);
      p.barrel(1.74, 1.74, 0.6); if (v >= 2) p.cat(0.8, 0.835, wall + 0.74, 0.45);
      if (v === 1) { p.tuft(1.1, 1.72, 0.6); p.on(1.36, 1.82, 0, () => { p.cel('M-6 0 L-5 -6 H5 L6 0 C3 2 -3 2 -6 0 Z', STRAW, { w: 0.9, sh: 'M1 -7 H7 V3 H1 Z' }); p.line('M-4 -5 l-1 4 M-1 -5 v5 M2 -5 l1 5', p.tone(STRAW)[1], 0.5); }, 0.8); }
    },
  },
};
