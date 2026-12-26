// The skills of the Chanter, drawn by hand: silk, golden fans, bells, and the signs of the three chants. How the body moves is in chanter.js, MOVES.
// The parts and what they get are explained in ui/effects.js. tune: the chant that goes on, for Fan Wave and Change of Tune.
import { glow } from '../sprites.js';
import { blob, burst, clamp, flame, held, hoop, jag, out, pick, poly, shard, slit, stroke, swoosh, twinkle } from './brushes.js';
import { RAMPS, scatter } from './skills.js';
import { pen } from './pen.js';
import { fan, lightFan, SILK } from './chanter.js';

const TAU = Math.PI * 2;
const { FIRE, SUN } = RAMPS;
// line, deep, base, light, white
const BREEZE = ['#0e4a3a', '#1f9a6a', '#4fe0a0', '#c8ffe0', '#ffffff'];
const ROCK = ['#2a3044', '#5a6a8a', '#90a4c4', '#d2deee', '#ffffff'];
const WINE = ['#34091f', '#8c2446', '#d8446a', '#ffaebc', '#ffffff'];
const GILT = ['#7a4a14', '#e0a040', '#ffe28e', '#fffbe0', '#ffffff'];
const PALE = ['#5a3a6a', '#a07ab8', '#e0b8ec', '#fbe8ff', '#ffffff'];
export { lightFan };
export const CHANTER_RAMPS = { SILK, WINE };
export const TUNES = { wind: BREEZE, ember: FIRE, stone: ROCK };
const TUNE_LIGHT = { wind: '90,240,170', ember: '255,130,50', stone: '160,190,235' };

// ---------- What everything is made of ----------
// A strip of silk along a way. way(u) gives the place, u from 0 to 1. Thin at both ends, and one half lies in the light.
export function ribbon(ctx, way, w, cols, parts = 16) {
  if (w <= 0.2) return;
  const points = Array.from({ length: parts + 1 }, (_, i) => way(i / parts));
  const side = (k, grow) => points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(parts, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const half = (w * Math.sin((i / parts) * Math.PI) ** 0.6 + grow) * k;
    return [x - ((b[1] - a[1]) / l) * half, y + ((b[0] - a[0]) / l) * half];
  });
  poly(ctx, [...side(1, 1.4), ...side(-1, 1.4).reverse()], cols[0]);
  poly(ctx, [...side(1, 0), ...side(-1, 0).reverse()], cols[2]);
  poly(ctx, [...side(0.1, 0), ...side(-0.8, 0).reverse()], cols[3]);
}
// A small bell, hanging from (x, y).
export function bell(ctx, x, y, s, swing = 0, cols = SILK) {
  if (s <= 0.03) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(swing); ctx.scale(s, s);
  const shape = (g) => { ctx.beginPath(); ctx.moveTo(0, 2 - g); ctx.bezierCurveTo(10 + g, 2 - g, 10 + g, 14, 12 + g, 24); ctx.lineTo(18 + g, 31 + g); ctx.lineTo(-18 - g, 31 + g); ctx.lineTo(-12 - g, 24); ctx.bezierCurveTo(-10 - g, 14, -10 - g, 2 - g, 0, 2 - g); ctx.fill(); };
  blob(ctx, -swing * 14, 34, 5.5, 5.5, cols[0]); blob(ctx, -swing * 14, 34, 3.6, 3.6, cols[1]);
  ctx.fillStyle = cols[0]; shape(2.4); ctx.fillStyle = cols[2]; shape(0);
  poly(ctx, [[-4, 5], [-1, 4], [-3, 24], [-8, 28], [-12, 28], [-8, 22]], cols[4]);
  poly(ctx, [[4, 4], [8, 9], [10, 24], [16, 30], [5, 30]], cols[1]);
  stroke(ctx, [[-11.5, 23], [11.5, 23]], WINE[1], 3); stroke(ctx, [[-14, 29], [14, 29]], cols[3], 1.6);
  ctx.strokeStyle = cols[0]; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.arc(0, -2, 4.4, 0, TAU); ctx.stroke(); ctx.strokeStyle = cols[3]; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
}
// The sign of a chant, about 20 wide: a curl of wind, a flame, a cut stone.
export function sign(ctx, id, x, y, s) {
  const cols = TUNES[id];
  if (!cols || s <= 0.03) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap = ctx.lineJoin = 'round';
  if (id === 'ember') flame(ctx, 0, 9, 21, 9.5, cols, 2);
  else if (id === 'stone') {
    poly(ctx, [[-4, -11.5], [6, -11], [11.5, -2], [8, 9.500], [-6, 11], [-11.5, 1]], cols[0]);
    poly(ctx, [[-3, -9], [5, -8.500], [9, -1.500], [6.500, 7.500], [-5, 8.500], [-9, 1]], cols[2]);
    poly(ctx, [[-3, -9], [5, -8.500], [1, -1.500], [-9, 1]], cols[4]); poly(ctx, [[1, -1.500], [9, -1.500], [6.500, 7.500], [-1, 8]], cols[1]);
  } else for (const [w, color] of [[6.4, cols[0]], [3.6, cols[2]], [1.3, cols[4]]]) {
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
    ctx.moveTo(-11, -1); ctx.bezierCurveTo(-3, -5, 4, 1, 9, -3); ctx.bezierCurveTo(13, -8, 5, -13, 2, -8);
    ctx.moveTo(-7, 6); ctx.bezierCurveTo(-2, 3, 2, 7, 6, 5); ctx.bezierCurveTo(10, 3, 10, 11, 4, 10);
    ctx.stroke();
  }
  ctx.restore();
}
const wave = (ctx, x, y, r, w, cols, from = -0.95, to = 0.95) => { // a crescent of air that opens to the front
  if (w <= 0.2) return;
  const arc = (a, b, color) => { const N = 10, points = []; for (let i = 0; i <= N; i++) { const q = from + (to - from) * i / N; points.push([x + Math.cos(q) * (r + a), y + Math.sin(q) * (r + a)]); } for (let i = N; i >= 0; i--) { const u = i / N, q = from + (to - from) * u; const far = r + a - Math.sin(u * Math.PI) * b; points.push([x + Math.cos(q) * far, y + Math.sin(q) * far]); } poly(ctx, points, color); };
  arc(1.6, w + 3.2, cols[0]); arc(0, w, cols[2]); arc(-0.6, w * 0.5, cols[4]);
};
const note = (ctx, x, y, r, i = 0) => { if (r > 0.4) bell(ctx, x, y - r * 2, r / 12, Math.sin(i * 2) * 0.4); }; // little bells fly where others have sparks
const ring = (ctx, x, y, t, r, cols, flat = 0.24) => { const p = out(t); hoop(ctx, x, y, r * p, r * flat * p, 7 * (1 - t) + 0.4, cols); };

// ---------- What stays for a while ----------
// The chant around the feet of one hero. strong: twice as much, for a full Rhythm. left: 0 to 1, for an old chant that goes.
export function paintTune(ctx, id, time, strong = false, left = 1) {
  const cols = TUNES[id];
  if (!cols) return;
  if (strong) { glow(ctx, 0, -26, 58, 0.62 + Math.sin(time * 9) * 0.1, '255,214,90'); hoop(ctx, 0, 4, 31, 7.6, 2.4, SUN); }
  glow(ctx, 0, 0, 34, 0.42 * left, TUNE_LIGHT[id]);
  const count = strong ? 5 : 3;
  if (id === 'wind') for (let i = 0; i < (strong ? 3 : 2); i++) { const a = time * 3.4 + i * TAU / (strong ? 3 : 2); ribbon(ctx, (u) => [Math.cos(a + u * 1.9) * 27, 4 + Math.sin(a + u * 1.9) * 6.5 - u * (strong ? 13 : 7)], (strong ? 3.6 : 2.6) * left, cols, 8); }
  else for (let i = 0; i < count; i++) {
    if (id === 'ember') { const q = (time * 0.9 + i / count) % 1; flame(ctx, (i - (count - 1) / 2) * (48 / count) + Math.sin(time * 5 + i) * 2, 5 - q * 24, (13 - q * 8) * left, 4.6 * (1 - q * 0.6) * left, cols, Math.sin(time * 7 + i * 2) * 2); }
    else { const a = time * 1.1 + i * TAU / count; shard(ctx, Math.cos(a) * 27, 2 + Math.sin(a) * 6 - 2 * Math.sin(time * 2 + i), -1.2 + i, 6.4 * left, 4.4 * left, cols); }
  }
}
// The sign over the Chanter: the chant that goes on, the old one beside it, and the beats of the Rhythm as eight lights around it.
export function paintChant(ctx, { id, old, beats = 0, full = 0 }, time) {
  const beat = full > 0 ? 1 + Math.sin(time * 11) * 0.08 : 1;
  glow(ctx, 0, 0, full > 0 ? 42 : 24, full > 0 ? 0.85 : 0.5, full > 0 ? '255,214,90' : TUNE_LIGHT[id] ?? '255,214,90');
  if (full > 0) burst(ctx, 0, 0, 28 * beat, 10, [SILK[1], SILK[2]], time * 0.7, 0.6, 1);
  sign(ctx, id, 0, 0, 0.92 * beat);
  if (old?.left > 0) sign(ctx, old.id, -29, 4, 0.62 * Math.min(1, old.left * 2));
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 1.17 + (i / 7) * Math.PI * 1.34, on = full > 0 || i < beats, x = Math.cos(a) * 18, y = 1 + Math.sin(a) * 17;
    blob(ctx, x, y, on ? 3.5 : 2.6, on ? 3.5 : 2.6, '#3a1420'); if (on) blob(ctx, x, y, 2.3, 2.3, i === beats - 1 || full > 0 ? '#ffffff' : SILK[2]); else blob(ctx, x, y, 1.2, 1.2, '#a07a5a');
  }
}
// Second Voice goes on: two small waves beside the sign of the chant, a strong one and a paler one. left: its seconds, it fades at the end.
export function paintVoice(ctx, time, left) {
  const s = Math.min(1, left * 2), beat = Math.sin(time * 6);
  glow(ctx, 29, 2, 18, 0.5 * s, '255,150,190');
  wave(ctx, 17, 3, 9 + beat, 4 * s, WINE); wave(ctx, 17, 3, 17 + beat * 1.5, 3 * s, PALE);
}
// The Last Verse: wings of golden cloth and the three signs. Behind the whole squad, so nobody is hidden. far: how far the wings are open, 0 to 1.
export function paintVerse(ctx, time, far = 1) {
  if (far <= 0.02) return;
  glow(ctx, 0, -44, 118 * far, 0.75, '255,206,90');
  for (const side of [-1, 1]) for (let i = 4; i >= 0; i--) { // five long strips on each side. The upper ones are longer, and all ends hang down and wave
    const a = 0.1 - i * 0.24 * far + Math.sin(time * 2.6 + i * 0.7) * 0.05, long = (70 + i * 17) * far;
    ribbon(ctx, (u) => [side * (3 + Math.cos(a) * long * u), -31 + Math.sin(a) * long * u - Math.sin(u * 2.4) * 20 * far + u ** 3 * 34 * far + Math.sin(u * 6 - time * 5 + i) * 3.4 * u], (9.5 + i * 0.8) * far, i ? (i % 2 ? SILK : GILT) : WINE, 12);
  }
  hoop(ctx, 0, 4, 40 * far, 9 * far, 3, SILK);
  ['wind', 'ember', 'stone'].forEach((id, i) => { const a = time * 1.1 + i * TAU / 3; sign(ctx, id, Math.cos(a) * 80 * far, -66 + Math.sin(a) * 24 * far, 0.98 * far); });
}
// Bell of Echoes, over its monster. The origin is where it hangs. rung: 1 just rung, 0 quiet. grown: 0 to 1.
export function paintBell(ctx, time, grown, rung = 0) {
  glow(ctx, 0, 18, 52, (0.5 + rung * 0.45) * grown, '255,206,90');
  bell(ctx, 0, 0, 1.12 * grown, Math.sin(time * 2.2) * 0.07 + Math.sin(rung * 13) * 0.5 * rung);
  for (const s of [-1, 1]) twinkle(ctx, s * 25, 15 + Math.sin(time * 3 + s) * 4, 3.6 * grown, SILK[1], SILK[4]);
}
// A skill has rung the bell: rings run out of it, down to everybody close by. up: how high the bell hangs. radius: how far it hurts.
export function paintRung(ctx, t, up, radius = 90) {
  for (let i = 0; i < 3; i++) { const q = clamp(t * 1.5 - i * 0.2); if (q > 0 && q < 1) hoop(ctx, 0, -up + 20 + q * (up - 16), radius * out(q), radius * 0.24 * out(q), 6 * (1 - q) + 0.4, i === 1 ? WINE : SILK); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; slit(ctx, Math.cos(a) * (26 + 34 * out(t)), -up + 18 + Math.sin(a) * (20 + 24 * out(t)), a, 11 * (1 - t), 3 * (1 - t), SILK); }
}
// Second Voice: the same hit once more, a moment later and paler.
export function paintEcho(ctx, t) {
  for (let i = 0; i < 2; i++) { const q = clamp(t * 1.5 - i * 0.24); if (q > 0 && q < 1) { hoop(ctx, 0, 0, 7 + 27 * out(q), 7 + 27 * out(q), 5 * (1 - q) + 0.3, i ? PALE : WINE); } }
  if (t < 0.6) burst(ctx, 0, 0, 21 * (1 - t), 6, [PALE[0], PALE[2], '#ffffff'], 0.5 + t, 0.32, 1);
}
// Encore: a golden ring turns around the friend like a wheel that starts again.
export function paintEncore(ctx, t) {
  const p = out(clamp(held(t, 12) * 1.8)), fade = 1 - clamp(t * 2.2 - 1.2);
  glow(ctx, 0, -28, 62, 0.8 * (1 - t), '255,214,90'); ring(ctx, 0, 5, t, 48, SILK);
  for (const way of [0, Math.PI]) {
    const a = way + p * 5.6;
    ribbon(ctx, (u) => [Math.cos(a - 2.1 + u * 2.1) * 40, -30 + Math.sin(a - 2.1 + u * 2.1) * 44], 5 * fade, way ? WINE : SILK, 12);
    if (fade > 0.05) shard(ctx, Math.cos(a) * 40, -30 + Math.sin(a) * 44, a + Math.PI / 2, 13 * fade, 8 * fade, way ? WINE : SILK);
  }
}

const extra = { // what comes with Fan Wave
  wind(ctx, t) { for (let i = 0; i < 3; i++) slit(ctx, 12 + out(t) * 46, -44 + i * 17, 0, 26 * (1 - t), 4 * (1 - t), BREEZE); },
  ember(ctx, t) { for (let i = 0; i < 4; i++) { const a = -0.5 - i * 0.7; flame(ctx, Math.cos(a) * 34 * out(t), -14 + Math.sin(a) * 30 * out(t), 20 * (1 - t), 6 * (1 - t), FIRE); } stroke(ctx, jag(-13, -46, 9, -6, 8, 3, 4), '#2a0c08', 5 * (1 - t)); stroke(ctx, jag(-13, -46, 9, -6, 8, 3, 4), FIRE[3], 2 * (1 - t)); },
  stone(ctx, t) { scatter(6, t, 48, 52, (x, y, a, i, s) => shard(ctx, x, y - 18, a, 9 * s, 6 * s, ROCK)); },
};

export const CHANTER_SHAPES = {
  fanSnap: { // the strong hit: two cuts that cross like scissors
    cast({ ctx, t }) { const p = out(clamp(held(t, 10) * 2.4)), w = 17 * (1 - clamp(t * 1.9)); if (w < 0.5) return; ctx.translate(20, -28); swoosh(ctx, 42, -1.5, -1.5 + p * 1.9, w, SILK); swoosh(ctx, 42, 1.5, 1.5 - p * 1.9, w, WINE); },
    shot({ ctx, time }) { glow(ctx, 0, 0, 30, 0.6, '255,206,90'); for (const [y, a, cols] of [[-6, 1, SILK], [6, -1, WINE]]) { slit(ctx, -20, y, 0, 25, 3.6, cols); lightFan(ctx, 0, y, 0.46, a * time * 24, 0.9, cols); } },
    hit({ ctx, t }) {
      const p = out(clamp(held(t, 10) * 3)), fade = 1 - t;
      slit(ctx, 0, -28, 0.72, 46 * p, 7.5 * fade, SILK); slit(ctx, 0, -28, -0.72, 46 * p, 7.5 * fade, WINE);
      if (t < 0.5) burst(ctx, 0, -28, 20 + 12 * p, 8, [SILK[1], SILK[3], '#ffffff'], 0.4, 0.36, 1);
      scatter(6, t, 46, 40, (x, y, a, i, s) => shard(ctx, x, y - 24, a, 6 * s, 2.8 * s, i % 2 ? WINE : SILK));
    },
  },
  fanWave: { // a gust, and the chant decides what comes with it
    castUnder({ ctx, t, far, tune }) { // behind everybody, because it blows past friends
      ring(ctx, 14, 5, t, 50, TUNES[tune] ?? SILK);
      const cols = TUNES[tune] ?? SILK, long = Math.max(120, far) + 30;
      for (let i = 2; i >= 0; i--) { const q = clamp(t * 1.5 - i * 0.14), p = out(q); if (q > 0 && q < 1) wave(ctx, 18 + p * long * 0.6 * (1 - i * 0.12), -28, 24 + p * 34, 27 * (1 - q), i === 1 ? SILK : cols); }
      const go = out(clamp(t * 1.4)), fade = 1 - clamp(t * 2 - 1);
      for (let i = 0; i < 3; i++) ribbon(ctx, (u) => { const x = go * long * (0.25 + 0.75 * u); return [24 + x, -28 + (i - 1) * (14 + 12 * u) + Math.sin(u * 9 + t * 9 + i * 2) * 5]; }, 3.8 * fade, i === 1 ? SILK : cols, 12);
    },
    shot({ ctx, time, tune }) { const cols = TUNES[tune] ?? SILK; glow(ctx, 0, 0, 46, 0.5, '255,240,170'); for (let i = 1; i >= 0; i--) wave(ctx, -28 - i * 18, 0, 28, 13 - i * 4, i ? SILK : cols); for (const s of [-1, 1]) ribbon(ctx, (u) => [-58 + u * 54, s * (16 - u * 5) + Math.sin(u * 6 - time * 16) * 4], 3.4, cols, 8); },
    hit({ ctx, t, radius, tune }) {
      const cols = TUNES[tune] ?? SILK, fade = 1 - t;
      ring(ctx, 0, 5, t, Math.max(46, (radius || 60) * 0.9), cols); wave(ctx, -26 + out(t) * 20, -28, 32 + out(t) * 12, 18 * fade, cols);
      if (t < 0.45) burst(ctx, 0, -28, 28, 8, [cols[1], cols[3], '#ffffff'], 0.2, 0.36, 1);
      (extra[tune] ?? extra.wind)(ctx, t);
    },
  },
  changeOfTune: { // the new sign comes up out of the ground, and silk in its colour goes around
    castUnder({ ctx, t, tune }) {
      const cols = TUNES[tune] ?? SILK, fade = 1 - clamp(t * 2.4 - 1.4), p = out(clamp(held(t, 11) * 1.7));
      glow(ctx, 0, -34, 92, 0.8 * (1 - t), TUNE_LIGHT[tune] ?? '255,214,90'); ring(ctx, 0, 5, t, 86, cols); ring(ctx, 0, 5, clamp(t * 1.3), 56, SILK);
      for (let i = 0; i < 3; i++) ribbon(ctx, (u) => { const a = i * 2.1 + p * 4.6 - u * 2.2, r = 44 + 8 * p; return [Math.cos(a) * r, 4 - (p * 74 + i * 6) * (1 - u * 0.6) + Math.sin(a) * 9]; }, 7 * fade, i ? cols : SILK, 12);
      sign(ctx, tune ?? 'wind', 0, -40 - p * 68, 2.1 * p * fade);
    },
    cast({ ctx, t }) { for (let i = 0; i < 4; i++) { const q = clamp(t * 1.4 - i * 0.1), s = i % 2 ? 1 : -1; if (q > 0 && q < 1) note(ctx, s * (34 + i * 7), -10 - q * 74, 7 * Math.sin(q * Math.PI), i); } },
  },
  encore: { // a short dance, and golden lights run over to the friend
    castUnder({ ctx, t }) { paintEncore(ctx, t); },
    cast({ ctx, t }) { for (let i = 0; i < 5; i++) { const q = clamp(t * 1.3 - i * 0.07), s = i % 2 ? 1 : -1; if (q > 0 && q < 1) note(ctx, s * (32 + pick(i) * 16), -12 - q * 62, 8 * Math.sin(q * Math.PI), i); } },
  },
  flyingFans: { // both fans fly out and come back: one over the heads of the friends and one at their feet, and together at the monsters
    cast({ ctx, t, far }) {
      const long = Math.max(130, far) + 70, away = (v) => Math.sin(clamp(v) * Math.PI) ** 0.8, turn = t * 34;
      [[-92, -46, SILK, 0], [-6, -16, WINE, 0.07]].forEach(([near, there, cols, late], i) => {
        const q = clamp(t * 1.08 - late), at = (v) => { const k = away(v); return [24 + k * long, near + (there - near) * k ** 2]; };
        if (q <= 0 || q >= 1) return;
        ribbon(ctx, (u) => at(q - 0.17 * (1 - u)), 9, cols, 10); const [x, up] = at(q);
        glow(ctx, x, up, 42, 0.6, '255,206,90'); lightFan(ctx, x, up, 0.78, i ? -turn : turn, 1.15, cols);
        for (let k = 1; k < 3; k++) { const [a, b] = at(q - k * 0.05); twinkle(ctx, a, b + (k % 2 ? 9 : -9), 5 - k, cols[0], cols[4]); }
      });
    },
    hit({ ctx, t }) { const p = out(clamp(held(t, 10) * 2.6)); for (const [a, cols] of [[0.25, SILK], [-0.35, WINE]]) slit(ctx, 0, -28, a, 48 * p, 7 * (1 - t), cols); if (t < 0.45) burst(ctx, 0, -28, 26, 9, [WINE[1], SILK[2], '#ffffff'], 0.2, 0.36, 1); scatter(5, t, 48, 44, (x, y, a, i, s) => shard(ctx, x, y - 24, a, 6 * s, 3 * s, SILK)); },
  },
  bellOfEchoes: { // hung up with one beat of the fan. The bell itself stays, see paintBell
    cast({ ctx, t }) { const p = out(clamp(held(t, 9) * 2.4)); ctx.translate(20, -44); swoosh(ctx, 40, -2.2, -2.2 + p * 2.5, 17 * (1 - t), SILK); for (let i = 0; i < 3; i++) note(ctx, 26 + i * 18 * out(t), -14 - i * 13, 7 * (1 - t), i); },
    shot({ ctx, time }) { glow(ctx, 0, 0, 34, 0.7, '255,206,90'); slit(ctx, -22, 0, 0, 28, 5, SILK); bell(ctx, 0, -16, 0.7, Math.sin(time * 20) * 0.4); },
    hit({ ctx, t }) { glow(ctx, 0, -40, 90, 0.8 * (1 - t), '255,206,90'); paintRung(ctx, t, 86, 84); for (const s of [-1, 1]) slit(ctx, s * 32, -44, Math.PI / 2, 46 * (1 - t), 4 * (1 - t), SILK); },
  },
  secondVoice: { // two voices: a strong wave, and a paler one right behind it
    castUnder({ ctx, t }) {
      glow(ctx, 4, -36, 110, 0.8 * (1 - t), '255,150,190');
      for (let i = 0; i < 4; i++) { const q = clamp(t * 1.45 - i * 0.12); if (q > 0 && q < 1) hoop(ctx, 4, -36, 24 + 82 * out(q), 20 + 58 * out(q), (i % 2 ? 4 : 8) * (1 - q) + 0.4, i % 2 ? PALE : WINE); }
      ring(ctx, 0, 5, t, 96, SILK);
      const fade = 1 - clamp(t * 2.2 - 1.2), go = out(clamp(t * 1.5));
      for (const [s, cols, late] of [[-1, WINE, 0], [1, PALE, 0.5]]) ribbon(ctx, (u) => [36 + go * 130 * u, -40 + s * 6 + Math.sin(u * 9 - t * 8 + late) * 13], 6.5 * fade, cols, 14);
    },
    cast({ ctx, t }) { for (const s of [-1, 1]) note(ctx, s * 44, -30 - t * 50, 8 * Math.sin(clamp(t * 1.3) * Math.PI), s); },
  },
  danceOfSilk: { // a whirl of cloth through a whole group. The back half is behind everybody, the front half is low
    castUnder({ ctx, t }) { ring(ctx, 0, 5, t, 60, WINE); },
    cast({ ctx, t }) { const p = out(clamp(held(t, 10) * 2)); ctx.translate(4, 0); swoosh(ctx, 56, -2.6, -2.6 + p * 5, 20 * (1 - t), WINE, 0.2); swoosh(ctx, 44, 0.4, 0.4 + p * 5, 14 * (1 - t), SILK, 0.2); },
    shot({ ctx, time }) { glow(ctx, 0, 0, 40, 0.6, '255,120,150'); for (const [s, cols] of [[-1, SILK], [1, WINE]]) ribbon(ctx, (u) => [-66 + u * 72, Math.sin(u * 6 - time * 20) * 11 * s], 7, cols, 12); lightFan(ctx, 0, 0, 0.62, time * 26, 1.1, SILK); },
    hitUnder({ ctx, t, radius }) {
      const r = Math.max(70, radius), p = out(clamp(t * 3)), fade = 1 - clamp(t * 2.4 - 1.4), a = t * 13;
      glow(ctx, 0, -34, r * 1.35, 0.85 * fade, '255,150,110'); hoop(ctx, 0, 6, r * 1.1 * p, 20 * p, 9 * (1 - t) + 0.5, SILK);
      for (let i = 0; i < 6; i++) { // cloth that turns, wider and wider to the top
        const wide = r * (0.62 + i * 0.11) * p, from = a * (0.9 - i * 0.05) + i * 1.3;
        ctx.save(); ctx.translate(Math.sin(a * 0.5 + i) * 5, 2 - i * 21 * p); swoosh(ctx, wide, from, from + 4.4, 46 * fade, i % 2 ? WINE : SILK, 0.27, 0.3); ctx.restore();
      }
      for (let i = 0; i < 2; i++) { const b = -a * 1.1 + i * Math.PI, q = Math.sin(b) < 0 ? 1 : 0.55; lightFan(ctx, Math.cos(b) * r * 0.95 * p, -58 - i * 34 + Math.sin(b) * 15, 0.86 * fade * q, b * 2, 1.15, i ? WINE : SILK); }
    },
    hit({ ctx, t, radius }) {
      const r = Math.max(70, radius), p = out(clamp(t * 3)), fade = 1 - clamp(t * 2.4 - 1.4), a = t * 13;
      for (let i = 0; i < 3; i++) ribbon(ctx, (u) => { const b = 0.1 + ((a * 0.4 + i * 1.05) % (Math.PI - 0.9)) + u * 0.9; return [Math.cos(b) * r * 1.05 * p, 1 + Math.sin(b) * 13 - i * 5]; }, 7 * fade, i % 2 ? SILK : WINE, 9);
      for (let i = 0; i < 6; i++) { const q = (t * 2.2 + i * 0.17) % 1, x = (pick(i + 3) - 0.5) * 1.7 * r; slit(ctx, x, -14 - q * 44, -0.5 + (i % 2), 22 * (1 - q) * fade, 4 * (1 - q) * fade, i % 2 ? SILK : WINE); }
      for (let i = 0; i < 2; i++) note(ctx, (i ? 0.8 : -0.8) * r, -30 - t * 40, 9 * fade, i);
    },
  },
};

// ---------- The icons, on a grid of 48 by 48, see icons.js. rhythm is the passive, lastVerse the ultimate ----------
const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const real = (c, x, y, turn, size, open = 1) => put(c, x, y, 0, size, () => fan(pen(c, { lw: 1.5 }), 0, 0, turn, open));
export const CHANTER_PICTURES = {
  fanSnap: [WINE, (c) => { burst(c, 34, 24, 21, 9, [WINE[1], WINE[2], SILK[3]], 0.2, 0.42, 1); real(c, 9, 36, -0.5, 0.74, 0.28); real(c, 9, 12, 0.5, 0.74, 0.28); }],
  fanWave: [BREEZE, (c) => { for (const [x, w] of [[1, 9], [-10, 6]]) wave(c, x + 14, 24, 30, w, BREEZE); real(c, 7, 24, 0, 0.72, 0.8); }],
  changeOfTune: [SILK, (c) => { put(c, 24, 24, 0, 1, () => { swoosh(c, 23, -2.9, -0.5, 9, SILK); swoosh(c, 23, 0.25, 2.65, 9, WINE); }); sign(c, 'wind', 15, 17, 0.86); sign(c, 'ember', 34, 20, 0.92); sign(c, 'stone', 23, 35, 0.78); }],
  encore: [WINE, (c) => { for (const [way, cols] of [[0, SILK], [Math.PI, WINE]]) put(c, 24, 24, way, 1, () => { swoosh(c, 21, -2.75, -0.35, 11, cols, 1, 0); shard(c, 18.5, -1, 1.75, 11, 8, cols); }); burst(c, 24, 24, 13, 5, [SILK[0], SILK[2], SILK[4]], -Math.PI / 2, 0.45, 1); }],
  flyingFans: [WINE, (c) => { ribbon(c, (u) => [2 + u * 28, 41 - Math.sin(u * 2.2) * 30], 5, SILK, 10); ribbon(c, (u) => [46 - u * 28, 7 + Math.sin(u * 2.2) * 30], 5, WINE, 10); lightFan(c, 32, 17, 0.52, -0.6, 1.1, SILK); lightFan(c, 16, 32, 0.52, 2.5, 1.1, WINE); }],
  bellOfEchoes: [SILK, (c) => { for (const r of [22, 15]) hoop(c, 24, 38, r, r * 0.32, 2.4, WINE); bell(c, 24, 6, 1.08, 0.14); for (const s of [-1, 1]) for (const [a, l] of [[-0.35, 8], [0.25, 6]]) slit(c, 24 + s * 19, 18 + a * 24, s * a, l, 2.4, SILK); }],
  secondVoice: [PALE, (c) => { for (const [x, r, w, cols] of [[4, 40, 9, PALE], [1, 30, 11, WINE], [0, 17, 9, SILK]]) wave(c, x, 24, r, w, cols, -0.8, 0.8); blob(c, 7, 24, 6, 6, WINE[0]); blob(c, 7, 24, 4, 4, SILK[3]); }],
  danceOfSilk: [WINE, (c) => { for (const [y, rx, cols, w] of [[13, 19, SILK, 11], [26, 15, WINE, 10], [38, 10, SILK, 8]]) put(c, 24, y, -0.12, 1, () => { swoosh(c, rx, -3.3, 2.6, w, cols, 0.42, 0.4); }); lightFan(c, 24, 21, 0.44, -Math.PI / 2, 1.1, SILK); }],
  rhythm: [SILK, (c) => { for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * TAU / 8; blob(c, 24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18, 3.6, 3.6, SILK[2]); } bell(c, 24, 12, 0.7); }],
  lastVerse: [SILK, (c) => { burst(c, 24, 28, 37, 12, [SILK[1], SILK[2], SILK[3]], 0.13, 0.5, 1); put(c, 24, 44, 0, 0.5, () => { for (const s of [-1, 1]) for (let i = 3; i >= 0; i--) { const a = -0.1 - i * 0.34; ribbon(c, (u) => [s * Math.cos(a) * 50 * u, -12 + Math.sin(a) * 62 * u - Math.sin(u * 3) * 8], 10, i % 2 ? WINE : SILK, 8); } }); sign(c, 'wind', 10, 9, 0.66); sign(c, 'stone', 38, 9, 0.62); sign(c, 'ember', 24, 24, 1.35); }],
};
