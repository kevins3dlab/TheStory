// The skills of the monk, drawn by hand: open hands of light, jade rings, water and stone.
// The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, held, hoop, out, petal, pick, poly, shard, slit, spike, stroke, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter } from './skills.js';
import { drop, MORE_RAMPS } from './skills-more.js';
import { pen } from './pen.js';
import { fist } from './monk.js';

const TAU = Math.PI * 2;
const { SUN } = RAMPS;
const { MUD } = MORE_RAMPS;
// line, deep, base, light, white
const JADE = ['#06403c', '#12807a', '#2cc4a8', '#a0ffdc', '#ffffff'];
const SILK = ['#2e4a5e', '#7aa4b4', '#c4e4e6', '#f2fffa', '#ffffff'];
const LAKE = ['#0c3a66', '#1f78b4', '#54bfe6', '#c0f2ff', '#ffffff'];
const PEAK = ['#2a2c40', '#565c78', '#8c94ac', '#ccd4de', '#ffffff'];
const LOTUS = ['#6a2050', '#c05088', '#f490b4', '#ffd6e2', '#ffffff'];
export const MONK_RAMPS = { JADE, SILK, LAKE, PEAK, LOTUS };

// An open hand of light with its middle at (x, y). The fingers point along turn.
const FINGERS = [[-9.2, -9, -0.26, 13], [-3.4, -12, -0.08, 17], [2.8, -12, 0.08, 16], [8.6, -9.4, 0.26, 12]];
export function palm(ctx, x, y, s, turn, cols = JADE) {
  if (s <= 0.02) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn + Math.PI / 2); ctx.scale(s, s);
  for (const [grow, color] of [[2.4, cols[0]], [0, cols[2]], [-2, cols[3]]]) {
    ctx.fillStyle = ctx.strokeStyle = color; ctx.lineWidth = 6.4 + grow * 2;
    ctx.beginPath();
    for (const [a, b, lean, long] of FINGERS) { ctx.moveTo(a, b + 4); ctx.lineTo(a + Math.sin(lean) * long, b - Math.cos(lean) * long); }
    ctx.moveTo(9, 6); ctx.lineTo(19, -4); // the thumb
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 1, 13.6 + grow, 14.6 + grow, 0, 0, TAU); ctx.fill();
  }
  blob(ctx, 0, 2, 5.4, 5.4, cols[4]);
  ctx.restore();
}
const dust = (ctx, t, wide, count = 6) => cloud(ctx, Array.from({ length: count }, (_, i) => [((i + 0.5) / count - 0.5) * 2 * wide * out(t), 3 - (i % 2) * 8 * out(t), (10 - (i % 3) * 2) * (1 - t) + 0.5]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);
const wave = (ctx, y, long, high, t, cols, w) => { // a line of water that rolls to the right
  const way = (grow) => { ctx.beginPath(); for (let i = 0; i <= 16; i++) { const k = i / 16; ctx[i ? 'lineTo' : 'moveTo'](k * long, y + Math.sin(k * 9 - t * 9) * high * Math.sin(k * Math.PI)); } ctx.lineWidth = w + grow; ctx.stroke(); };
  for (const [grow, color] of [[3, cols[0]], [0, cols[2]], [-w * 0.55, cols[4]]]) { ctx.strokeStyle = color; way(grow); }
};

// The rings of Off Balance under a monster. count: 1 to 5. wide: how wide the monster stands.
export function paintRings(ctx, count, time, wide = 26) {
  const near = count >= 4;
  for (let i = 0; i < count; i++) {
    const tilt = Math.sin(time * (near ? 9 : 3) + i * 1.3) * (near ? 2.6 : 1.2);
    ctx.save(); ctx.translate(0, 5); ctx.rotate(tilt * 0.03); hoop(ctx, tilt, 0, wide + i * 4.6, 6 + i * 1.5, 1.9, near ? SUN : JADE); ctx.restore();
  }
}
// Still Water: a calm pool under the monk, and a ring of water around. part: how much is left. Nothing goes over the face.
export function paintStill(ctx, time, part) {
  const k = Math.min(1, part * 6);
  glow(ctx, 0, -26, 74, 0.6 * k, '84,190,230');
  blob(ctx, 0, 5, 50 * k + 2, 11 * k + 1, LAKE[0]); blob(ctx, 0, 5, 50 * k, 9.6 * k, LAKE[1]); blob(ctx, 0, 4.500, 40 * k, 6.6 * k, LAKE[2]);
  for (let i = 0; i < 2; i++) { const q = (time * 0.5 + i / 2) % 1; ctx.save(); ctx.globalAlpha *= (1 - q) * k; hoop(ctx, 0, 5, 12 + q * 40, 3 + q * 7, 1.6, SILK); ctx.restore(); }
  for (let i = 0; i < 5; i++) { const a = time * 1.6 + (i / 5) * TAU; drop(ctx, Math.cos(a) * 46, -22 + Math.sin(a) * 9, 3.6 * k, a + Math.PI / 2, LAKE); }
}
// A blow that is turned aside by Still Water.
export function paintAside(ctx, t) {
  const p = out(clamp(held(t, 9) * 2));
  hoop(ctx, 34, -30, 9 + 9 * p, 20 + 26 * p, 7 * (1 - t) + 0.5, LAKE);
  for (let i = 0; i < 5; i++) { const a = -1.1 + i * 0.55; drop(ctx, 38 + Math.cos(a) * 42 * p, -30 + Math.sin(a) * 40 * p, 5 * (1 - t) + 0.4, a, LAKE); }
}

export const MONK_SHAPES = {
  risingPalm: {
    cast({ ctx, t }) { const p = out(clamp(held(t, 10) * 2.6)); ctx.translate(26, -24); swoosh(ctx, 42, 1.3, 1.3 - p * 2.6, 20 * (1 - t), JADE); },
    hitUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.4)); hoop(ctx, 0, 5, 54 * p, 13 * p, 8 * (1 - t) + 0.5, JADE); },
    hit({ ctx, t }) { // a hand shoots up out of the ground
      const p = out(clamp(held(t, 12) * 2.2)), fade = 1 - clamp(t * 2.4 - 1.4);
      for (let i = 0; i < 4; i++) slit(ctx, (i - 1.5) * 17, -20 - p * (46 + (i % 2) * 22), Math.PI / 2, 30 * p * fade, 5 * fade, JADE);
      palm(ctx, 0, -8 - p * 78, 1.35 * fade, -Math.PI / 2);
      dust(ctx, t, 44, 5);
    },
  },
  lowSweep: {
    cast({ ctx, t }) { // a wide ring close to the ground
      const p = out(clamp(held(t, 11) * 2.2)), fade = 1 - t;
      ctx.translate(6, -10); swoosh(ctx, 108, -2.7, -2.7 + p * 5.4, 40 * fade, JADE, 0.26); swoosh(ctx, 74, -2.4, -2.4 + p * 5, 22 * fade, SILK, 0.26);
    },
    hit({ ctx, t, radius }) {
      dust(ctx, t, (radius || 60) * 0.8, 7);
      for (const s of [-1, 1]) slit(ctx, s * 22 * out(t), -6, s * 0.25, 30 * (1 - t), 6 * (1 - t), JADE);
      scatter(6, t, 60, 30, (x, y, a, i, s) => shard(ctx, x, y - 6, a, 7 * s, 2.6 * s, i % 2 ? SILK : JADE));
    },
  },
  flowingStep: {
    castUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2)); hoop(ctx, 0, 5, 46 * p, 10 * p, 6 * (1 - t) + 0.5, LAKE); },
    cast({ ctx, t, far }) { // silk and water stay in the air behind the monk
      const long = Math.max(110, far) + 30, p = out(clamp(held(t, 14) * 2.2)), fade = 1 - clamp(t * 1.8 - 0.8);
      if (fade <= 0.02) return;
      wave(ctx, -16, long * p, 13, t, LAKE, 11 * fade); wave(ctx, -34, long * p * 0.94, 17, t + 0.3, JADE, 8 * fade); wave(ctx, -50, long * p * 0.86, 12, t + 0.55, SILK, 6 * fade);
      twinkle(ctx, long * p, -32, 17 * fade, LAKE[1], '#ffffff');
    },
    hit({ ctx, t }) { slit(ctx, 0, -28, -0.35, 38 * out(clamp(t * 5)), 8 * (1 - t), JADE); scatter(6, t, 46, 46, (x, y, a, i, s) => drop(ctx, x, y - 24, 4.4 * s, a, LAKE)); },
  },
  echoPalm: {
    cast({ ctx, t, far }) { // one blow, and the hands that follow it
      const long = Math.max(150, far) + 60;
      for (let i = 0; i < 4; i++) {
        const q = clamp(t * 1.5 - i * 0.1), fade = 1 - clamp(q * 2.2 - 1.2);
        if (q > 0 && fade > 0.02) palm(ctx, 26 + out(q) * long * (1 - i * 0.18), -30, (1.55 - i * 0.26) * fade, 0, [JADE, JADE, SILK, SILK][i]);
      }
    },
    hitUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2)); hoop(ctx, 0, 5, 58 * p, 12 * p, 7 * (1 - t) + 0.5, JADE); },
    hit({ ctx, t }) {
      for (let k = 0; k < 3; k++) { const q = out(clamp(held(t, 10) * 1.8 - k * 0.2)); if (q) hoop(ctx, 8 + q * 26, -30, 8 + q * 14, 16 + q * 34, 6 * (1 - q) + 0.5, JADE); }
      if (t < 0.5) burst(ctx, 0, -30, 24 + out(held(t)) * 26, 8, [JADE[1], JADE[2], JADE[3], '#ffffff'], 0.2, 0.36, 1);
    },
  },
  deepBreath: {
    castUnder({ ctx, t }) { // a lotus opens under the monk
      const p = out(clamp(held(t, 10) * 1.8)), fade = 1 - clamp(t * 2 - 1);
      glow(ctx, 0, -24, 84, 0.7 * Math.sin(clamp(t * 1.1) * Math.PI), '255,170,205');
      for (let i = 0; i < 7; i++) { const a = Math.PI + ((i + 0.5) / 7) * Math.PI; spike(ctx, Math.cos(a) * 30 * p, 6, (30 + Math.sin(-a) * 14) * p * fade, 12, Math.cos(a) * 26, LOTUS); }
    },
    hit({ ctx, t }) { // breath that rises around a friend
      for (let i = 0; i < 3; i++) { const q = clamp(t * 1.5 - i * 0.16); if (q > 0 && q < 1) hoop(ctx, 0, 4 - q * 26, 36 - q * 6, 9 - q * 2, 4 * (1 - q) + 0.5, i % 2 ? LOTUS : JADE); }
      for (let i = 0; i < 6; i++) { const q = clamp(t * 1.3 - pick(i) * 0.3); if (q > 0) petal(ctx, (i % 2 ? 1 : -1) * (32 + pick(i) * 8), 2 - q * 82, i + t * 5, 1.25 * (1 - q) + 0.05, LOTUS[0], LOTUS[2 + (i % 2)]); }
    },
  },
  stillWater: {
    castUnder({ ctx, t }) { const p = out(clamp(held(t, 10) * 1.8)); glow(ctx, 0, -20, 100, 0.7 * (1 - t), '84,190,230'); for (let i = 0; i < 3; i++) { const q = out(clamp(t * 1.7 - i * 0.2)); if (q) hoop(ctx, 0, 5, 88 * q, 19 * q, 6 * (1 - q) + 0.5, LAKE); } blob(ctx, 0, 5, 50 * p, 10 * p, LAKE[1]); },
    cast({ ctx, t }) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, p = out(t); drop(ctx, Math.cos(a) * 52 * p, 2 + Math.sin(a) * 11 * p - Math.sin(clamp(t * 1.2) * Math.PI) * 30, 5 * (1 - t) + 0.5, -Math.PI / 2, LAKE); } },
    hit({ ctx, t }) { // the answer
      const p = out(clamp(held(t, 10) * 2.4)), fade = 1 - clamp(t * 2.2 - 1.2);
      palm(ctx, -26 + p * 30, -30, 1.1 * fade, 0, LAKE); if (t < 0.5) burst(ctx, 8, -30, 22 + p * 20, 8, [LAKE[1], LAKE[2], LAKE[3], '#ffffff'], 0.2, 0.34, 1);
      scatter(5, t, 46, 44, (x, y, a, i, s) => drop(ctx, x, y - 26, 4 * s, a, LAKE));
    },
  },
  fallingMountain: {
    cast({ ctx, t }) { // the fist goes into the ground
      const p = out(clamp(held(t, 10) * 2.4)), fade = 1 - t;
      slit(ctx, 34, -34, Math.PI / 2, 46 * p * fade, 10 * fade, JADE); if (t < 0.6) burst(ctx, 34, 0, 20 + p * 26, 9, [PEAK[1], JADE[2], JADE[3], '#ffffff'], 0.2, 0.36, 0.7);
    },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 2.2));
      glow(ctx, 0, -30, radius * 1.3, 0.85 * (1 - t), '120,240,210'); hoop(ctx, 0, 6, radius * 1.1 * p, 22 * p, 12 * (1 - t) + 0.5, JADE);
      for (let i = 0; i < 4; i++) { const x = [-1, -0.45, 0.5, 1][i] * radius * p; const way = [[x * 0.15, 6], [x * 0.5, 3 + (i % 2) * 6], [x * 0.72, 8 - (i % 2) * 5], [x, 6]]; stroke(ctx, way, '#0c1420', 7 * (1 - t * 0.5)); stroke(ctx, way, JADE[3], 2.8 * (1 - t)); }
    },
    hit({ ctx, t, radius }) { // rocks stand up in a row, and in the middle the peak
      const up = out(clamp(held(t, 14) * 3.4)) * (1 - clamp(t * 2.6 - 1.5));
      for (const [k, h, w] of [[-0.86, 42, 13], [0.86, 46, 13], [-0.44, 74, 17], [0.46, 80, 18], [0, 122, 24]]) spike(ctx, k * radius, 9, h * up, w, k * 16, PEAK);
      dust(ctx, t, radius, 8);
      scatter(8, t, radius * 1.1, 96, (x, y, a, i, s) => shard(ctx, x, y - 12, a, 11 * s, 5 * s, i % 3 ? PEAK : JADE));
    },
  },
};

const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const punch = (c, x, y, turn, size) => put(c, x, y, turn, size, () => fist(pen(c, { lw: 1.1 }), 0, 0, 0));
// The icons, on a grid of 48 by 48, see icons.js. offBalance is the passive, hundredPalms the ultimate.
export const MONK_PICTURES = {
  risingPalm: [JADE, (c) => { for (const x of [7, 41]) slit(c, x, 26, Math.PI / 2, 20, 4, SILK); palm(c, 23, 27, 1.02, -Math.PI / 2); }],
  lowSweep: [JADE, (c) => { put(c, 24, 27, 0, 1, () => { swoosh(c, 23, -2.6, 2.6, 15, SILK, 0.62); swoosh(c, 15, -2.3, 2.9, 9, JADE, 0.62); }); burst(c, 14, 37, 11, 8, [JADE[1], SUN[2], SUN[3], '#ffffff'], 0.2, 0.36, 1); for (const [x, y, r] of [[33, 43, 3.4], [41, 40, 2.6], [26, 45, 2.4]]) blob(c, x, y, r, r, '#f2dcb0'); }],
  flowingStep: [LAKE, (c) => { put(c, -4, 0, 0, 1, () => { wave(c, 13, 54, 6, 0.1, SILK, 6); wave(c, 26, 56, 8, 0.4, JADE, 8); wave(c, 39, 54, 6, 0.8, LAKE, 8); }); twinkle(c, 38, 13, 9, LAKE[1], '#ffffff'); }],
  echoPalm: [JADE, (c) => { palm(c, 10, 24, 0.62, 0, SILK); palm(c, 17, 24, 0.8, 0, SILK); palm(c, 26, 24, 0.98, 0); }],
  deepBreath: [LOTUS, (c) => { hoop(c, 24, 21, 17, 17, 2.4, JADE); for (const [x, h, lean] of [[8, 19, -11], [40, 19, 11], [15, 28, -6], [33, 28, 6], [24, 34, 0]]) spike(c, x, 45, h, 8, lean, LOTUS); }],
  stillWater: [LAKE, (c) => { for (const [r, h] of [[23, 8.500], [15, 5.500], [8, 3]]) hoop(c, 24, 37, r, h, 2, LAKE); drop(c, 24, 21, 9.5, Math.PI / 2, LAKE); }],
  fallingMountain: [PEAK, (c) => { for (const [x, h, w] of [[8, 22, 8], [40, 25, 8], [24, 38, 13]]) spike(c, x, 47, h, w, 0, PEAK); burst(c, 24, 25, 17, 9, [JADE[1], JADE[2], '#ffffff'], 0.2, 0.42, 1); punch(c, 24, 13, Math.PI / 2, 0.95); }],
  offBalance: [JADE, (c) => { for (let i = 0; i < 3; i++) put(c, 24, 36 - i * 10, 0.16 * (i - 1), 1, () => hoop(c, 0, 0, 20 - i * 5, 6 - i * 1.4, 2.6, i === 2 ? SUN : JADE)); }],
  hundredPalms: [JADE, (c) => { burst(c, 24, 24, 34, 12, [SUN[1], SUN[2], SUN[3]], 0.1, 0.5, 1); for (const a of [-2.5, -1.9, -1.24, -0.64]) palm(c, 24 + Math.cos(a) * 15, 29 + Math.sin(a) * 15, 0.44, a, SILK); palm(c, 24, 29, 0.84, -Math.PI / 2); }],
};
