// What is seen at the hero while a skill is cast, for the skills whose own drawing only shows what flies and lands.
// Everything starts where the weapon or the hand is in the move of the skill, see moves.js. The parts are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { burst, clamp, cloud, flame, held, hoop, jag, lightning, out, petal, pick, poly, puff, shard, slit, snowflake, spike, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter } from './skills.js';
import { MORE_RAMPS, drop } from './skills-more.js';

const { FIRE, SUN, VOLT, ICE, VIOLET, LIME, TEAL, LEAF, ROPE, EARTH, CRIMSON, ROSE, NIGHT } = RAMPS;
const { RIME, SOOT, BRASS, VENOM, PLUM } = MORE_RAMPS;
const from = (t, start, long) => clamp((t - start) / long); // a part of the time, from 0 to 1

export const CASTS = {
  // fighter: the sword breaks the ground open
  quake: { cast({ ctx, t }) {
    const p = from(t, 0.14, 0.86);
    if (!p) { slit(ctx, 6, -84, -1.2, 26 * t * 7, 4, SUN); return; }
    burst(ctx, 44, 6, 16 + out(p) * 20, 9, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]], 0.2, 0.42, 0.5);
    for (let i = 0; i < 5; i++) spike(ctx, 26 + i * 10, 10, (10 + pick(i) * 14) * (1 - p), 6, (i - 2) * 9, EARTH);
    ctx.translate(44, 4); scatter(7, p, 44, 60, (x, y, a, i, s) => shard(ctx, x, y, a, 6 * s, 3.4 * s, EARTH));
  } },
  // mage
  ember: { cast({ ctx, t }) {
    const p = from(t, 0.14, 0.5);
    if (!p) { flame(ctx, -4, -84, 20 + t * 60, 9, FIRE); return; }
    if (p < 1) { swoosh(ctx, 78, -2.3, -2.3 + out(p) * 2, 16 * (1 - p), FIRE); burst(ctx, 82, -34, 16 + out(p) * 18, 8, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]], p, 0.45, 1); }
    ctx.translate(80, -34); scatter(5, t, 34, 34, (x, y, a, i, s) => petal(ctx, x, y, a, s * 0.8, FIRE[0], i % 2 ? FIRE[3] : FIRE[2]));
  } },
  sparks: {
    castUnder({ ctx, t }) { const p = from(t, 0.14, 0.86); if (p) hoop(ctx, 14, 5, 62 * out(p), 11 * out(p), 6 * (1 - p) + 0.5, VOLT); },
    cast({ ctx, t }) {
      const f = held(t, 8), n = Math.floor(f * 8);
      if (t < 0.14) { lightning(ctx, jag(-4, -130, 0, -84, 9, n, 4), VOLT, 4); return; }
      lightning(ctx, jag(30, -118, 30, -70, 8, n, 4), VOLT, 4 * (1 - t));
      for (let i = 0; i < 4; i++) { const a = -2.6 + i * 0.72 + n; lightning(ctx, jag(30, -70, 30 + Math.cos(a) * 32, -70 + Math.sin(a) * 26, 6, n + i, 3), VOLT, 3 * (1 - t)); }
      burst(ctx, 30, -70, 17 * (1 - t), 7, [VOLT[0], VOLT[2], VOLT[4]], n, 0.45, 1);
    },
  },
  frost: { cast({ ctx, t }) { // cold runs along the ground, away from the staff
    const p = from(t, 0.14, 0.86);
    if (!p) { snowflake(ctx, 30, -72, 8 + t * 50, t * 4, ICE[0], ICE[4], 2.6); return; }
    cloud(ctx, [0, 1, 2, 3].map((i) => [66 + i * 15 * out(p), -2 - (i % 2) * 4, (11 - i) * (1 - p) + 0.6]), [ICE[1], '', ICE[2], ICE[3]]);
    for (let i = 0; i < 5; i++) twinkle(ctx, 78 + (pick(i) - 0.4) * 66 * out(p), -16 + (pick(i + 9) - 0.5) * 48, 9 * (1 - p), ICE[1], ICE[4]);
    snowflake(ctx, 84, -14, 17 * (1 - p * 0.7), p * 2, ICE[0], ICE[4], 2.6);
  } },
  star: {
    castUnder({ ctx, t }) { const p = out(clamp(t * 2.4)); hoop(ctx, 4, 5, 46 * p, 9 * p, 5 * (1 - t) + 0.5, VIOLET); for (let i = 0; i < 6; i++) petal(ctx, 4 + Math.cos(i * 2.4) * 38, 4 - ((t * 1.2 + i / 6) % 1) * 84, i + t * 5, 0.9, VIOLET[1], VIOLET[3]); },
    cast({ ctx, t }) { // a small sky over the staff
      const p = out(clamp(t * 2));
      glow(ctx, 40, -92, 40, 0.6 * (1 - t), '180,130,255');
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + t * 5; burst(ctx, 40 + Math.cos(a) * 34 * p, -96 + Math.sin(a) * 11 * p, 7.500 * (1 - t * 0.6), 5, i % 2 ? [VIOLET[0], VIOLET[3], VIOLET[4]] : [SUN[0], SUN[2], SUN[4]], a, 0.48, 1); }
    },
  },
  // archer: at the bow
  twin: { cast({ ctx, t }) {
    const n = t < 0.5 ? 0 : 1, p = (t * 2) % 1;
    slit(ctx, 46 + out(p) * 18, n ? -30 : -18, 0, 20 * (1 - p), 5 * (1 - p), LEAF);
    for (let i = 0; i < 4; i++) petal(ctx, 34 + out(p) * (10 + i * 9), -24 + (i - 1.5) * 9 * (0.5 + p), i + p * 5, 0.9 * (1 - p), LEAF[0], i % 2 ? LEAF[3] : LEAF[2]);
  } },
  rain: { cast({ ctx, t }) {
    const p = out(held(t, 9)), a = -0.85;
    for (let i = 0; i < 3; i++) hoop(ctx, 38 + Math.cos(a) * p * (14 + i * 15), -42 + Math.sin(a) * p * (14 + i * 15), 9 + i * 4, 5 + i * 2, 4 * (1 - t) + 0.5, TEAL);
    for (let i = 0; i < 5; i++) { const b = a + (i - 2) * 0.22; slit(ctx, 38 + Math.cos(b) * (18 + p * 52), -42 + Math.sin(b) * (18 + p * 52), b, 13 * (1 - t), 3.600 * (1 - t), TEAL); }
  } },
  pin: {
    castUnder({ ctx, t }) { cloud(ctx, [-2, -1, 1, 2].map((i) => [i * (7 + out(t) * 11), 2 - t * 6, (6 - Math.abs(i)) * (1 - t) + 0.5]), ['#6a4630', '', '#c99a68', '#f0d3a2']); }, // the jump
    cast({ ctx, t }) {
      burst(ctx, 42, -28, 11 + out(held(t)) * 17, 6, [ROPE[0], ROPE[2], ROPE[3], ROPE[4]], 0.3, 0.3, 1);
      for (const y of [-38, -28, -18]) slit(ctx, 58 + out(t) * 16, y, 0.22, 15 * (1 - t), 3.200 * (1 - t), ROPE);
    },
  },
  fireflies: { cast({ ctx, t }) {
    glow(ctx, 40, -44, 34, 0.7 * (1 - t), '205,255,70');
    for (let i = 0; i < 8; i++) { const a = -0.85 + (i - 3.5) * 0.3, d = 10 + out(clamp(t * 1.3 - (i % 3) * 0.12)) * (32 + (i % 3) * 9); burst(ctx, 38 + Math.cos(a) * d, -42 + Math.sin(a) * d, 7 * (1 - t) + 0.5, 4, [LIME[0], LIME[3], LIME[4]], a + t * 3, 0.42, 1); }
  } },
  moon: { cast({ ctx, t }) { // the light gathers at the point of the arrow, then goes
    const p = clamp(t / 0.55);
    if (p < 1) for (let i = 0; i < 6; i++) { const a = i * 1.047 + p * 2, d = 36 * (1 - p) + 4; shard(ctx, 46 + Math.cos(a) * d, -26 + Math.sin(a) * d, a, 7, 2.400, RAMPS.MOON); }
    burst(ctx, 46, -26, p < 1 ? 5 + p * 9 : 26 * (1 - from(t, 0.55, 0.45)) + 1, 4, [RAMPS.MOON[1], RAMPS.MOON[3], RAMPS.MOON[4]], 0, 0.22, 1);
  } },
  // rogue
  mark: { cast({ ctx, t }) { const p = from(t, 0.14, 0.86); if (p) { slit(ctx, 74, -22, 0.1, 30 * (1 - p), 6 * (1 - p), CRIMSON); twinkle(ctx, 80, -22, 17 * (1 - p), CRIMSON[1], '#ffffff'); } } },
  flurry: { cast({ ctx, t }) { // cut after cut, each at another angle
    const n = Math.floor(held(t, 8) * 8);
    for (let i = 0; i < 3; i++) slit(ctx, 56 + pick(n * 3 + i) * 34, -46 + pick(n + i * 7) * 40, -0.9 + pick(n * 5 + i) * 1.8, 25, 4.500, i % 2 ? ROSE : RAMPS.PEACH);
  } },
  dark: { cast({ ctx, t }) { const p = from(t, 0.4, 0.6); if (p) { swoosh(ctx, 66, -1.7, -1.7 + out(p) * 2.7, 24 * (1 - p), NIGHT); twinkle(ctx, 54, 6, 16 * (1 - p), NIGHT[2], '#ffffff'); } } },
  // hunter
  powder: { cast({ ctx, t }) {
    const p = from(t, 0.14, 0.86);
    if (!p) { twinkle(ctx, -18, -58, 12, FIRE[1], FIRE[4]); return; }
    ctx.save(); ctx.translate(10, -34); swoosh(ctx, 54, -1.1, -1.1 + out(p) * 1.2, 11 * (1 - p), BRASS); ctx.restore();
    cloud(ctx, [0, 1, 2, 3].map((i) => [52 + i * 9 * out(p), -34 - i * 6 * out(p), (8 - i) * (1 - p) + 0.6]), SOOT);
    for (let i = 0; i < 4; i++) drop(ctx, 54 + out(p) * (12 + i * 10), -36 - i * 7, 3.600 * (1 - p), -0.6, FIRE);
  } },
  winter: { cast({ ctx, t }) { // the bow hits the ground and it freezes
    const p = from(t, 0.14, 0.86);
    if (!p) return;
    hoop(ctx, 34, 5, 44 * out(p), 9 * out(p), 6 * (1 - p) + 0.5, RIME);
    for (let i = 0; i < 6; i++) spike(ctx, 6 + i * 12, 8, (14 + pick(i) * 20) * (1 - p) * clamp(p * 9), 6, (i - 2.5) * 7, RIME);
    for (let i = 0; i < 4; i++) twinkle(ctx, 8 + i * 17, -18 - out(p) * (16 + pick(i) * 24), 7 * (1 - p), RIME[1], RIME[4]);
  } },
  // witch
  brew: { cast({ ctx, t }) {
    const p = from(t, 0.14, 0.86);
    if (!p) { puff(ctx, -14, -62, 5 + t * 20, VENOM); return; }
    ctx.save(); ctx.translate(10, -36); swoosh(ctx, 52, -1.1, -1.1 + out(p) * 1.2, 11 * (1 - p), VENOM); ctx.restore();
    for (let i = 0; i < 6; i++) drop(ctx, 52 + out(p) * (8 + i * 8), -40 - Math.sin(p * 3) * 10 + (i % 3) * 7, 4.600 * (1 - p), -0.4 + i * 0.12, VENOM);
  } },
  croak: { cast({ ctx, t }) { // a very big call
    for (let i = 0; i < 3; i++) { const p = from(t, i * 0.16, 0.6); if (p > 0 && p < 1) { ctx.save(); ctx.translate(16, -42); swoosh(ctx, 24 + out(p) * 52, -0.75, 0.5, 9 * (1 - p), MORE_RAMPS.POND, 1, 0); ctx.restore(); } }
  } },
  hex: { cast({ ctx, t }) { // claws of shadow in front of the hand
    const p = from(t, 0.14, 0.86);
    if (!p) return;
    for (let i = 0; i < 4; i++) { const y = -46 + i * 11, long = 34 * out(clamp(p * 3)); poly(ctx, [[46, y], [48 + long, y + 7], [50, y + 6]], PLUM[0]); poly(ctx, [[48, y + 1], [45 + long, y + 6.500], [51, y + 4.500]], PLUM[3 - (i % 2)]); }
  } },
};
