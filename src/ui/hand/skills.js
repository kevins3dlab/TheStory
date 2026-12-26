// The skills of the four starters, drawn by hand. The parts and what they get are explained in ui/effects.js.
import { glow } from '../sprites.js';
import { blob, burst, clamp, cloud, dart, flame, held, hoop, jag, lightning, moon, out, petal, pick, plus, poly, puff, shard, slit, snowflake, spike, stroke, swoosh, twinkle } from './brushes.js';

const TAU = Math.PI * 2;
// line, deep, base, light, white
const GOLD = ['#7a2a10', '#c8601a', '#ffa92e', '#ffe07a', '#ffffff'];
const STEEL = ['#22335c', '#4d74ac', '#8dbbe8', '#d3ecff', '#ffffff'];
const IRON = ['#1c2440', '#5a6a94', '#8c9cc4', '#dfe9f6', '#ffd25a']; // steel, and gold in the middle
const BLUE = ['#122a60', '#2459b4', '#4b9bf0', '#abdcff', '#ffffff'];
const LEAF = ['#0e4a38', '#1f8a56', '#4fd07e', '#b9ffc4', '#ffffff'];
const EARTH = ['#3a1c14', '#7a3f22', '#b9703a', '#eab06a', '#ffe9b8'];
const FIRE = ['#7a1410', '#c8321a', '#ff6a1e', '#ffc13a', '#fff6c8'];
const SUN = ['#8a4a10', '#d98a22', '#ffc23e', '#ffe99a', '#ffffff'];
const VOLT = ['#0c3a6a', '#1a86c4', '#38d0f6', '#b2f6ff', '#ffffff'];
const PAPER = ['#6a1c10', '#c2461a', '#ff8f2c', '#ffd265', '#fff6d2'];
const ICE = ['#1c3f7e', '#4a86cc', '#7fc4f6', '#d4f2ff', '#ffffff'];
const VIOLET = ['#2a1168', '#5e30b8', '#9a62f4', '#d6b8ff', '#ffffff'];
const LIME = ['#1c4a10', '#4a9420', '#86d63a', '#d6fb7e', '#ffffff'];
const PEARL = ['#5a3a1e', '#b48a4a', '#f0cf8a', '#fff3cf', '#ffffff'];
const TEAL = ['#0a4048', '#158878', '#2fd0a8', '#b0ffe2', '#ffffff'];
const ROPE = ['#5a1a1c', '#a8303a', '#ee5a52', '#ffb49a', '#ffffff'];
const MOON = ['#1e2a72', '#4a5cc4', '#8ea2fa', '#dbe4ff', '#ffffff'];
const ROSE = ['#6a1040', '#b82a62', '#fa6490', '#ffb6c6', '#ffffff'];
const CRIMSON = ['#5a1038', '#c42a5c', '#ff5a68', '#ffc090', '#ffffff'];
const SMOKE = ['#4a3f62', '#7c7096', '#a99fc0', '#e4def0', '#ffffff'];
const MAGENTA = ['#5a1068', '#a42aa8', '#ec5ad2', '#ffb8f2', '#ffffff'];
const PEACH = ['#7a2420', '#d0563a', '#ff9468', '#ffd8b0', '#ffffff'];
const NIGHT = ['#0c0720', '#241244', '#7a3cd8', '#d49cff', '#ffffff'];

export const RAMPS = { GOLD, STEEL, IRON, BLUE, LEAF, EARTH, FIRE, SUN, VOLT, PAPER, ICE, VIOLET, LIME, PEARL, TEAL, ROPE, MOON, ROSE, CRIMSON, SMOKE, MAGENTA, PEACH, NIGHT };

// Pieces that fly out in a bow and fall.
export function scatter(count, t, wide, high, draw) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const far = (0.45 + pick(i) * 0.55) * out(t);
    draw(Math.cos(a) * wide * far, -Math.abs(Math.sin(a)) * high * far + t * t * high * 0.55, a + t * 5, i, 1 - t * 0.55);
  }
}
export const lantern = (ctx, x, y, s) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[-5, -13], [5, -13], [6.5, -10], [10.5, -6], [10.5, 5], [6.5, 10], [5, 13], [-5, 13], [-6.5, 10], [-10.5, 5], [-10.5, -6], [-6.5, -10]], PAPER[0]);
  poly(ctx, [[-6, -8.5], [6, -8.5], [9, -5], [9, 4.5], [6, 8.5], [-6, 8.5], [-9, 4.5], [-9, -5]], PAPER[2]);
  poly(ctx, [[-4, -8.5], [2.5, -8.5], [4, -5], [4, 4.5], [2.5, 8.5], [-4, 8.5], [-5.5, 4.5], [-5.5, -5]], PAPER[3]);
  poly(ctx, [[0, -6], [3, 0], [0, 5.5], [-3, 0]], PAPER[4]);
  ctx.restore();
};
export const shieldShape = (ctx, x, y, s, cols) => {
  const at = (k) => [[0, -30], [12, -25], [24, -27], [22, 4], [12, 22], [0, 33], [-12, 22], [-22, 4], [-24, -27], [-12, -25]].map(([a, b]) => [x + a * s * k * 0.8, y + b * s * k]);
  poly(ctx, at(1.1), cols[0]); poly(ctx, at(1), cols[3]); poly(ctx, at(0.8), cols[2]);
  poly(ctx, at(0.8).slice(0, 6), cols[1]);
  poly(ctx, [[x, y - 15 * s], [x + 8 * s, y - 2 * s], [x, y + 14 * s], [x - 8 * s, y - 2 * s]], cols[4]);
};
const plate = (ctx, x, y, r) => shieldShape(ctx, x, y, r / 24, IRON); // a small steel shield with a lantern light

export const STARTER_SHAPES = {
  // ---------- fighter: gold, steel and the ground ----------
  chop: {
    cast({ ctx, t }) {
      const p = out(clamp(held(t) * 2.4));
      ctx.translate(6, -30);
      swoosh(ctx, 74, -2.5, -2.5 + p * 3.3, 38 * (1 - t * 0.5), GOLD);
      if (t > 0.35) swoosh(ctx, 84, -1.1, 0.7, 7 * (1 - t), GOLD, 1, 0);
    },
    hitUnder({ ctx, t }) { if (t < 0.62) burst(ctx, 0, -22, 30 + out(held(t)) * 38, 9, [GOLD[2], GOLD[3], GOLD[4]], 0.2, 0.42); },
    hit({ ctx, t }) {
      slit(ctx, 2, -28, 1.25, 46 * out(clamp(t * 4)), 9 * (1 - t), GOLD);
      scatter(9, t, 58, 58, (x, y, a, i, s) => shard(ctx, x, y - 18, a, 7 * s, 2.6 * s, i % 2 ? GOLD : STEEL));
    },
  },
  shield: {
    cast({ ctx, t }) {
      const p = out(clamp(held(t, 9) * 2.5));
      for (const y of [-48, -30, -12]) slit(ctx, 8 + p * 16, y, 0, 26 * (1 - t) + 4, 3.4 * (1 - t), BLUE);
      shieldShape(ctx, 14 + p * 36, -30, 0.7 + p * 0.45, BLUE);
      if (p > 0.6) twinkle(ctx, 34 + p * 36, -54, 13 * (1 - t), BLUE[1], '#ffffff');
    },
    hit({ ctx, t }) {
      const p = held(t);
      burst(ctx, 0, -28, 26 + out(p) * 30, 8, [BLUE[1], BLUE[2], BLUE[3], BLUE[4]], p, 0.4);
      for (let i = 0; i < 5; i++) { // stars around the head
        const a = -2.7 + i * 0.6;
        burst(ctx, Math.cos(a) * (18 + out(t) * 40), -36 + Math.sin(a) * (14 + out(t) * 32), 9 - t * 4, 5, [SUN[0], SUN[2], SUN[4]], i + t * 3, 0.45, 1);
      }
    },
  },
  bulwark: {
    cast({ ctx, t }) {
      const p = out(clamp(held(t, 9) * 1.6));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, far = 80 - p * 44;
        plate(ctx, Math.cos(a) * far, -32 + Math.sin(a) * far * 1.1, 15);
      }
      if (t > 0.45) burst(ctx, 0, -32, 62 * (t - 0.2), 8, [STEEL[3], STEEL[4]], 0.2, 0.2, 1);
    },
    aura({ ctx, time }) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + held((time * 0.08) % 1, 48) * TAU;
        plate(ctx, 2 + Math.cos(a) * 36, -32 + Math.sin(a) * 40, 10);
      }
    },
  },
  sweep: {
    castUnder({ ctx, t }) { ctx.translate(18, -14); swoosh(ctx, 112, 3.3, 3.3 + out(clamp(held(t) * 1.8)) * 2.6, 34 * (1 - t * 0.4), GOLD, 0.3); },
    cast({ ctx, t }) {
      const end = 2.9 - out(clamp(held(t) * 1.8)) * 3.5;
      ctx.translate(18, -14);
      swoosh(ctx, 122, 2.9, end, 56 * (1 - t * 0.5), GOLD, 0.32);
      twinkle(ctx, Math.cos(end) * 118, Math.sin(end) * 118 * 0.32, 15 * (1 - t), GOLD[1], '#ffffff');
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 7; i++) {
        const x = (i / 6 - 0.5) * 2 * radius * (1 + t * 0.2);
        shard(ctx, x, -12 - out(t) * (24 + (i % 3) * 10) + t * t * 22, -1.2 + i * 0.3 + t * 4, 8 - t * 4, 2.6, GOLD);
      }
      for (const x of [-0.6, 0.1, 0.7]) slit(ctx, x * radius, -20, -0.35, 24 * (1 - t), 5 * (1 - t), GOLD);
    },
  },
  wind: {
    cast({ ctx, t }) {
      const f = held(t, 12);
      for (let k = 0; k < 3; k++) { // ribbons that climb
        const y = 2 - f * 58 - k * 15;
        ctx.save(); ctx.translate(0, y); swoosh(ctx, 40 - k * 6, 2.9 + k * 0.5 + f * 5, 5.7 + k * 0.5 + f * 5, 22 * (1 - t * 0.6), LEAF, 0.36, 0.7); ctx.restore();
      }
      for (let i = 0; i < 6; i++) petal(ctx, Math.sin(i * 2 + t * 7) * 34, 2 - ((t * 1.1 + i / 6) % 1) * 78, i + t * 6, 1 - t * 0.4, LEAF[0], i % 2 ? LEAF[2] : LEAF[3]);
      for (let i = 0; i < 3; i++) plus(ctx, -20 + i * 20, -34 - t * 44 - (i % 2) * 14, 6, LEAF[0], i % 2 ? LEAF[4] : LEAF[2]);
    },
  },
  quake: {
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 10) * 3));
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.2;
        const crack = jag(0, 5, Math.cos(a) * radius * p, Math.sin(a) * 15 * p + 5, 5, i);
        stroke(ctx, crack, '#1c0c0c', 9 * (1 - t * 0.5)); stroke(ctx, crack, FIRE[2], 4.5 * (1 - t)); stroke(ctx, crack, FIRE[4], 1.6 * (1 - t));
      }
      hoop(ctx, 0, 5, radius * out(t), 19 * out(t), 8 * (1 - t), FIRE);
    },
    hit({ ctx, t, radius }) {
      const grow = out(clamp(held(t, 10) * 4)) * (1 - clamp((t - 0.65) * 3));
      for (let i = 0; i < 7; i++) spike(ctx, (i / 6 - 0.5) * 1.8 * radius, 7, (26 + pick(i + 5) * 34) * grow, 11 + pick(i + 2) * 5, (i / 6 - 0.5) * 30, EARTH); // slabs of rock break out
      for (let i = 0; i < 4; i++) shard(ctx, (pick(i) - 0.5) * 2 * radius * (0.5 + t * 0.6), -Math.sin(clamp(t * 1.15) * Math.PI) * (46 + pick(i + 20) * 54), i + t * 6, 8, 5, EARTH);
      cloud(ctx, [-1.1, -1, -0.88, 0.88, 1, 1.1].map((k, i) => [k * radius * (0.7 + t * 0.3), 5 - (i % 3 === 1 ? 7 : 0) - t * 8, 10 * (1 - t) + 1]), ['#6a4630', '', '#c99a68', '#f0d3a2']);
    },
  },

  // ---------- mage: fire, light, lightning, ice and stars ----------
  ember: {
    shot({ ctx, time }) {
      glow(ctx, 0, 0, 34, 0.7, '255,120,40');
      const k = Math.floor(time * 14) % 2;
      ctx.save(); ctx.rotate(-Math.PI / 2); flame(ctx, 0, 8, 46 + k * 7, 13, FIRE, k ? 5 : -5); ctx.restore();
      for (let i = 0; i < 3; i++) petal(ctx, -34 - i * 10, Math.sin(time * 26 + i * 2) * 8, time * 9 + i, 0.8 - i * 0.15, FIRE[0], FIRE[3]);
    },
    hitUnder({ ctx, t }) { if (t < 0.62) burst(ctx, 0, -24, 28 + out(held(t)) * 40, 10, [FIRE[1], FIRE[2], FIRE[3], FIRE[4]], 0.1, 0.5); },
    hit({ ctx, t }) {
      const p = Math.sin(clamp(held(t) * 1.1 + 0.15) * Math.PI);
      for (const i of [-2, 2, -1, 1, 0]) flame(ctx, i * (10 + t * 6), 4, (62 - Math.abs(i) * 13) * p + 3, 12 * p + 2, FIRE, i * 5);
      scatter(7, t, 60, 74, (x, y, a, i, s) => petal(ctx, x, y - 22, a, s, FIRE[0], i % 2 ? FIRE[3] : FIRE[2]));
    },
  },
  glow: {
    cast({ ctx, t, far }) {
      const x = far; // the friend. drawPart already turned the canvas towards them
      const p = clamp((t - 0.25) * 1.8);
      if (p > 0) {
        const w = 40 * Math.sin(clamp(p * 1.2 + 0.2) * Math.PI) + 8;
        ctx.fillStyle = 'rgba(255,206,96,.5)';
        ctx.fillRect(x - w / 2, -104, w, 106);
        poly(ctx, [[x - w * 0.24, -104], [x + w * 0.24, -104], [x + w * 0.24, 2], [x - w * 0.24, 2]], 'rgba(255,244,196,.7)');
        hoop(ctx, x, 1, 26, 7, 4 * (1 - p) + 0.5, SUN);
        plus(ctx, x, -58 - p * 26, 9, SUN[0], '#ffffff');
        for (let i = 0; i < 5; i++) twinkle(ctx, x + Math.sin(i * 2.6) * 24, -8 - ((p * 0.9 + i / 5) % 1) * 78, 7, SUN[1], SUN[4]);
      }
      for (let i = 0; i < 6; i++) { // small lights float over
        const q = clamp(t * 2.2 - i * 0.09);
        if (q > 0 && q < 1) twinkle(ctx, 27 + (x - 27) * q, -60 - Math.sin(q * Math.PI) * (34 + (i % 3) * 9) + q * 24, 9 - (i % 3), SUN[1], i % 2 ? SUN[4] : SUN[3]);
      }
    },
  },
  sparks: {
    shot({ ctx, time }) {
      glow(ctx, 0, 0, 28, 0.7, '90,220,255');
      const f = Math.floor(time * 14);
      for (let i = 0; i < 3; i++) { const a = f * 1.3 + i * 2.1; lightning(ctx, jag(0, 0, Math.cos(a) * 20, Math.sin(a) * 20, 6, i + f, 3), VOLT, 2.6); }
      burst(ctx, 0, 0, 13, 6, [VOLT[0], VOLT[2], VOLT[4]], f, 0.5, 1);
    },
    hitUnder({ ctx, t }) { if (t < 0.62) burst(ctx, 0, -22, 26 + out(held(t)) * 44, 11, [VOLT[2], VOLT[3], VOLT[4]], 0.3, 0.36); },
    hit({ ctx, t, radius }) {
      const f = held(t, 8), r = radius * out(clamp(f * 1.7)), w = 6 * (1 - t * 0.6);
      for (let i = 0; i < 6; i++) { // a broken ring of lightning, new in every drawing
        const a = (i / 6) * TAU + f, b = a + 0.95;
        lightning(ctx, jag(Math.cos(a) * r, -20 + Math.sin(a) * r * 0.42, Math.cos(b) * r, -20 + Math.sin(b) * r * 0.42, 11, i + f * 31, 4), VOLT, w);
      }
      for (let i = 0; i < 3; i++) lightning(ctx, jag((i - 1) * radius * 0.55, -92, (i - 1) * radius * 0.6, 4, 15, i * 9 + f * 17, 6), VOLT, w * 0.8);
    },
  },
  lanterns: {
    castUnder({ ctx, t }) {
      const p = out(clamp(held(t, 12) * 2));
      hoop(ctx, 0, 4, 125 * p, 17 * p, 6 * (1 - t) + 1, PAPER);
      hoop(ctx, 0, 4, 98 * p, 12 * p, 2, PAPER);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t; twinkle(ctx, Math.cos(a) * 112 * p, 4 + Math.sin(a) * 15 * p, 6, PAPER[1], PAPER[4]); }
    },
    cast({ ctx, t }) {
      for (let i = 0; i < 7; i++) {
        const y = -10 - out(clamp(t * 1.3 - pick(i) * 0.15)) * (62 + (i % 2) * 26);
        const x = (i - 3) * 37 + Math.sin(t * 5 + i) * 3;
        glow(ctx, x, y, 30, 0.5, '255,170,60');
        lantern(ctx, x, y, 0.85 + (i % 3) * 0.12);
      }
    },
  },
  frost: {
    shot({ ctx, time }) { glow(ctx, 0, 0, 30, 0.6, '160,215,255'); snowflake(ctx, 0, 0, 14, Math.floor(time * 12) * 0.5, ICE[0], ICE[4], 2.6); },
    hitUnder({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 3));
      snowflake(ctx, 0, -64, 56 * p, Math.floor(t * 12) * 0.06, 'rgba(74,134,204,.75)', 'rgba(230,247,255,.9)', 5);
      blob(ctx, 0, 5, radius * p + 2, 15, ICE[1]); blob(ctx, 0, 4.5, radius * p, 13, ICE[2]); blob(ctx, -radius * 0.12, 3, radius * p * 0.7, 7.5, ICE[3]);
    },
    hit({ ctx, t, radius }) {
      const p = out(clamp(held(t, 12) * 3.4));
      for (let i = 0; i < 9; i++) spike(ctx, (i / 8 - 0.5) * 2 * radius, 8, (16 + pick(i + 3) * 24) * p, 8 + pick(i) * 3, (i / 8 - 0.5) * 26, ICE);
      for (let i = 0; i < 5; i++) twinkle(ctx, (pick(i + 9) - 0.5) * 2 * radius, -14 - pick(i + 30) * 52 + t * 14, 8 * Math.sin(clamp(t * 1.4 - i * 0.08) * Math.PI), ICE[1], '#ffffff');
    },
  },
  star: {
    sky: true, // comes from above and not from the hero
    shot({ ctx, t, time }) {
      const x = -120 * (1 - t), y = -250 * (1 - t) - 18;
      poly(ctx, [[x - 22, y - 6], [x - 84, y - 150], [x + 14, y - 22]], VIOLET[1]);
      poly(ctx, [[x - 17, y - 6], [x - 74, y - 130], [x + 8, y - 20]], VIOLET[2]);
      poly(ctx, [[x - 9, y - 6], [x - 52, y - 92], [x + 3, y - 16]], VIOLET[4]);
      glow(ctx, x, y, 54, 0.8, '180,130,255');
      burst(ctx, x, y, 30, 5, [VIOLET[0], SUN[2], SUN[3], SUN[4]], Math.floor(time * 12) * 0.5 - Math.PI / 2, 0.52, 1);
    },
    hitUnder({ ctx, t, radius }) {
      const p = held(t, 9);
      if (t < 0.66) burst(ctx, 0, -26, 60 + out(p) * 86, 13, [VIOLET[2], VIOLET[3], VIOLET[4]], 0.12, 0.4);
      hoop(ctx, 0, 5, radius * out(t), 19 * out(t), 11 * (1 - t), VIOLET);
    },
    hit({ ctx, t, radius }) {
      const p = held(t, 9);
      if (p < 0.55) burst(ctx, 0, -26, 36 + out(p) * 34, 8, [SUN[1], SUN[2], SUN[3], SUN[4]], 0.3 + p, 0.44);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * ((i + 0.5) / 9);
        burst(ctx, Math.cos(a) * radius * out(t) * 0.95, -14 + Math.sin(a) * 84 * out(t) + t * t * 26, 10 - t * 4, 5, i % 2 ? [VIOLET[0], VIOLET[2], VIOLET[4]] : [SUN[0], SUN[2], SUN[4]], i + t * 4, 0.48, 1);
      }
    },
  },

  // ---------- archer: one look for each kind of arrow ----------
  twin: {
    shot({ ctx, n }) { ctx.translate(0, n % 2 ? -8 : 8); dart(ctx, 10, 0, 0, 26, LEAF, 34); },
    hit({ ctx, t, n }) {
      const y = n % 2 ? -36 : -18;
      burst(ctx, 0, y, 14 + out(held(t, 5)) * 22, 6, [LEAF[1], LEAF[2], LEAF[3], LEAF[4]], n % 2, 0.3);
      scatter(4, t, 34, 34, (x, dy, a, i, s) => petal(ctx, x, y + dy, a, s * 0.9, LEAF[0], LEAF[3]));
    },
  },
  lance: {
    cast({ ctx, t }) {
      const p = clamp(held(t) * 2.2);
      if (p < 1) { hoop(ctx, 28, -22, 30 * (1 - p), 34 * (1 - p), 4, PEARL); burst(ctx, 28, -22, 26 * p, 4, [PEARL[2], PEARL[4]], 0, 0.2, 1); }
    },
    shot({ ctx, time, tail = 1 }) {
      const k = Math.floor(time * 14) % 2;
      poly(ctx, [[-150 * tail - 10, 0], [-10, -11], [-10, 11]], PEARL[1]); poly(ctx, [[-138 * tail - 10, 0], [-10, -8.5], [-10, 8.5]], PEARL[3]); poly(ctx, [[-110 * tail - 8, 0], [-8, -4], [-8, 4]], '#ffffff');
      for (const x of [-34, -68]) if (-x < 150 * tail) hoop(ctx, x - k * 7, 0, 5, 16 + x / 9, 3, PEARL);
      shard(ctx, 6, 0, 0, 24, 10, PEARL);
    },
    hit({ ctx, t }) {
      const p = out(held(t, 6));
      slit(ctx, 26, -28, 0, 34 + p * 74, 11 * (1 - t), PEARL);
      hoop(ctx, 8 + p * 20, -28, 7 + p * 6, 20 + p * 26, 5 * (1 - t) + 0.5, PEARL);
      hoop(ctx, 28 + p * 42, -28, 4 + p * 4, 12 + p * 14, 4 * (1 - t) + 0.5, PEARL);
    },
  },
  rain: {
    sky: true,
    shot({ ctx, t, far }) {
      if (t < 0.45) { // up from the bow, out of sight
        for (let i = 0; i < 3; i++) dart(ctx, -far + 20 + i * 10 + t * 60, -50 - t * 460 + i * 14, -1.25, 24, TEAL, 40);
      } else {
        const p = (t - 0.45) / 0.55;
        for (let i = 0; i < 6; i++) { const drop = (1 - p) * (200 + (i % 3) * 45); dart(ctx, (i / 5 - 0.5) * 180 - drop * 0.25, 2 - (i % 3) * 5 - drop, 1.32, 26, TEAL, 46); }
      }
    },
    hitUnder({ ctx, t, radius }) { hoop(ctx, 0, 5, radius * out(t), 15 * out(t), 5 * (1 - t) + 0.5, TEAL); },
    hit({ ctx, t }) {
      for (let i = 0; i < 6; i++) { // they stay stuck in the ground for a moment
        const x = (i / 5 - 0.5) * 180, y = 2 - (i % 3) * 5;
        if (t < 0.4) burst(ctx, x, y - 4, 10 + t * 40, 5, [TEAL[2], TEAL[4]], i, 0.3);
        dart(ctx, x, y, 1.32 + Math.sin(t * 40 + i) * 0.05 * (1 - t), 26, TEAL);
      }
    },
  },
  pin: {
    grounded: true, // its ropes hold on to the ground
    shot({ ctx, time, tail = 1 }) {
      const rope = Array.from({ length: 9 }, (_, i) => [-24 - i * 7 * Math.min(1, tail * 2), Math.sin(time * 25 + i) * (2 + i * 0.6)]);
      stroke(ctx, rope, PEARL[0], 5); stroke(ctx, rope, PEARL[2], 2.6);
      dart(ctx, 10, 0, 0, 26, ROPE, 0);
    },
    hit({ ctx, t }) {
      const p = out(clamp(held(t, 12) * 5));
      if (t < 0.3) burst(ctx, 0, -26, 20 + t * 80, 7, [ROPE[1], ROPE[2], ROPE[3], ROPE[4]], 0.4, 0.34);
      for (const side of [-1, 1]) {
        const rope = [[side * 34 * p, 2], [side * 14, -22], [-side * 17, -38]];
        stroke(ctx, rope, PEARL[0], 6.5); stroke(ctx, rope, PEARL[2], 3.8); stroke(ctx, rope, PEARL[3], 1.2);
        poly(ctx, [[side * 34 * p - 6, -10], [side * 34 * p + 6, -10], [side * 34 * p, 10]], ROPE[0]); poly(ctx, [[side * 34 * p - 4, -8.5], [side * 34 * p + 4, -8.5], [side * 34 * p, 7]], ROPE[2]);
      }
      hoop(ctx, 0, -20, 25, 8, 3.6, PEARL);
      dart(ctx, 2, -26, 0.9, 32, ROPE);
    },
  },
  fireflies: {
    shot({ ctx, n, t }) {
      const wave = (u) => Math.sin(u * 9 + n * 1.7) * (10 + (n % 3) * 7) * Math.sin(clamp(u) * Math.PI);
      for (let i = 5; i > 0; i--) blob(ctx, -i * 9, wave(t - i * 0.04), 5.2 - i * 0.8, 4.4 - i * 0.7, i > 3 ? LIME[1] : LIME[2]);
      glow(ctx, 0, wave(t), 24, 0.9, '205,255,70');
      burst(ctx, 2, wave(t), 12, 4, [LIME[0], LIME[3], LIME[4]], 0, 0.42, 1);
    },
    hit({ ctx, t, n }) {
      const y = -16 - (n % 5) * 7;
      burst(ctx, 0, y, 10 + out(held(t, 5)) * 20, 6, [LIME[1], LIME[2], LIME[3], LIME[4]], n, 0.3);
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + n; twinkle(ctx, Math.cos(a) * out(t) * 30, y + Math.sin(a) * out(t) * 24 - t * 10, 7 * (1 - t) + 1, LIME[0], i % 2 ? LIME[4] : LIME[3]); }
    },
  },
  moon: { // the crescent flies out through everybody and comes back
    cast({ ctx, t, far }) {
      const long = Math.max(150, far) + 40, at = (v) => { const k = Math.sin(clamp(v) * Math.PI) ** 0.75; return [20 + k * long, v < 0.5 ? -44 + k * 8 : -14 - k * 22]; };
      const back = t > 0.5;
      for (let i = 5; i > 0; i--) { const v = t - i * 0.028; if (v > 0) { const [x, y] = at(v); moon(ctx, x, y, 24 - i * 3.2, t * 22 - i, [MOON[1], MOON[1], MOON[1], MOON[2], MOON[3]]); } }
      const [x, y] = at(t);
      glow(ctx, x, y, 62, 0.8, '165,190,255'); moon(ctx, x, y, back ? 25 : 30, t * 22, MOON);
      for (let i = 1; i < 5; i++) { const [a, b] = at(t - i * 0.05); twinkle(ctx, a, b + (i % 2 ? 13 : -13), 8 - i, MOON[1], '#ffffff'); }
    },
    castUnder({ ctx, t }) { glow(ctx, -4, -56, 80, 0.6 * (1 - t), '165,190,255'); moon(ctx, -4, -56, 44 + out(held(t)) * 10, 2.6, MOON); },
    shot({ ctx, time, tail = 1 }) {
      const k = Math.floor(time * 14) % 2;
      glow(ctx, 0, 0, 48, 0.7, '165,190,255');
      poly(ctx, [[-8 - (100 + k * 10) * tail, 0], [-6, -21], [4, 0], [-6, 21]], MOON[1]); poly(ctx, [[-8 - 76 * tail, 0], [-6, -14], [2, 0], [-6, 14]], MOON[2]);
      for (let i = 1; i < 5; i++) if (i * 19 < 110 * tail) twinkle(ctx, -14 - i * 19, Math.sin(time * 14 + i * 2) * 11, 9 - i, MOON[0], '#ffffff');
      moon(ctx, 0, 0, 25, 0, MOON);
    },
    hitUnder({ ctx, t }) { if (t < 0.62) burst(ctx, 0, -36, 40 + out(held(t, 9)) * 62, 12, [MOON[2], MOON[3], MOON[4]], 0.13, 0.4, 0.95); },
    hit({ ctx, t }) {
      const p = out(held(t, 9));
      hoop(ctx, 0, -36, 20 + p * 48, 20 + p * 46, 7 * (1 - t) + 0.5, MOON);
      moon(ctx, p * 14, -36, (30 + p * 26) * (1 - clamp((t - 0.6) * 2)) + 1, 0, MOON);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3; twinkle(ctx, Math.cos(a) * (24 + p * 62), -36 + Math.sin(a) * (22 + p * 52), 10 * (1 - t) + 1, MOON[1], '#ffffff'); }
    },
  },

  // ---------- rogue: rose steel, petals, smoke and the dark ----------
  cuts: {
    cast({ ctx, t }) {
      ctx.translate(20, -28);
      const f = held(t, 6);
      const [a, b] = [out(clamp(f * 4)), out(clamp(f * 4 - 1.1))];
      swoosh(ctx, 46, -2.2, -2.2 + a * 3.1, 25 * (1 - t), ROSE);
      if (b > 0) swoosh(ctx, 54, 1.7, 1.7 - b * 2.9, 25 * (1 - t * 0.6), ROSE);
    },
    hit({ ctx, t }) {
      for (const s of [1, -1]) slit(ctx, 0, -24 - s * 5, s * 0.55, 30 + out(held(t, 5)) * 20, 8 * (1 - t), ROSE);
      scatter(6, t, 44, 44, (x, y, a, i, s) => petal(ctx, x, y - 24, a, s, ROSE[0], i % 2 ? ROSE[2] : ROSE[3]));
    },
  },
  mark: {
    castUnder({ ctx, t }) { slit(ctx, -14 + out(clamp(t * 3)) * 30, -14, 0, 54 * (1 - t), 7 * (1 - t), CRIMSON); },
    hitUnder({ ctx, t }) { if (t > 0.25 && t < 0.72) burst(ctx, 0, -28, 50 + out(held(t, 8)) * 44, 11, ['#ff8a90', '#ffd9b0', '#fff6e0'], -0.16, 0.4); },
    hit({ ctx, t }) {
      const f = held(t, 9), p = out(clamp(f * 3));
      if (t < 0.4) { // a ring closes on one spot
        const r = 46 - p * 28;
        hoop(ctx, 0, -28, r, r, 4, CRIMSON);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + p * 0.8; shard(ctx, Math.cos(a) * (r + 5), -28 + Math.sin(a) * (r + 5), a + Math.PI, 11, 4, CRIMSON); }
      }
      const stab = clamp(f * 4 - 0.8);
      if (stab <= 0) return;
      ctx.save(); ctx.translate(6, -30);
      swoosh(ctx, 66, -2.7, -2.7 + out(stab) * 2.9, 28 * (1 - t), CRIMSON, 0.62);
      swoosh(ctx, 70, 0.4, 0.4 + out(stab) * 2.9, 28 * (1 - t), CRIMSON, 0.62);
      ctx.restore();
      burst(ctx, 0, -28, 32 * (1 - t * 0.5), 8, [CRIMSON[1], SUN[2], SUN[3], SUN[4]], 0.4, 0.26);
      scatter(8, clamp(t * 1.2 - 0.2), 66, 62, (x, y, a, i, s) => petal(ctx, x, y - 26, a, s * 1.15, CRIMSON[0], i % 2 ? CRIMSON[2] : SUN[2]));
    },
  },
  smoke: {
    castUnder({ ctx, t }) {
      const p = out(held(t, 9)), r = 21 * (1 - t * 0.7);
      cloud(ctx, Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + 0.3; return [Math.cos(a) * (14 + p * 40), -26 + Math.sin(a) * (10 + p * 22) - p * 10, r - (i % 3) * 3]; }), SMOKE);
    },
    cast({ ctx, t }) { const p = out(held(t, 9)); cloud(ctx, [-2, -1, 0, 1, 2].map((i) => [i * (12 + p * 13), 2 - (i % 2) * 6, 13 * (1 - t) + 1]), SMOKE); },
    aura({ ctx, time }) { // thick at the feet, so the face stays clear
      const f = Math.floor(time * 10) / 10;
      ctx.globalAlpha *= 0.85;
      cloud(ctx, Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + f * 0.9; return [Math.cos(a) * 32, -5 + Math.sin(a) * 6, 9 + Math.sin(f * 3 + i * 2) * 1.8]; }), SMOKE);
      for (let i = 0; i < 3; i++) { const up = (f * 0.6 + i / 3) % 1; puff(ctx, (i - 1) * 30 + Math.sin(f * 2 + i) * 4, -14 - up * 46, 6 * (1 - up) + 0.8, SMOKE); }
    },
  },
  spin: {
    castUnder({ ctx, t }) { const end = Math.PI + out(clamp(held(t, 9) * 1.5)) * 3.1; ctx.translate(0, -14); swoosh(ctx, 90, Math.PI, end, 34 * (1 - t * 0.5), MAGENTA, 0.32); },
    cast({ ctx, t }) {
      const p = out(clamp(held(t, 9) * 1.5));
      ctx.translate(0, -14);
      swoosh(ctx, 94, 0, p * 3.1, 46 * (1 - t * 0.5), MAGENTA, 0.32);
      if (t > 0.3) swoosh(ctx, 74, 0.5, 0.5 + p * 2.4, 14 * (1 - t), MAGENTA, 0.32, 0);
      twinkle(ctx, Math.cos(p * 3.1) * 92, Math.sin(p * 3.1) * 29, 16 * (1 - t), MAGENTA[1], '#ffffff');
    },
    hit({ ctx, t, radius }) {
      for (let i = 0; i < 6; i++) petal(ctx, (i / 5 - 0.5) * 2 * radius, -14 - out(t) * (30 + (i % 3) * 12) + t * t * 22, i + t * 6, 1.3 * (1 - t * 0.5), MAGENTA[0], i % 2 ? MAGENTA[2] : MAGENTA[3]);
      for (const x of [-0.55, 0.15, 0.75]) slit(ctx, x * radius, -22, -0.5, 26 * (1 - t), 5 * (1 - t), MAGENTA);
    },
  },
  flurry: {
    castUnder({ ctx, t }) { for (let i = 0; i < 4; i++) slit(ctx, -8 + out(clamp(t * 2.5)) * 22, -8 - i * 14, 0, 30 * (1 - t), 3.4 * (1 - t), PEACH); },
    hit({ ctx, t, n }) { // five landings follow each other at once, and each draws its own cut
      const i = n % 5, p = clamp((t - i * 0.12) * 2.4);
      if (p <= 0 || p >= 1) return;
      const [x, y, turn] = [[-4, -30, 0.6], [6, -20, -0.7], [0, -38, 0.05], [-6, -16, 1.2], [3, -28, -1.25]][i];
      burst(ctx, x, y, 12 + out(p) * 16, 6, [PEACH[2], PEACH[3], PEACH[4]], i, 0.26);
      slit(ctx, x, y, turn, 36 + out(p) * 28, 10 * (1 - p) + 0.5, PEACH);
      scatter(3, p, 46, 40, (dx, dy, a, k, s) => petal(ctx, x + dx, y + dy, a + i, s, PEACH[0], PEACH[2]));
    },
  },
  dark: {
    castUnder({ ctx, t }) { // behind the rogue, so it never hides the face
      const p = out(clamp(held(t, 9) * 2));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + p, far = 62 - p * 48; shard(ctx, Math.cos(a) * far, -34 + Math.sin(a) * far, a + Math.PI, 12 * (1 - t) + 1, 3.6, NIGHT); } // the light is drawn in
    },
    hitUnder({ ctx, t }) {
      const f = held(t, 10), r = 66 * out(clamp(f * 3.5)) * (1 - clamp((f - 0.7) * 3.3));
      if (r < 1) return;
      burst(ctx, 0, -36, r * 1.35, 14, [NIGHT[2], NIGHT[1]], f * 2, 0.7, 0.95);
      blob(ctx, 0, -36, r * 0.86, r * 0.84, NIGHT[0]);
      for (let i = 0; i < 6; i++) twinkle(ctx, (pick(i) - 0.5) * r * 1.2, -36 + (pick(i + 8) - 0.5) * r * 1.2, 4, NIGHT[1], NIGHT[3]);
    },
    hit({ ctx, t }) {
      const p = clamp(held(t, 10) * 4 - 0.7);
      if (p <= 0) return;
      slit(ctx, 0, -36, -0.95, 104 * out(p), 17 * (1 - t), NIGHT);
      slit(ctx, 0, -36, 0.7, 60 * out(clamp(p * 1.5 - 0.5)), 9 * (1 - t), NIGHT);
      scatter(9, t, 74, 74, (x, y, a, i, s) => petal(ctx, x, y - 34, a, s * 1.15, NIGHT[0], i % 2 ? NIGHT[2] : ROSE[2]));
    },
  },
};
