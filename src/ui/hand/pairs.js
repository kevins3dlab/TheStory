// What it looks like when two things of one hero work together, see rules/pairs.js. Drawn by hand.
// Each one starts at its own place on the ground, up is negative. e: the effect, t: from 0 to 1.
import { glow } from '../sprites.js';
import { blob, burst, clamp, hoop, out, pick, puff, shard, slit, spike, swoosh, twinkle } from './brushes.js';
import { RAMPS } from './skills.js';
import { bubble, drop, eye, MORE_RAMPS } from './skills-more.js';

const { GOLD, STEEL, ICE, NIGHT, VIOLET } = RAMPS;
const { BLOOD, BOG, PLUM, VENOM } = MORE_RAMPS;
const LIGHT = ['#2a5a9a', '#78b8e8', '#c4ecff', '#f0fbff', '#ffffff'];

// Something small flies in a bow from one monster to the next, with a tail. Calls draw at each place, the first is the head.
const fly = (e, t, count, draw) => {
  for (let i = count - 1; i >= 0; i--) {
    const q = clamp(t * 1.7 - i * 0.06);
    draw(e.to * q, -30 - Math.sin(q * Math.PI) * 46, i, q);
  }
};

export const PAIRS = {
  // The road breaks open to both sides, higher the more was stored.
  shockwave(ctx, e, t) {
    const big = 0.55 + e.part * 0.45;
    const front = out(clamp(t * 1.5)) * e.radius;
    glow(ctx, 0, -20, 120 * big, 0.8 * (1 - t), '255,200,90');
    hoop(ctx, 0, 2, front, 17, 9 * (1 - t) + 0.5, GOLD);
    hoop(ctx, 0, 2, front * 0.72, 12, 5 * (1 - t) + 0.5, STEEL);
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const at = (i + 1) / 5 * e.radius;
      const grown = clamp((front - at + 34) / 34) * (1 - t * 0.7);
      if (grown > 0.05) spike(ctx, side * at, 5, (20 + i * 7) * big * grown, 9, side * 11, i % 2 ? GOLD : STEEL);
    }
    if (t < 0.4) burst(ctx, 0, -26, 58 * big * (0.6 + t), 10, [GOLD[2], GOLD[3], GOLD[4]], 0.15, 0.35);
  },
  // The bubble of light flies apart in curved pieces.
  shieldburst(ctx, e, t) {
    const p = out(t);
    glow(ctx, 0, -32, e.radius * 0.9, 0.8 * (1 - t), '190,232,255');
    hoop(ctx, 0, 0, e.radius * p, 13 * p, 5 * (1 - t) + 0.5, LIGHT);
    for (let i = 0; i < 6; i++) { // big curved pieces, up and to the sides
      const a = Math.PI + (i / 5) * Math.PI;
      const far = 4 + p * (e.radius - 36) * (0.8 + pick(i) * 0.2);
      ctx.save(); ctx.translate(Math.cos(a) * far, -26 + Math.sin(a) * far * 0.8);
      swoosh(ctx, 38, a - 0.3, a + 0.3, 17 * (1 - t * 0.8), LIGHT, 1.05, 0);
      ctx.restore();
    }
    if (t < 0.35) burst(ctx, 0, -32, 40 + t * 60, 8, [LIGHT[2], LIGHT[3], LIGHT[4]], 0.2, 0.3);
    for (let i = 0; i < 5; i++) twinkle(ctx, Math.cos(i * 2.4) * e.radius * p * 0.8, -34 + Math.sin(i * 2.4) * 44 * p, 9 * (1 - t), LIGHT[1], '#ffffff');
  },
  // The sight leaves the fallen monster and finds the next.
  markjump(ctx, e, t) {
    fly(e, t, 5, (x, y, i, q) => {
      if (i) return blob(ctx, x, y, 4.5 - i * 0.7, 4.5 - i * 0.7, i % 2 ? '#ffa53d' : '#ffe0a0');
      const r = 13 + q * 7;
      for (const [w, color] of [[7, '#3a1c14'], [3.5, '#ffa53d']]) {
        ctx.strokeStyle = color; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + q * 3; ctx.moveTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5)); ctx.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6)); }
        ctx.stroke();
      }
      blob(ctx, x, y, 3.5, 3.5, '#fff0c9');
    });
  },
  // The eye of the hex blinks and moves on.
  hexjump(ctx, e, t) {
    fly(e, t, 6, (x, y, i, q) => {
      if (i) return twinkle(ctx, x + Math.sin(i * 3) * 7, y + Math.cos(i * 3) * 7, 9 - i, PLUM[1], PLUM[3]);
      glow(ctx, x, y, 34, 0.7 * (1 - t), '180,92,220');
      eye(ctx, x, y, 17, q < 0.5 ? 0.35 + q : 1, PLUM);
    });
  },
  // Red gusts that drag a monster along. e.to: where it ends, from here.
  pull(ctx, e, t) {
    const way = Math.sign(e.to) || 1;
    for (const [y, late] of [[-12, 0.1], [-28, 0], [-44, 0.2]]) {
      const q = clamp(t * 1.5 - late);
      slit(ctx, e.to * q - way * 14, y, 0, 26 * (1 - t) + 3, 4 * (1 - t), BLOOD);
    }
    for (let i = 0; i < 3; i++) puff(ctx, e.to * out(t) - way * (10 + i * 13), 1, 7 * (1 - t) - i, MORE_RAMPS.MUD);
  },
  // The cut of the shadow. radius: more than 0 when it turns around itself.
  twin(ctx, e, t) {
    const p = out(clamp(t * 2));
    const cols = e.solid ? VIOLET : NIGHT;
    if (e.radius) return swoosh(ctx, e.radius, 0.4, 0.4 + p * 5.4, 15 * (1 - t), cols, 0.32);
    ctx.scale(e.dir, 1);
    slit(ctx, 0, -28, -0.75, (e.solid ? 40 : 28) * p, (e.solid ? 7 : 4.5) * (1 - t) + 0.4, cols);
    if (e.solid) for (let i = 0; i < 4; i++) shard(ctx, (i - 1.5) * 13 * (0.5 + p), -28 - (i - 1.5) * 12 * (0.5 + p), i * 2 + t * 3, 7 * (1 - t), 2.4, VIOLET);
  },
  // A toadling goes off in a splash of green.
  toadburst(ctx, e, t) {
    const p = out(t);
    glow(ctx, 0, -12, e.radius, 0.7 * (1 - t), '150,235,70');
    hoop(ctx, 0, 3, e.radius * p, 12 * p, 6 * (1 - t) + 0.5, VENOM);
    if (t < 0.35) burst(ctx, 0, -16, 26 + t * 50, 9, [BOG[1], BOG[2], VENOM[3]], 0.3, 0.45);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + (i / 8) * 0.84), far = e.radius * 0.8 * p * (0.6 + pick(i) * 0.4);
      drop(ctx, Math.cos(a) * far, -10 + Math.sin(a) * far * 0.8 + t * t * 46, 5.5 * (1 - t * 0.6), a + t * 1.4 * Math.sign(Math.cos(a) || 1), i % 2 ? VENOM : BOG);
    }
    for (let i = 0; i < 4; i++) bubble(ctx, (i - 1.5) * 19, -8 - t * (34 + pick(i) * 28), 6 * (1 - t), VENOM);
  },
};

// What Stand Firm has stored: light that fills a ring at the feet of the fighter. part: from 0 to 1.
export function drawStore(ctx, part, time) {
  const beat = part >= 1 ? 0.2 + Math.sin(time * 8) * 0.2 : 0;
  glow(ctx, 0, -8, 40 + part * 18, 0.25 + part * 0.35 + beat, '255,200,90');
  for (const [w, color, to] of [[7, GOLD[0], 1], [3, '#5a6a94', 1], [4.5, part >= 1 ? GOLD[3] : GOLD[2], part]]) {
    ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(0, 3, 31, 8, 0, Math.PI / 2, Math.PI / 2 + Math.max(0.02, to) * Math.PI * 2); ctx.stroke();
  }
}

// The next hit out of the smoke will be a big one: the blade glints.
export const drawAmbush = (ctx, time) => twinkle(ctx, 25, -24, 11 + Math.sin(time * 9) * 3, VIOLET[1], ICE[4]);
