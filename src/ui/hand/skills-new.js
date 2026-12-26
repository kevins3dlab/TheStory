// The skills at level 16, drawn by hand, and what of them stays in the fight for a while: the lantern, the net and the frog.
// The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, dart, held, hoop, out, petal, pick, poly, puff, shard, slit, snowflake, spike, stroke, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter, shieldShape } from './skills.js';
import { drop, MORE_RAMPS } from './skills-more.js';
import { pen } from './pen.js';
import { axe } from './berserker.js';

const TAU = Math.PI * 2;
const { STEEL, SUN, ICE, PEARL } = RAMPS;
const { BRASS, WOOD, PLUM, COLD, BLOOD } = MORE_RAMPS;
// line, deep, base, light, white
const TIN = ['#1a2c58', '#3f68ac', '#76a6de', '#cfe4fb', '#ffffff'];
const GLASS = ['#164a72', '#2c92c0', '#74d8f0', '#d2fbff', '#ffffff'];
const HEMP = ['#4a2e14', '#8f6a30', '#d2ac62', '#f6dfa4', '#ffffff'];
const WINE = ['#4e0c3c', '#a01e64', '#e84a92', '#ffb4d2', '#ffffff'];
const FROG = ['#143c22', '#3a9a3c', '#7ede4e', '#d0ff94', '#ffffff'];
const CORD = ['#4c1e14', '#9c4c26', '#de8c48', '#ffd098', '#ffffff'];
export const NEW_RAMPS = { TIN, GLASS, HEMP, WINE, FROG, CORD };

// The shield, seen while it turns. k: 1 is the front, 0 the edge.
export function flyingShield(ctx, k, size = 0.62) {
  ctx.save(); ctx.scale(Math.max(0.16, Math.abs(k)), 1);
  shieldShape(ctx, 0, 0, size, TIN);
  ctx.restore();
}
// A lantern of ice: a cold flame behind clear glass, icicles below. The top of its chain is at (0, -34).
export function iceLamp(ctx, s = 1) {
  ctx.save(); ctx.scale(s, s);
  stroke(ctx, [[0, -34], [0, -17]], GLASS[0], 4); stroke(ctx, [[0, -34], [0, -17]], GLASS[3], 1.6);
  for (const [x, h] of [[-7, 10], [0, 16], [7, 9]]) { poly(ctx, [[x - 4, 13], [x + 4, 13], [x, 16 + h]], GLASS[0]); poly(ctx, [[x - 2.4, 13], [x + 2.4, 13], [x, 12 + h]], GLASS[3]); }
  poly(ctx, [[-8, -18], [8, -18], [15, -8], [13, 10], [8, 16], [-8, 16], [-13, 10], [-15, -8]], GLASS[0]);
  poly(ctx, [[-7, -14], [7, -14], [12, -7], [10.5, 9], [6.5, 13], [-6.5, 13], [-10.5, 9], [-12, -7]], GLASS[2]);
  poly(ctx, [[-5, -13], [2, -13], [4, 0], [2, 12], [-5, 12], [-8, 8], [-9, -6]], GLASS[3]);
  poly(ctx, [[0, -11], [5, 1], [2.5, 8], [-2.5, 8], [-5, 1]], '#ffffff');
  poly(ctx, [[-13, -15], [13, -15], [7, -21], [-7, -21]], GLASS[0]); poly(ctx, [[-9.5, -16.5], [9.5, -16.5], [6, -19.5], [-6, -19.5]], ICE[2]);
  poly(ctx, [[-10, 11], [10, 11], [8, 16], [-8, 16]], GLASS[0]); poly(ctx, [[-7.5, 12.3], [7.5, 12.3], [6.5, 14.5], [-6.5, 14.5]], ICE[2]);
  ctx.restore();
}
// The lantern as it hangs over the road, with its light on the ground. grown: 0 to 1, when it comes and goes.
export function hangLantern(ctx, { radius, time = 0, grown = 1, calm = false }) {
  const sway = calm ? 0 : Math.sin(time * 1.8), high = -128 + sway * 2.5;
  glow(ctx, 0, 0, radius, 0.55 * grown, '110,214,240');
  ctx.save(); ctx.globalAlpha *= 0.3 * grown;
  poly(ctx, [[-9, high + 8], [9, high + 8], [radius * 0.86, 4], [-radius * 0.86, 4]], GLASS[3]); // the light falls down
  ctx.restore();
  hoop(ctx, 0, 5, radius * grown, 13 * grown, 2.5, GLASS);
  for (let i = 0; i < 7; i++) { // snow in the light
    const q = calm ? (i * 0.37) % 1 : (time * 0.32 + i * 0.37) % 1;
    const x = (pick(i + 3) - 0.5) * 1.7 * radius * (0.25 + q * 0.75) + (calm ? 0 : Math.sin(time * 2 + i) * 4);
    if (i !== 3) twinkle(ctx, x, high + 24 + q * 100, 4.5 * grown * Math.sin(q * Math.PI) + 0.5, GLASS[1], '#ffffff');
    else snowflake(ctx, x, high + 24 + q * 100, 6 * grown * Math.sin(q * Math.PI) + 0.5, i + q * 2, GLASS[0], '#ffffff', 1.6);
  }
  ctx.save(); ctx.translate(0, high); ctx.rotate(sway * 0.07); glow(ctx, 0, 0, 44, 0.9 * grown, '150,240,255'); iceLamp(ctx, 1.2 * grown + 0.01); ctx.restore();
}
// A net thrown over something wide and high: it hangs like cloth, with loops between the weights on the ground.
export function netOver(ctx, wide, high, cols = HEMP) {
  const w = wide / 2, KNOTS = wide > 90 ? 7 : 5, ROWS = wide > 90 ? 4 : 3; // wide holes on a small monster, so its face can be seen
  // Knot k of row r. The top is round and narrow, the rows below hang a little lower between the weights.
  const knot = (r, k) => {
    const down = r / ROWS, side = (k / (KNOTS - 1)) * 2 - 1;
    const half = w * (0.5 + 0.5 * Math.sin(down * Math.PI / 2));
    return [side * half, 4 - high * (1 - down) * (1 - side * side * 0.42 * (1 - down)) - (r === ROWS && k % 2 ? high * 0.1 : 0)];
  };
  const threads = [];
  for (let k = -ROWS; k < KNOTS + ROWS; k++) for (const lean of [-1, 1]) { // the threads run crosswise, so the holes are diamonds
    const way = [];
    for (let r = 0; r <= ROWS; r++) { const at = k + r * lean; if (at >= 0 && at < KNOTS) way.push(knot(r, at)); }
    if (way.length > 1) threads.push(way);
  }
  const row = (r) => Array.from({ length: KNOTS }, (_, k) => knot(r, k));
  const side = (k) => Array.from({ length: ROWS + 1 }, (_, r) => knot(r, k));
  threads.push([...side(0).reverse(), ...row(0), ...side(KNOTS - 1)], row(ROWS));
  ctx.beginPath(); // all threads in one go, so many nets at once stay quick to draw
  for (const way of threads) way.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (const [color, width] of [[cols[0], 3.2], [cols[3], 1.4]]) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  for (let k = 0; k < KNOTS; k += 2) { const [x] = knot(ROWS, k); blob(ctx, x, 5, 5, 4.5, cols[0]); blob(ctx, x, 4.5, 3.4, 3, BRASS[2]); blob(ctx, x - 1, 3.5, 1.2, 1, BRASS[4]); }
}
// What became of a monster: a small, puzzled frog. It looks to the right. hop: 0 on the ground, 1 in the air.
export function paintFrog(ctx, { hop = 0, blink = false } = {}) {
  const y = -hop * 13, long = 1 + hop * 0.12;
  ctx.save(); ctx.translate(0, y); ctx.scale(2 - long, long);
  for (const [k, color] of [[1.6, FROG[0]], [0, FROG[1]]]) { // back leg, then the front one
    blob(ctx, -12, -6 + hop * 4, 9 + k, 6.5 + k, color); poly(ctx, [[-18 - k, 1 + hop * 9 + k], [-12, -5], [-2 + k, 1 + hop * 6 + k]], color);
  }
  blob(ctx, 0, -13, 18.5, 13.8, FROG[0]); blob(ctx, 0, -13, 17, 12.3, FROG[2]);
  blob(ctx, 5, -8, 11, 7, FROG[3]); blob(ctx, -7, -19, 4, 2.6, FROG[1]); blob(ctx, -12, -13, 2.6, 2, FROG[1]);
  for (const x of [-2, 11]) { // eyes that stand out, one a little bigger
    const r = x > 0 ? 7 : 6.2;
    blob(ctx, x, -25, r + 1.5, r + 1.5, FROG[0]); blob(ctx, x, -25, r, r, FROG[2]);
    if (blink) stroke(ctx, [[x - 4, -25], [x + 4, -24]], FROG[0], 2);
    else { blob(ctx, x + 0.5, -25, r * 0.74, r * 0.78, '#fffbe0'); blob(ctx, x + 2, -24.5, r * 0.36, r * 0.52, '#16202b'); blob(ctx, x + 1.2, -26.5, 1.2, 1.2, '#ffffff'); }
  }
  stroke(ctx, [[-1, -13], [4, -10.5], [9, -12], [14, -14.5]], FROG[0], 2.2); // not happy about it
  blob(ctx, -2, -15, 2.6, 1.7, '#ff9d8a'); blob(ctx, 14.5, -17, 2, 1.5, '#ff9d8a');
  for (const [k, color] of [[1.5, FROG[0]], [0, FROG[2]]]) for (const x of [2, 12]) { poly(ctx, [[x - 2 - k, -6], [x + 2 + k, -6], [x + 5 + k, 1 + hop * 5 + k], [x - 3 - k, 1 + hop * 5 + k]], color); }
  ctx.restore();
}
const knife = (ctx, x, y, turn, s = 1) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  poly(ctx, [[25, 0], [6, -5.5], [-2, -5], [-2, 5], [6, 5.5]], STEEL[0]); poly(ctx, [[22, 0], [6, -3.6], [0, -3.2], [0, 0]], '#ffffff'); poly(ctx, [[22, 0], [6, 3.6], [0, 3.2], [0, 0]], STEEL[2]);
  poly(ctx, [[0, -7], [-4, -7], [-4, 7], [0, 7]], WINE[0]); stroke(ctx, [[-4, 0], [-14, 0]], WINE[0], 6); stroke(ctx, [[-4, 0], [-13, 0]], WINE[2], 3.2);
  ctx.restore();
};
const dust = (ctx, x, t, wide, count = 6) => cloud(ctx, Array.from({ length: count }, (_, i) => [x + ((i + 0.5) / count - 0.5) * 2 * wide * out(t), 3 - (i % 2) * 8 * out(t), (10 - (i % 3) * 2) * (1 - t) + 0.5]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);

export const NEW_SHAPES = {
  shieldThrow: {
    cast({ ctx, t }) {
      const p = out(clamp(held(t, 9) * 2.4));
      ctx.translate(8, -30);
      swoosh(ctx, 58, -2.2, -2.2 + p * 2.6, 24 * (1 - t), TIN, 0.7);
      if (t < 0.5) burst(ctx, 34, 0, 14 + p * 22, 8, [TIN[1], TIN[2], TIN[3], '#ffffff'], 0.2, 0.36);
    },
    shot({ ctx, time, still, tail = 1 }) { // still: it jumps back, so it has no trail
      if (!still) { poly(ctx, [[-6 - 80 * tail, -3 * tail], [-6, -17], [-6, 17]], TIN[1]); poly(ctx, [[-6 - 60 * tail, 0], [-6, -10], [-6, 10]], TIN[3]); }
      flyingShield(ctx, Math.cos(time * 26));
    },
    hit({ ctx, t }) {
      const p = out(held(t));
      if (t < 0.65) burst(ctx, 0, -28, 26 + p * 30, 8, [TIN[0], SUN[2], SUN[3], '#ffffff'], 0.3, 0.38);
      hoop(ctx, 0, -28, 14 + p * 32, 14 + p * 32, 8 * (1 - t) + 0.5, TIN);
      scatter(7, t, 58, 50, (x, y, a, i, s) => shard(ctx, x, y - 24, a, 9 * s, 3.2 * s, i % 2 ? SUN : STEEL));
    },
  },
  iceLantern: {
    cast({ ctx, t }) {
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 3; twinkle(ctx, 34 + Math.cos(a) * (12 + out(t) * 26), -56 + Math.sin(a) * (10 + out(t) * 20), 8 * (1 - t) + 1, GLASS[1], '#ffffff'); }
    },
    shot({ ctx, time }) {
      for (let i = 1; i < 5; i++) twinkle(ctx, -i * 15, Math.sin(time * 14 + i) * 5, 9 - i * 1.5, GLASS[1], '#ffffff');
      glow(ctx, 0, 0, 40, 0.8, '150,240,255'); iceLamp(ctx, 0.85);
    },
    hitUnder({ ctx, t, radius }) { const p = out(clamp(held(t, 10) * 2)); glow(ctx, 0, -50, radius, 0.8 * (1 - t), '110,214,240'); hoop(ctx, 0, 5, radius * p, 14 * p, 9 * (1 - t) + 1, GLASS); },
    hit({ ctx, t, radius }) { // the light opens
      if (t < 0.6) burst(ctx, 0, -124, 26 + out(held(t)) * 40, 12, [GLASS[1], GLASS[2], GLASS[3]], 0.2, 0.3, 1);
      for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * 1.7 * radius * out(t), y = -84 + t * 76 + (i % 3) * 9; if (i === 3) snowflake(ctx, x, y, 11 * (1 - t) + 1, t * 3, GLASS[0], '#ffffff', 2); else twinkle(ctx, x, y, 9 * (1 - t) + 1, GLASS[1], '#ffffff'); }
    },
  },
  netArrow: {
    cast({ ctx, t }) { const p = out(t); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; slit(ctx, 40 + Math.cos(a) * p * 26, -30 + Math.sin(a) * (10 + p * 20), a, 13 * (1 - t) + 1, 3.5 * (1 - t), HEMP); } },
    shot({ ctx, time }) { // the net is still rolled up behind the head
      dart(ctx, 26, 0, 0, 64, HEMP, 14);
      const k = Math.floor(time * 14) % 2 ? 2 : -2;
      blob(ctx, -4, 0, 14, 10, HEMP[0]); blob(ctx, -4, 0, 12, 8.3, HEMP[2]);
      for (const s of [-1, 1]) stroke(ctx, [[-14, s * 4], [-4, -s * 6], [6, s * 4]], HEMP[0], 1.8);
      for (const [x, y] of [[-22, 8 + k], [-26, -7 - k]]) { stroke(ctx, [[-12, 0], [x, y]], HEMP[1], 2.4); blob(ctx, x, y, 4.2, 4.2, BRASS[0]); blob(ctx, x, y, 2.8, 2.8, BRASS[2]); }
    },
    hit({ ctx, t, radius }) { // it opens in the air and comes down
      const f = held(t, 12), open = out(clamp(f * 3)), fall = clamp(f * 3.2 - 0.7);
      ctx.save(); ctx.translate(0, -58 * (1 - fall)); netOver(ctx, radius * 1.8 * open + 6, 20 + 52 * open - fall * 14); ctx.restore();
      if (fall >= 1) dust(ctx, 0, clamp((t - 0.5) * 2), radius);
    },
  },
  fanOfKnives: {
    castUnder({ ctx, t }) { if (t < 0.5) burst(ctx, 14, -34, 34 + out(held(t)) * 40, 9, [WINE[1], WINE[2], WINE[3]], 0.2, 0.3); },
    cast({ ctx, t, far }) { // seven knives, open like a fan
      const p = out(clamp(held(t, 14) * 1.7));
      if (t < 0.8) for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.17 - 0.05, d = 34 + p * (Math.max(70, far) + 24);
        const x = 6 + Math.cos(a) * d, y = -32 + Math.sin(a) * d * 0.62;
        if (i % 2) slit(ctx, x - Math.cos(a) * 30, y - Math.sin(a) * 19, a * 0.62, 26 * (1 - p * 0.6), 3, WINE);
        knife(ctx, x, y, a * 0.62, 0.85);
      }
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 6; i++) slit(ctx, (i / 5 - 0.5) * 1.7 * radius + t * 8, -18 - (i % 3) * 14, (i - 2.5) * 0.16, 24 * out(clamp(t * 5)) * (1 - t * 0.4), 5.5 * (1 - t), WINE);
      scatter(9, t, radius, 58, (x, y, a, i, s) => drop(ctx, x, y - 18, 4.4 * s, Math.atan2(y, x), i % 3 ? BLOOD : WINE));
    },
  },
  leap: {
    castUnder({ ctx, t }) { dust(ctx, 0, t, 44); },
    cast({ ctx, t, far }) { // the way through the air
      const p = out(clamp(held(t, 12) * 2.2)), fade = 1 - clamp(t * 1.5 - 0.4);
      if (fade > 0.04) for (const [up, w, cols] of [[96, 13, COLD], [74, 6, BLOOD]]) {
        const way = Array.from({ length: 10 }, (_, i) => { const q = p * (0.25 + (i / 9) * 0.75); return [far * q, -26 - Math.sin(q * Math.PI) * up]; });
        stroke(ctx, way, cols[0], (w + 4) * fade); stroke(ctx, way, cols[2], w * fade); stroke(ctx, way.slice(3), cols[4], w * 0.35 * fade);
      }
    },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 10) * 2.4));
      hoop(ctx, 0, 5, radius * p, 16 * p, 10 * (1 - t) + 0.5, COLD);
      if (t < 0.6) burst(ctx, 0, -14, 40 + p * 46, 11, [COLD[1], COLD[2], COLD[3]], 0.1, 0.44, 0.8);
    },
    hit({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 4)) * (1 - clamp(t * 2.6 - 1.5));
      for (let i = 0; i < 4; i++) spike(ctx, (i / 3 - 0.5) * 1.7 * radius, 7, (20 + pick(i + 4) * 16) * p, 9, (i - 1.5) * 13, ['#2a1c14', '#5c4230', '#8a6644', '#bc9468', '#e8cca0']);
      dust(ctx, 0, t, radius, 6);
      scatter(6, t, radius, 74, (x, y, a, i, s) => shard(ctx, x, y - 10, a, 9 * s, 3.4 * s, i % 3 ? WOOD : COLD));
    },
  },
  smallAndGreen: {
    cast({ ctx, t }) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 5; petal(ctx, 36 + Math.cos(a) * 26 * out(t), -56 + Math.sin(a) * 24 * out(t), a, 1.1 * (1 - t) + 0.1, i % 2 ? PLUM[0] : FROG[0], i % 2 ? PLUM[3] : FROG[3]); } },
    shot({ ctx, time }) { // a green star with a tail of petals
      for (let i = 1; i < 5; i++) petal(ctx, -i * 14, Math.sin(time * 16 + i * 1.5) * 7, i + time * 8, 1.2 - i * 0.18, i % 2 ? PLUM[0] : FROG[0], i % 2 ? PLUM[3] : FROG[3]);
      glow(ctx, 0, 0, 34, 0.8, '126,222,78'); burst(ctx, 0, 0, 17, 5, [FROG[0], FROG[2], FROG[3], '#ffffff'], time * 9, 0.5, 1);
    },
    hit({ ctx, t }) { // a big puff, and stars
      const p = out(clamp(held(t, 10) * 2));
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.4; puff(ctx, Math.cos(a) * 34 * p, -26 + Math.sin(a) * 24 * p - t * 12, (19 - (i % 3) * 3) * (1 - t) + 0.5, i % 3 ? FROG : PLUM); }
      if (t < 0.4) burst(ctx, 0, -26, 30 + p * 26, 9, [FROG[1], FROG[2], FROG[3], '#ffffff'], 0.2, 0.4, 1);
      scatter(7, t, 62, 60, (x, y, a, i, s) => burst(ctx, x, y - 26, 8 * s, 5, i % 2 ? [PLUM[0], PLUM[3], '#ffffff'] : [FROG[0], SUN[3], '#ffffff'], a, 0.46, 1));
    },
  },
  netSnare: {
    cast({ ctx, t }) { const p = out(clamp(held(t, 9) * 2)); ctx.translate(10, -62); swoosh(ctx, 54, -2.6, -2.6 + p * 3, 16 * (1 - t), CORD, 0.6); },
    shot({ ctx, time }) { // whirling, with its weights outside
      for (let i = 0; i < 5; i++) { const a = time * 13 + (i / 5) * TAU, x = Math.cos(a) * 27, y = Math.sin(a) * 19; stroke(ctx, [[0, 0], [x, y]], CORD[0], 4); stroke(ctx, [[0, 0], [x, y]], CORD[3], 1.8); blob(ctx, x, y, 5, 5, BRASS[0]); blob(ctx, x, y, 3.4, 3.4, BRASS[2]); }
      hoop(ctx, 0, 0, 15, 10.5, 2, CORD);
    },
    hit({ ctx, t, radius }) { // wide open, then pulled shut
      const f = held(t, 12), open = out(clamp(f * 4)) * (1 - 0.62 * out(clamp(f * 2.4 - 0.7)));
      netOver(ctx, radius * 2 * open + 8, 40 + 18 * open, CORD);
      if (f > 0.3) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) slit(ctx, s * radius * (1.1 - f * 0.7) + s * i * 6, -8 - i * 17, 0, 17 * (1 - t) + 2, 4 * (1 - t), CORD); // everything rushes to the middle
      dust(ctx, 0, t, radius * 0.7, 5);
    },
  },
};

const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
// The icons, on a grid of 48 by 48, see icons.js.
export const NEW_PICTURES = {
  shieldThrow: [TIN, (c) => { put(c, 27, 24, -0.4, 1, () => { poly(c, [[-34, 0], [0, -19], [0, 19]], TIN[1]); poly(c, [[-26, 0], [0, -11], [0, 11]], TIN[3]); }); put(c, 29, 23, 0.3, 1, () => flyingShield(c, 0.94, 0.62)); burst(c, 42, 10, 7, 5, [SUN[0], SUN[2], SUN[4]], 0.2, 0.45, 1); }],
  iceLantern: [GLASS, (c) => { burst(c, 24, 25, 32, 10, [GLASS[1], GLASS[2]], 0.2, 0.42, 1); put(c, 24, 25, 0.08, 1.08, () => iceLamp(c)); snowflake(c, 8, 38, 6, 0.3, GLASS[0], '#ffffff', 1.8); snowflake(c, 41, 12, 5, 0.6, GLASS[0], '#ffffff', 1.6); }],
  netArrow: [HEMP, (c) => { put(c, 22, 43, 0, 1, () => netOver(c, 38, 34)); dart(c, 44, 5, -0.785, 34, PEARL, 6); }],
  fanOfKnives: [WINE, (c) => { burst(c, 7, 41, 44, 11, [WINE[1], WINE[2]], 0.1, 0.5, 1); for (const a of [-1.5, -1.14, -0.785, -0.43, -0.07]) knife(c, 9 + Math.cos(a) * 17, 39 + Math.sin(a) * 17, a, 0.72); }],
  leap: [COLD, (c) => { burst(c, 34, 41, 19, 9, [COLD[1], BLOOD[2], BLOOD[3]], 0.2, 0.46, 0.8); const way = Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [5 + q * 28, 38 - Math.sin(q * Math.PI * 0.94) * 31 + q * 2]; }); stroke(c, way, COLD[0], 10); stroke(c, way, COLD[2], 6.5); stroke(c, way.slice(3), '#ffffff', 2.4); put(c, 27, 22, 0, 0.5, () => axe(pen(c, { lw: 1.5 }), 0, 0, 1.15)); }],
  smallAndGreen: [FROG, (c) => { burst(c, 24, 24, 32, 10, [PLUM[1], PLUM[2]], 0.2, 0.46, 1); put(c, 22, 41, 0, 1.08, () => paintFrog(c)); burst(c, 41, 9, 6.5, 5, [PLUM[0], SUN[3], '#ffffff'], 0.2, 0.46, 1); burst(c, 7, 12, 5, 5, [PLUM[0], SUN[3], '#ffffff'], 0.6, 0.46, 1); }],
  netSnare: [CORD, (c) => { put(c, 24, 40, 0, 1, () => netOver(c, 25, 28, CORD)); for (const s of [-1, 1]) { const x = 24 + s * 15; poly(c, [[x, 25], [x + s * 6, 16], [x + s * 6, 21], [x + s * 9, 21], [x + s * 9, 29], [x + s * 6, 29], [x + s * 6, 34]], '#22121a'); poly(c, [[x + s * 2, 25], [x + s * 5, 20], [x + s * 5, 30]], SUN[2]); } }],
};
