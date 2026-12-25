// Draws the skill effects. Colours and timing come from data/skill-visuals.js.
// Each shape can have these parts, all drawn with the ground at y = 0 and up being negative:
//   cast  - at the hero, when the skill is used       castUnder - the same, but behind everybody
//   shot  - what flies                                hit, hitUnder - where it lands
//   aura  - around the hero for as long as the skill lasts
// d: ctx, t (0 to 1, how far along), color, accent, dir (1 is right), far (distance to the target), radius, time, n (shot number)
// Every part draws a fixed, small number of shapes, so a crowd of effects stays quick to draw.
import { SKILL_VISUALS } from '../data/skill-visuals.js';
import { glow } from './sprites.js';

const TAU = Math.PI * 2;
const rgba = (rgb, a) => `rgba(${rgb},${a})`;
const out = (t) => 1 - (1 - t) ** 3; // quick start, soft end
const clamp = (v) => Math.min(1, Math.max(0, v));
const pick = (n) => { const v = Math.sin(n * 91.7) * 4375.85; return v - Math.floor(v); }; // always the same "random" number

function line(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
function shape(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
}
function ring(ctx, x, y, rx, ry, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke();
}
// A blade trail: thin at both ends. flat squashes it into a low, wide sweep.
function crescent(ctx, r, from, to, thick, color, flat = 1) {
  const points = [];
  for (let i = 0; i <= 14; i++) {
    const a = from + (to - from) * (i / 14);
    points.push([Math.cos(a) * r, Math.sin(a) * r * flat]);
  }
  for (let i = 14; i >= 0; i--) {
    const a = from + (to - from) * (i / 14);
    const inner = r - thick * Math.sin((i / 14) * Math.PI);
    points.push([Math.cos(a) * inner, Math.sin(a) * inner * flat]);
  }
  shape(ctx, points, color);
}
function starPoints(x, y, r, inner, count, turn = -Math.PI / 2) {
  return Array.from({ length: count * 2 }, (_, i) => {
    const a = turn + (i * Math.PI) / count;
    const size = i % 2 ? inner : r;
    return [x + Math.cos(a) * size, y + Math.sin(a) * size];
  });
}
function rays(ctx, x, y, from, to, count, color, width, turn = 0) {
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * TAU;
    line(ctx, [[x + Math.cos(a) * from, y + Math.sin(a) * from], [x + Math.cos(a) * to, y + Math.sin(a) * to]], color, width);
  }
}
function arrow(ctx, x, y, turn, length, color, head) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  line(ctx, [[-length, 0], [0, 0]], color, 2.5);
  line(ctx, [[-length - 4, -4], [-length + 1, 0], [-length - 4, 4]], color, 1.8);
  shape(ctx, [[10, 0], [-1, -4.5], [-1, 4.5]], head);
  ctx.restore();
}
// One straight cut: a long, thin leaf in two colours. half: from the middle to each end.
function cut(ctx, x, y, turn, half, thick, color, accent) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  shape(ctx, [[-half, 0], [0, -thick], [half, 0], [0, thick]], color);
  shape(ctx, [[-half * 0.85, 0], [0, -thick * 0.45], [half * 0.85, 0], [0, thick * 0.45]], accent);
  ctx.restore();
}
function plus(ctx, x, y, r, color) {
  line(ctx, [[x - r, y], [x + r, y]], color, r * 0.7);
  line(ctx, [[x, y - r], [x, y + r]], color, r * 0.7);
}
function zigzag(ctx, x1, y1, x2, y2, bend, color, width, seed) {
  const points = [];
  for (let i = 0; i <= 5; i++) {
    const side = i % 5 ? (pick(seed + i) - 0.5) * bend * 2 : 0;
    points.push([x1 + ((x2 - x1) * i) / 5 - ((y2 - y1) / 40) * side, y1 + ((y2 - y1) * i) / 5 + ((x2 - x1) / 40) * side]);
  }
  line(ctx, points, color, width);
}
function snowflake(ctx, x, y, r, turn, color, width) {
  for (let i = 0; i < 6; i++) {
    const a = turn + (i * TAU) / 6;
    const at = (d, side = 0) => [x + Math.cos(a) * d - Math.sin(a) * side, y + Math.sin(a) * d + Math.cos(a) * side];
    line(ctx, [at(0), at(r)], color, width);
    line(ctx, [at(r * 0.85, r * 0.22), at(r * 0.6), at(r * 0.85, -r * 0.22)], color, width);
  }
}
function kite(ctx, x, y, s, fill, edge) {
  ctx.beginPath();
  ctx.moveTo(x, y - 24 * s);
  ctx.quadraticCurveTo(x + 14 * s, y - 20 * s, x + 18 * s, y - 20 * s);
  ctx.quadraticCurveTo(x + 18 * s, y + 10 * s, x, y + 26 * s);
  ctx.quadraticCurveTo(x - 18 * s, y + 10 * s, x - 18 * s, y - 20 * s);
  ctx.quadraticCurveTo(x - 14 * s, y - 20 * s, x, y - 24 * s);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.stroke();
}
function hexagon(ctx, x, y, r, fill, edge) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) ctx.lineTo(x + Math.cos((i * TAU) / 6) * r, y + Math.sin((i * TAU) / 6) * r);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
}
function moonShape(ctx, x, y, r, turn, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, r, -1.9, 1.9);
  ctx.arc(-r * 0.62, 0, r * 0.99, 1.27, -1.27, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const SHAPES = {
  // ---------- fighter ----------
  chop: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2.4));
      ctx.translate(8, -30);
      crescent(ctx, 58, -2.3, -2.3 + p * 3.1, 24, rgba(color, 0.55));
      crescent(ctx, 58, -2 + p * 0.5, -2.3 + p * 3.1, 9, rgba(accent, 0.95));
    },
    hit({ ctx, t, color, accent }) {
      const p = out(t);
      line(ctx, [[-10 + p * 4, -62 + p * 14], [8, -4]], rgba(accent, 0.9), 5 * (1 - t));
      for (let i = 0; i < 6; i++) {
        const a = -2.7 + i * 0.45;
        line(ctx, [[Math.cos(a) * (12 + p * 18), -18 + Math.sin(a) * (12 + p * 18)], [Math.cos(a) * (18 + p * 32), -18 + Math.sin(a) * (18 + p * 32)]], rgba(color, 0.9), 2.5);
      }
    },
  },
  shield: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2.5));
      kite(ctx, 14 + p * 34, -28, 0.7 + p * 0.55, rgba(color, 0.32), rgba(accent, 0.95));
      for (const y of [-44, -28, -12]) line(ctx, [[4, y], [4 + p * 20, y]], rgba(color, 0.7), 3);
    },
    hit({ ctx, t, accent }) {
      const p = out(t);
      for (let i = 0; i < 4; i++) {
        const a = -2.6 + i * 0.7;
        shape(ctx, starPoints(Math.cos(a) * (14 + p * 36), -34 + Math.sin(a) * (10 + p * 26), 7, 3, 5, i + t * 3), i % 2 ? rgba(accent, 1) : 'rgba(255,220,100,1)');
      }
    },
  },
  bulwark: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 1.6));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        const far = 72 - p * 38;
        hexagon(ctx, Math.cos(a) * far, -32 + Math.sin(a) * far * 1.15, 11, rgba(color, 0.35), rgba(accent, 0.9));
      }
    },
    aura({ ctx, time, color, accent }) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + time * 0.5;
        hexagon(ctx, 2 + Math.cos(a) * 34, -32 + Math.sin(a) * 39, 9, rgba(color, 0.22), rgba(accent, 0.6));
      }
    },
  },
  sweep: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 1.8));
      const end = 2.7 - p * 3.9;
      ctx.translate(18, -16);
      crescent(ctx, 112, 2.7, end, 40, rgba(color, 0.5), 0.3);
      crescent(ctx, 112, end + 1.3 * p, end, 14, rgba(accent, 0.95), 0.3);
      crescent(ctx, 84, end + 1.8 * p, end, 9, rgba(color, 0.8), 0.3);
    },
    hit({ ctx, t, radius, accent }) {
      for (let i = 0; i < 7; i++) {
        const x = (i / 6 - 0.5) * 2 * radius;
        line(ctx, [[x, -12 - out(t) * 14], [x + 9, -18 - out(t) * 22]], rgba(accent, 0.85), 2.5);
      }
    },
  },
  wind: {
    cast({ ctx, t, color, accent }) {
      for (let k = 0; k < 3; k++) {
        const points = [];
        for (let i = 0; i <= 16; i++) {
          const u = i / 16;
          const a = u * 5 + k * 2.1 + t * 7;
          points.push([Math.cos(a) * (32 - u * 10), 4 - (u * 0.8 + t * 0.5) * 66 + Math.sin(a) * 7]);
        }
        line(ctx, points, rgba(k ? color : accent, 0.8), k ? 3.5 : 2);
      }
      for (let i = 0; i < 3; i++) plus(ctx, -18 + i * 18, -30 - t * 46 - i * 7, 5, rgba(accent, 0.95));
    },
  },
  quake: {
    hitUnder({ ctx, t, radius, color }) {
      const p = out(clamp(t * 3));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const x = Math.cos(a) * radius * p;
        const y = Math.sin(a) * 15 * p + 5;
        zigzag(ctx, 0, 5, x, y, 5, 'rgba(25,16,14,.95)', 7, i);
        zigzag(ctx, 0, 5, x, y, 5, rgba(color, 0.95), 2.5, i);
      }
    },
    hit({ ctx, t, radius, color, accent }) {
      for (let i = 0; i < 11; i++) { // rocks go up and come down again
        const x = (pick(i) - 0.5) * 2 * radius * (0.55 + t * 0.5);
        const y = -Math.sin(clamp(t * 1.15) * Math.PI) * (34 + pick(i + 20) * 50);
        const r = 4 + pick(i + 40) * 6;
        shape(ctx, starPoints(x, y, r, r * 0.8, 3, i + t * 5), rgba(accent, 1));
        shape(ctx, starPoints(x - 1, y - 2, r * 0.6, r * 0.45, 3, i + t * 5), rgba(color, 0.7));
      }
      ring(ctx, 0, 4, radius * out(t), 20 * out(t), rgba(color, 0.7), 4);
    },
  },

  // ---------- mage ----------
  ember: {
    shot({ ctx, color, accent, time }) {
      for (let i = 4; i > 0; i--) dot(ctx, -i * 9, Math.sin(time * 30 + i) * 3, 9 - i * 1.6, rgba(color, 0.75 - i * 0.13));
      glow(ctx, 0, 0, 30, 0.8, color);
      dot(ctx, 0, 0, 9, rgba(color, 1));
      dot(ctx, 2, -1, 5, rgba(accent, 1));
    },
    hit({ ctx, t, color, accent }) {
      const p = out(t);
      for (let i = 0; i < 7; i++) { // tongues of flame
        const x = (i - 3) * (5 + p * 6);
        const h = (34 - Math.abs(i - 3) * 6) * (0.5 + p * 0.8);
        ctx.fillStyle = rgba(i % 2 ? accent : color, 0.75);
        ctx.beginPath();
        ctx.moveTo(x - 6, -8);
        ctx.quadraticCurveTo(x - 7, -8 - h * 0.5, x + Math.sin(i * 2 + t * 9) * 5, -8 - h);
        ctx.quadraticCurveTo(x + 7, -8 - h * 0.4, x + 6, -8);
        ctx.fill();
      }
    },
  },
  glow: {
    cast({ ctx, t, far, color, accent }) {
      const x = far; // the friend. drawPart already turned the canvas towards them
      for (let i = 0; i < 7; i++) {
        const p = clamp(t * 2.2 - i * 0.09);
        if (p > 0 && p < 1) dot(ctx, 27 + (x - 27) * p, -60 - Math.sin(p * Math.PI) * (34 + (i % 3) * 9) + p * 24, 4.5, rgba(i % 2 ? accent : color, 1));
      }
      const p = clamp((t - 0.25) * 1.8);
      if (p <= 0) return;
      const beam = ctx.createLinearGradient(0, -96, 0, 0);
      beam.addColorStop(0, rgba(color, 0));
      beam.addColorStop(1, rgba(color, 0.42));
      ctx.fillStyle = beam;
      ctx.fillRect(x - 20, -96, 40, 98);
      ring(ctx, x, 1, 24, 6, rgba(accent, 0.8), 2);
      plus(ctx, x, -62 - p * 20, 8, rgba(accent, 1));
    },
  },
  sparks: {
    shot({ ctx, color, accent, time }) {
      glow(ctx, 0, 0, 24, 0.7, color);
      dot(ctx, 0, 0, 5, rgba(accent, 1));
      for (let i = 0; i < 3; i++) {
        const a = time * 20 + i * 2.1;
        zigzag(ctx, 0, 0, Math.cos(a) * 15, Math.sin(a) * 15, 26, rgba(color, 1), 2, i + Math.floor(time * 20));
      }
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 1.7));
      const points = [];
      for (let i = 0; i <= 26; i++) {
        const a = (i / 26) * TAU;
        const r = radius * p + (i % 2 ? 9 : -9);
        points.push([Math.cos(a) * r, -20 + Math.sin(a) * r * 0.42]);
      }
      line(ctx, points, rgba(color, 0.95), 5);
      line(ctx, points, rgba(accent, 1), 1.8);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + 0.5;
        zigzag(ctx, 0, -20, Math.cos(a) * radius * p, -20 + Math.sin(a) * radius * 0.42 * p, 8, rgba(color, 0.7), 2, i + Math.floor(t * 9) * 7);
      }
    },
  },
  lanterns: {
    castUnder({ ctx, t, color }) {
      const p = out(clamp(t * 2));
      ring(ctx, 0, 4, 125 * p, 17 * p, rgba(color, 0.9), 3);
      ring(ctx, 0, 4, 108 * p, 13 * p, rgba(color, 0.5), 1.5);
    },
    cast({ ctx, t, color, accent }) {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 37;
        const y = -14 - out(clamp(t * 1.3 - pick(i) * 0.15)) * (58 + (i % 2) * 26);
        glow(ctx, x, y, 22, 0.5, color);
        ctx.fillStyle = rgba(color, 0.95);
        ctx.beginPath(); ctx.roundRect(x - 6, y - 8, 12, 15, 4); ctx.fill();
        dot(ctx, x, y, 3, rgba(accent, 1));
        line(ctx, [[x - 4, y - 9], [x + 4, y - 9]], 'rgba(60,40,30,1)', 2);
      }
    },
  },
  frost: {
    shot({ ctx, color, accent, time }) {
      glow(ctx, 0, 0, 26, 0.6, color);
      snowflake(ctx, 0, 0, 12, time * 6, rgba(accent, 1), 2);
    },
    hitUnder({ ctx, t, radius, color, accent }) {
      snowflake(ctx, 0, -62, 54 * out(clamp(t * 3)), t * 0.8, rgba(accent, 0.6), 4); // behind the monsters and their numbers
      ctx.fillStyle = rgba(color, 0.4);
      ctx.beginPath(); ctx.ellipse(0, 5, radius * out(clamp(t * 3)), 14, 0, 0, TAU); ctx.fill();
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 3));
      for (let i = 0; i < 9; i++) { // crystals, low enough to leave the monsters visible
        const x = (i / 8 - 0.5) * 2 * radius;
        const h = (15 + pick(i + 3) * 17) * p;
        const lean = (pick(i) - 0.5) * 12;
        shape(ctx, [[x - 6, 6], [x + lean, 6 - h], [x + 6, 6]], rgba(color, 0.85));
        shape(ctx, [[x - 1, 6], [x + lean, 6 - h], [x + 6, 6]], rgba(accent, 0.8));
      }
    },
  },
  star: {
    sky: true, // comes from above and not from the hero
    shot({ ctx, t, color, accent, time }) {
      const x = -120 * (1 - t);
      const y = -250 * (1 - t) - 14;
      for (let i = 0; i < 3; i++) line(ctx, [[x - 6 + i * 6, y], [x - 48 + i * 4, y - 88 + i * 12]], rgba(i === 1 ? accent : color, 0.75), i === 1 ? 5 : 7);
      glow(ctx, x, y, 44, 0.8, color);
      shape(ctx, starPoints(x, y, 20, 9, 5, time * 7), rgba(accent, 1));
    },
    hitUnder({ ctx, t, radius, color }) {
      ring(ctx, 0, 5, radius * out(t), 19 * out(t), rgba(color, 0.95), 6 * (1 - t) + 1);
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(t);
      shape(ctx, starPoints(0, -24, 30 + p * 38, 8 + p * 4, 4), rgba(color, 0.4 * (1 - t)));
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI * ((i + 0.5) / 9);
        shape(ctx, starPoints(Math.cos(a) * radius * p * 0.9, -14 + Math.sin(a) * 76 * p, 7, 3, 5, i + t * 4), rgba(i % 2 ? accent : color, 1));
      }
    },
  },

  // ---------- archer ----------
  twin: {
    shot({ ctx, n, color, accent }) {
      ctx.translate(0, n % 2 ? -8 : 8);
      line(ctx, [[-46, 0], [-16, 0]], rgba(color, 0.5), 6);
      arrow(ctx, 0, 0, 0, 24, rgba(color, 1), rgba(accent, 1));
    },
    hit({ ctx, t, n, color, accent }) {
      const r = 8 + out(t) * 16;
      const y = n % 2 ? -34 : -18;
      line(ctx, [[-r, y - r * 0.6], [r, y + r * 0.6]], rgba(color, 1), 3.5);
      line(ctx, [[-r, y + r * 0.6], [r, y - r * 0.6]], rgba(accent, 1), 2);
    },
  },
  lance: {
    cast({ ctx, t, color, accent }) {
      const r = 26 * (1 - clamp(t * 2.5));
      if (r > 0) { ring(ctx, 28, -20, r, r, rgba(accent, 0.9), 2); rays(ctx, 28, -20, r + 4, r + 12, 8, rgba(color, 0.8), 2); }
    },
    shot({ ctx, color, accent }) {
      line(ctx, [[-120, 0], [0, 0]], rgba(color, 0.35), 9);
      line(ctx, [[-105, 0], [4, 0]], rgba(accent, 1), 3);
      shape(ctx, [[20, 0], [0, -7], [5, 0], [0, 7]], rgba(accent, 1));
      ring(ctx, -26, 0, 4, 12, rgba(color, 0.8), 2);
      ring(ctx, -58, 0, 3, 8, rgba(color, 0.6), 2);
    },
    hit({ ctx, t, color, accent }) {
      const p = out(t);
      line(ctx, [[-30, -28], [30 + p * 60, -28]], rgba(accent, 1), 4 * (1 - t) + 0.5);
      ring(ctx, 6 + p * 16, -28, 5 + p * 5, 16 + p * 18, rgba(color, 0.95), 3);
      ring(ctx, 22 + p * 36, -28, 3 + p * 3, 9 + p * 10, rgba(color, 0.7), 2);
    },
  },
  rain: {
    sky: true,
    shot({ ctx, t, color, accent, far }) {
      if (t < 0.45) { // up from the bow, out of sight
        for (let i = 0; i < 3; i++) arrow(ctx, -far + 20 + i * 10 + t * 60, -50 - t * 460 + i * 14, -1.25, 22, rgba(color, 1), rgba(accent, 1));
      } else {
        const p = (t - 0.45) / 0.55;
        for (let i = 0; i < 9; i++) {
          const drop = (1 - p) * (200 + (i % 3) * 45);
          arrow(ctx, (i / 8 - 0.5) * 180 - drop * 0.25, 2 - (i % 3) * 5 - drop, 1.32, 24, rgba(color, 0.95), rgba(accent, 1));
        }
      }
    },
    hitUnder({ ctx, t, radius, color }) { ring(ctx, 0, 5, radius * out(t), 15 * out(t), rgba(color, 0.7), 2.5); },
    hit({ ctx, t, color, accent }) {
      for (let i = 0; i < 9; i++) { // they stay stuck in the ground for a moment
        const x = (i / 8 - 0.5) * 180;
        const y = 2 - (i % 3) * 5;
        arrow(ctx, x, y, 1.32 + Math.sin(t * 40 + i) * 0.05 * (1 - t), 24, rgba(color, 0.9), rgba(accent, 0.3));
        line(ctx, [[x - 7, y - 4 - t * 6], [x - 11, y - 9 - t * 10]], rgba(accent, 0.8), 1.5);
      }
    },
  },
  pin: {
    shot({ ctx, color, accent, time }) {
      const rope = Array.from({ length: 9 }, (_, i) => [-24 - i * 7, Math.sin(time * 25 + i) * (2 + i * 0.6)]);
      line(ctx, rope, rgba(accent, 1), 2.5);
      arrow(ctx, 0, 0, 0, 24, rgba(color, 1), rgba(color, 1));
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 5));
      for (const side of [-1, 1]) {
        line(ctx, [[side * 30 * p, 4], [side * 12, -22], [-side * 16, -36]], rgba(accent, 1), 3.5);
        shape(ctx, [[side * 30 * p - 4, -7], [side * 30 * p + 4, -7], [side * 30 * p, 8]], rgba(color, 1)); // pegs
      }
      ring(ctx, 0, -20, 23, 7, rgba(accent, 1), 3);
      arrow(ctx, 2, -28, 0.9, 32, rgba(color, 1), rgba(color, 0.2));
    },
  },
  fireflies: {
    shot({ ctx, n, t, color, accent }) {
      const wave = (u) => Math.sin(u * 9 + n * 1.7) * (10 + (n % 3) * 7) * Math.sin(clamp(u) * Math.PI);
      for (let i = 5; i > 0; i--) dot(ctx, -i * 8, wave(t - i * 0.04), 3.4 - i * 0.45, rgba(color, 0.8 - i * 0.12));
      glow(ctx, 0, wave(t), 20, 0.9, color);
      dot(ctx, 0, wave(t), 4, rgba(accent, 1));
    },
    hit({ ctx, t, n, color, accent }) {
      const y = -16 - (n % 5) * 7;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + n;
        dot(ctx, Math.cos(a) * out(t) * 20, y + Math.sin(a) * out(t) * 16 - t * 8, 3.2 * (1 - t) + 0.6, rgba(i % 2 ? accent : color, 1));
      }
    },
  },
  moon: {
    cast({ ctx, t, color, accent }) {
      glow(ctx, 0, -50, 62, 0.4 * (1 - t), color);
      moonShape(ctx, -4, -52, 34 + out(t) * 8, 2.6, rgba(accent, 0.45));
    },
    shot({ ctx, color, accent, time }) {
      glow(ctx, 0, 0, 40, 0.7, color);
      for (let i = 1; i < 6; i++) shape(ctx, starPoints(-14 - i * 13, Math.sin(time * 14 + i * 2) * 8, 5 - i * 0.6, 1.5, 4), rgba(accent, 1 - i * 0.14));
      moonShape(ctx, 0, 0, 20, 0, rgba(accent, 1));
    },
    hit({ ctx, t, color, accent }) {
      const p = out(t);
      ring(ctx, 0, -36, 18 + p * 42, 18 + p * 42, rgba(color, 0.9), 3);
      moonShape(ctx, p * 12, -36, 28 + p * 24, 0, rgba(accent, 0.6 * (1 - t)));
      rays(ctx, 0, -36, 30 + p * 36, 38 + p * 46, 10, rgba(accent, 0.9), 2, 0.3);
    },
  },

  // ---------- rogue ----------
  cuts: {
    cast({ ctx, t, color, accent }) {
      ctx.translate(20, -26);
      for (const [i, from, to] of [[0, -2, 0.9], [1, 1.5, -1.1]]) {
        const p = out(clamp(t * 4 - i * 1.1));
        if (!p) continue;
        crescent(ctx, 36 + i * 7, from, from + (to - from) * p, 13, rgba(color, 0.6));
        crescent(ctx, 36 + i * 7, from + (to - from) * p * 0.4, from + (to - from) * p, 5, rgba(accent, 1));
      }
    },
    hit({ ctx, t, color, accent }) {
      const p = out(t);
      for (const s of [1, -1]) {
        cut(ctx, 0, -24 - s * 5, s * 0.5, 22 + p * 14, 5 * (1 - t), rgba(color, 0.9), rgba(accent, 1));
      }
    },
  },
  mark: {
    castUnder({ ctx, t, color, accent }) {
      const p = out(clamp(t * 3));
      for (const y of [-38, -28, -18]) line(ctx, [[-26 + p * 14, y], [-4 + p * 26, y]], rgba(y === -28 ? accent : color, 0.8), y === -28 ? 3 : 2);
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2.6));
      const r = 34 - p * 20;
      ring(ctx, 0, -26, r, r, rgba(color, 1), 3);
      for (let i = 0; i < 4; i++) { // the four corners of a target
        const a = (i / 4) * TAU + p * 0.8;
        line(ctx, [[Math.cos(a) * (r - 5), -26 + Math.sin(a) * (r - 5)], [Math.cos(a) * (r + 8), -26 + Math.sin(a) * (r + 8)]], rgba(color, 1), 3);
      }
      const stab = clamp(t * 4 - 0.8);
      if (stab <= 0) return;
      cut(ctx, 0, -26, -0.25, 52 * out(stab), 8 * (1 - t), rgba(color, 0.9), rgba(accent, 1));
      shape(ctx, starPoints(0, -26, 12 * out(stab), 3.5, 4), rgba(accent, 1));
    },
  },
  smoke: {
    castUnder({ ctx, t, color }) {
      const p = out(t);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        glow(ctx, Math.cos(a) * (14 + p * 36), -24 + Math.sin(a) * (8 + p * 20) - p * 10, 26 + p * 10 - (i % 3) * 4, 0.75, color);
      }
    },
    cast({ ctx, t, accent }) {
      const p = out(t);
      for (let i = 0; i < 5; i++) glow(ctx, (i - 2) * (12 + p * 12), -(i % 2) * 5, 16 + p * 6, 0.7, accent);
    },
    aura({ ctx, time, color, accent }) { // thin around the face, thick at the feet
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + time * 0.9;
        const low = Math.sin(a) > 0;
        glow(ctx, Math.cos(a) * 30, -10 + Math.sin(a) * 9 - (i % 3) * 5, 17 + (i % 3) * 3, low ? 0.7 : 0.4, i % 2 ? accent : color);
      }
      for (let i = 0; i < 3; i++) {
        const up = (time * 0.6 + i / 3) % 1;
        glow(ctx, (i - 1) * 26 + Math.sin(time * 2 + i) * 4, -16 - up * 48, 14 * (1 - up) + 2, 0.6 * (1 - up), color);
      }
    },
  },
  spin: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 1.5));
      const r = 88;
      ctx.translate(0, -14);
      for (const half of [0, Math.PI]) {
        const end = half + p * 5.4;
        crescent(ctx, r, end - Math.min(2.7, p * 5.4), end, 26, rgba(color, 0.5), 0.3);
        crescent(ctx, r, end - Math.min(1.5, p * 3), end, 10, rgba(accent, 0.95), 0.3);
        const [x, y] = [Math.cos(end) * (r - 4), Math.sin(end) * (r - 4) * 0.3];
        shape(ctx, starPoints(x, y, 9, 3, 4, end), rgba(accent, 1));
      }
    },
    hit({ ctx, t, radius, color, accent }) {
      for (let i = 0; i < 6; i++) {
        const x = (i / 5 - 0.5) * 2 * radius;
        const up = out(t) * 24;
        shape(ctx, starPoints(x, -14 - up - (i % 2) * 9, 7 * (1 - t) + 1, 2, 4, i + t * 3), rgba(i % 2 ? accent : color, 1));
      }
    },
  },
  flurry: {
    castUnder({ ctx, t, color }) {
      const p = out(clamp(t * 2.5));
      for (let i = 0; i < 5; i++) line(ctx, [[-30 + p * 16, -8 - i * 11], [-8 + p * 30, -8 - i * 11]], rgba(color, 0.75), 2.5);
    },
    hit({ ctx, t, n, color, accent }) { // five landings follow each other at once, and each draws its own cut
      const i = n % 5;
      const p = clamp((t - i * 0.12) * 2.4);
      if (p <= 0 || p >= 1) return;
      const [x, y, turn] = [[-4, -30, 0.6], [6, -20, -0.7], [0, -38, 0.05], [-6, -16, 1.2], [3, -28, -1.25]][i];
      cut(ctx, x, y, turn, 26 + out(p) * 22, 7 * (1 - p) + 1, rgba(color, 0.9), rgba(accent, 1));
    },
  },
  dark: {
    cast({ ctx, t, color }) {
      const p = out(clamp(t * 2));
      for (let i = 0; i < 6; i++) { // the light is drawn in
        const a = (i / 6) * TAU;
        const far = 56 - p * 44;
        dot(ctx, Math.cos(a + p) * far, -34 + Math.sin(a + p) * far, 4, rgba(color, 0.9));
      }
    },
    hitUnder({ ctx, t, color }) {
      const r = 58 * out(clamp(t * 3.5)) * (1 - clamp((t - 0.7) * 3.3));
      dot(ctx, 0, -34, r, 'rgba(12,8,24,.86)');
      ring(ctx, 0, -34, r, r, rgba(color, 1), 4);
      ring(ctx, 0, -34, r + 6, r + 6, rgba(color, 0.45), 2);
    },
    hit({ ctx, t, color, accent }) {
      const p = clamp(t * 4 - 0.7);
      if (p <= 0) return;
      cut(ctx, 0, -34, -0.95, 84 * out(p), 13 * (1 - t), rgba(color, 0.95), rgba(accent, 1));
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.4;
        const far = 14 + out(t) * (34 + (i % 3) * 12);
        shape(ctx, starPoints(Math.cos(a) * far, -34 + Math.sin(a) * far, 6 * (1 - t) + 1, 2, 4, i), rgba(i % 2 ? accent : color, 1));
      }
    },
  },

  // ---------- berserker ----------
  cleave: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2.8));
      ctx.translate(6, -26);
      crescent(ctx, 74, -2.5, -2.5 + p * 3.1, 34, rgba(color, 0.45));
      crescent(ctx, 74, -2.3 + p * 1.3, -2.5 + p * 3.1, 12, rgba(accent, 0.95));
    },
    hitUnder({ ctx, t, color }) {
      const p = out(clamp(t * 4));
      for (const s of [-1, 1]) zigzag(ctx, 0, 5, s * 46 * p, 9, 5, 'rgba(24,20,34,.95)', 6 * (1 - t) + 1, 5 + s);
      ring(ctx, 0, 5, 50 * p, 9 * p, rgba(color, 0.6), 2.5);
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 3));
      shape(ctx, [[-14 + p * 6, -84 + p * 26], [14 - p * 6, -80 + p * 26], [2, 6]], rgba(color, 0.7));
      shape(ctx, [[-5, -76 + p * 24], [5, -74 + p * 24], [1, 4]], rgba(accent, 1));
      for (let i = 0; i < 8; i++) { // splinters
        const a = -Math.PI * ((i + 0.5) / 8);
        const far = 16 + out(t) * (30 + pick(i) * 20);
        shape(ctx, starPoints(Math.cos(a) * far, -4 + Math.sin(a) * far, 6 * (1 - t) + 1.5, 2.5, 3, i + t * 4), rgba(i % 2 ? accent : color, 1));
      }
    },
  },
  swing: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2));
      ctx.translate(16, -24);
      ctx.rotate(-0.32);
      const end = 2.4 - p * 3.5;
      crescent(ctx, 98, 2.4, end, 34, rgba(color, 0.45), 0.42);
      for (const [r, from, thick] of [[98, 1.1, 10], [84, 1.5, 7], [70, 1.9, 5]]) crescent(ctx, r, end + from * p, end, thick, rgba(accent, 0.9), 0.42); // torn into three
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(t);
      for (let i = 0; i < 5; i++) {
        const x = (i / 4 - 0.5) * 1.8 * radius;
        cut(ctx, x + p * 8, -20 - (i % 2) * 12 - p * 8, -0.7, 14 + p * 8, 5 * (1 - t), rgba(color, 0.9), rgba(accent, 1));
      }
    },
  },
  feast: {
    castUnder({ ctx, t, color }) { glow(ctx, 0, -30, 60, 0.8 * Math.sin(clamp(t * 1.2) * Math.PI), color); },
    cast({ ctx, t, far, color, accent }) { // a low chop, then the strength of the hit flows back into the berserker
      const p = out(clamp(t * 4));
      ctx.save();
      ctx.translate(4, -24);
      crescent(ctx, 66, -1.9, -1.9 + p * 2.7, 26 * (1 - clamp(t * 1.8)), rgba(color, 0.7));
      crescent(ctx, 66, -1.7 + p * 1.2, -1.9 + p * 2.7, 9 * (1 - clamp(t * 1.8)), rgba(accent, 1));
      ctx.restore();
      for (let i = 0; i < 7; i++) {
        const q = clamp((t - 0.12 - i * 0.05) * 2.2);
        if (q <= 0 || q >= 1) continue;
        const x = far * (1 - q * q);
        const y = -26 - Math.sin(q * Math.PI) * (18 + (i % 3) * 15) - (i % 2) * 6;
        dot(ctx, x, y, 6 - (i % 3), rgba(color, 1));
        dot(ctx, x - 1, y - 1.5, 2, rgba(accent, 1));
      }
      if (t > 0.4) for (const [x, d] of [[-15, 0], [2, 9], [15, 3]]) plus(ctx, x, -36 - d - (t - 0.4) * 42, 4.5, 'rgba(155,234,148,1)'); // green, like every other healing
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 4));
      cut(ctx, 0, -28, 1.05, 34 * p, 9 * (1 - t), rgba(color, 1), rgba(accent, 1));
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * ((i + 0.5) / 6);
        const reach = 14 + out(t) * (26 + pick(i + 2) * 16);
        dot(ctx, Math.cos(a) * reach, -22 + Math.sin(a) * reach, 4.5 * (1 - t), rgba(i % 2 ? accent : color, 1));
      }
    },
  },
  roar: {
    castUnder({ ctx, t, color }) {
      const p = out(t);
      ring(ctx, 0, 5, 120 * p, 18 * p, rgba(color, 0.8), 5 * (1 - t) + 1);
      for (let i = 0; i < 6; i++) dot(ctx, (i - 2.5) * 44 * p, 4 - (i % 2) * 8 * p, 4 + p * 5, rgba(color, 0.35));
    },
    cast({ ctx, t, color, accent }) {
      for (let k = 0; k < 3; k++) { // rings of sound with rough edges, open at the feet
        const p = out(clamp(t * 2 - k * 0.22));
        if (!p) continue;
        const r = 24 + p * 78;
        const points = Array.from({ length: 23 }, (_, i) => {
          const a = -Math.PI * (i / 22);
          const rough = r + (i % 2 ? 5 : -5);
          return [6 + Math.cos(a) * rough, -30 + Math.sin(a) * rough * 0.62];
        });
        line(ctx, points, rgba(k % 2 ? color : accent, 0.85 * (1 - p * 0.6)), 4 - k);
      }
    },
    hit({ ctx, t, radius, color }) {
      for (let i = 0; i < 6; i++) {
        const x = (i / 5 - 0.5) * 2 * radius;
        const a = x < 0 ? Math.PI : 0;
        line(ctx, [[x, -14 - (i % 3) * 12], [x + Math.cos(a) * (8 + out(t) * 16), -16 - (i % 3) * 12]], rgba(color, 0.9), 2.5);
      }
    },
  },
  reckless: {
    cast({ ctx, t, color, accent }) { // the price: sparks of their own strength
      const p = out(t);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + 0.3;
        cut(ctx, Math.cos(a) * (18 + p * 34), -32 + Math.sin(a) * (18 + p * 34), a, 9 * (1 - t) + 1, 2.6, rgba(color, 1), rgba(accent, 1));
      }
    },
    hitUnder({ ctx, t, color }) {
      const p = out(clamp(t * 4));
      glow(ctx, 0, -30, 80, 0.7 * (1 - t), color);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 30 * p;
        zigzag(ctx, 0, 4, x, 11 - Math.abs(i - 2) * 3, 6, 'rgba(30,10,16,.95)', 7, i + 9);
        zigzag(ctx, 0, 4, x, 11 - Math.abs(i - 2) * 3, 6, rgba(color, 1), 2.5, i + 9);
      }
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 4));
      const wide = 1 - clamp(t * 1.4) * 0.7;
      shape(ctx, [[-30 * wide, -112 * p], [4, -92 * p], [30 * wide, -116 * p], [3, 8]], rgba(color, 0.8));
      shape(ctx, [[-13 * wide, -98 * p], [3, -84 * p], [13 * wide, -100 * p], [2, 6]], 'rgba(60,8,22,.9)');
      shape(ctx, [[-4 * wide, -88 * p], [6 * wide, -90 * p], [2, 4]], rgba(accent, 1));
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI * ((i + 0.5) / 8);
        const far = 20 + out(t) * (44 + pick(i + 4) * 22);
        shape(ctx, starPoints(Math.cos(a) * far, -6 + Math.sin(a) * far, 8 * (1 - t) + 1.5, 3, 3, i * 2 + t * 5), rgba(i % 2 ? accent : color, 1));
      }
    },
  },
  storm: {
    castUnder({ ctx, t, color }) {
      const p = out(clamp(t * 3));
      ctx.fillStyle = rgba(color, 0.3);
      ctx.beginPath(); ctx.ellipse(0, 5, 118 * p, 15 * p, 0, 0, TAU); ctx.fill();
    },
    cast({ ctx, t, color, accent }) { // a funnel: wide above, narrow at the feet. The face stays free between the bands
      const p = out(clamp(t * 1.5));
      for (const [k, y, r] of [[0, 0, 74], [1, -16, 96], [2, -74, 116]]) {
        ctx.save();
        ctx.translate(0, y);
        const end = k * 1.9 + t * 15;
        const long = Math.min(4.6, p * 7);
        crescent(ctx, r * (0.5 + p * 0.5), end - long, end, 22, rgba(color, 0.55), 0.26);
        crescent(ctx, r * (0.5 + p * 0.5), end - long * 0.45, end, 9, rgba(accent, 0.95), 0.26);
        ctx.restore();
      }
      for (let i = 0; i < 6; i++) { // torn up from the ground
        const a = i * 1.05 + t * 12;
        shape(ctx, starPoints(Math.cos(a) * 88 * p, -((t * 90 + i * 14) % 80), 5, 2.2, 3, a), rgba(i % 2 ? accent : color, 0.95));
      }
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(t);
      for (let i = 0; i < 6; i++) {
        const x = (i / 5 - 0.5) * 1.9 * radius;
        cut(ctx, x, -18 - (i % 3) * 11 - p * 14, 0.35 - (i % 2) * 0.8, 16 + p * 10, 5 * (1 - t), rgba(color, 0.95), rgba(accent, 1));
      }
    },
  },

  // ---------- hunter ----------
  bolt: {
    cast({ ctx, t, color, accent }) { // the kick of the bow
      const p = out(t);
      shape(ctx, [[42, -26], [58 + p * 30, -20], [66 + p * 34, -14], [58 + p * 30, -8], [42, -4]], rgba(color, 0.6));
      for (let i = 0; i < 4; i++) line(ctx, [[46 + p * 12, -14 + (i - 1.5) * 7], [58 + p * 26, -14 + (i - 1.5) * 13]], rgba(accent, 0.95), 2.5);
    },
    shot({ ctx, color, accent }) {
      shape(ctx, [[-96, 0], [-20, -7], [-20, 7]], rgba(color, 0.4));
      line(ctx, [[-24, 0], [8, 0]], '#22303f', 9); line(ctx, [[-24, 0], [8, 0]], '#c79a6a', 5.5);
      shape(ctx, [[4, -11], [28, 0], [4, 11], [9, 0]], '#22303f'); shape(ctx, [[7, -7.5], [24, 0], [7, 7.5], [11, 0]], rgba(color, 1));
      shape(ctx, [[7, -7.5], [24, 0], [10.500, -0.500]], '#ffffff');
      ring(ctx, -34, 0, 4, 11, rgba(accent, 0.8), 2.5);
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 1.6));
      shape(ctx, starPoints(6, -27, 40 * p, 15 * p, 6, 0.3), rgba(accent, 1 - t * 0.4));
      shape(ctx, starPoints(6, -27, 22 * p, 9 * p, 6, 0), '#ffffff');
      ring(ctx, 10 + p * 22, -27, 7 + p * 7, 18 + p * 22, rgba(color, 1), 5 * (1 - t) + 1);
      for (let i = 0; i < 4; i++) dot(ctx, 14 + p * (24 + i * 9), 2 - pick(i) * 9, 6 * (1 - t), 'rgba(205,190,168,.9)'); // the heels slide back
    },
  },
  trap: {
    cast({ ctx, t, far, color, accent }) { // slides from the hunter to its place
      const p = out(clamp(t * 2.2));
      const x = 24 + (Math.max(30, far) - 24) * p;
      line(ctx, [[Math.max(20, x - 70 * (1 - t)), 4], [x, 4]], rgba(color, 0.8), 5);
      line(ctx, [[Math.max(20, x - 44 * (1 - t)), 3], [x, 3]], rgba(accent, 1), 2);
      for (let i = 0; i < 5; i++) dot(ctx, x - i * 9 * (1 - t), 2 - pick(i) * 13 * p, 3.2 * (1 - t) + 0.6, rgba(accent, 0.95));
      if (t > 0.4) ring(ctx, x, 5, 14 + (t - 0.4) * 50, 4 + (t - 0.4) * 9, rgba(color, 1), 3);
    },
  },
  powder: {
    sky: true, // it flies its own arc, see shot
    shot({ ctx, t, far, color, accent, time }) {
      const at = (q) => [-far * (1 - q), -46 - Math.sin(q * Math.PI) * 58 + q * 30];
      for (let i = 1; i < 6; i++) { const [a, b] = at(Math.max(0, t - i * 0.045)); dot(ctx, a, b - 9, 5.5 - i * 0.7, i < 3 ? rgba(accent, 0.9) : 'rgba(150,140,140,.6)'); }
      ctx.translate(...at(t));
      ctx.rotate(t * 7);
      dot(ctx, 0, 2, 12, '#2a1b1c'); dot(ctx, 0, 2, 9.500, '#7d4c32');
      line(ctx, [[-8, 2], [8, 2]], rgba(color, 1), 4.5);
      line(ctx, [[0, -8], [4, -14]], '#e6cf9f', 2.5);
      shape(ctx, starPoints(5, -16, 9 + Math.sin(time * 40) * 2, 3.5, 5), rgba(accent, 1));
    },
    hitUnder({ ctx, t, radius, color }) {
      glow(ctx, 0, -20, radius * 1.4, 0.95 * (1 - t), color);
      ctx.fillStyle = 'rgba(38,24,24,.6)';
      ctx.beginPath(); ctx.ellipse(0, 6, radius * 0.8 * out(clamp(t * 4)), 11, 0, 0, TAU); ctx.fill();
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 2.4));
      const puffs = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI * (i / 8); return [Math.cos(a) * radius * 0.72 * p, -14 + Math.sin(a) * 44 * p - t * 18, (13 + pick(i) * 10) * p]; });
      for (const [x, y, r] of puffs) dot(ctx, x, y, r + 2, rgba('62,48,52', 0.75 * (1 - t * 0.5)));
      const fire = 1 - clamp(t * 2.1 - 0.25);
      for (const [x, y, r] of puffs) dot(ctx, x * 0.85, y * 0.9, r * fire, rgba(color, 1));
      if (t < 0.45) shape(ctx, starPoints(0, -24, 54 * p, 24 * p, 9, 0.2), rgba(accent, 1 - t * 1.8));
      for (let i = 0; i < 8; i++) { const a = -Math.PI * ((i + 0.5) / 8); const d = radius * (0.6 + pick(i + 9) * 0.6) * p; dot(ctx, Math.cos(a) * d, -14 + Math.sin(a) * d * 0.9 + t * t * 60, 3.5 * (1 - t) + 0.6, i % 2 ? rgba(accent, 1) : rgba(color, 1)); }
    },
  },
  sic: {
    cast({ ctx, t, color, accent }) { // a whistle: three sharp arcs
      const p = out(t);
      for (let i = 0; i < 3; i++) crescent(ctx, 26 + i * 15 + p * 34, -0.6, 0.6, 9 - i * 2, rgba(i === 1 ? color : accent, 0.95 - i * 0.15), 1);
      for (const s of [-1, 0, 1]) line(ctx, [[6 + p * 8, -58 + s * 2], [16 + p * 18, -66 + s * 12]], rgba(accent, 1), 3);
    },
    castUnder({ ctx, t, color }) { glow(ctx, 16, -30, 80, 0.7 * (1 - t), color); },
  },
  barbs: {
    cast({ ctx, t, color, accent }) {
      const p = out(t);
      for (const s of [-1, 0, 1]) line(ctx, [[42, -14 + s * 3], [60 + p * 30, -14 + s * 15]], rgba(s ? color : accent, 0.9), 3.5 * (1 - t) + 0.5);
    },
    shot({ ctx, n, color, accent }) {
      ctx.translate(0, ((n % 3) - 1) * 9);
      line(ctx, [[-66, 0], [-18, 0]], rgba(color, 0.5), 5);
      line(ctx, [[-20, 0], [8, 0]], '#2c1a1c', 6.5); line(ctx, [[-20, 0], [8, 0]], rgba(color, 1), 3.5);
      shape(ctx, [[22, 0], [0, -10], [6, -2], [6, 2], [0, 10]], '#2c1a1c'); shape(ctx, [[19, 0], [3, -7], [8, 0], [3, 7]], rgba(accent, 1));
      for (const x of [-6, -14]) line(ctx, [[x, -5], [x + 5, 0], [x, 5]], rgba(accent, 1), 2);
    },
    hit({ ctx, t, n, color, accent }) {
      const p = out(clamp(t * 3));
      const y = -27 + ((n % 3) - 1) * 11;
      line(ctx, [[-34 + p * 10, y - 3], [4, y]], '#2c1a1c', 6); line(ctx, [[-34 + p * 10, y - 3], [4, y]], rgba(color, 1), 3.5);
      shape(ctx, starPoints(6, y, 23 * p, 7 * p, 4, 0.4 + n), rgba(accent, 1));
      for (let i = 0; i < 5; i++) { const a = i * 1.25 + n; dot(ctx, 6 + Math.cos(a) * 30 * p, y + Math.sin(a) * 22 * p, 3.6 * (1 - t), rgba(color, 1)); }
    },
  },
  winter: {
    shot({ ctx, color, accent, time }) { // cold runs over the ground in front of it
      glow(ctx, 0, 0, 34, 0.7, color);
      for (let i = 0; i < 4; i++) { const x = -i * 17; const h = 18 - i * 3 + Math.sin(time * 30 + i) * 3; shape(ctx, [[x - 6, 30], [x + 4, 30 - h], [x + 7, 30]], rgba(i % 2 ? color : accent, 0.95 - i * 0.15)); }
      shape(ctx, starPoints(0, 0, 10, 4, 6, time * 5), rgba(accent, 1));
    },
    hitUnder({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 3));
      glow(ctx, 0, -20, radius * 1.3, 0.8 * (1 - t), color);
      ctx.fillStyle = rgba(accent, 0.5);
      ctx.beginPath(); ctx.ellipse(0, 6, radius * p, 14 * p, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 7; i++) { // tall spikes behind the monsters
        const x = (i / 6 - 0.5) * 1.8 * radius;
        const h = (62 + pick(i + 2) * 46 - Math.abs(i - 3) * 9) * out(clamp(t * 4 - Math.abs(i - 3) * 0.12));
        const lean = (i - 3) * 6;
        shape(ctx, [[x - 11, 6], [x + lean, 6 - h], [x + 11, 6]], '#2b4a94');
        shape(ctx, [[x - 8.500, 5], [x + lean, 11 - h], [x + 8.500, 5]], rgba(color, 1));
        shape(ctx, [[x - 1, 5], [x + lean, 11 - h], [x + 8.500, 5]], rgba(accent, 0.95));
      }
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 2));
      for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * 2 * radius; const h = (13 + pick(i) * 11) * p; shape(ctx, [[x - 7, 8], [x + (i - 2.5) * 2, 8 - h], [x + 7, 8]], rgba(i % 2 ? color : accent, 1)); }
      for (let i = 0; i < 9; i++) { const a = -Math.PI * ((i + 0.5) / 9); const d = radius * p * (0.7 + pick(i) * 0.5); shape(ctx, starPoints(Math.cos(a) * d, -20 + Math.sin(a) * d * 0.8 + t * t * 40, 6 * (1 - t) + 1, 2, 4, i), rgba(accent, 1)); }
    },
  },

  // ---------- witch ----------
  thorn: {
    cast({ ctx, t, color, accent }) {
      for (let i = 0; i < 5; i++) dot(ctx, 34 + out(t) * (14 + i * 7), -50 + (i - 2) * 7, 4 * (1 - t), rgba(i % 2 ? accent : color, 0.9));
    },
    shot({ ctx, color, accent, time }) {
      line(ctx, [[-52, 0], [-14, 0]], rgba(color, 0.45), 4);
      shape(ctx, [[-20, -5], [6, -4], [24, 0], [6, 4], [-20, 5], [-13, 0]], '#22301a');
      shape(ctx, [[-17, -3.5], [6, -2.6], [21, 0], [6, 2.6], [-17, 3.5], [-11, 0]], rgba(color, 1));
      shape(ctx, [[6, -2.6], [21, 0], [6, 2.6]], rgba(accent, 1));
      for (const s of [-1, 1]) shape(ctx, [[-9, s * 3], [-5, s * (9 + Math.sin(time * 40))], [-1, s * 3]], rgba(color, 1));
    },
    hit({ ctx, t, color, accent }) {
      const p = out(clamp(t * 4));
      shape(ctx, [[-40 + p * 14, -40], [4, -27], [-37 + p * 14, -31]], rgba(color, 1));
      shape(ctx, starPoints(4, -27, 20 * p, 7 * p, 5, t), rgba(accent, 0.95));
      for (let i = 0; i < 6; i++) { const a = i * 1.05; dot(ctx, 4 + Math.cos(a) * p * 30, -27 + Math.sin(a) * p * 26 + t * 12, 3.5 * (1 - t), rgba(color, 1)); }
    },
  },
  toads: {
    castUnder({ ctx, t, color }) {
      const p = out(clamp(t * 2.5));
      glow(ctx, 0, -10, 90 * p, 0.6 * (1 - t), color);
      ring(ctx, 0, 4, 62 * p, 12 * p, rgba(color, 0.95), 3.5);
    },
    cast({ ctx, t, color, accent }) { // a ring of mushrooms
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.02 + (i / 6) * 0.96);
        const up = out(clamp(t * 4 - i * 0.2));
        const [x, y] = [Math.cos(a) * 62, 4 + Math.sin(a) * 12];
        line(ctx, [[x, y], [x, y - 11 * up]], '#f1e9cc', 3.5);
        ctx.fillStyle = '#1f3018'; ctx.beginPath(); ctx.arc(x, y - 11 * up, 9.5 * up, Math.PI, 0); ctx.fill();
        ctx.fillStyle = rgba(i % 2 ? accent : color, 1); ctx.beginPath(); ctx.arc(x, y - 11.5 * up, 7.5 * up, Math.PI, 0); ctx.fill();
      }
    },
  },
  brew: {
    sky: true, // it flies its own arc, see shot
    shot({ ctx, t, far, color, accent }) { // from the hand of the witch, high over the squad
      const x = -far * (1 - t);
      const y = -46 - Math.sin(t * Math.PI) * 78 + t * 30;
      for (let i = 1; i < 5; i++) { const q = Math.max(0, t - i * 0.05); dot(ctx, -far * (1 - q), -46 - Math.sin(q * Math.PI) * 78 + q * 30, 6 - i, rgba(color, 0.75)); }
      ctx.translate(x, y);
      ctx.rotate(t * 9);
      dot(ctx, 0, 3, 12, '#1f3018'); dot(ctx, 0, 3, 9.5, rgba(color, 1)); dot(ctx, -3, 0, 2.8, rgba(accent, 1));
      line(ctx, [[0, -7], [0, -14]], '#1f3018', 8); line(ctx, [[0, -7], [0, -13]], '#dff3e2', 4.5);
    },
    hitUnder({ ctx, t, radius, color }) {
      const p = out(clamp(t * 3));
      glow(ctx, 0, -14, radius * 1.15, 0.65 * (1 - t), color);
      ctx.fillStyle = rgba(color, 0.55);
      ctx.beginPath(); ctx.ellipse(0, 5, radius * p, 13 * p, 0, 0, TAU); ctx.fill();
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 2.4));
      for (let i = 0; i < 12; i++) { // foam that rises, swells and pops
        const x = ((i + 0.5) / 6 - 1) * radius * p;
        const y = -4 - pick(i * 3 + 1) * 56 * p - t * 16;
        const r = (6 + pick(i + 5) * 9) * Math.sin(clamp(t * 1.1 + 0.15) * Math.PI);
        dot(ctx, x, y, r + 1.6, 'rgba(31,48,24,.8)');
        dot(ctx, x, y, r, rgba(i % 3 ? color : accent, 0.95));
        dot(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, '#ffffff');
      }
      for (let i = 0; i < 5; i++) { const a = -Math.PI * ((i + 0.5) / 5); shape(ctx, starPoints(Math.cos(a) * 52 * p, -18 + Math.sin(a) * 46 * p + t * 30, 5, 2, 3, i + t * 6), 'rgba(223,243,226,.95)'); } // glass
    },
  },
  hex: {
    cast({ ctx, t, color, accent }) {
      const p = out(clamp(t * 2.5));
      for (let i = 0; i < 3; i++) ring(ctx, 32, -52, (12 + i * 9) * p, (12 + i * 9) * p, rgba(i % 2 ? accent : color, 0.9 - i * 0.2), 3 - i * 0.6);
    },
    shot({ ctx, color, accent, time }) { // a small eye that flies ahead
      for (let i = 1; i < 4; i++) dot(ctx, -i * 11, Math.sin(time * 18 + i) * 4, 6 - i * 1.4, rgba(color, 0.6));
      dot(ctx, 0, 0, 10, '#24102f'); dot(ctx, 0, 0, 8, rgba(accent, 1)); dot(ctx, 2, 0, 4.4, rgba(color, 1)); dot(ctx, 3, 0, 1.9, '#160a1e');
    },
    hitUnder({ ctx, t, color }) {
      glow(ctx, 0, -30, 84, 0.85 * Math.sin(clamp(t * 1.3 + 0.15) * Math.PI), color);
      ring(ctx, 0, 5, 58 * (1 - t * 0.4), 11 * (1 - t * 0.4), rgba(color, 0.95), 4);
    },
    hit({ ctx, t, color, accent }) {
      const open = out(clamp(t * 4)) * (1 - clamp(t * 3 - 2));
      const y = -96 + out(clamp(t * 1.6)) * 22;
      const eye = (w, h, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y - h * open, w, y); ctx.quadraticCurveTo(0, y + h * open, -w, y); ctx.fill(); };
      eye(48, 54, '#24102f'); eye(43, 46, rgba(color, 1)); eye(35, 34, rgba(accent, 1));
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, y, 11, 15 * open, 0, 0, TAU); ctx.fillStyle = '#5c1d78'; ctx.fill(); ctx.restore();
      ctx.fillStyle = '#160a1e'; ctx.beginPath(); ctx.ellipse(0, y, 3.2, 13 * open, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 5; i++) { // the weight
        const x = (i - 2) * 15;
        const top = y + 28 + ((t * 70 + i * 9) % 26);
        line(ctx, [[x, top], [x, top + 14]], rgba(i % 2 ? accent : color, 0.95), 3.5);
      }
    },
  },
  boil: {
    cast({ ctx, t, color, accent }) {
      const p = out(t);
      for (let i = 0; i < 6; i++) dot(ctx, 34 + Math.sin(i * 2.4) * 16, -52 - p * (14 + i * 7), 5 * (1 - t) + 1, rgba(i % 2 ? accent : color, 0.95));
    },
    hitUnder({ ctx, t, color }) { glow(ctx, 0, -28, 100, 0.85 * (1 - t), color); },
    hit({ ctx, t, color, accent }) { // swells, then bursts
      const swell = clamp(t * 3.4);
      const burst = clamp((t - 0.28) * 1.5);
      if (!burst) for (const [x, y, r] of [[-18, -16, 17], [15, -26, 22], [-4, -48, 15], [24, -56, 9]]) { dot(ctx, x, y, r * swell + 2, '#17361a'); dot(ctx, x, y, r * swell, rgba(color, 0.95)); dot(ctx, x - r * 0.3, y - r * 0.35, r * 0.28 * swell, '#ffffff'); }
      else {
        const p = out(burst);
        ring(ctx, 0, -30, 20 + p * 62, 18 + p * 46, rgba(accent, 1 - burst), 7 * (1 - burst) + 1);
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const d = 22 + p * (34 + pick(i) * 36); dot(ctx, Math.cos(a) * d, -30 + Math.sin(a) * d * 0.8 + burst * burst * 34, (4 + pick(i + 3) * 5) * (1 - burst) + 1, rgba(i % 3 ? color : accent, 1)); }
      }
    },
  },
  croak: {
    cast({ ctx, t, color, accent }) {
      const p = out(t);
      for (let i = 0; i < 3; i++) ring(ctx, 30, -54, 16 + p * (26 + i * 14), 12 + p * (20 + i * 10), rgba(i % 2 ? color : accent, 0.9), 3.5 - i);
    },
    hitUnder({ ctx, t, radius, color }) {
      const p = out(clamp(t * 2.2));
      ctx.fillStyle = 'rgba(30,24,22,.75)';
      ctx.beginPath(); ctx.ellipse(0, 6, radius * 0.75 * p, 12 * p, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { const q = out(clamp(t * 2 - i * 0.22)); if (q) ring(ctx, 0, 5, radius * q, 15 * q, rgba(color, 0.95), 6 * (1 - q) + 1.5); }
    },
    hit({ ctx, t, radius, color, accent }) {
      const p = out(clamp(t * 1.7));
      for (let i = 0; i < 14; i++) { // mud and water jump up and fall
        const a = -Math.PI * ((i + 0.5) / 14);
        const x = Math.cos(a) * radius * (0.6 + pick(i * 3) * 0.4) * p;
        const y = Math.sin(a) * 96 * (0.25 + pick(i * 5 + 2) * 0.75) * Math.sin(clamp(t * 1.15) * Math.PI);
        const r = 4 + pick(i) * 6;
        dot(ctx, x, y, r + 1.5, '#1d2a22'); dot(ctx, x, y, r, i % 3 === 0 ? rgba(accent, 1) : i % 3 === 1 ? rgba(color, 1) : '#7a5c42');
      }
    },
  },
};

export const visualOf = (id) => SKILL_VISUALS[id];
export const partOf = (id, part) => SHAPES[SKILL_VISUALS[id].shape][part];
export const fromSky = (id) => !!SHAPES[SKILL_VISUALS[id].shape].sky;

// Draws one part at the current position. calm is for people who asked for less motion: the shape stands still and fades,
// and a shot flies without spinning or wobbling.
export function drawPart(ctx, id, part, d, calm = false) {
  const draw = partOf(id, part);
  if (!draw) return;
  const { color, accent } = SKILL_VISUALS[id];
  const fades = part !== 'shot' && part !== 'aura';
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (fades) ctx.globalAlpha = Math.min(1, (1 - d.t) * 2.2) * (calm ? 0.65 : 1);
  if (d.dir === -1) ctx.scale(-1, 1);
  const still = calm ? { t: fades ? 0.45 : 0, time: 0 } : {};
  draw({ ctx, color, accent, n: 0, dir: 1, far: 0, radius: 0, time: 0, ...d, ...still });
  ctx.restore();
}
