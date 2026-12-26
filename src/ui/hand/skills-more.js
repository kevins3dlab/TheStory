// The skills of the berserker, the hunter and the witch, drawn by hand. The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, flame, held, hoop, jag, out, petal, pick, plus, poly, shard, slit, snowflake, spike, stroke, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter } from './skills.js';

const TAU = Math.PI * 2;
const { STEEL, FIRE, ICE, LEAF, SUN } = RAMPS;
// line, deep, base, light, white
const COLD = ['#14365c', '#2f78a8', '#5fb8dc', '#c4f0ff', '#ffffff'];
const BLOOD = ['#4a0818', '#96143a', '#dc2c4c', '#ff9a8a', '#fff0dc'];
const BONE = ['#5c3e22', '#a87c48', '#e4c084', '#fff0c8', '#ffffff'];
const WOOD = ['#3a1c14', '#6e3c26', '#a8683c', '#dca468', '#ffe0ac'];
const BRASS = ['#5a3010', '#b06c1e', '#f0b23c', '#ffe694', '#ffffff'];
const RUST = ['#4e1c12', '#9a3c22', '#dc6a3c', '#ffbe8c', '#ffffff'];
const RIME = ['#1c2c7a', '#4668d0', '#84a8ff', '#d6e6ff', '#ffffff'];
const SOOT = ['#2c2230', '#4c3e4c', '#6e5e6a', '#9a8a92', '#d8ccd0'];
const VENOM = ['#20480c', '#4a9a14', '#8edc28', '#d8ff66', '#ffffff'];
const BOG = ['#123c1c', '#2a8a34', '#5ed64c', '#d8ff8c', '#ffffff'];
const PLUM = ['#2a0c3c', '#6e2a94', '#b45cdc', '#f0b8ff', '#ffffff'];
const MUD = ['#2c1e18', '#5c4230', '#8a6644', '#bc9468', '#e8cca0'];
const POND = ['#0e3a34', '#24745c', '#4eb088', '#c0f8c0', '#ffffff'];
export const MORE_RAMPS = { COLD, BLOOD, BONE, WOOD, BRASS, RUST, RIME, SOOT, VENOM, BOG, PLUM, MUD, POND };

// A drop that flies: round in front, pointed behind. turn: where it flies to.
export function drop(ctx, x, y, r, turn, cols) {
  if (r <= 0.4) return;
  for (const [k, color] of [[r + 1.3, cols[0]], [r, cols[2]]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, k, turn - 1.8, turn + 1.8); ctx.lineTo(x - Math.cos(turn) * k * 2.5, y - Math.sin(turn) * k * 2.5); ctx.closePath(); ctx.fill();
  }
  blob(ctx, x - r * 0.25, y - r * 0.3, r * 0.42, r * 0.36, cols[4]);
}
export function bubble(ctx, x, y, r, cols) {
  if (r <= 0.6) return;
  blob(ctx, x, y, r + 1.5, r + 1.5, cols[0]); blob(ctx, x, y, r, r, cols[2]);
  blob(ctx, x - r * 0.14, y - r * 0.18, r * 0.66, r * 0.62, cols[3]);
  blob(ctx, x - r * 0.36, y - r * 0.4, r * 0.28, r * 0.22, cols[4]);
}
export function mushroom(ctx, x, y, s) {
  if (s <= 0.05) return;
  poly(ctx, [[x - 3.6 * s, y], [x - 2.6 * s, y - 12 * s], [x + 2.6 * s, y - 12 * s], [x + 3.6 * s, y]], '#5a4630');
  poly(ctx, [[x - 2.2 * s, y - 1], [x - 1.6 * s, y - 12 * s], [x + 1.6 * s, y - 12 * s], [x + 2.2 * s, y - 1]], '#fff0c8');
  for (const [k, dx, dy, color] of [[1.14, 0, 0, VENOM[0]], [1, 0, 0, VENOM[2]], [0.72, -1.4, -1, VENOM[3]]]) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x + dx * s, y + (dy - 10) * s, 10 * s * k, 9.5 * s * k, 0, Math.PI, 0); ctx.fill();
  }
  blob(ctx, x + 3 * s, y - 14 * s, 1.7 * s, 1.4 * s, '#ffffff'); blob(ctx, x - 3 * s, y - 15.5 * s, 1.4 * s, 1.2 * s, '#ffffff');
}
// The big eye, open from 0 to 1.
export function eye(ctx, x, y, w, open, cols) {
  const lid = (k, h, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - w * k, y); ctx.quadraticCurveTo(x, y - h * open, x + w * k, y); ctx.quadraticCurveTo(x, y + h * open, x - w * k, y); ctx.fill(); };
  lid(1.1, w * 1.24, cols[0]); lid(1, w * 1.08, cols[2]); lid(0.82, w * 0.8, '#fff2ff');
  blob(ctx, x, y, w * 0.29, w * 0.37 * open, cols[0]); blob(ctx, x, y, w * 0.24, w * 0.32 * open, BRASS[2]); blob(ctx, x, y + w * 0.08 * open, w * 0.17, w * 0.2 * open, BRASS[3]);
  poly(ctx, [[x, y - w * 0.33 * open], [x + w * 0.075, y], [x, y + w * 0.33 * open], [x - w * 0.075, y]], '#160a1e');
  blob(ctx, x - w * 0.11, y - w * 0.14 * open, w * 0.055, w * 0.06 * open, '#ffffff');
}
export function flask(ctx, turn, glass, cols) { // the middle of its belly is at (0, 0)
  ctx.save(); ctx.rotate(turn);
  poly(ctx, [[-4.5, -18], [4.5, -18], [4.5, -8], [-4.5, -8]], cols[0]); blob(ctx, 0, 0, 12.5, 12.5, cols[0]);
  poly(ctx, [[-3, -13], [3, -13], [3, -6], [-3, -6]], glass); blob(ctx, 0, 0, 11, 11, glass);
  poly(ctx, [[-3, -17], [3, -17], [3, -13], [-3, -13]], WOOD[2]);
  ctx.fillStyle = cols[2]; ctx.beginPath(); ctx.arc(0, 0, 9.5, -0.25, Math.PI + 0.25); ctx.fill();
  blob(ctx, 2.5, 3.5, 2.2, 2, cols[3]); blob(ctx, -2.5, 6, 1.4, 1.2, cols[3]); blob(ctx, -4.5, -4, 2, 3, '#ffffff');
  ctx.restore();
}
const cracks = (ctx, t, reach, count, cols, seed) => { // the ground breaks, with light in it
  for (let i = 0; i < count; i++) {
    const a = (i / (count - 1) - 0.5) * 2;
    const way = jag(0, 5, a * reach, 13 - Math.abs(a) * 8, 5, seed + i);
    stroke(ctx, way, '#170c14', 8 * (1 - t * 0.5)); stroke(ctx, way, cols[2], 4 * (1 - t)); stroke(ctx, way, cols[4], 1.4 * (1 - t));
  }
};
// A blow from above: a torn wedge, wide at the top, its point on the ground.
const wedge = (ctx, w, h, cols) => {
  const at = (k, up) => [[-w * k, -h * up], [-w * 0.45 * k, -h * up * 0.86], [-w * 0.1 * k, -h * up * 1.06], [w * 0.34 * k, -h * up * 0.84], [w * k, -h * up * 1.03], [w * 0.42 * k, -h * 0.36], [2, 7]];
  poly(ctx, at(1.12, 1.03), cols[0]); poly(ctx, at(1, 1), cols[2]); poly(ctx, at(0.66, 0.95), cols[3]); poly(ctx, at(0.3, 0.88), cols[4]);
};

export const MORE_SHAPES = {
  // ---------- berserker: cold steel at first, then blood ----------
  cleave: {
    cast({ ctx, t }) {
      const p = out(clamp(held(t) * 2.6));
      ctx.translate(6, -26);
      swoosh(ctx, 82, -2.6, -2.6 + p * 3.3, 40 * (1 - t * 0.5), COLD);
      const q = out(clamp(held(t) * 2.6 - 0.25)); // the other axe, right behind it
      if (q > 0) { ctx.save(); ctx.translate(-14, 8); swoosh(ctx, 74, -2.5, -2.5 + q * 3.1, 26 * (1 - t * 0.5), COLD); ctx.restore(); }
      if (t > 0.3) swoosh(ctx, 92, -1, 0.75, 8 * (1 - t), COLD, 1, 0);
    },
    hitUnder({ ctx, t }) { cracks(ctx, t, 52 * out(clamp(t * 4)), 4, COLD, 5); if (t < 0.6) burst(ctx, 0, -20, 32 + out(held(t)) * 40, 9, [COLD[2], COLD[3], COLD[4]], 0.3, 0.4); },
    hit({ ctx, t }) {
      const p = held(t);
      if (p < 0.75) wedge(ctx, 21 * (1 - p), 92 * (1 - p * 0.35), COLD);
      scatter(10, t, 62, 64, (x, y, a, i, s) => shard(ctx, x, y - 12, a, 9 * s, 3 * s, i % 3 ? WOOD : STEEL));
    },
  },
  swing: {
    cast({ ctx, t }) { // the arms fly apart: one arc rises in front, a smaller one goes the other way
      const p = out(clamp(held(t) * 1.9));
      ctx.translate(16, -22); ctx.rotate(-0.34);
      const end = 2.5 - p * 3.6;
      swoosh(ctx, 106, 2.5, end, 46 * (1 - t * 0.5), COLD, 0.44, 1.6);
      swoosh(ctx, 120, 2, end + 0.12, 13 * (1 - t * 0.6), COLD, 0.44, 0);
      swoosh(ctx, 74, 0.6, 0.6 + p * 3.3, 26 * (1 - t * 0.5), COLD, 0.44, 1.2);
      twinkle(ctx, Math.cos(end) * 104, Math.sin(end) * 46, 17 * (1 - t), COLD[1], '#ffffff');
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 4; i++) slit(ctx, (i / 3 - 0.5) * 1.7 * radius + t * 10, -22 - (i % 2) * 12 - t * 10, -0.75, 27 * (1 - t * 0.6), 6 * (1 - t), COLD);
      scatter(8, t, radius, 54, (x, y, a, i, s) => shard(ctx, x, y - 14, a, 7 * s, 2.6 * s, COLD));
    },
  },
  feast: {
    castUnder({ ctx, t }) { glow(ctx, 0, -30, 66, 0.9 * Math.sin(clamp(t * 1.2) * Math.PI), '220,40,76'); },
    cast({ ctx, t, far }) { // two cuts that cross, then the strength of the hit flows back into the berserker
      const p = out(clamp(held(t, 9) * 4)), fade = 1 - clamp(t * 2);
      ctx.save(); ctx.translate(4, -24);
      if (fade > 0.03) { swoosh(ctx, 74, -1.9, -1.9 + p * 2.8, 32 * fade, BLOOD); swoosh(ctx, 66, 1.5, 1.5 - p * 2.7, 26 * fade, BLOOD); }
      ctx.restore();
      for (let i = 0; i < 9; i++) {
        const q = clamp((t - 0.12 - i * 0.045) * 2.2);
        if (q <= 0 || q >= 1) continue;
        const high = 18 + (i % 3) * 17;
        drop(ctx, far * (1 - q * q), -26 - Math.sin(q * Math.PI) * high - (i % 2) * 6, 6.6 - (i % 3) * 1.3, Math.atan2(-Math.cos(q * Math.PI) * high * 3, -far * 2 * q - 20), BLOOD);
      }
      if (t > 0.4) for (const [x, d] of [[-17, 0], [2, 11], [18, 3]]) plus(ctx, x, -62 - d - (t - 0.4) * 40, 6, LEAF[0], '#a8ffa0'); // green, like every other healing
    },
    hit({ ctx, t }) {
      if (t < 0.4) burst(ctx, 0, -28, 24 + t * 60, 8, [BLOOD[1], BLOOD[2], BLOOD[3], BLOOD[4]], 0.4, 0.34);
      slit(ctx, 0, -28, 1.05, 46 * out(clamp(t * 4)), 10 * (1 - t), BLOOD);
      scatter(8, t, 56, 52, (x, y, a, i, s) => drop(ctx, x, y - 22, 4.6 * s, Math.atan2(y, x), BLOOD));
    },
  },
  roar: {
    castUnder({ ctx, t }) {
      const p = out(held(t, 9));
      hoop(ctx, 0, 5, 128 * p, 18 * p, 7 * (1 - t) + 0.5, BONE);
      cloud(ctx, Array.from({ length: 8 }, (_, i) => [(i - 3.5) * 34 * p, 4 - (i % 2) * 8 * p, 9 * (1 - t) + 1]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);
    },
    cast({ ctx, t }) { // rings of sound with rough edges, open at the feet
      for (let k = 2; k >= 0; k--) {
        const p = out(clamp(held(t, 9) * 2 - k * 0.24));
        const w = (9 - k * 2) * (1 - p) + 1.2;
        if (!p) continue;
        const ring = Array.from({ length: 27 }, (_, i) => { const a = -Math.PI * (i / 26), far = 26 + p * 84 + (i % 2 ? 6 : -5); return [6 + Math.cos(a) * far, -30 + Math.sin(a) * far * 0.64]; });
        stroke(ctx, ring, BONE[0], w + 3); stroke(ctx, ring, BONE[k % 2 ? 2 : 3], w); stroke(ctx, ring, BONE[4], w * 0.35);
      }
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * 2 * radius; slit(ctx, x + Math.sign(x) * out(t) * 20, -16 - (i % 3) * 13, 0, 15, 3.6 * (1 - t), BONE); }
    },
  },
  reckless: {
    castUnder({ ctx, t }) { if (t < 0.6) burst(ctx, 0, -38, 52 + out(held(t)) * 34, 10, [BLOOD[1], BLOOD[2], BLOOD[3]], 0.2, 0.5); },
    cast({ ctx, t }) { // the price: their own strength sprays out
      const p = out(t);
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; drop(ctx, Math.cos(a) * (20 + p * 42), -32 + Math.sin(a) * (20 + p * 38), 5 * (1 - t) + 0.5, a, BLOOD); }
    },
    hitUnder({ ctx, t }) {
      glow(ctx, 0, -30, 90, 0.8 * (1 - t), '222,40,50');
      cracks(ctx, t, 78 * out(clamp(t * 4)), 6, BLOOD, 9);
      if (t < 0.62) burst(ctx, 0, -20, 40 + out(held(t)) * 62, 11, [BLOOD[1], BLOOD[2], BLOOD[3]], 0.1, 0.42);
    },
    hit({ ctx, t }) {
      const p = held(t, 8);
      if (p < 0.8) wedge(ctx, 38 * (1 - p * 0.8), 122 * (1 - p * 0.3), BLOOD);
      for (let i = 0; i < 4; i++) spike(ctx, [-44, -24, 26, 47][i], 7, (17 + pick(i) * 16) * out(clamp(t * 5)), 7, [-13, -6, 6, 14][i], ['#1c0c14', '#4a2028', '#7a3a3c', '#b86a58', BLOOD[3]]);
      scatter(10, t, 84, 78, (x, y, a, i, s) => (i % 2 ? shard(ctx, x, y - 14, a, 10 * s, 3.4 * s, BLOOD) : drop(ctx, x, y - 14, 5 * s, Math.atan2(y, x), BLOOD)));
    },
  },
  storm: {
    castUnder({ ctx, t }) { // the far half of every band
      const p = out(clamp(held(t, 12) * 1.6));
      blob(ctx, 0, 5, 118 * p, 15 * p, 'rgba(96,14,34,.45)');
      for (const [k, y, r] of [[0, -2, 78], [1, -26, 98], [2, -80, 122]]) { ctx.save(); ctx.translate(0, y); swoosh(ctx, r * (0.5 + p * 0.5), Math.PI + k * 0.2, TAU + k * 0.2, 24 * (1 - t * 0.5), BLOOD, 0.24); ctx.restore(); }
    },
    cast({ ctx, t }) { // a funnel: wide above, narrow at the feet. The face stays free between the bands
      const f = held(t, 12), p = out(clamp(f * 1.6));
      for (const [k, y, r] of [[0, -2, 78], [1, -16, 98], [2, -80, 122]]) {
        ctx.save(); ctx.translate(0, y);
        const from = 0.1 + ((k * 0.33 + f * 3) % 1) * 0.9;
        swoosh(ctx, r * (0.5 + p * 0.5), from - 0.5, from + 2 * p, 28 * (1 - t * 0.5), BLOOD, 0.25, 1.4);
        swoosh(ctx, r * (0.58 + p * 0.5), from - 0.2, from + 1.6 * p, 8 * (1 - t * 0.5), BLOOD, 0.25, 0);
        ctx.restore();
      }
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + t * 12; shard(ctx, Math.cos(a) * 92 * p, -((t * 100 + i * 14) % 88), a, 8, 3, i % 2 ? STEEL : BLOOD); } // torn up from the ground
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 5; i++) slit(ctx, (i / 4 - 0.5) * 1.9 * radius, -18 - (i % 3) * 12 - out(t) * 14, 0.4 - (i % 2) * 0.9, 30 * (1 - t * 0.5), 6.5 * (1 - t), BLOOD);
      scatter(7, t, radius, 70, (x, y, a, i, s) => drop(ctx, x, y - 14, 4.4 * s, Math.atan2(y, x), BLOOD));
    },
  },

  // ---------- hunter: steel, brass, gunpowder and snow ----------
  bolt: {
    cast({ ctx, t }) { // the kick of the bow
      if (t < 0.6) burst(ctx, 58, -17, 18 + out(held(t)) * 26, 7, [STEEL[1], BRASS[2], BRASS[3], BRASS[4]], 0.2, 0.34);
      cloud(ctx, [[52 + t * 22, -26 - t * 8, 8], [66 + t * 30, -16, 9], [54 + t * 20, -7 + t * 6, 7]].map(([x, y, r]) => [x, y, r * (1 - t) + 0.5]), ['#5a6480', '', '#b4c0d6', '#eaf0fa']);
    },
    shot({ ctx, time, tail = 1 }) {
      const k = Math.floor(time * 14) % 2;
      poly(ctx, [[-18 - (94 + k * 10) * tail, 0], [-18, -9], [-18, 9]], STEEL[1]); poly(ctx, [[-18 - 74 * tail, 0], [-18, -6], [-18, 6]], STEEL[3]);
      stroke(ctx, [[-28, 0], [8, 0]], '#22152a', 9.5); stroke(ctx, [[-27, 0], [8, 0]], WOOD[2], 6); stroke(ctx, [[-27, -1.500], [8, -1.500]], WOOD[3], 2);
      poly(ctx, [[-20, 0], [-28, -10], [-38, -10], [-31, 0], [-38, 10], [-28, 10]], RUST[0]); poly(ctx, [[-22, 0], [-28.500, -7.500], [-34, -7.500], [-28, 0], [-34, 7.500], [-28.500, 7.500]], RUST[2]);
      poly(ctx, [[33, 0], [3, -13], [9, 0], [3, 13]], STEEL[0]); poly(ctx, [[29, 0], [7, -9.500], [11, 0]], '#ffffff'); poly(ctx, [[29, 0], [7, 9.500], [11, 0]], STEEL[2]);
      if (tail > 0.4) hoop(ctx, -46, 0, 5, 14, 3, STEEL);
    },
    hit({ ctx, t }) { // like a hammer
      const p = out(held(t, 6));
      if (t < 0.7) burst(ctx, 4, -27, 26 + p * 28, 7, [STEEL[0], BRASS[2], BRASS[3], '#ffffff'], 0.3, 0.38);
      hoop(ctx, 12 + p * 24, -27, 7 + p * 8, 20 + p * 26, 7 * (1 - t) + 0.5, STEEL);
      scatter(6, t, 54, 46, (x, y, a, i, s) => shard(ctx, x, y - 20, a, 7 * s, 2.600 * s, i % 2 ? WOOD : STEEL));
      cloud(ctx, [0, 1, 2].map((i) => [16 + p * (22 + i * 13), 2 - (i % 2) * 5, 8 * (1 - t) + 0.500]), ['#6a5038', '', '#d0ac78', '#f2dcb0']); // the heels slide back
    },
  },
  trap: {
    cast({ ctx, t, far }) { // slides from the hunter to its place
      const p = out(clamp(held(t, 9) * 2.2)), x = 24 + (Math.max(30, far) - 24) * p;
      slit(ctx, x - 34 * (1 - t), 3, 0, 48 * (1 - t), 5.500 * (1 - t), ICE);
      cloud(ctx, Array.from({ length: 4 }, (_, i) => [x - 10 - i * 13 * (1 - t), 2 - (i % 2) * 5, 7 * (1 - t) + 0.500]), ['#5a86b4', '', '#c4e4f8', '#f4fcff']);
      if (t > 0.4) { hoop(ctx, x, 5, 14 + (t - 0.4) * 60, 4 + (t - 0.4) * 10, 5 * (1 - t) + 0.500, ICE); for (let i = 0; i < 3; i++) twinkle(ctx, x + (i - 1) * 17, -14 - (i % 2) * 11 - t * 12, 9 * (1 - t) + 1, ICE[1], '#ffffff'); }
    },
  },
  powder: {
    sky: true, // it flies its own arc, see shot
    shot({ ctx, t, far, time }) {
      const at = (q) => [-far * (1 - q), -78 - Math.sin(q * Math.PI) * 40 + q * 62];
      cloud(ctx, [5, 4, 3, 2, 1].map((i) => { const [a, b] = at(Math.max(0, t - i * 0.05)); return [a, b - 8, 7 - i]; }), SOOT);
      ctx.translate(...at(t));
      ctx.save(); ctx.rotate(held(t, 9) * 7);
      blob(ctx, 0, 2, 13.500, 13.500, '#22121a'); blob(ctx, 0, 2, 11.800, 11.800, WOOD[1]); blob(ctx, -1.500, 0, 9.500, 9.500, WOOD[2]); blob(ctx, -4, -3, 3.500, 3, WOOD[4]);
      stroke(ctx, [[-11, 3], [11, 3]], BRASS[0], 6); stroke(ctx, [[-10.500, 3], [10.500, 3]], BRASS[2], 3.500);
      stroke(ctx, [[0, -9], [4, -17]], '#22121a', 4.500); stroke(ctx, [[0, -9], [4, -17]], '#f0dcb0', 2.200);
      const k = Math.floor(time * 16) % 2;
      glow(ctx, 5, -19, 22, 0.9, '255,170,60'); burst(ctx, 5, -19, 11 + k * 3, 6, [FIRE[1], FIRE[2], FIRE[3], '#ffffff'], k * 0.5, 0.42, 1);
      ctx.restore();
    },
    hitUnder({ ctx, t, radius }) {
      glow(ctx, 0, -20, radius * 1.5, 0.95 * (1 - t), '255,130,40');
      blob(ctx, 0, 6, radius * 0.85 * out(clamp(t * 4)), 12, 'rgba(38,20,24,.6)');
      if (t < 0.6) burst(ctx, 0, -34, radius * (0.7 + out(held(t, 9)) * 0.55), 13, [FIRE[1], FIRE[2], FIRE[3]], 0.1, 0.6, 0.48);
    },
    hit({ ctx, t, radius }) { // first fire, then smoke
      const f = held(t, 10), p = out(clamp(f * 2.4));
      const at = (i) => { const a = -Math.PI * (i / 8); return [Math.cos(a) * radius * 0.78 * p, -12 + Math.sin(a) * 52 * p - f * 20, (15 + pick(i) * 11) * p * (1 - clamp(f * 1.6 - 0.75) * 0.62)]; };
      cloud(ctx, Array.from({ length: 8 }, (_, i) => at(i * 8 / 7)).filter(([, , r]) => r > 0.5), SOOT);
      const fire = 1 - clamp(f * 2 - 0.3);
      if (fire > 0.05) { cloud(ctx, Array.from({ length: 6 }, (_, i) => { const [x, y, r] = at(1 + i * 1.2); return [x * 0.7, y * 0.78, r * fire]; }), FIRE); burst(ctx, 0, -24, 44 * fire + 6, 9, [FIRE[3], FIRE[4], '#ffffff'], 0.2, 0.5); }
      scatter(6, t, radius * 1.3, 96, (x, y, a, i, s) => petal(ctx, x, y - 16, a, s * 1.1, FIRE[0], i % 2 ? FIRE[3] : FIRE[2]));
    },
  },
  sic: {
    castUnder({ ctx, t }) { glow(ctx, 16, -30, 84, 0.7 * (1 - t), '255,190,110'); },
    cast({ ctx, t }) { // a whistle: three sharp arcs, and dust where Burr starts
      const p = out(held(t, 9));
      ctx.save(); ctx.translate(6, -36);
      for (let i = 0; i < 3; i++) swoosh(ctx, 30 + i * 18 + p * 36, -0.700, 0.700, (15 - i * 3) * (1 - t * 0.7), BRASS, 1, 0);
      ctx.restore();
      for (const s of [-1, 0, 1]) slit(ctx, 38 + p * 14, -60 + s * 9, -0.55 + s * 0.5, 13 * (1 - t), 3, BRASS);
      cloud(ctx, [0, 1, 2, 3].map((i) => [-10 + i * 12 - p * 18, 3 - (i % 2) * 6, 9 * (1 - t) + 0.500]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);
    },
  },
  barbs: {
    cast({ ctx, t }) { for (const s of [-1, 0, 1]) slit(ctx, 60 + out(t) * 24, -17 + s * (5 + t * 9), s * 0.24, 25 * (1 - t), 4.500 * (1 - t), RUST); },
    shot({ ctx, n, t, tail = 1 }) {
      ctx.translate(0, ((n % 3) - 1) * 9 * t); // all three from the crossbow, then apart
      poly(ctx, [[-14 - 64 * tail, 0], [-14, -5], [-14, 5]], RUST[1]); poly(ctx, [[-14 - 48 * tail, 0], [-14, -3], [-14, 3]], RUST[3]);
      stroke(ctx, [[-22, 0], [8, 0]], RUST[0], 6.500); stroke(ctx, [[-21, 0], [8, 0]], WOOD[3], 3);
      poly(ctx, [[26, 0], [0, -13], [6, -3], [6, 3], [0, 13]], RUST[0]); poly(ctx, [[22, 0], [4, -9], [9, 0]], '#ffffff'); poly(ctx, [[22, 0], [4, 9], [9, 0]], STEEL[2]);
      for (const x of [-4, -13]) for (const s of [-1, 1]) { poly(ctx, [[x + 7, 0], [x - 5, s * 9], [x, 0]], RUST[0]); poly(ctx, [[x + 5, 0], [x - 2.500, s * 6], [x + 1, 0]], RUST[2]); } // hooks
    },
    hit({ ctx, t, n }) {
      const p = out(held(t, 6)), y = -27 + ((n % 3) - 1) * 12;
      if (t < 0.7) burst(ctx, 5, y, 15 + p * 18, 6, [RUST[0], RUST[2], RUST[3], RUST[4]], n, 0.32);
      stroke(ctx, [[-30, y - 3], [3, y]], RUST[0], 6.500); stroke(ctx, [[-29, y - 3], [3, y]], WOOD[3], 3);
      poly(ctx, [[-22, y - 2], [-30, y - 10], [-37, y - 10], [-31, y - 3], [-37, y + 4], [-30, y + 4]], RUST[0]); poly(ctx, [[-25, y - 2.500], [-31, y - 7.500], [-33.500, y - 7.500], [-28, y - 3], [-33.500, y + 1.500], [-31, y + 1.500]], RUST[2]);
      scatter(5, t, 40, 36, (x, dy, a, i, s) => drop(ctx, 5 + x, y + dy, 3.800 * s, Math.atan2(dy, x), BLOOD));
    },
  },
  winter: {
    shot({ ctx, time }) { // cold runs over the ground in front of it
      const k = Math.floor(time * 14);
      glow(ctx, 0, 0, 38, 0.8, '132,168,255');
      for (let i = 4; i >= 0; i--) spike(ctx, -i * 16, 31, 25 - i * 4 + ((k + i) % 2) * 5, 6, 5, RIME);
      snowflake(ctx, 0, -4, 15, k * 0.5, RIME[0], '#ffffff', 2.800);
    },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 3));
      glow(ctx, 0, -20, radius * 1.4, 0.85 * (1 - t), '132,168,255');
      blob(ctx, 0, 6, radius * p + 2, 17, RIME[1]); blob(ctx, 0, 5.500, radius * p, 15, RIME[2]); blob(ctx, -radius * 0.1, 4, radius * p * 0.75, 9, RIME[3]);
      for (const i of [0, 6, 1, 5, 2, 4, 3]) spike(ctx, (i / 6 - 0.5) * 1.8 * radius, 6, (74 + pick(i + 2) * 46 - Math.abs(i - 3) * 11) * out(clamp(held(t, 12) * 4 - Math.abs(i - 3) * 0.14)), 15, (i - 3) * 8, RIME); // tall spikes behind the monsters
    },
    hit({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 3));
      for (let i = 0; i < 7; i++) spike(ctx, (i / 6 - 0.5) * 2 * radius, 9, (15 + pick(i) * 14) * p, 8, (i - 3) * 4, RIME);
      scatter(9, t, radius * 1.1, 84, (x, y, a, i, s) => (i % 2 ? shard(ctx, x, y - 18, a, 8 * s, 3 * s, RIME) : twinkle(ctx, x, y - 24, 9 * s, RIME[1], '#ffffff')));
    },
  },

  // ---------- witch: swamp green, plum and things that bubble ----------
  thorn: {
    cast({ ctx, t }) { if (t > 0.13) for (let i = 0; i < 5; i++) drop(ctx, 74 + out(t) * (10 + i * 8), -26 + (i - 2) * (5 + t * 8), 5 * (1 - t) + 0.5, (i - 2) * 0.3, VENOM); },
    shot({ ctx, time }) {
      const k = Math.floor(time * 14) % 2;
      for (let i = 1; i < 4; i++) drop(ctx, -26 - i * 15, (i % 2 ? 4 : -4) * (k ? 1 : -1), 5.500 - i, 0, VENOM);
      poly(ctx, [[34, 0], [4, -8], [-24, -7], [-16, 0], [-24, 7], [4, 8]], VENOM[0]);
      poly(ctx, [[30, 0], [4, -5.500], [-19, -4.500], [-12, 0]], VENOM[3]); poly(ctx, [[30, 0], [4, 5.500], [-19, 4.500], [-12, 0]], VENOM[1]);
      poly(ctx, [[34, 0], [12, -6.500], [16, 0], [12, 6.500]], PLUM[0]); poly(ctx, [[31, 0], [15, -4], [18, 0]], PLUM[3]); poly(ctx, [[31, 0], [15, 4], [18, 0]], PLUM[2]);
      for (const s of [-1, 1]) { poly(ctx, [[2, s * 4], [-13, s * 15], [-9, s * 4]], VENOM[0]); poly(ctx, [[-1, s * 4], [-9.500, s * 10.500], [-7, s * 4]], VENOM[2]); }
    },
    hit({ ctx, t }) { // it stays stuck for a moment
      const p = out(held(t, 6));
      if (t < 0.6) burst(ctx, 4, -27, 18 + p * 22, 7, [VENOM[1], VENOM[2], VENOM[3], VENOM[4]], 0.3, 0.38);
      poly(ctx, [[7, -26], [-32, -46], [-26, -38], [-34, -32]], VENOM[0]); poly(ctx, [[2, -28], [-26, -42], [-22, -37]], VENOM[3]); poly(ctx, [[2, -28], [-22, -37], [-28, -33]], VENOM[1]);
      scatter(7, t, 46, 44, (x, y, a, i, s) => drop(ctx, 4 + x, y - 24, 4.400 * s, Math.atan2(y, x), i % 3 ? VENOM : PLUM));
    },
  },
  toads: {
    castUnder({ ctx, t }) {
      const p = out(clamp(held(t, 10) * 2.5));
      glow(ctx, 0, -10, 96 * p, 0.7 * (1 - t), '160,235,70');
      hoop(ctx, 0, 4, 70 * p, 13 * p, 6 * (1 - t) + 1, VENOM);
      for (let i = 0; i < 5; i++) mushroom(ctx, Math.cos(Math.PI * (1.12 + i * 0.19)) * 66, 4 + Math.sin(Math.PI * (1.12 + i * 0.19)) * 12, 0.85 * out(clamp(t * 4 - i * 0.2)));
    },
    cast({ ctx, t }) { // a ring of mushrooms
      for (let i = 0; i < 6; i++) { const a = Math.PI * (0.02 + (i / 5) * 0.96); mushroom(ctx, Math.cos(a) * 66, 5 + Math.sin(a) * 13, (1 + (i % 2) * 0.25) * out(clamp(held(t, 12) * 4 - i * 0.2))); }
      for (let i = 0; i < 6; i++) petal(ctx, Math.sin(i * 2.300) * 58, -8 - ((t * 1.1 + i / 6) % 1) * 60, i + t * 5, 0.900 * (1 - t), VENOM[0], VENOM[3]);
    },
  },
  brew: {
    sky: true, // it flies its own arc, see shot
    shot({ ctx, t, far }) { // from the hand of the witch, high over the squad
      const at = (q) => [-far * (1 - q), -46 - Math.sin(q * Math.PI) * 78 + q * 30];
      for (let i = 4; i > 0; i--) bubble(ctx, ...at(Math.max(0, t - i * 0.05)), 7 - i, VENOM);
      ctx.translate(...at(t));
      flask(ctx, held(t, 10) * 9, '#c8f0e4', VENOM);
    },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 3));
      glow(ctx, 0, -14, radius * 1.200, 0.700 * (1 - t), '172,232,44');
      blob(ctx, 0, 6, radius * p + 2.500, 15, VENOM[0]); blob(ctx, 0, 5.500, radius * p, 13, VENOM[2]); blob(ctx, -radius * 0.140, 4, radius * p * 0.720, 7.500, VENOM[3]);
      if (t < 0.4) burst(ctx, 0, -20, 40 + out(held(t, 12)) * 60, 11, [VENOM[1], VENOM[2], VENOM[3]], 0.2, 0.55, 0.42);
    },
    hit({ ctx, t, radius }) {
      const p = out(clamp(t * 2.4));
      for (let i = 0; i < 10; i++) bubble(ctx, ((i + 0.5) / 5 - 1) * radius * p, -2 - pick(i * 3 + 1) * 58 * p - t * 18, (6 + pick(i + 5) * 11) * Math.sin(clamp(t * 1.1 + 0.15) * Math.PI), i % 4 ? VENOM : BOG); // foam that rises, swells and pops
      scatter(6, t, 64, 58, (x, y, a, i, s) => shard(ctx, x, y - 16, a, 8 * s, 3 * s, ['#2c5a54', '', '#a4e0d0', '#ffffff'])); // glass
    },
  },
  hex: {
    castUnder({ ctx, t }) {
      const p = out(clamp(held(t, 9) * 2.2));
      for (let i = 0; i < 3; i++) hoop(ctx, 36, -54, (13 + i * 11) * p, (13 + i * 11) * p, 4.500 * (1 - t) + 0.500, PLUM);
      for (let i = 0; i < 5; i++) { const a = i * 1.260 + t * 4; petal(ctx, 36 + Math.cos(a) * 30 * p, -54 + Math.sin(a) * 30 * p, a, 1.100 * (1 - t), PLUM[0], PLUM[3]); }
    },
    shot({ ctx, time }) { // a small eye that flies ahead
      const k = Math.floor(time * 14);
      glow(ctx, 0, 0, 32, 0.8, '178,92,214');
      for (let i = 4; i > 0; i--) flameTail(ctx, -i * 11, ((k + i) % 2 ? 4 : -4), 8 - i * 1.500);
      eye(ctx, 0, 0, 17, k % 7 === 6 ? 0.3 : 1, PLUM);
    },
    hitUnder({ ctx, t }) {
      const f = held(t, 12);
      glow(ctx, 0, -30, 90, 0.9 * Math.sin(clamp(t * 1.3 + 0.15) * Math.PI), '178,92,214');
      hoop(ctx, 0, 5, 64 * (1 - f * 0.4), 13 * (1 - f * 0.4), 5, PLUM);
      if (f < 0.5) burst(ctx, 0, -84, 40 + out(f) * 44, 14, [PLUM[1], PLUM[2]], 0.1, 0.62, 0.75);
    },
    hit({ ctx, t }) {
      const f = held(t, 14), open = out(clamp(f * 4)) * (1 - clamp(f * 3 - 2)), y = -98 + out(clamp(f * 1.600)) * 22;
      if (open > 0.02) eye(ctx, 0, y, 46, open, PLUM);
      for (let i = 0; i < 5; i++) slit(ctx, (i - 2) * 16, y + 38 + ((t * 80 + i * 9) % 30), Math.PI / 2, 11, 3.200, PLUM); // the weight
    },
  },
  boil: {
    cast({ ctx, t }) { for (let i = 0; i < 6; i++) bubble(ctx, 38 + Math.sin(i * 2.4) * 18, -54 - out(t) * (14 + i * 8), (4 + pick(i) * 4) * (1 - t) + 0.5, i % 3 ? BOG : VENOM); },
    hitUnder({ ctx, t }) { glow(ctx, 0, -28, 104, 0.9 * (1 - t), '96,214,72'); if (t > 0.28 && t < 0.75) burst(ctx, 0, -30, 48 + out(clamp((held(t, 12) - 0.28) * 2)) * 52, 12, [BOG[1], BOG[2], BOG[3]], 0.2, 0.5); },
    hit({ ctx, t }) { // swells, then bursts
      const f = held(t, 14), swell = out(clamp(f * 3.4)), gone = clamp((f - 0.28) * 1.5);
      if (!gone) for (const [x, y, r] of [[-24, -14, 17], [26, -54, 11], [17, -24, 24], [-6, -48, 18]]) bubble(ctx, x, y, r * swell, BOG);
      else {
        const p = out(gone);
        hoop(ctx, 0, -30, 24 + p * 64, 20 + p * 48, 9 * (1 - gone) + 0.5, BOG);
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2, far = 26 + p * (38 + pick(i) * 40); drop(ctx, Math.cos(a) * far, -30 + Math.sin(a) * far * 0.8 + gone * gone * 34, (5 + pick(i + 3) * 4) * (1 - gone) + 0.500, a, i % 3 ? BOG : SUN); }
      }
    },
  },
  croak: {
    castUnder({ ctx, t }) { const p = out(held(t, 9)); for (let i = 0; i < 3; i++) hoop(ctx, 34, -54, 16 + p * (28 + i * 16), 12 + p * (21 + i * 11), (5 - i) * (1 - t) + 0.500, POND); },
    hitUnder({ ctx, t, radius }) {
      const f = held(t, 12), p = out(clamp(f * 2.200));
      blob(ctx, 0, 6, radius * 0.800 * p, 13 * p, 'rgba(30,24,22,.75)');
      cracks(ctx, t, radius * 0.950 * p, 6, POND, 21);
      for (let i = 0; i < 3; i++) { const q = out(clamp(f * 2 - i * 0.220)); hoop(ctx, 0, 5, radius * q, 17 * q, q && 8 * (1 - q) + 1, POND); }
    },
    hit({ ctx, t, radius }) {
      const f = held(t, 12), p = out(clamp(f * 1.700));
      for (let i = 0; i < 5; i++) spike(ctx, (i / 4 - 0.5) * 1.900 * radius, 8, (20 + pick(i + 7) * 22) * out(clamp(f * 4)) * (1 - clamp((f - 0.6) * 3)), 11, (i - 2) * 9, MUD);
      for (let i = 0; i < 13; i++) { // mud and water jump up and fall
        const a = -Math.PI * ((i + 0.5) / 13), up = Math.sin(clamp(t * 1.150) * Math.PI);
        drop(ctx, Math.cos(a) * radius * (0.600 + pick(i * 3) * 0.400) * p, Math.sin(a) * 104 * (0.250 + pick(i * 5 + 2) * 0.750) * up, 4.500 + pick(i) * 5, t < 0.43 ? a : Math.PI - a + 0.001, i % 3 === 1 ? POND : MUD);
      }
    },
  },
};
function flameTail(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.rotate(-Math.PI / 2); flame(ctx, 0, 0, s * 3, s, PLUM); ctx.restore(); }
