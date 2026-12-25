// The buildings of the kingdom, drawn in code. Our own art, no image files. Lights burn only in buildings that really work.
// A building is put together from simple blocks and roofs, from the back to the front. Inside a building x runs down to the right,
// y down to the left and z up, all in places of the land. Only sides that look at us are drawn: the left one (y) and the right one (x).
import { GROUPS } from '../data/kingdom.js';

const INK = '#141b28';
const NIGHT = '#2a3a50';
const WOOD = '#9a6a42';
const DARK_WOOD = '#6b4630';
const STONE = '#8f97a6';
const DARK_STONE = '#646c7e';
const PLASTER = '#d9c7a2';
const GOLD = '#f0b545';
const LIT = '#ffdc8a';
const LOW = 0.35;

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;

// The pens of one building at one place.
function pens(ctx, { half, at }, { x: ox, y: oy }, later) {
  const P = (x, y, z = 0) => at(ox + x, oy + y, z);
  const tone = (color) => (later ? mix(color, NIGHT, 0.5) : color); // buildings of later lie in the dark
  const dark = (color, by) => mix(tone(color), '#161433', by);
  const bright = (color, by) => mix(tone(color), '#fff0c4', later ? by * 0.4 : by);
  const edge = Math.max(0.8, half * 0.075);
  function face(points, color, line = edge) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (!line) return;
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke();
  }
  const p = {
    P, face, tone, dark, bright, later, edge, half,
    line(points, color, wide) {
      ctx.beginPath();
      points.forEach((q, i) => (i ? ctx.lineTo(...P(...q)) : ctx.moveTo(...P(...q))));
      for (const [c, w] of [[INK, wide * half + edge * 1.6], [tone(color), wide * half]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    },
    box(x0, y0, x1, y1, z0, z1, color, top = color) {
      face([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], dark(color, 0.08));
      face([P(x1, y1, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0)], dark(color, 0.38));
      face([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], bright(top, 0.14));
    },
    // A roof with its ridge along x. The wall under it shows as a triangle on the right.
    gable(x0, y0, x1, y1, z, h, color, wall, over = 0.12) {
      const m = (y0 + y1) / 2;
      face([P(x0 - over, y0 - over, z), P(x1 + over, y0 - over, z), P(x1 + over, m, z + h), P(x0 - over, m, z + h)], dark(color, 0.3));
      face([P(x1, y0, z), P(x1, m, z + h * 0.92), P(x1, y1, z)], dark(wall, 0.38));
      const front = [P(x0 - over, m, z + h), P(x1 + over, m, z + h), P(x1 + over, y1 + over, z - over * 0.6), P(x0 - over, y1 + over, z - over * 0.6)];
      face(front, bright(color, 0.04));
      for (const t of [0.36, 0.7]) p.stripe([x0 - over, m + (y1 + over - m) * t, z + h - (h + over * 0.6) * t], [x1 + over, m + (y1 + over - m) * t, z + h - (h + over * 0.6) * t], dark(color, 0.32));
      p.stripe([x0 - over, m, z + h], [x1 + over, m, z + h], bright(color, 0.4), 1.6);
    },
    // A roof with four sides. cut: 0 ends in a point, more leaves a flat top.
    hip(x0, y0, x1, y1, z, h, color, cut = 0) {
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const up = (x, y) => P(mx + (x - mx) * cut, my + (y - my) * cut, z + h);
      face([P(x0, y0, z), P(x1, y0, z), up(x1, y0), up(x0, y0)], dark(color, 0.3));
      face([P(x0, y1, z), P(x0, y0, z), up(x0, y0), up(x0, y1)], dark(color, 0.2));
      face([P(x0, y1, z), P(x1, y1, z), up(x1, y1), up(x0, y1)], bright(color, 0.05));
      face([P(x1, y1, z), P(x1, y0, z), up(x1, y0), up(x1, y1)], dark(color, 0.34));
      if (cut) face([up(x0, y0), up(x1, y0), up(x1, y1), up(x0, y1)], bright(color, 0.25));
    },
    stripe(a, b, color, wide = 1) { ctx.beginPath(); ctx.moveTo(...P(...a)); ctx.lineTo(...P(...b)); ctx.strokeStyle = color; ctx.lineWidth = edge * wide; ctx.stroke(); },
    round(x, y, r, z0, z1, color, top = color) {
      const [cx, low] = P(x, y, z0);
      const [, high] = P(x, y, z1);
      const [rx, ry] = [r * half * 1.41, r * half * 0.707];
      const body = () => { ctx.beginPath(); ctx.moveTo(cx - rx, high); ctx.lineTo(cx - rx, low); ctx.ellipse(cx, low, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, high); ctx.closePath(); };
      const side = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      side.addColorStop(0, bright(color, 0.12)); side.addColorStop(0.45, dark(color, 0.12)); side.addColorStop(1, dark(color, 0.45));
      body(); ctx.fillStyle = side; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, high, rx, ry, 0, 0, 7); ctx.fillStyle = bright(top, 0.14); ctx.fill(); ctx.stroke();
    },
    cone(x, y, r, z, h, color) {
      const [cx, low] = P(x, y, z);
      const [, high] = P(x, y, z + h);
      const [rx, ry] = [r * half * 1.41, r * half * 0.707];
      const side = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      side.addColorStop(0, bright(color, 0.2)); side.addColorStop(0.5, tone(color)); side.addColorStop(1, dark(color, 0.45));
      ctx.beginPath(); ctx.moveTo(cx, high); ctx.lineTo(cx - rx, low); ctx.ellipse(cx, low, rx, ry, 0, Math.PI, 0, true); ctx.closePath();
      ctx.fillStyle = side; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge; ctx.stroke();
    },
    // A shape on the left side (y stays) or the right side (x stays). a, b: from and to along the side.
    left(y, a, b, z0, z1, color, line = edge * 0.8) { face([P(a, y, z1), P(b, y, z1), P(b, y, z0), P(a, y, z0)], color, line); },
    right(x, a, b, z0, z1, color, line = edge * 0.8) { face([P(x, b, z1), P(x, a, z1), P(x, a, z0), P(x, b, z0)], color, line); },
    window(side, place, a, b, z0, z1) { p[side](place, a, b, z0, z1, later ? '#1c2636' : side === 'left' ? LIT : '#eab04e'); },
    door(side, place, a, b, z) { p[side](place, a, b, 0, z, dark(DARK_WOOD, side === 'left' ? 0.25 : 0.5)); },
    ball(x, y, z, r, color) {
      const [cx, cy] = P(x, y, z);
      ctx.beginPath(); ctx.arc(cx, cy, r * half, 0, 7); ctx.fillStyle = tone(color); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge * 0.8; ctx.stroke();
    },
    shine(x, y, z, r, strength = 0.7, rgb = '255,205,110') {
      if (later) return;
      const [cx, cy] = P(x, y, z);
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * half);
      light.addColorStop(0, `rgba(${rgb},${strength})`); light.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(cx, cy, r * half, 0, 7); ctx.fill();
    },
    // A paper lantern that hangs with its middle at this place.
    lantern(x, y, z, size = 0.2) {
      const [cx, cy] = P(x, y, z);
      const r = size * half;
      p.shine(x, y, z, size * 5);
      ctx.beginPath(); ctx.roundRect(cx - r, cy - r * 1.2, r * 2, r * 2.4, r * 0.7);
      ctx.fillStyle = later ? '#4a5260' : '#ffc650'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = edge * 0.9; ctx.stroke();
      if (!later && r > 2) { ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.42, r * 0.75, 0, 0, 7); ctx.fillStyle = '#fff6d0'; ctx.fill(); }
    },
    banner(x, y, z, h, color, sway = 0) { // a pole with cloth
      p.line([[x, y, z], [x, y, z + h]], DARK_WOOD, 0.05);
      const [cx, cy] = P(x, y, z + h);
      const w = half * 0.62;
      face([[cx, cy], [cx + w, cy + w * 0.16 + sway], [cx + w * 0.72, cy + w * 0.4 + sway], [cx + w, cy + w * 0.68 + sway], [cx, cy + w * 0.56]], bright(color, 0.05), edge * 0.8);
    },
    logs(x, y, rows, long) { // a pile, its cut ends to the right
      for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) {
        const py = y + (i + r / 2) * 0.27;
        const z = 0.13 + r * 0.22;
        p.line([[x, py, z], [x + long, py, z]], mix(WOOD, DARK_WOOD, (i % 2) * 0.4), 0.24);
        p.ball(x + long, py, z, 0.13, '#dcae72');
      }
    },
    rock(x, y, r, color = STONE) {
      const a = [x - r, y - r, x + r, y + r];
      p.hip(a[0], a[1], a[2], a[3], 0, r * 1.5, color, 0.5);
    },
  };
  return p;
}

const lanternsAlong = (p, count, from, to) => { for (let i = 0; i < count; i++) { const t = count === 1 ? 0.5 : i / (count - 1); p.lantern(...from.map((v, k) => v + (to[k] - v) * t), 0.13); } };

// ---------- the buildings ----------
// tall: how high a building of this level reaches. draw: from the back to the front. v: the level.
const ART = {
  hall: {
    tall: (v) => 2.5 + v * 0.22,
    draw(p, v) {
      const wall = 0.75 + v * 0.07;
      const roof = v >= 4 ? '#a8432f' : '#b4562f';
      const body = v >= 3 ? STONE : PLASTER;
      p.box(0.1, 0.1, 2.9, 2.9, 0, 0.16, DARK_STONE, STONE);
      const turret = (x, y) => { p.round(x, y, 0.27, 0.1, wall + 0.35, STONE); p.cone(x, y, 0.36, wall + 0.35, 0.62, roof); if (v >= 5) p.ball(x, y, wall + 1, 0.09, GOLD); };
      if (v >= 3) { turret(0.42, 0.42); turret(2.52, 0.42); turret(0.42, 2.52); }
      p.box(0.45, 0.45, 2.55, 2.55, 0.16, wall, body);
      for (const t of [0.75, 1.95]) { p.window('left', 2.55, t, t + 0.32, wall * 0.45, wall * 0.82); p.window('right', 2.55, t, t + 0.32, wall * 0.45, wall * 0.82); }
      p.door('left', 2.55, 1.27, 1.73, wall * 0.82);
      if (v >= 2) p.right(2.55, 1.3, 1.7, wall * 0.3, wall * 0.95, p.tone('#b0353f')); // a hanging with a gold sign
      if (v >= 2) p.right(2.55, 1.42, 1.58, wall * 0.5, wall * 0.72, p.tone(GOLD), 0);
      p.hip(0.28, 0.28, 2.72, 2.72, wall, 0.55, roof, 0.5);
      const top = wall + 0.55;
      const second = 0.32 + v * 0.09;
      p.box(1, 1, 2, 2, top - 0.08, top + second, body);
      p.window('left', 2, 1.2, 1.45, top + 0.1, top + second * 0.8); p.window('left', 2, 1.58, 1.83, top + 0.1, top + second * 0.8);
      p.window('right', 2, 1.2, 1.45, top + 0.1, top + second * 0.8); p.window('right', 2, 1.58, 1.83, top + 0.1, top + second * 0.8);
      p.hip(0.86, 0.86, 2.14, 2.14, top + second, 0.32, roof, 0.42);
      if (v >= 4) for (const t of [0.9, 2.1]) p.ball(t, 2.14, top + second + 0.02, 0.07, GOLD);
      // The great lantern
      const up = top + second + 0.32;
      p.shine(1.5, 1.5, up + 0.32, 2.4, 0.85);
      p.box(1.24, 1.24, 1.76, 1.76, up, up + 0.06, GOLD);
      p.lantern(1.5, 1.5, up + 0.36, 0.3);
      p.hip(1.26, 1.26, 1.74, 1.74, up + 0.66, 0.2, GOLD);
      if (v >= 3) turret(2.52, 2.52);
      if (v >= 2) lanternsAlong(p, v, [0.6, 2.8, wall * 0.98], [2.2, 2.8, wall * 0.98]);
    },
  },
  bossGate: {
    tall: (v) => (v ? 1.95 + v * 0.12 : 1),
    draw(p, v) {
      p.box(0.08, 0.3, 1.92, 1.7, 0, 0.12, DARK_STONE, '#565e70');
      if (!v) { // a ruin
        p.box(0.2, 0.75, 0.6, 1.25, 0.12, 0.95, STONE); p.box(1.4, 0.75, 1.8, 1.25, 0.12, 0.5, STONE);
        p.box(0.85, 1.3, 1.2, 1.55, 0.12, 0.32, '#7f8796'); p.rock(1.55, 1.52, 0.14); p.rock(0.55, 1.55, 0.1);
        return;
      }
      const high = 1.2 + v * 0.1;
      p.box(1.38, 0.7, 1.82, 1.3, 0.12, high, v >= 4 ? '#7b7396' : STONE);
      // The way through: cold light behind it
      p.face([p.P(0.6, 1, 0.12), p.P(1.4, 1, 0.12), p.P(1.4, 1, high), p.P(0.6, 1, high)], p.later ? '#1c2636' : '#1d5a70');
      if (!p.later) {
        p.face([p.P(0.72, 1, 0.12), p.P(1.28, 1, 0.12), p.P(1.28, 1, high * 0.8), p.P(1, 1, high * 0.94), p.P(0.72, 1, high * 0.8)], '#7deee6', 0);
        p.shine(1, 1.05, high * 0.5, 1.5, 0.75, '84,228,240');
      }
      p.box(0.18, 0.7, 0.62, 1.3, 0.12, high, v >= 4 ? '#7b7396' : STONE);
      p.box(0.06, 0.6, 1.94, 1.4, high, high + 0.24, DARK_STONE, STONE);
      if (v >= 2) for (const x of [0.12, 1.56]) p.hip(x, 0.72, x + 0.32, 1.28, high + 0.24, 0.42, '#3d8f98');
      // The sign of the bell
      const up = high + 0.24;
      p.cone(1, 1.02, 0.2, up, 0.4 + v * 0.02, GOLD);
      p.ball(1, 1.02, up + 0.02, 0.08, '#6b4630');
      if (v >= 3) for (const x of [0.4, 1.6]) p.left(1.3, x - 0.09, x + 0.09, high * 0.35, high * 0.88, p.tone('#2f8f98'));
      for (const x of v >= 4 ? [0.2, 1.8] : v >= 1 ? [1.8] : []) p.lantern(x, 1.62, 0.42, 0.14);
      if (v >= 5) { p.lantern(0.2, 1.5, high * 0.95, 0.12); p.lantern(1.95, 1.45, high * 0.95, 0.12); }
    },
  },
  lumber: {
    tall: (v) => 1.15 + v * 0.1,
    draw(p, v) {
      const wall = 0.5 + v * 0.05;
      if (v >= 4) p.box(0.1, 0.1, 0.7, 0.7, 0, wall * 1.5, WOOD);
      if (v >= 4) p.hip(0.02, 0.02, 0.78, 0.78, wall * 1.5, 0.35, '#4f7d4a');
      p.box(0.25, 0.35, 1.5, 1.05, 0, wall, v >= 3 ? DARK_STONE : WOOD);
      for (let i = 1; i < 5; i++) p.stripe([0.25 + i * 0.25, 1.05, 0], [0.25 + i * 0.25, 1.05, wall], p.dark(WOOD, 0.4));
      p.door('left', 1.05, 0.7, 1.05, wall * 0.85);
      p.window('right', 1.5, 0.55, 0.85, wall * 0.4, wall * 0.8);
      p.gable(0.25, 0.35, 1.5, 1.05, wall, 0.5, '#5f9a4e', WOOD);
      if (v >= 2) p.lantern(1.62, 1.12, wall * 0.75, 0.14);
      p.logs(0.12, 1.3, Math.min(3, 1 + Math.ceil(v / 2)), 0.85 + v * 0.03);
      // A block with an axe in it
      p.round(1.62, 1.6, 0.17, 0, 0.24, WOOD, '#dcae72');
      p.line([[1.6, 1.62, 0.24], [1.72, 1.3, 0.62]], DARK_WOOD, 0.06);
      p.face([p.P(1.52, 1.66, 0.42), p.P(1.72, 1.6, 0.4), p.P(1.66, 1.7, 0.16), p.P(1.5, 1.74, 0.2)], p.bright('#aebccb', 0.2));
      if (v >= 5) lanternsAlong(p, 3, [0.3, 1.18, wall * 0.9], [1.4, 1.18, wall * 0.9]);
    },
  },
  quarry: {
    tall: (v) => 1.05 + v * 0.12,
    draw(p, v) {
      p.box(0.08, 0.08, 1.92, 1.92, 0, 0.06, DARK_STONE, '#565e70');
      p.hip(0.12, 0.12, 1.15, 1.05, 0, 0.62 + v * 0.05, STONE, 0.45); // the cliff
      p.hip(0.85, 0.15, 1.7, 0.8, 0, 0.42 + v * 0.04, mix(STONE, '#b59a86', 0.3), 0.4);
      p.stripe([0.35, 1.05, 0.1], [0.5, 0.86, 0.5], p.dark(STONE, 0.5)); p.stripe([0.8, 1.05, 0.1], [0.78, 0.86, 0.45], p.dark(STONE, 0.5));
      // Cut blocks, more with every level
      const blocks = [[1.35, 1.35, 0], [0.95, 1.45, 0], [1.35, 1, 0], [1.3, 1.32, 0.3], [0.92, 1.42, 0.3], [1.3, 0.98, 0.3]].slice(0, v + 1);
      for (const [x, y, z] of blocks) p.box(x, y, x + 0.34, y + 0.34, z + 0.06, z + 0.34, '#b3bac6');
      // The crane
      const high = 0.85 + v * 0.12;
      p.line([[0.35, 1.6, 0], [0.45, 1.5, high]], WOOD, 0.1);
      p.line([[0.62, 1.42, 0], [0.45, 1.5, high]], WOOD, 0.08);
      p.line([[0.2, 1.72, high * 0.86], [1.15, 1.05, high * 1.08]], v >= 3 ? DARK_STONE : DARK_WOOD, 0.09);
      p.stripe([1.1, 1.08, high * 1.06], [1.1, 1.08, 0.72], '#d9c79a', 1.3);
      p.box(0.98, 0.96, 1.22, 1.2, 0.5, 0.72, '#c3cad4');
      p.lantern(0.22, 1.74, high * 0.72, 0.13);
      const post = (x, y) => { p.line([[x, y, 0.06], [x, y, 0.42]], DARK_WOOD, 0.06); p.lantern(x, y, 0.52, 0.13); };
      if (v >= 3) post(1.76, 1);
      if (v >= 5) { post(1.8, 1.8); p.ball(0.45, 1.5, high + 0.05, 0.08, GOLD); }
    },
  },
  store: {
    tall: (v) => 1.45 + v * 0.14,
    draw(p, v) {
      const wall = 0.72 + v * 0.09;
      const body = v >= 4 ? STONE : v >= 2 ? '#b27a4c' : WOOD;
      const roof = v >= 3 ? '#4d7fa8' : '#5c7f96';
      p.box(0.12, 0.12, 1.88, 1.6, 0, 0.1, DARK_STONE, STONE);
      p.box(0.22, 0.22, 1.75, 1.45, 0.1, wall, body);
      p.door('left', 1.45, 0.62, 1.32, wall * 0.78);
      p.stripe([0.97, 1.45, 0.08], [0.97, 1.45, wall * 0.78], INK);
      p.stripe([0.62, 1.45, 0.1], [0.97, 1.45, wall * 0.74], p.bright(WOOD, 0.2)); p.stripe([1.32, 1.45, 0.1], [0.97, 1.45, wall * 0.74], p.bright(WOOD, 0.2));
      p.window('right', 1.75, 0.42, 0.72, wall * 0.42, wall * 0.78); p.window('right', 1.75, 0.95, 1.25, wall * 0.42, wall * 0.78);
      p.gable(0.22, 0.22, 1.75, 1.45, wall, 0.62, roof, body, 0.13);
      p.window('right', 1.75, 0.73, 0.95, wall + 0.12, wall + 0.34);
      if (v >= 2) p.lantern(0.42, 1.56, wall * 0.85, 0.13);
      if (v >= 3) p.lantern(1.55, 1.56, wall * 0.85, 0.13);
      if (v >= 5) { p.ball(1.88, 0.83, wall + 0.66, 0.09, GOLD); p.ball(0.1, 0.83, wall + 0.66, 0.09, GOLD); }
      // What did not fit inside
      p.round(1.72, 1.72, 0.14, 0, 0.32, '#a8703f', '#c9965a');
      p.box(0.18, 1.62, 0.5, 1.92, 0, 0.3, '#c39257');
      if (v >= 3) p.box(0.54, 1.66, 0.8, 1.92, 0, 0.25, '#b27a4c');
      if (v >= 4) p.round(1.4, 1.78, 0.13, 0, 0.3, '#a8703f', '#c9965a');
    },
  },
  barracks: {
    tall: () => 1.6,
    draw(p) {
      p.box(0.15, 0.25, 1.85, 1.5, 0, 0.72, STONE);
      for (const x of [0.35, 1.35]) p.window('left', 1.5, x, x + 0.28, 0.3, 0.55);
      p.door('left', 1.5, 0.82, 1.18, 0.58);
      p.window('right', 1.85, 0.7, 1.05, 0.3, 0.55);
      p.gable(0.15, 0.25, 1.85, 1.5, 0.72, 0.62, '#4d6fb0', STONE);
      p.banner(0.3, 1.75, 0, 1.25, '#4d6fb0');
      for (const x of [0.75, 1.2, 1.65]) { p.line([[x, 1.85, 0], [x, 1.7, 0.6]], WOOD, 0.05); p.ball(x, 1.8, 0.24, 0.17, '#c9d3e2'); p.ball(x, 1.8, 0.24, 0.06, GOLD); }
    },
  },
  yard: {
    tall: () => 0.95,
    draw(p) {
      p.box(0.1, 0.1, 1.9, 1.9, 0, 0.06, '#8a7454', '#a68d66');
      const posts = (a, b) => { for (let i = 0; i <= 4; i++) { const q = a.map((v, k) => v + ((b[k] - v) * i) / 4); p.line([[...q, 0], [...q, 0.34]], DARK_WOOD, 0.08); } p.line([[...a, 0.24], [...b, 0.24]], WOOD, 0.06); };
      posts([0.12, 0.12], [1.88, 0.12]); posts([0.12, 0.12], [0.12, 1.88]);
      for (const [x, y] of [[0.6, 0.65], [1.35, 0.6]]) { // straw figures
        p.line([[x, y, 0], [x, y, 0.75]], DARK_WOOD, 0.08); p.line([[x - 0.18, y + 0.18, 0.52], [x + 0.18, y - 0.18, 0.52]], '#d8b566', 0.13); p.ball(x, y, 0.8, 0.14, '#e3c67c'); p.ball(x, y, 0.42, 0.17, '#d8b566');
      }
      for (const [r, c] of [[0.3, '#f3ead7'], [0.2, '#c2433f'], [0.09, '#f3ead7']]) p.ball(0.75, 1.5, 0.42, r, c); // a target
      p.line([[1.3, 1.62, 0.06], [1.75, 1.2, 0.5]], WOOD, 0.05); p.line([[1.75, 1.62, 0.06], [1.35, 1.25, 0.5]], '#c9d3e2', 0.05);
    },
  },
  camp: {
    tall: () => 1.1,
    draw(p) {
      const tent = (x, y, s, color) => {
        const [a, b] = [[x, y], [x + s, y + s]];
        const m = y + s / 2;
        p.face([p.P(a[0], a[1], 0), p.P(b[0], a[1], 0), p.P(b[0], m, s * 0.95), p.P(a[0], m, s * 0.95)], p.dark(color, 0.35));
        p.face([p.P(b[0], a[1], 0), p.P(b[0], m, s * 0.95), p.P(b[0], b[1], 0)], p.dark(color, 0.45));
        p.face([p.P(b[0], m - s * 0.16, 0), p.P(b[0], m, s * 0.7), p.P(b[0], m + s * 0.16, 0)], '#141b28');
        p.face([p.P(a[0], m, s * 0.95), p.P(b[0], m, s * 0.95), p.P(b[0], b[1], 0), p.P(a[0], b[1], 0)], p.bright(color, 0.08));
      };
      tent(0.7, 0.05, 0.85, '#8d6a4a'); tent(0.1, 0.95, 0.85, '#5f83c4');
      p.line([[1.25, 1.55, 0.05], [1.65, 1.35, 0.05]], DARK_WOOD, 0.1); p.line([[1.3, 1.3, 0.05], [1.6, 1.6, 0.05]], WOOD, 0.1);
      p.face([p.P(1.3, 1.6, 0.05), p.P(1.36, 1.44, 0.42), p.P(1.45, 1.45, 0.28), p.P(1.5, 1.4, 0.6), p.P(1.62, 1.32, 0.05)], p.tone('#ff9a3c'));
      p.shine(1.45, 1.45, 0.3, 1.3, 0.6, '255,150,60');
    },
  },
  lodge: {
    tall: () => 1.95,
    draw(p) {
      p.box(0.12, 0.12, 1.88, 1.65, 0, 0.12, DARK_STONE, STONE);
      p.box(0.25, 0.25, 1.75, 1.5, 0.12, 0.85, PLASTER);
      for (const x of [0.27, 0.78, 1.24, 1.72]) p.line([[x, 1.5, 0.12], [x, 1.5, 0.85]], DARK_WOOD, 0.06);
      p.window('left', 1.5, 0.4, 0.66, 0.38, 0.68); p.window('left', 1.5, 1.36, 1.62, 0.38, 0.68); p.door('left', 1.5, 0.86, 1.16, 0.66);
      p.window('right', 1.75, 0.55, 0.8, 0.38, 0.68); p.window('right', 1.75, 0.98, 1.23, 0.38, 0.68);
      p.box(0.45, 0.4, 0.7, 0.65, 0.9, 1.9, STONE);
      p.gable(0.25, 0.25, 1.75, 1.5, 0.85, 0.85, '#7a4f96', PLASTER, 0.16);
      p.window('right', 1.75, 0.75, 1, 1.02, 1.3);
      p.banner(1.8, 1.8, 0, 1, GOLD);
    },
  },
  forge: {
    tall: () => 1.8,
    draw(p) {
      p.box(0.12, 0.15, 0.62, 0.65, 0, 1.55, DARK_STONE); p.box(0.07, 0.1, 0.67, 0.7, 1.55, 1.68, STONE);
      p.shine(0.37, 0.4, 1.75, 0.9, 0.6, '255,120,50');
      p.box(0.3, 0.3, 1.65, 1.35, 0, 0.68, DARK_STONE);
      p.left(1.35, 0.5, 1.15, 0, 0.5, p.later ? '#1a2230' : '#ff9a3c');
      p.shine(0.85, 1.4, 0.25, 1, 0.6, '255,130,50');
      p.window('right', 1.65, 0.65, 0.98, 0.28, 0.52);
      p.gable(0.3, 0.3, 1.65, 1.35, 0.68, 0.5, '#7c5a4c', DARK_STONE);
      p.round(1.45, 1.68, 0.16, 0, 0.2, WOOD);
      p.box(1.25, 1.56, 1.68, 1.78, 0.24, 0.4, '#707a8c');
    },
  },
  watchtower: {
    tall: () => 3,
    draw(p) {
      p.round(0.5, 0.5, 0.36, 0, 0.3, DARK_STONE);
      p.round(0.5, 0.5, 0.27, 0.25, 1.85, STONE);
      p.left(0.77, 0.4, 0.56, 0.8, 1.12, p.later ? '#1c2636' : LIT);
      p.round(0.5, 0.5, 0.42, 1.85, 2.05, WOOD);
      for (const [x, y] of [[0.2, 0.5], [0.5, 0.8], [0.8, 0.5]]) p.line([[x, y, 2.05], [x, y, 2.42]], DARK_WOOD, 0.07);
      p.lantern(0.5, 0.5, 2.24, 0.14);
      p.cone(0.5, 0.5, 0.48, 2.4, 0.58, '#b9554f');
    },
  },
  cannon: {
    tall: () => 1.35,
    draw(p) {
      p.round(1, 1, 0.82, 0, 0.3, DARK_STONE, STONE);
      p.round(1, 1, 0.52, 0.3, 0.46, WOOD);
      p.line([[0.72, 1.08, 0.46], [0.72, 1.08, 0.8]], DARK_WOOD, 0.13);
      p.line([[0.62, 0.88, 0.72], [1.32, 1.42, 1.12]], '#5b6476', 0.46);
      p.line([[1.2, 1.32, 1.05], [1.32, 1.42, 1.12]], GOLD, 0.52);
      p.ball(1.36, 1.45, 1.14, 0.17, '#1a1a24');
      p.line([[1.08, 0.72, 0.46], [1.08, 0.72, 0.82]], DARK_WOOD, 0.13);
      for (const [x, y, z] of [[0.45, 1.72, 0.12], [0.68, 1.82, 0.12], [0.58, 1.78, 0.3]]) p.ball(x, y, z, 0.14, '#3a4152');
    },
  },
  gate: {
    tall: () => 1.5,
    draw(p) {
      p.box(0.04, 0.04, 0.96, 0.96, 0, 1.05, STONE);
      p.left(0.96, 0.22, 0.78, 0, 0.75, p.dark(DARK_WOOD, 0.1)); p.right(0.96, 0.22, 0.78, 0, 0.75, p.dark(DARK_WOOD, 0.4));
      for (const z of [0.25, 0.5]) p.stripe([0.22, 0.96, z], [0.78, 0.96, z], p.bright(STONE, 0.2), 1.4);
      p.stripe([0.5, 0.96, 0], [0.5, 0.96, 0.75], INK);
      for (const [x, y] of [[0.04, 0.04], [0.66, 0.04], [0.04, 0.66], [0.66, 0.66]]) p.box(x, y, x + 0.3, y + 0.3, 1.05, 1.32, STONE);
    },
  },
  wall: {
    tall: () => 0.8,
    draw(p) {
      p.box(0, 0, 1, 1, 0, 0.58, STONE);
      for (const [a, b] of [[0.3, 0.02], [0.3, 0.52]]) p.stripe([a - 0.3 + b, 1, 0.29], [a + 0.18 + b, 1, 0.29], p.dark(STONE, 0.4));
      p.stripe([1, 0.1, 0.29], [1, 0.9, 0.29], p.dark(STONE, 0.6)); p.stripe([0.5, 1, 0], [0.5, 1, 0.29], p.dark(STONE, 0.4)); p.stripe([1, 0.5, 0.29], [1, 0.5, 0.58], p.dark(STONE, 0.6));
      for (const [x, y] of [[0, 0], [0.62, 0], [0, 0.62], [0.62, 0.62]]) p.box(x, y, x + 0.38, y + 0.38, 0.58, 0.8, STONE);
    },
  },
};
const artOf = (b) => ART[b.wall ? 'wall' : b.id];

export const tallOf = (b, level = 1) => artOf(b).tall(level ?? 1);

// A soft shadow on the land, away from the light.
function shadow(p, size) {
  for (const [by, dark] of [[0.42, 0.12], [0.24, 0.16]]) {
    p.face([[0.1, size], [0.1, 0.1], [size, 0.1], [size + by, 0.1 + by], [size + by, size + by], [0.1 + by, size + by]].map(([x, y]) => p.P(x, y)), `rgba(6, 12, 20, ${dark})`, 0);
  }
}

// Poles and planks around a building that is being worked on. They grow with the work.
function scaffold(p, size, tall, work, time) {
  const high = Math.max(0.6, tall * (0.6 + 0.35 * work));
  const [a, b] = [0.02, size - 0.02];
  const poles = [[a, b], [(a + b) / 2, b], [b, b], [b, (a + b) / 2], [b, a]];
  const decks = size > 2 ? 3 : 2;
  for (let i = 1; i <= decks; i++) {
    const z = (high * i) / (decks + 0.25);
    p.line([[a, b, z], [b, b, z], [b, a, z]], '#c99a5e', 0.09);
  }
  for (const [x, y] of poles) p.line([[x, y, 0], [x, y, high]], '#a8763f', 0.06);
  p.line([[a, b, 0], [(a + b) / 2, b, high * 0.44]], '#a8763f', 0.04);
  p.lantern(b, b, high + 0.05 + Math.sin(time * 2) * 0.02, 0.15);
}

// state: level (1 to 5), later: does nothing yet. low: something is being moved, so nothing may hide the land.
//   work: null, or how far an upgrade is, from 0 to 1. time: seconds, for small movements.
export function drawBuilding(ctx, view, b, place, { level = 1, later = false, low = false, work = null, time = 0 } = {}) {
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  const p = pens(ctx, view, place, later);
  shadow(p, b.size);
  if (low) p.box(0.1, 0.1, b.size - 0.1, b.size - 0.1, 0, LOW, b.wall ? STONE : GROUPS[b.group].color);
  else {
    artOf(b).draw(p, level ?? 1);
    if (work !== null) scaffold(p, b.size, tallOf(b, level), work, time);
  }
  ctx.restore();
}
