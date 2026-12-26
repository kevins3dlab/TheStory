// The skills of the monk, drawn by hand: punches, kicks and what they do to the air and the ground. How the body moves is in monk.js, MOVES.
// The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, flame, held, hoop, jag, out, pick, poly, shard, slit, spike, stroke, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter } from './skills.js';
import { pen } from './pen.js';
import { fist } from './monk.js';

const TAU = Math.PI * 2;
const { SUN } = RAMPS;
// line, deep, base, light, white
const JADE = ['#06403c', '#12807a', '#2cc4a8', '#a0ffdc', '#ffffff'];
const SILK = ['#2e4a5e', '#7aa4b4', '#c4e4e6', '#f2fffa', '#ffffff'];
const PEAK = ['#2a2c40', '#565c78', '#8c94ac', '#ccd4de', '#ffffff'];
const SAND = ['#5a3a20', '#a87a44', '#d8b078', '#f6e2b4', '#ffffff'];
export const MONK_RAMPS = { JADE, SILK, PEAK, SAND };

// A fist of light with its middle at (x, y). The knuckles look along turn. Wider than high, so it always reads as a punch.
export function lightFist(ctx, x, y, s, turn, cols = JADE) {
  if (s <= 0.02) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); if (Math.cos(turn) < -0.01) ctx.scale(1, -1); ctx.scale(s, s);
  const shape = (g, color) => poly(ctx, [[-20 - g, -8 - g], [-12, -10 - g], [-7, -15 - g], [9, -16 - g], [16 + g, -12 - g], [18 + g, 0], [16 + g, 12 + g], [8, 15 + g], [-7, 13 + g], [-12, 9 + g], [-20 - g, 8 + g]], color);
  shape(2.6, cols[0]); shape(0, cols[2]);
  poly(ctx, [[-19, -7], [-12, -9], [-6, -14], [9, -15], [15, -11], [13, -7], [-6, -6], [-12, -3], [-19, -2]], cols[3]);
  for (const y1 of [-7, 0, 7]) stroke(ctx, [[17, y1], [6, y1 + 0.6]], cols[1], 2); // the folded fingers
  for (const x1 of [-12, -16.5]) stroke(ctx, [[x1, x1 + 3], [x1, -x1 - 5]].map(([a, b]) => [a, Math.max(-9, Math.min(8, b))]), SUN[2], 2.2); // golden bands
  poly(ctx, [[-6, 3], [4, 0.5], [9, 4], [7, 9], [-4, 10]], cols[1]); poly(ctx, [[-6, 1.5], [4, -1], [8, 2.6], [6, 7], [-4, 8]], cols[3]); // the thumb
  for (const y1 of [-11, -3.6, 3.6, 10.6]) blob(ctx, 14.500, y1, 2.2, 2.6, cols[4]);
  ctx.restore();
}
// Lines of speed behind something fast that goes along turn.
const speed = (ctx, x, y, turn, long, wide, fade, cols = JADE, count = 3) => { for (let i = 0; i < count; i++) { const k = i - (count - 1) / 2, back = long * (0.62 + pick(i + 4) * 0.4); slit(ctx, x - Math.cos(turn) * back * 0.6 - Math.sin(turn) * k * wide, y - Math.sin(turn) * back * 0.6 + Math.cos(turn) * k * wide, turn, back / 2 * fade, 4.6 * fade, cols); } };
// Where a blow lands: a hard star with gold in it, and a ring of air.
const smack = (ctx, x, y, r, t, turn = 0.2) => { if (t < 0.55) burst(ctx, x, y, r * (0.7 + out(held(t, 8)) * 0.6), 9, [JADE[0], JADE[2], SUN[3], '#ffffff'], turn, 0.38, 1); const q = out(clamp(held(t, 10) * 2)); hoop(ctx, x, y, r * 1.5 * q, r * 1.4 * q, 5 * (1 - t) + 0.4, JADE); };
const cracks = (ctx, t, wide, y = 6) => { const p = out(clamp(held(t, 10) * 2.6)); for (let i = 0; i < 4; i++) { const way = jag(0, y, [-1, -0.5, 0.52, 1][i] * wide * p, y + 5 - (i % 2) * 6, 5, i + 21); stroke(ctx, way, '#0c1420', 6 * (1 - t * 0.5)); stroke(ctx, way, JADE[3], 2.4 * (1 - t)); } };
const dust = (ctx, t, wide, count = 6) => cloud(ctx, Array.from({ length: count }, (_, i) => [((i + 0.5) / count - 0.5) * 2 * wide * out(t), 3 - (i % 2) * 8 * out(t), (10 - (i % 3) * 2) * (1 - t) + 0.5]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);

// The rings of Off Balance under a monster. count: 1 to 5. wide: how wide the monster stands.
export function paintRings(ctx, count, time, wide = 26) {
  const near = count >= 4;
  for (let i = 0; i < count; i++) {
    const tilt = Math.sin(time * (near ? 9 : 3) + i * 1.3) * (near ? 2.6 : 1.2);
    ctx.save(); ctx.translate(0, 5); ctx.rotate(tilt * 0.03); hoop(ctx, tilt, 0, wide + i * 4.6, 6 + i * 1.5, 1.9, near ? SUN : JADE); ctx.restore();
  }
}
// Counter Stance: hard air around the guard and gold marks that wait. part: how much is left. Nothing goes over the face.
export function paintCounter(ctx, time, part) {
  const k = Math.min(1, part * 6), beat = Math.floor(time * 10);
  glow(ctx, 4, -24, 64, 0.5 * k, '110,240,210');
  hoop(ctx, 0, 5, 40 * k, 9 * k, 3, JADE); hoop(ctx, 0, 5, 30 * k, 6.4 * k, 1.6, SUN);
  for (let i = 0; i < 4; i++) { const a = time * 2.4 + (i / 4) * TAU; poly(ctx, [[-4.5, 0], [0, -4], [4.5, 0], [0, 4]].map(([x, y]) => [x * k + Math.cos(a) * 42, y * k + 5 + Math.sin(a) * 9.6]), SUN[3]); }
  for (let i = 0; i < 3; i++) spike(ctx, -26 + i * 26, 5, (7 + pick(beat + i) * 7) * k, 3.4, 0, JADE);
}
// A blow that Counter Stance knocks aside.
export function paintAside(ctx, t) {
  const p = out(clamp(held(t, 9) * 2.2)); ctx.save(); ctx.translate(14, -26); swoosh(ctx, 40, 0.9, 0.9 - p * 1.9, 12 * (1 - t), SUN); ctx.restore();
  smack(ctx, 44, -28, 15, t);
}

export const MONK_SHAPES = {
  risingFist: { // an uppercut with a jump
    castUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.2)); hoop(ctx, 4, 5, 44 * p, 10 * p, 6 * (1 - t) + 0.5, SAND); dust(ctx, t, 34, 5); },
    cast({ ctx, t }) { const p = out(clamp(held(t, 10) * 2.6)); ctx.translate(6, -40); swoosh(ctx, 50, 1.25, 1.25 - p * 2.3, 24 * (1 - t), JADE); },
    hit({ ctx, t }) {
      const p = out(clamp(held(t, 12) * 2.4)), fade = 1 - clamp(t * 2.4 - 1.4);
      speed(ctx, 0, -20 - p * 70, -Math.PI / 2, 84, 17, fade); lightFist(ctx, 0, -16 - p * 74, 1.2 * fade, -Math.PI / 2);
      smack(ctx, 0, -26, 24, t); dust(ctx, t, 40, 5);
    },
  },
  lowSweep: { // a low kick all around
    cast({ ctx, t }) {
      const p = out(clamp(held(t, 11) * 2.2)), fade = 1 - t;
      ctx.translate(4, -6); swoosh(ctx, 104, -2.7, -2.7 + p * 5.6, 38 * fade, JADE, 0.24); swoosh(ctx, 76, -2.4, -2.4 + p * 5.2, 20 * fade, SAND, 0.24);
      for (let i = 0; i < 5; i++) { const a = -2.4 + p * 5.4 - i * 0.34; blob(ctx, Math.cos(a) * 102, 4 + Math.sin(a) * 25, (8 - i) * fade, (6.5 - i * 0.8) * fade, SAND[3]); }
    },
    hit({ ctx, t, radius }) {
      smack(ctx, 0, -4, 19, t); dust(ctx, t, (radius || 60) * 0.7, 7);
      scatter(7, t, 62, 44, (x, y, a, i, s) => shard(ctx, x, y - 4, a, 7 * s, 3.4 * s, i % 2 ? PEAK : SAND));
    },
  },
  flyingKick: { // through all of them, foot first
    castUnder({ ctx, t }) { dust(ctx, t, 40, 6); },
    cast({ ctx, t, far }) {
      const long = Math.max(110, far) + 34, p = out(clamp(held(t, 14) * 2.4)), fade = 1 - clamp(t * 1.9 - 0.8);
      if (fade <= 0.02) return;
      for (const [y, k, w, cols] of [[-40, 0.86, 8, SILK], [-28, 1, 14, JADE], [-15, 0.8, 8, SUN]]) slit(ctx, long * p * k * 0.5, y, 0, long * p * k * 0.5 + 8, w * fade, cols);
      for (let i = 0; i < 3; i++) hoop(ctx, long * p * (0.4 + i * 0.26), -28, 5 * fade + 2, (13 + i * 6) * fade, 3 * fade, JADE); // the air breaks
      burst(ctx, long * p, -28, 24 * fade, 8, [JADE[1], SUN[2], SUN[3], '#ffffff'], 0.2, 0.36, 1);
    },
    hit({ ctx, t }) { smack(ctx, 0, -28, 24, t, 0.5); speed(ctx, 34 * out(t), -28, 0, 60, 15, 1 - t, SUN); scatter(5, t, 48, 46, (x, y, a, i, s) => shard(ctx, x, y - 24, a, 7 * s, 2.6 * s, JADE)); },
  },
  echoFist: { // one punch, and its echo runs on through everybody behind
    cast({ ctx, t, far }) {
      const long = Math.max(150, far) + 60;
      for (let i = 2; i >= 0; i--) {
        const q = clamp(t * 1.5 - i * 0.12), fade = 1 - clamp(q * 2.2 - 1.2), x = 30 + out(q) * long * (1 - i * 0.2);
        if (q <= 0 || fade <= 0.02) continue;
        if (!i) speed(ctx, x, -28, 0, 110, 16, fade, SUN);
        lightFist(ctx, x, -28, (1.65 - i * 0.36) * fade, 0, i ? SILK : JADE);
      }
      for (let k = 0; k < 2; k++) { const q = out(clamp(held(t, 10) * 1.8 - k * 0.2)); if (q) hoop(ctx, 34 + q * 20, -28, 6 + q * 9, 12 + q * 28, 6 * (1 - q) + 0.5, JADE); }
    },
    hit({ ctx, t }) { smack(ctx, 0, -28, 26, t); for (let k = 0; k < 2; k++) { const q = out(clamp(held(t, 10) * 1.8 - k * 0.22)); if (q) hoop(ctx, 14 + q * 34, -28, 7 + q * 10, 14 + q * 30, 6 * (1 - q) + 0.5, SILK); } },
  },
  deepBreath: { // fists together, and strength rises out of the ground
    castUnder({ ctx, t }) {
      const p = out(clamp(held(t, 10) * 1.8)), k = Math.sin(clamp(t * 1.1) * Math.PI);
      glow(ctx, 0, -24, 84, 0.75 * k, '110,250,200'); hoop(ctx, 0, 5, 50 * p, 11 * p, 5 * (1 - t) + 0.5, JADE);
      for (let i = 0; i < 6; i++) flame(ctx, (i - 2.5) * 14, 5, (34 + pick(i + Math.floor(t * 9)) * 30) * k, 8, JADE, (i - 2.5) * 2);
    },
    hit({ ctx, t }) { // the same strength around a friend, only at the sides
      hoop(ctx, 0, 5, 38 * out(t), 9 * out(t), 5 * (1 - t) + 0.5, JADE);
      for (let i = 0; i < 6; i++) { const q = clamp(t * 1.3 - pick(i) * 0.3), side = i % 2 ? 1 : -1; if (q > 0 && q < 1) slit(ctx, side * (27 + pick(i + 3) * 13), 2 - q * 66, Math.PI / 2, 13 * (1 - q), 4 * (1 - q), i % 3 ? JADE : SUN); }
    },
  },
  counterStance: {
    castUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.2)); cracks(ctx, t, 44, 5); hoop(ctx, 0, 5, 66 * p, 14 * p, 8 * (1 - t) + 0.5, JADE); dust(ctx, t, 46, 6); },
    cast({ ctx, t }) { for (const s of [-1, 1]) slit(ctx, 22 + s * 9, -24, s * 0.8, 24 * out(clamp(t * 5)) * (1 - t), 5 * (1 - t), SUN); },
    hit({ ctx, t }) { // the answer: three fists in a row
      for (let i = 0; i < 3; i++) { const q = clamp(t * 2.2 - i * 0.3), fade = 1 - clamp(q * 2.4 - 1.4); if (q > 0 && fade > 0.02) lightFist(ctx, -34 + out(q) * 32, [-40, -16, -28][i], 0.74 * fade, 0, i === 2 ? SUN : JADE); }
      smack(ctx, 4, -28, 22, t);
    },
  },
  beadStrike: { // the strong hit: the beads fly around the fist
    cast({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.4)); speed(ctx, 40 + p * 14, -26, 0, 60, 13, 1 - t, SUN); },
    hit({ ctx, t }) {
      smack(ctx, 0, -28, 27, t, 0.4);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + t * 3, far = 14 + out(t) * 34, r = 5.4 * (1 - t); if (r > 0.4) { blob(ctx, Math.cos(a) * far, -28 + Math.sin(a) * far * 0.9, r + 1.6, r + 1.6, '#3a1614'); blob(ctx, Math.cos(a) * far, -28 + Math.sin(a) * far * 0.9, r, r, '#d47c40'); } }
    },
  },
  mountainBreaker: { // both fists into the ground
    cast({ ctx, t }) { // low and in front, so the monk stays in view
      if (t < 0.6) burst(ctx, 32, 3, 22 + out(held(t, 8)) * 20, 10, [JADE[0], JADE[2], SUN[3], '#ffffff'], 0.1, 0.4, 0.55);
      scatter(6, t, 52, 60, (x, y, a, i, s) => shard(ctx, 32 + x, y, a, 7 * s, 4 * s, PEAK));
    },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 2.2));
      glow(ctx, 0, -30, radius * 1.3, 0.85 * (1 - t), '120,240,210'); hoop(ctx, 0, 6, radius * 1.1 * p, 22 * p, 12 * (1 - t) + 0.5, JADE); cracks(ctx, t, radius * 1.15);
      // the ground breaks open in thick blocks, behind everybody, so no face is hidden
      const up = out(clamp(held(t, 14) * 3.4)) * (1 - clamp(t * 2.6 - 1.5));
      for (const [k, h, w, lean] of [[-0.84, 34, 17, -13], [0.86, 38, 17, 13], [-0.42, 58, 21, -9], [0.44, 62, 21, 10], [0, 84, 26, 3]]) {
        const x = k * radius, y = 9 - h * up; if (up < 0.03) continue;
        const block = (g, color) => poly(ctx, [[x - w - g, 9], [x - w * 0.9 + lean - g, y + 7], [x - w * 0.2 + lean, y - 2 - g * 1.5], [x + w * 0.8 + lean + g, y + 4], [x + w + g, 9]], color);
        block(2, PEAK[0]); block(0, PEAK[2]); poly(ctx, [[x - w + 1, 9], [x - w * 0.9 + lean + 1, y + 7], [x - w * 0.2 + lean, y], [x - w * 0.1 + lean * 0.5, 9]], PEAK[3]); stroke(ctx, [[x + w * 0.4 + lean, y + 12], [x + w * 0.2, y + 24 * up + 8]], JADE[2], 2 * up);
      }
    },
    hit({ ctx, t, radius }) {
      dust(ctx, t, radius, 5);
      scatter(6, t, radius * 1.1, 96, (x, y, a, i, s) => shard(ctx, x, y - 12, a, 10 * s, 6 * s, i % 3 ? PEAK : SAND));
    },
  },
};

const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const punch = (c, x, y, turn, size, move) => put(c, x, y, turn, size, () => (move ? move(pen(c, { lw: 1 })) : fist(pen(c, { lw: 1.1 }), 0, 0, 0)));
// The icons, on a grid of 48 by 48, see icons.js. offBalance is the passive, stormOfFists the ultimate.
// A leg that kicks to the right: wide trousers, a dark shoe with gold.
const kicking = (p) => {
  p.cel('M-20 -9 L2 -7 L4 5 L-20 11 Z', ['#4e4650', '#9c8c88', '#ccbeb0', '#f2e8d8', '#ffffff'], { sh: 'M-21 3 L5 0 V8 L-21 13 Z' });
  p.cel('M1 -8 H7 V6 H1 Z', SUN, { sh: 'M0 0 H8 V7 H0 Z' });
  p.cel('M6 -7 L11 -8 L12 -19 C16 -20 19 -17 19 -12 L18 6 L6 6 Z', ['#0c0a1e', '#1a1a36', '#2b2f58', '#475088', '#8c9ccc'], { sh: 'M5 0 H20 V8 H5 Z' });
};
export const MONK_PICTURES = {
  risingFist: [JADE, (c) => { burst(c, 25, 15, 25, 10, [JADE[1], JADE[2]], 0.2, 0.44, 1); for (const x of [8, 41]) slit(c, x, 31, Math.PI / 2, 15, 3.4, SILK); punch(c, 24, 24, -Math.PI / 2 + 0.12, 1.32); }],
  lowSweep: [SAND, (c) => { put(c, 23, 32, 0, 1, () => swoosh(c, 23, -2.9, 2.7, 15, JADE, 0.6)); burst(c, 39, 27, 13, 8, [SAND[1], SUN[2], SUN[3], '#ffffff'], 0.2, 0.36, 1); punch(c, 17, 22, 0.3, 1, kicking); }],
  flyingKick: [JADE, (c) => { for (const [y, w, cols] of [[12, 3, SILK], [25, 4, SUN], [38, 3, SILK]]) slit(c, 14, y, 0, 21, w, cols); burst(c, 39, 21, 15, 9, [JADE[1], SUN[2], SUN[3], '#ffffff'], 0.2, 0.4, 1); punch(c, 18, 26, -0.16, 1.16, kicking); }],
  echoFist: [JADE, (c) => { for (const [x, h] of [[43, 20], [35, 14]]) hoop(c, x, 24, 4, h, 2.4, SILK); lightFist(c, 12, 24, 0.62, 0, SILK); punch(c, 22, 25, 0, 1.25); }],
  deepBreath: [JADE, (c) => { for (const [x, h] of [[7, 27], [16, 40], [32, 40], [41, 27]]) flame(c, x, 48, h, 8, JADE); punch(c, 17, 28, -1.2, 0.86); put(c, 31, 28, 0, 1, () => { c.scale(-1, 1); punch(c, 0, 0, -1.2, 0.86); }); }],
  counterStance: [PEAK, (c) => { hoop(c, 24, 24, 21, 21, 3, SUN); slit(c, 24, 24, 0.78, 27, 4, JADE); punch(c, 18, 27, -0.95, 1); put(c, 30, 27, 0, 1, () => { c.scale(-1, 1); punch(c, 0, 0, -0.95, 1); }); }],
  mountainBreaker: [PEAK, (c) => { for (const [x, h, l] of [[7, 20, -4], [41, 22, 4]]) spike(c, x, 48, h, 8, l, PEAK); burst(c, 24, 36, 20, 10, [JADE[1], JADE[2], SUN[3], '#ffffff'], 0.1, 0.42, 0.8); punch(c, 24, 19, Math.PI / 2, 1.3); }],
  beadStrike: [SAND, (c) => { burst(c, 26, 24, 26, 10, [SUN[1], SUN[2], SUN[3]], 0.2, 0.44, 1); punch(c, 22, 25, -0.1, 1.2); for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.86; blob(c, 24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19, 4.2, 4.2, '#3a1614'); blob(c, 24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19, 3, 3, '#d47c40'); } }],
  offBalance: [JADE, (c) => { for (let i = 0; i < 3; i++) put(c, 24, 36 - i * 10, 0.16 * (i - 1), 1, () => hoop(c, 0, 0, 20 - i * 5, 6 - i * 1.4, 2.6, i === 2 ? SUN : JADE)); }],
  stormOfFists: [JADE, (c) => { burst(c, 24, 24, 36, 12, [SUN[1], SUN[2], SUN[3]], 0.1, 0.5, 1); for (const [x, y, s2] of [[10, 11, 0.5], [11, 38, 0.56], [35, 9, 0.44], [37, 40, 0.5]]) lightFist(c, x, y, s2, 0, SILK); punch(c, 23, 25, 0, 1.36); }],
};
