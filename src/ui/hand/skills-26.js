// The skills at level 26, drawn by hand, and what of them stays in the fight for a while: the banner, the embers, the swamp and the arrow.
// The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, dart, flame, held, hoop, jag, out, petal, pick, poly, shard, slit, spike, stroke, swoosh, twinkle } from './brushes.js';
import { lantern, RAMPS, scatter } from './skills.js';
import { bubble, drop, MORE_RAMPS } from './skills-more.js';
import { paintHelper } from './helpers.js';
import { pen } from './pen.js';
import { axe } from './berserker.js';

const TAU = Math.PI * 2;
const { SUN, FIRE } = RAMPS;
const { BRASS, WOOD, BLOOD, VENOM, MUD } = MORE_RAMPS;
// line, deep, base, light, white
const FLAG = ['#14204e', '#2a4aa4', '#4a7ce0', '#a8ccff', '#ffffff'];
const COAL = ['#5a120c', '#b83414', '#ff7a24', '#ffd05a', '#fff8d8'];
const SONG = ['#5a1420', '#b83a34', '#f27a4e', '#ffcf9a', '#ffffff'];
const DUSK = ['#1c1248', '#4a34a0', '#7e6cec', '#cabcff', '#ffffff'];
const OATH = ['#34040e', '#86101e', '#e0242e', '#ff8a6a', '#fff0d8'];
const MIRE = ['#0e2e26', '#1f6248', '#3e9a62', '#9ede7c', '#f0ffd0'];
const SETT = ['#2a2024', '#6a5a5e', '#a8969a', '#e6dada', '#ffffff'];
export const LATE_RAMPS = { FLAG, COAL, SONG, DUSK, OATH, MIRE, SETT };

const dust = (ctx, t, wide, count = 6) => cloud(ctx, Array.from({ length: count }, (_, i) => [((i + 0.5) / count - 0.5) * 2 * wide * out(t), 3 - (i % 2) * 8 * out(t), (10 - (i % 3) * 2) * (1 - t) + 0.5]), ['#6a5038', '', '#d0ac78', '#f2dcb0']);

// The banner. Its foot is at (0, 0), the cloth waves to the left, away from the monsters. wave: seconds.
export function paintBanner(ctx, wave = 0, s = 1) {
  ctx.save(); ctx.scale(s, s);
  stroke(ctx, [[0, 4], [0, -98]], '#22121a', 7); stroke(ctx, [[0, 3], [0, -97]], WOOD[2], 4); stroke(ctx, [[-0.8, 0], [-0.8, -96]], WOOD[4], 1.2);
  const edge = (k, y) => [-k * 44, y + Math.sin(wave * 3.4 - k * 3) * 4.5 * k];
  const cloth = (grow, color) => {
    const top = [0, 0.25, 0.5, 0.75, 1].map((k) => edge(k, -92 - grow)), low = [1, 0.75, 0.5, 0.25, 0].map((k) => edge(k, -46 + grow));
    poly(ctx, [...top, [edge(1, -69)[0] + 12 - grow, edge(1, -69)[1]], ...low], color); // a swallowtail at the end
  };
  cloth(2, FLAG[0]); cloth(0, FLAG[2]);
  poly(ctx, [edge(0, -92), edge(0.5, -92), edge(1, -92), edge(0.9, -86), edge(0.5, -86), edge(0, -86)], SUN[2]);
  poly(ctx, [edge(0, -46), edge(0.5, -46), edge(1, -46), edge(0.9, -52), edge(0.5, -52), edge(0, -52)], SUN[2]);
  const [mx, my] = edge(0.42, -69);
  blob(ctx, mx, my, 11, 11, FLAG[1]); lantern(ctx, mx, my, 0.72);
  poly(ctx, [[-6, -98], [0, -114], [6, -98], [0, -93]], '#22121a'); poly(ctx, [[-3.6, -98.5], [0, -110], [0, -96]], '#ffffff'); poly(ctx, [[3.6, -98.5], [0, -110], [0, -96]], SUN[2]);
  ctx.restore();
}
// Things on the ground. grown: 0 to 1, when they come and go. under: drawn behind the monsters, the rest before them.
export const FIELDS = {
  lanternBanner(ctx, { radius, time = 0, grown = 1 }, under) {
    if (!under) return;
    glow(ctx, 0, -20, radius * 0.95, 0.42 * grown, '255,196,84');
    hoop(ctx, 0, 5, radius * grown, 14 * grown, 3, SUN);
    for (let i = 0; i < 6; i++) { // lights that rise around the friends
      const q = (time * 0.35 + i * 0.29) % 1;
      twinkle(ctx, (pick(i + 11) - 0.5) * 1.8 * radius, 2 - q * 66, 5 * Math.sin(q * Math.PI) * grown + 0.4, SUN[1], SUN[4]);
    }
    poly(ctx, [[-13 * grown, 7], [-5, -2], [6, -3], [14 * grown, 7]], '#4a3020');
    ctx.save(); ctx.translate(0, 6); ctx.scale(1, 0.2 + 0.8 * grown); paintBanner(ctx, time, 1.42); // taller than everybody, so the cloth waves over their heads
    ctx.restore();
  },
  emberRain(ctx, { radius, time = 0, grown = 1 }, under) {
    const beat = Math.floor(time * 9); // the fire jumps from drawing to drawing
    if (under) {
      glow(ctx, 0, -14, radius * 1.15, 0.75 * grown, '255,116,36');
      blob(ctx, 0, 6, radius * grown + 2, 14 * grown, COAL[0]); blob(ctx, 0, 6, radius * 0.94 * grown, 11.5 * grown, COAL[1]); blob(ctx, 0, 6.5, radius * 0.66 * grown, 7 * grown, COAL[2]);
      for (let i = 0; i < 6; i++) flame(ctx, ((i + 0.5) / 6 - 0.5) * 1.8 * radius, 1, (24 + pick(i + beat) * 18) * grown, 9, COAL, (pick(i + beat + 5) - 0.5) * 9);
      return;
    }
    for (let i = 0; i < 4; i++) flame(ctx, ((i + 0.5) / 4 - 0.5) * 1.7 * radius, 10, (9 + pick(i + beat * 3) * 8) * grown, 6, COAL, (pick(i + beat) - 0.5) * 5); // low, so nobody is hidden
    for (let i = 0; i < 6; i++) { const q = (time * 1.3 + i * 0.37) % 1; drop(ctx, (pick(i + 2) - 0.5) * 1.8 * radius - (1 - q) * 26, 2 - (1 - q) * 150, 3.6 * grown * Math.min(1, q * 5), 1.4, COAL); }
  },
  swampGround(ctx, { radius, time = 0, grown = 1 }, under) {
    if (under) {
      glow(ctx, 0, -8, radius, 0.4 * grown, '120,220,110');
      blob(ctx, 0, 6, radius * grown + 2.5, 16 * grown, MIRE[0]); blob(ctx, 0, 6, radius * grown, 14 * grown, MIRE[1]); blob(ctx, -radius * 0.08, 5, radius * 0.8 * grown, 9.5 * grown, MIRE[2]);
      for (let i = 0; i < 3; i++) { const q = (time * 0.4 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; hoop(ctx, (i - 1) * radius * 0.5, 6, 6 + q * 24, 2 + q * 4, 1.4, MIRE); ctx.restore(); }
      for (const [k, h] of [[-0.9, 34], [-0.8, 25], [0.84, 30], [0.93, 38]]) { // reeds at the edges
        const x = k * radius * grown, sway = Math.sin(time * 1.6 + k * 4) * 3;
        stroke(ctx, [[x, 5], [x + sway, 5 - h * grown]], MIRE[0], 4); stroke(ctx, [[x, 5], [x + sway, 5 - h * grown]], MIRE[2], 1.8);
        poly(ctx, [[x + sway - 3, 5 - h * grown], [x + sway - 2, -8 - h * grown], [x + sway + 2, -8 - h * grown], [x + sway + 3, 5 - h * grown]], '#5a3420');
      }
      return;
    }
    for (let i = 0; i < 6; i++) { const q = (time * 0.7 + i * 0.31) % 1; bubble(ctx, (pick(i + 6) - 0.5) * 1.7 * radius, 11 - q * 17, (3 + (i % 3) * 1.6) * Math.sin(Math.min(1, q * 1.15) * Math.PI) * grown, i % 3 ? VENOM : MIRE); }
  },
};
// The arrow that sticks in a monster and swallows damage. part: how full, up: how high it sticks.
export function paintStuck(ctx, part, time, calm) {
  const shake = calm ? 0 : Math.sin(time * (20 + part * 30)) * part * 2.4, r = 9 + part * 11;
  glow(ctx, 0, 0, 24 + part * 34, 0.4 + part * 0.5, '255,110,60');
  hoop(ctx, 0, 0, r + 5, r + 5, 2.6, SONG);
  ctx.strokeStyle = SUN[3]; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * part); ctx.stroke(); // fills up like a clock
  ctx.save(); ctx.translate(shake, 0); dart(ctx, 8, 3, 0.35, 50, SONG, 0);
  blob(ctx, 0, 0, r * 0.62 + 1.5, r * 0.62 + 1.5, SONG[0]); blob(ctx, 0, 0, r * 0.62, r * 0.62, part > 0.66 ? SUN[3] : SONG[2]); blob(ctx, -2, -2, r * 0.24, r * 0.24, '#ffffff');
  ctx.restore();
}
// The blow at the end. part: how much it had swallowed.
export function arrowBurst(ctx, t, radius, part) {
  const big = 0.62 + part * 0.38, p = out(clamp(held(t, 12) * 2));
  glow(ctx, 0, -30, 120 * big, 0.95 * (1 - t), '255,120,60');
  hoop(ctx, 0, 5, radius * p, 15 * p, 8 * (1 - t) + 0.5, SONG);
  if (t < 0.6) burst(ctx, 0, -32, (48 + p * 62) * big, 12, [SONG[0], SONG[1], SONG[2], SUN[3], '#ffffff'], 0.2, 0.5, 1);
  for (let k = 0; k < 3; k++) { const q = out(clamp(held(t, 12) * 1.7 - k * 0.16)); if (q) hoop(ctx, 0, -32, 92 * q * big, 80 * q * big, 7 * (1 - q) + 0.5, SONG); } // the whistle
  scatter(9, t, radius * 1.1, 92, (x, y, a, i, s) => shard(ctx, x, y - 26, a, 10 * s, 3.4 * s, i % 3 ? SONG : SUN));
}
// Red fire at the feet of a berserker under oath. The body and the face stay free.
export function paintOath(ctx, time, left) {
  const k = Math.min(1, left * 2), beat = Math.floor(time * 11);
  glow(ctx, 0, -26, 62, 0.7 * k, '224,36,46');
  hoop(ctx, 0, 4, 32, 8, 3, OATH);
  for (let i = 0; i < 5; i++) flame(ctx, (i - 2) * 13, 5 - Math.abs(i - 2), (22 + pick(i + beat) * 18) * k, 7, OATH, -6);
  for (let i = 0; i < 3; i++) { const q = (time * 2.2 + i / 3) % 1; slit(ctx, -20 - q * 26, -16 - i * 15, 0, 13 * (1 - q) * k + 0.5, 2.6 * (1 - q) * k, OATH); } // so fast that the air tears
}
const paw = (ctx, x, y, s, cols) => { for (const [k, color] of [[1.6, cols[0]], [0, cols[3]]]) { blob(ctx, x, y + 3 * s, 8 * s + k, 6.4 * s + k, color); for (const [a, b] of [[-9, -4], [-3.4, -8.6], [3.4, -8.6], [9, -4]]) blob(ctx, x + a * s, y + b * s, 2.9 * s + k, 3.5 * s + k, color); } };

export const LATE_SHAPES = {
  lanternBanner: {
    cast({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.4)); ctx.translate(12, -34); swoosh(ctx, 52, -2.8, -2.8 + p * 3.2, 20 * (1 - t), SUN, 0.9); },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 10) * 2.2));
      glow(ctx, 0, -20, 110, 0.85 * (1 - t), '255,196,84'); hoop(ctx, 0, 5, radius * p, 16 * p, 9 * (1 - t) + 0.5, SUN);
      for (let i = 0; i < 4; i++) { const way = jag(0, 6, [-1, -0.45, 0.5, 1][i] * 62 * p, 11 - i % 2 * 6, 5, i + 31); stroke(ctx, way, '#170c14', 6 * (1 - t * 0.5)); stroke(ctx, way, SUN[3], 2.6 * (1 - t)); }
    },
    hit({ ctx, t }) {
      if (t < 0.6) burst(ctx, 0, -12, 34 + out(held(t)) * 40, 10, [SUN[1], SUN[2], SUN[3], '#ffffff'], 0.1, 0.36, 1);
      for (let i = 0; i < 4; i++) spike(ctx, [-34, -18, 19, 35][i], 7, (15 + pick(i + 3) * 14) * out(clamp(t * 5)) * (1 - clamp(t * 2.4 - 1.2)), 7, [-9, -5, 5, 9][i], MUD);
      scatter(7, t, 70, 66, (x, y, a, i, s) => shard(ctx, x, y - 8, a, 8 * s, 3 * s, i % 2 ? SUN : FLAG));
    },
  },
  emberRain: {
    cast({ ctx, t }) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.24, d = 14 + out(t) * 62; drop(ctx, 34 + Math.cos(a) * d, -56 + Math.sin(a) * d, 5 * (1 - t) + 0.5, a, COAL); } },
    shot({ ctx, time }) { const k = Math.floor(time * 14) % 2; glow(ctx, 0, 0, 34, 0.8, '255,130,40'); drop(ctx, 0, 0, 11 + k, 0, COAL); for (let i = 1; i < 4; i++) drop(ctx, -14 - i * 13, (k ? 5 : -5) * (i % 2 ? 1 : -1), 6 - i, 0, COAL); },
    hitUnder({ ctx, t, radius }) { const p = out(clamp(held(t, 10) * 2)); glow(ctx, 0, -16, radius * 1.2, 0.9 * (1 - t), '255,116,36'); hoop(ctx, 0, 5, radius * p, 14 * p, 9 * (1 - t) + 1, COAL); },
    hit({ ctx, t, radius }) { // the first ones come down together
      const f = clamp(held(t, 14) * 2.6);
      for (let i = 0; i < 8; i++) {
        const x = ((i + 0.5) / 8 - 0.5) * 1.8 * radius, q = clamp(f * 1.6 - pick(i) * 0.6);
        if (q < 1) drop(ctx, x - (1 - q) * 40, -(1 - q) * 170, 6, 1.35, COAL);
        else burst(ctx, x, 2, 20 * (1 - t) + 2, 7, [COAL[1], COAL[2], COAL[3]], i, 0.4, 0.8);
      }
    },
  },
  whistlingArrow: {
    cast({ ctx, t }) { for (let i = 0; i < 3; i++) { const p = out(clamp(held(t, 9) * 1.8 - i * 0.2)); if (p) hoop(ctx, 46 + p * 26, -30, 5 + p * 7, 9 + p * 22, 5 * (1 - p) + 0.5, SONG); } },
    shot({ ctx, time }) {
      for (let i = 0; i < 3; i++) { const q = (time * 5 + i / 3) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; hoop(ctx, -16 - q * 50, 0, 3 + q * 4, 6 + q * 15, 2.4, SONG); ctx.restore(); }
      dart(ctx, 26, 0, 0, 66, SONG, 12);
      blob(ctx, 2, 0, 11, 8.5, SONG[0]); blob(ctx, 2, 0, 9.4, 7, BRASS[2]); blob(ctx, 0, -2.4, 4.6, 2, BRASS[3]); blob(ctx, 5, 1, 2.4, 3, SONG[0]);
    },
    hit({ ctx, t }) { if (t < 0.6) burst(ctx, 0, -28, 20 + out(held(t)) * 22, 7, [SONG[1], SONG[2], SONG[3], '#ffffff'], 0.3, 0.36, 1); scatter(5, t, 44, 40, (x, y, a, i, s) => shard(ctx, x, y - 24, a, 7 * s, 2.6 * s, SONG)); },
  },
  tradePlaces: {
    castUnder({ ctx, t }) { cloud(ctx, Array.from({ length: 6 }, (_, i) => { const a = i * 1.05; return [Math.cos(a) * 26 * out(t), -24 + Math.sin(a) * 22 * out(t) - t * 10, 14 * (1 - t) + 0.5]; }), [DUSK[0], '', DUSK[1], DUSK[2]]); },
    cast({ ctx, t, far }) { // two cuts that cross where the monsters stand, one from each side
      const p = out(clamp(held(t, 14) * 2.4)), q = out(clamp(held(t, 14) * 2.4 - 0.7)), fade = 1 - clamp(t * 1.8 - 0.8), long = Math.max(90, far) + 44;
      for (const [k, y1, y2, cols, back] of [[p, -46, -12, DUSK, false], [q, -14, -48, BLOOD, true]]) {
        if (k <= 0 || fade <= 0.02) continue;
        const a = back ? [long, y1] : [0, y1], b = back ? [0, y2] : [long, y2], end = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], middle = [(a[0] + end[0]) / 2, (a[1] + end[1]) / 2];
        slit(ctx, ...middle, Math.atan2(b[1] - a[1], b[0] - a[0]), Math.abs(end[0] - a[0]) / 2 + 12, 9 * fade, cols);
        twinkle(ctx, ...end, 13 * fade, cols[1], '#ffffff');
      }
    },
    hit({ ctx, t, radius }) {
      const wide = radius || 40;
      for (let i = 0; i < 4; i++) slit(ctx, (i / 3 - 0.5) * 1.5 * wide, -24 - (i % 2) * 14, i % 2 ? 0.7 : -0.7, 27 * out(clamp(t * 5)) * (1 - t * 0.4), 6 * (1 - t), i % 2 ? DUSK : BLOOD);
      scatter(8, t, wide + 20, 60, (x, y, a, i, s) => petal(ctx, x, y - 22, a, 1.3 * s, DUSK[0], i % 2 ? DUSK[3] : DUSK[2]));
    },
  },
  bloodOath: {
    castUnder({ ctx, t }) { // a sign of blood under the feet
      const p = out(clamp(held(t, 10) * 2.4));
      glow(ctx, 0, -20, 92, 0.9 * Math.sin(clamp(t * 1.2) * Math.PI), '224,36,46');
      hoop(ctx, 0, 5, 74 * p, 16 * p, 6 * (1 - t) + 1, OATH);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; spike(ctx, Math.cos(a) * 66 * p, 6 + Math.sin(a) * 13 * p, 26 * p * (1 - t), 6, Math.cos(a) * 9, OATH); }
    },
    cast({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.6)); ctx.translate(10, -26); swoosh(ctx, 78, -2.4, -2.4 + p * 3.3, 36 * (1 - t * 0.6), OATH); },
    hit({ ctx, t }) {
      slit(ctx, 0, -28, -0.9, 48 * out(clamp(t * 4)), 10 * (1 - t), OATH); slit(ctx, 0, -28, 0.9, 38 * out(clamp(t * 4 - 0.6)), 8 * (1 - t), OATH);
      scatter(9, t, 62, 58, (x, y, a, i, s) => drop(ctx, x, y - 20, 4.8 * s, Math.atan2(y, x), OATH));
    },
  },
  swampGround: {
    cast({ ctx, t }) { for (let i = 0; i < 6; i++) bubble(ctx, 38 + Math.sin(i * 2.4) * 20, -52 - out(t) * (12 + i * 8), (4 + pick(i) * 4) * (1 - t) + 0.5, i % 3 ? MIRE : VENOM); },
    shot({ ctx, time }) { const k = Math.sin(time * 18) * 2; for (let i = 1; i < 4; i++) drop(ctx, -10 - i * 14, k * (i % 2 ? 2 : -2), 7 - i * 1.4, 0, MIRE); bubble(ctx, 0, 0, 13 + k * 0.4, MIRE); },
    hitUnder({ ctx, t, radius }) { const p = out(clamp(held(t, 10) * 2)); hoop(ctx, 0, 6, radius * p, 16 * p, 9 * (1 - t) + 1, MIRE); },
    hit({ ctx, t, radius }) { // mud and water jump up
      const p = out(clamp(held(t, 12) * 1.8));
      for (let i = 0; i < 11; i++) { const a = -Math.PI * ((i + 0.5) / 11), up = Math.sin(clamp(t * 1.15) * Math.PI); drop(ctx, Math.cos(a) * radius * (0.5 + pick(i * 3) * 0.45) * p, Math.sin(a) * 84 * (0.3 + pick(i * 5 + 2) * 0.7) * up, 4 + pick(i) * 5, t < 0.43 ? a : Math.PI - a, i % 3 ? MIRE : MUD); }
    },
  },
  goodBadger: {
    cast({ ctx, t }) { for (let i = 0; i < 3; i++) { const p = out(clamp(held(t, 9) * 1.8 - i * 0.22)); if (p) swoosh(ctx, 40 + p * 34, -0.9, 0.5, 9 * (1 - p) + 0.5, SETT, 0.9, 0); } if (t < 0.7) paw(ctx, 42 + out(t) * 26, -62, 1.1 - t * 0.6, SETT); },
    hitUnder({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.4)); hoop(ctx, 0, 5, 62 * p, 14 * p, 8 * (1 - t) + 0.5, SETT); },
    hit({ ctx, t }) {
      dust(ctx, t, 58, 7);
      if (t < 0.5) burst(ctx, 0, -30, 26 + out(held(t)) * 30, 9, [SETT[0], BRASS[2], BRASS[3], '#ffffff'], 0.2, 0.4, 1);
      for (const [x, y, d] of [[-34, -40, 0], [32, -56, 0.12], [4, -78, 0.24]]) { const q = clamp(t * 1.6 - d); if (q > 0 && q < 1) paw(ctx, x, y - q * 12, 0.85 * Math.sin(q * Math.PI), SETT); }
    },
  },
};

const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
// The icons, on a grid of 48 by 48, see icons.js.
export const LATE_PICTURES = {
  lanternBanner: [FLAG, (c) => { burst(c, 24, 24, 34, 10, [SUN[1], SUN[2]], 0.2, 0.46, 1); put(c, 37, 47, 0.1, 0.42, () => { c.scale(1.75, 1); paintBanner(c, 0.4); }); }],
  emberRain: [COAL, (c) => { for (const [x, h] of [[7, 19], [18, 25], [30, 22], [41, 18]]) flame(c, x, 48, h, 7, COAL, 2); for (const [x, y, r] of [[13, 15, 5], [28, 9, 4], [40, 20, 5]]) drop(c, x, y, r, 1.2, FIRE); }],
  whistlingArrow: [SONG, (c) => { for (const r of [22, 15]) hoop(c, 28, 20, r, r, 2.4, SONG); burst(c, 28, 20, 15, 9, [SONG[1], SUN[2], SUN[3], '#ffffff'], 0.2, 0.42, 1); dart(c, 30, 18, -0.785, 40, SONG, 6); }],
  tradePlaces: [DUSK, (c) => { slit(c, 24, 24, 0.7, 25, 5.5, DUSK); slit(c, 24, 24, -0.7, 25, 5.5, BLOOD); for (const [x, y, s] of [[9, 24, -1], [39, 24, 1]]) { const way = (g) => [[x + s * (9 + g), y], [x - s * (1 + g), y - 9 - g], [x - s * (1 + g), y + 9 + g]]; poly(c, way(2.4), DUSK[0]); poly(c, way(0), s > 0 ? DUSK[3] : BLOOD[3]); } }],
  bloodOath: [OATH, (c) => { for (const [x, h] of [[6, 26], [16, 34], [32, 34], [42, 26]]) flame(c, x, 49, h, 8, OATH); put(c, 24, 33, 0, 0.54, () => axe(pen(c, { lw: 1.5 }), 0, 0, -Math.PI / 2)); drop(c, 10, 9, 4, Math.PI / 2, BLOOD); drop(c, 39, 8, 3.4, Math.PI / 2, BLOOD); }],
  swampGround: [MIRE, (c) => { blob(c, 24, 38, 23, 9, MIRE[0]); blob(c, 24, 38, 21, 7.4, MIRE[2]); blob(c, 20, 37, 14, 4, MIRE[3]); for (const [x, h] of [[7, 27], [14, 21], [42, 29]]) { stroke(c, [[x, 38], [x + 1, 38 - h]], MIRE[0], 4.4); stroke(c, [[x, 38], [x + 1, 38 - h]], MIRE[3], 2); poly(c, [[x - 2.4, 38 - h], [x - 1.6, 28 - h], [x + 3.6, 28 - h], [x + 4.4, 38 - h]], '#7a4628'); } bubble(c, 27, 25, 7.5, VENOM); bubble(c, 34, 12, 4.5, VENOM); bubble(c, 23, 11, 3, VENOM); }],
  goodBadger: [SETT, (c) => { burst(c, 24, 30, 32, 10, [BRASS[1], BRASS[2]], 0.2, 0.46, 1); put(c, 13, 41, 0, 0.84, () => paintHelper(c, 'badger', 'strike')); blob(c, 24, 47, 21, 7, '#2a2024'); blob(c, 24, 48, 19, 6, '#7ede4e'); }],
};
