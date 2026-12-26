// What is seen of the second passives and the better skills: the light around the fists of the monk, the careful shot, the last note and more.
// All of it stands on the ground at y = 0, up is negative. t: 0 to 1, how far along. calm: for people who asked for less motion.
import { glow } from '../sprites.js';
import { blob, burst, clamp, dart, held, hoop, out, pick, poly, shard, slit, stroke, twinkle } from './brushes.js';
import { RAMPS, scatter, shieldShape } from './skills.js';
import { bubble, drop, MORE_RAMPS } from './skills-more.js';
import { MONK_RAMPS } from './skills-monk.js';
import { CHANTER_RAMPS } from './skills-chanter.js';
import { FIELDS } from './skills-26.js';

const TAU = Math.PI * 2;
const { TEAL, SUN, LEAF, GOLD, CRIMSON } = RAMPS;
const { VENOM, PLUM } = MORE_RAMPS;
const { JADE } = MONK_RAMPS;
const { SILK } = CHANTER_RAMPS;

// Arrow Rain goes on: arrows fall all over the place, and some stick in the ground.
FIELDS.arrowRain = (ctx, { radius, time = 0, grown = 1, calm = false }, under) => {
  if (under) {
    glow(ctx, 0, -6, radius * 0.9, 0.35 * grown, '80,225,185');
    hoop(ctx, 0, 5, radius * grown, 13 * grown, 2.6, TEAL);
    for (let i = 0; i < 5; i++) dart(ctx, (i / 4 - 0.5) * 1.6 * radius, 5 - (i % 3) * 4, 1.32, 22 * grown + 1, TEAL);
    return;
  }
  for (let i = 0; i < 6; i++) {
    const q = calm ? 0.55 + (i % 3) * 0.12 : (time * 2.1 + i * 0.37) % 1, turn = Math.floor(time * 2.1 + i * 0.37);
    const x = (pick(i * 3 + (calm ? 0 : turn)) - 0.5) * 1.8 * radius, high = (1 - q) * 210;
    ctx.save(); ctx.globalAlpha *= grown * Math.min(1, q * 4); dart(ctx, x - high * 0.25, 2 - high, 1.32, 24, TEAL, 38); ctx.restore();
  }
};

// Flowing Hands: beads of light run around the fists, one for each step, and a ribbon ties them together. Drawn at the middle of the body.
export function paintFlow(ctx, steps, time) {
  if (!steps) return;
  const full = steps >= 3, r = 27 + steps * 2;
  glow(ctx, 8, -26, 34 + steps * 9, 0.2 + steps * 0.13, full ? '255,214,110' : '70,226,190');
  for (let i = 0; i < steps; i++) {
    const a = time * (3 + steps) + (i / steps) * TAU, at = (b) => [6 + Math.cos(b) * r, -27 + Math.sin(b) * r * 0.42];
    const tail = Array.from({ length: 6 }, (_, k) => at(a - k * 0.17));
    stroke(ctx, tail, JADE[1], 6); stroke(ctx, tail.slice(0, 5), full ? SUN[3] : JADE[3], 3);
    const [x, y] = at(a);
    blob(ctx, x, y, 6.4, 6.4, JADE[0]); blob(ctx, x, y, 5, 5, full ? SUN[2] : JADE[2]); blob(ctx, x - 1.4, y - 1.6, 2, 2, '#ffffff');
  }
}

// The careful shot: a long line of light through everybody, and an eye that shines where it began to hit. far: how far it goes on.
export function paintCareful(ctx, t, back, far) {
  const wide = 9 * (1 - t) ** 1.5 + 0.4, up = -30;
  glow(ctx, 0, up, 74, 0.8 * (1 - t), '190,255,150');
  const line = (w, color) => poly(ctx, [[-back, up], [0, up - w], [far, up - w * 0.3], [far + 26, up], [far, up + w * 0.3], [0, up + w]], color);
  line(wide + 3, LEAF[0]); line(wide, LEAF[3]); line(wide * 0.45, '#ffffff');
  for (let i = 0; i < 4; i++) { const q = out(clamp(held(t, 9) * 1.5 - i * 0.08)); hoop(ctx, far * (0.12 + i * 0.24), up, 5 + q * 9, 14 + q * 20, 4 * (1 - q) + 0.4, LEAF); }
  if (t < 0.6) burst(ctx, 0, up, 30 + out(t) * 26, 8, [LEAF[0], LEAF[2], SUN[3], '#ffffff'], 0.2, 0.3, 1);
}

// The fighter's shield of light stands in front of the friend, and a line of gold shows where it came from.
export function paintBodyguard(ctx, t, from) {
  const pop = out(clamp(t * 4)), fade = 1 - clamp((t - 0.55) / 0.45);
  ctx.globalAlpha *= fade;
  glow(ctx, 14, -34, 46, 0.6, '255,206,96');
  for (let i = 0; i < 4; i++) { const q = clamp(t * 3 - i * 0.12); if (q > 0 && q < 1) twinkle(ctx, from * (1 - q), -34 - Math.sin(q * Math.PI) * 30, 8 - i * 1.4, GOLD[1], GOLD[4]); }
  shieldShape(ctx, 18, -34, 0.55 + pop * 0.45, GOLD);
}

// A poisoned monster misses and stumbles: stars around it, and the poison flies on. to: how far to the next one, 0: back to itself.
export function paintBadLuck(ctx, t, to) {
  const p = held(t, 10);
  for (let i = 0; i < 4; i++) { const a = p * 6 + (i / 4) * TAU; twinkle(ctx, Math.cos(a) * 24, -46 + Math.sin(a) * 8, 7 * (1 - t) + 1, PLUM[1], PLUM[4]); }
  for (let i = 0; i < 4; i++) { const q = clamp(t * 1.7 - i * 0.08); if (q > 0 && q < 1) bubble(ctx, to * q, -30 - Math.sin(q * Math.PI) * (to ? 40 : 54), 9 - i * 1.7, VENOM); }
}

// The wounds bleed more: two rows of claws, and drops.
export function paintDeepen(ctx, t) {
  const p = out(held(t, 8));
  glow(ctx, 0, -28, 60, 0.7 * (1 - t), '236,40,66');
  for (const i of [-1, 0, 1]) slit(ctx, i * 13, -30, 1.15, 30 * p, 7 * (1 - t) + 0.5, CRIMSON);
  scatter(8, t, 46, 40, (x, y, a, i, s) => drop(ctx, x, y - 22, 4.6 * s, a, MORE_RAMPS.BLOOD));
}

// The Last Note: a great golden wave runs over everybody ahead, with a note of light in front of it. reach: how far, choir: 1 to 4 heroes sang.
export function paintLastNote(ctx, t, reach, choir) {
  const p = out(clamp(held(t, 14) * 1.35)), big = 0.7 + choir * 0.14;
  glow(ctx, reach * p * 0.6, -40, 150 * big, 0.6 * (1 - t), '255,212,90');
  for (let i = 0; i < 3 + choir; i++) {
    const q = clamp(p * 1.1 - i * 0.09);
    if (!q) continue;
    hoop(ctx, 20 + (reach - 10) * q, -38, (10 + q * 15) * big, (30 + q * 34) * big, (8 - i) * (1 - t) + 0.6, i % 2 ? SUN : SILK);
  }
  const x = 24 + (reach - 24) * p, y = -46 - Math.sin(p * Math.PI) * 22, s = 1.5 * big * (1 - clamp((t - 0.72) / 0.28));
  if (s > 0.05) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.14);
    for (const [grow, color] of [[2.6, SUN[0]], [0, SUN[2]]]) {
      blob(ctx, -5, 12, 9 + grow, 6.6 + grow, color);
      stroke(ctx, [[3, 11], [3, -19]], color, 3.6 + grow * 1.6);
      poly(ctx, [[1.4 - grow * 0.4, -21 - grow], [17 + grow, -11], [13 + grow, 1 + grow], [3, -9 + grow]], color);
    }
    blob(ctx, -7.4, 10, 3, 1.9, '#ffffff'); stroke(ctx, [[2.4, 6], [2.4, -17]], SUN[4], 1.2);
    ctx.restore();
  }
  scatter(5 + choir * 2, t, reach * 0.5, 80, (a, b, turn, i, k) => shard(ctx, reach * 0.45 + a, b - 30, turn, 9 * k, 3 * k, i % 2 ? SUN : SILK));
}

// Lights Out is ready again: a dark moon with a bright edge over the rogue, one light for each time.
export function paintSpree(ctx, t, n) {
  const p = out(clamp(t * 3));
  glow(ctx, 0, -44, 62, 0.6 * (1 - t), '186,120,255');
  hoop(ctx, 0, -44, 12 + p * 26, 12 + p * 26, 5 * (1 - t) + 0.6, PLUM);
  for (let i = 0; i < n; i++) twinkle(ctx, (i - (n - 1) / 2) * 20, -84 - p * 8, 9 * (1 - t * 0.6), PLUM[1], PLUM[4]);
}
