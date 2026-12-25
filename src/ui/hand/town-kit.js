// What the painted buildings of the kingdom are made of: walls of stones and planks, tiled roofs, windows, lanterns.
// Inside a building x runs down to the right, y down to the left and z up, all in places of the land.
// Only the sides that look at us are painted: the left one (y stays the same) and the right one (x stays the same), which lies in the shade.
import { pen } from './pen.js';
import { random } from './scenery.js';

export const U = 20; // half the width of one place in the units of the pen

// Colours: line, deep, shade, base, light.
export const STONE = ['#33304a', '#5a5874', '#8a869a', '#bdb6b2', '#ebe4d0'];
export const SLATE = ['#25243e', '#43425f', '#64617e', '#8a869c', '#b9b2bc'];
export const PLASTER = ['#5a3648', '#b0806c', '#dcb88e', '#fbe4b8', '#fff9e2'];
export const WOOD = ['#3a2028', '#613a34', '#8f5c40', '#c08a54', '#ebbf80'];
export const BARK = ['#2c1a2c', '#4a2c38', '#6e4640', '#94664a', '#c49268'];
export const RED = ['#4a1228', '#8a2838', '#bc4038', '#ea6a40', '#ffb468'];
export const BLUE = ['#1a2450', '#2c4888', '#3c6cb8', '#5a9ae2', '#a8daff'];
export const GREEN = ['#143a30', '#206046', '#36884a', '#6ab44a', '#c2e272'];
export const TEAL = ['#103646', '#1c6072', '#2a8e98', '#52c2ba', '#b4f2de'];
export const PURPLE = ['#2a1848', '#4c2f80', '#7048ac', '#9a6cd4', '#d2aef8'];
export const BRASS = ['#5e2c1c', '#a0522a', '#d98a34', '#ffc84e', '#fff2a8'];
export const STEEL = ['#2a2c52', '#5d6a9c', '#93a6cc', '#d8e7f4', '#ffffff'];
export const STRAW = ['#5a3a20', '#a87430', '#d8a040', '#f4cc68', '#fff0b0'];
export const MOSS = ['#1c4432', '#2e6a40', '#4c9446', '#86c24e', '#d0ec80'];
const LIGHT = { glass: '#ffdc8a', paper: '#ffc650', core: '#fff6d0', shine: '255,205,110' }; // only for buildings that work

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
const n = (v) => +v.toFixed(2);

// The tools for one building. (0, 0) of the canvas is its corner at the back. later: it does nothing yet, so it is pale and has no light.
export function tools(ctx, { later = false, seed = 1 } = {}) {
  const pencil = pen(ctx);
  const q = random(seed * 7919 + 13);
  const toned = new Map();
  const tone = (r) => {
    if (!later) return r;
    if (!toned.has(r)) toned.set(r, r.map((c, i) => mix(c, '#93a3b0', i ? 0.36 : 0.22)));
    return toned.get(r);
  };
  const dim = (r) => [r[0], mix(r[1], r[0], 0.4), r[1], r[2], r[3]]; // the same colours in the shade
  const P = (x, y, z = 0) => [n((x - y) * U), n(((x + y) / 2 - z) * U)];
  // A path through these points. bow: how far each side bends, so nothing looks drawn with a ruler.
  const path = (points, bow = []) => points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [a, b] = points[i - 1];
    const by = bow[i - 1] ?? 0;
    return by ? `Q${n((a + x) / 2 - (y - b) * by)} ${n((b + y) / 2 + (x - a) * by)} ${x} ${y}` : `L${x} ${y}`;
  }).join(' ') + ' Z';
  const within = (d, draw) => { ctx.save(); ctx.clip(new Path2D(d)); draw(); ctx.restore(); };
  const plane = (a, b, c, d, e, f, draw) => { ctx.save(); ctx.transform(a, b, c, d, e, f); draw(); ctx.restore(); };

  // ---------- what a wall is made of, painted flat: a to the right, b up is negative ----------
  const TEXTURES = {
    stone(a0, a1, b0, b1, r) {
      const high = 4.6;
      for (let row = 0, b = b1; b > b0; b -= high, row++) for (let a = a0 - (row % 2) * 4 - q() * 2; a < a1;) {
        const w = 6 + q() * 5;
        const c = q();
        if (c < 0.62) pencil.fill(`M${n(a + 1)} ${n(b - 0.6)} L${n(a + 0.6)} ${n(b - high + 1.2)} Q${n(a + 1)} ${n(b - high + 0.5)} ${n(a + 2)} ${n(b - high + 0.5)} L${n(a + w - 1)} ${n(b - high + 0.7)} L${n(a + w - 0.5)} ${n(b - 1)} Z`, c < 0.24 ? r[2] : c < 0.42 ? mix(r[3], r[4], 0.55) : mix(r[3], r[2], 0.35));
        a += w;
      }
    },
    plank(a0, a1, b0, b1, r) {
      for (let a = a0, i = 0; a < a1; i++) {
        const w = 4 + q() * 2;
        if (i % 2) pencil.fill(`M${n(a)} ${b0 - 2} H${n(a + w)} V${b1 + 2} H${n(a)} Z`, mix(r[3], r[2], 0.35));
        pencil.line(`M${n(a)} ${b0 - 2} L${n(a + q() * 0.6)} ${b1 + 2}`, r[1], 0.8);
        if (q() < 0.5) pencil.line(`M${n(a + w * 0.5)} ${n(b0 + (b1 - b0) * q())} v${n(2 + q() * 3)}`, r[2], 0.8);
        a += w;
      }
    },
    beam(a0, a1, b0, b1, r, shaded) { // plaster between dark beams
      for (let i = 0; i < 4; i++) { const a = a0 + q() * (a1 - a0), b = b0 + q() * (b1 - b0); pencil.fill(`M${n(a)} ${n(b)} h4 v2 h-4 Z M${n(a + 2)} ${n(b + 2.6)} h4 v2 h-4 Z`, r[2]); }
      const w = shaded ? dim(tone(BARK)) : tone(BARK);
      const beam = (d) => { pencil.line(d, w[0], 3.6); pencil.line(d, w[3], 2.1); };
      beam(`M${a0} ${b0 + 1} H${a1}`); beam(`M${a0} ${b1 - 1} H${a1}`);
      beam(`M${a0 + 1} ${b0} V${b1}`); beam(`M${a1 - 1} ${b0} V${b1}`);
    },
    logs(a0, a1, b0, b1, r) {
      for (let b = b1; b > b0 - 4; b -= 4.4) { pencil.fill(`M${a0} ${n(b - 4)} H${a1} V${n(b - 2.6)} H${a0} Z`, r[4]); pencil.fill(`M${a0} ${n(b - 1.4)} H${a1} V${b} H${a0} Z`, r[2]); pencil.line(`M${a0} ${n(b)} H${a1}`, r[0], 0.8); }
    },
  };

  const p = {
    ...pencil, ctx, P, path, tone, dim, later, q,
    cel: (d, r, o) => pencil.cel(d, tone(r), o),
    paint: (d, r, i) => pencil.fill(d, tone(r)[i]),
    // Painting flat on the left or the right side. There a runs to the right and b down, in units of the pen: a = x * U or -y * U, b = -z * U.
    left(y, draw) { plane(1, 0.5, 0, 1, -y * U, (y * U) / 2, draw); },
    right(x, draw) { plane(1, -0.5, 0, 1, x * U, (x * U) / 2, draw); },
    // Upright at a place, as if it looked at us.
    on(x, y, z, draw, s = 1) { const [a, b] = P(x, y, z); pencil.at(a, b, 0, draw, s); },

    box(x0, y0, x1, y1, z0, z1, ramp, { tex = null, top = ramp } = {}) {
      const r = tone(ramp), d = dim(r), t = tone(top);
      const all = path([P(x0, y1, z1), P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)]);
      pencil.line(all, r[0], 2.6);
      pencil.fill(path([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]), mix(t[3], t[4], 0.45));
      const l = path([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)]);
      const s = path([P(x1, y1, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0)]);
      pencil.fill(l, r[3]);
      pencil.fill(s, d[3]);
      const [b0, b1] = [-z1 * U, -z0 * U];
      if (tex) {
        within(l, () => p.left(y1, () => TEXTURES[tex](x0 * U, x1 * U, b0, b1, r, false)));
        within(s, () => p.right(x1, () => TEXTURES[tex](-y1 * U, -y0 * U, b0, b1, d, true)));
      }
      within(l, () => p.left(y1, () => pencil.fill(`M${x0 * U} ${b1} V${n(b1 - 2)} H${x1 * U} V${b1} Z`, r[2]))); // darker near the ground
      pencil.line(`M${P(x0, y1, z1).join(' ')} L${P(x1, y1, z1).join(' ')} L${P(x1, y0, z1).join(' ')}`, r[1], 0.9);
      pencil.line(`M${P(x1, y1, z1).join(' ')} L${P(x1, y1, z0).join(' ')}`, r[1], 0.9);
      pencil.line(`M${P(x0 + 0.04, y1, z1 - 0.045).join(' ')} L${P(x1 - 0.03, y1, z1 - 0.045).join(' ')}`, r[4], 0.9); // light on the edge
    },

    // One side of a roof with rows of tiles: a, b below from left to right, c, d above from right to left.
    slope(a, b, c, d, r, { bow = 0, row = 4.6 } = {}) {
      const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
      const [m1, m2] = [mid(a, b), mid(d, c)];
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]), high = Math.hypot(m2[0] - m1[0], m2[1] - m1[1]);
      const shape = path([a, b, c, d, a], [0, -bow, 0, -bow]);
      pencil.line(shape, r[0], 2.6);
      pencil.fill(shape, r[2]);
      within(shape, () => plane((b[0] - a[0]) / wide, (b[1] - a[1]) / wide, (m1[0] - m2[0]) / high, (m1[1] - m2[1]) / high, ...m1, () => {
        const w = 5;
        const rows = Math.max(2, Math.round(high / row));
        const h = high / rows;
        for (let i = 0; i < rows; i++) {
          const y = -i * h;
          let line = '';
          for (let x = -wide - (i % 2) * w * 0.5; x < wide; x += w) {
            const c1 = q();
            const tile = `M${n(x)} ${n(y - h)} V${n(y - 1.8)} Q${n(x + w / 2)} ${n(y + 1.2)} ${n(x + w)} ${n(y - 1.8)} V${n(y - h)} Z`;
            pencil.fill(tile, c1 < 0.14 ? r[2] : c1 < 0.28 ? mix(r[3], r[4], 0.5) : r[3]);
            line += `M${n(x)} ${n(y - 1.8)} Q${n(x + w / 2)} ${n(y + 1.2)} ${n(x + w)} ${n(y - 1.8)} `;
          }
          pencil.line(line, r[1], 0.9);
        }
        pencil.fill(`M${-wide} ${n(-high)} H${wide} V${n(-high + 2)} H${-wide} Z`, r[4]);
      }));
    },
    // A roof with its ridge along x. The wall under it shows as a triangle on the right.
    gable(x0, y0, x1, y1, z, h, ramp, wall, { over = 0.14, tex = null } = {}) {
      const r = tone(ramp), w = dim(tone(wall));
      const m = (y0 + y1) / 2, low = z - over * 0.6;
      pencil.cel(path([P(x0 - over, y0 - over, low), P(x1 + over, y0 - over, low), P(x1 + over, m, z + h), P(x0 - over, m, z + h)]), dim(r));
      const side = path([P(x1, y1, z), P(x1, m, z + h * 0.95), P(x1, y0, z)]);
      pencil.cel(side, [w[0], w[1], w[2], w[3], w[4]], { inside() { if (tex) p.right(x1, () => TEXTURES[tex](-y1 * U, -y0 * U, -(z + h) * U, -z * U, w, true)); } });
      const [a, b, c, d] = [P(x0 - over, y1 + over, low), P(x1 + over, y1 + over, low), P(x1 + over, m, z + h), P(x0 - over, m, z + h)];
      p.slope(a, b, c, d, r, { bow: 0.05 });
      // The boards along the edges of the roof, and a round ridge.
      const board = tone(BARK);
      const back = P(x1 + over, y0 - over * 0.3, z);
      pencil.line(`M${b.join(' ')} Q${n((b[0] + c[0]) / 2 + 1.2)} ${n((b[1] + c[1]) / 2 + 1.6)} ${c.join(' ')} L${back.join(' ')}`, board[0], 3.8);
      pencil.line(`M${b.join(' ')} Q${n((b[0] + c[0]) / 2 + 1.2)} ${n((b[1] + c[1]) / 2 + 1.6)} ${c.join(' ')} L${back.join(' ')}`, board[3], 2.1);
      pencil.line(`M${d.join(' ')} L${c.join(' ')}`, r[0], 4); pencil.line(`M${d.join(' ')} L${c.join(' ')}`, r[3], 2.4); pencil.line(`M${d[0]} ${d[1] - 0.7} L${c[0]} ${c[1] - 0.7}`, r[4], 0.9);
    },
    // A roof with four sides that swings out at the bottom. cut: 0 ends in a point, more leaves a flat top.
    hip(x0, y0, x1, y1, z, h, ramp, cut = 0) {
      const r = tone(ramp);
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const up = (x, y) => P(mx + (x - mx) * cut, my + (y - my) * cut, z + h);
      pencil.cel(path([P(x0, y1, z), P(x0, y0, z), P(x1, y0, z), up(x1, y0), up(x0, y0), up(x0, y1)], [0, 0, -0.08, 0, 0, -0.08]), dim(r));
      p.slope(P(x1, y1, z), P(x1, y0, z), up(x1, y0), up(x1, y1), dim(r), { bow: 0.09 });
      p.slope(P(x0, y1, z), P(x1, y1, z), up(x1, y1), up(x0, y1), r, { bow: 0.09 });
      if (cut) pencil.cel(path([up(x0, y0), up(x1, y0), up(x1, y1), up(x0, y1)]), r, { w: 0.8, sh: path([up(mx, my), up(x1, y0), up(x1, y1)]) });
      const [a, b] = [P(x1, y1, z), up(x1, y1)]; // the ridge that looks at us
      pencil.line(`M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 2)} ${b.join(' ')}`, r[0], 3.4); pencil.line(`M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 2)} ${b.join(' ')}`, r[4], 1.8);
    },
    round(x, y, radius, z0, z1, ramp, { tex = null, top = ramp } = {}) {
      const r = tone(ramp), t = tone(top);
      const [cx, low] = P(x, y, z0), high = P(x, y, z1)[1];
      const [rx, ry] = [n(radius * U * 1.41), n(radius * U * 0.707)];
      const body = `M${n(cx - rx)} ${high} V${low} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${low} V${high} Z`;
      pencil.cel(body, r, { inside() {
        if (tex) for (let b = low + ry, row = 0; b > high; b -= 4.6, row++) for (let a = cx - rx - (row % 2) * 4; a < cx + rx; a += 6 + q() * 4) {
          const c = q(), by = Math.sqrt(Math.max(0, 1 - ((a + 4 - cx) / rx) ** 2)) * ry - ry;
          if (c < 0.6) pencil.fill(`M${n(a + 0.8)} ${n(b + by - 0.8)} v-3 h${n(4.4 + c * 3)} v3 Z`, c < 0.25 ? r[2] : mix(r[3], r[4], 0.5));
        }
        pencil.fill(`M${n(cx + rx * 0.2)} ${high - 20} H${cx + rx + 3} V${low + 20} H${n(cx + rx * 0.3)} Z`, mix(r[2], r[1], 0.25));
        pencil.fill(`M${n(cx + rx * 0.72)} ${high - 20} H${cx + rx + 3} V${low + 20} H${n(cx + rx * 0.75)} Z`, r[1]);
      } });
      pencil.cel(`M${n(cx - rx)} ${high} a${rx} ${ry} 0 1 0 ${n(rx * 2)} 0 a${rx} ${ry} 0 1 0 ${n(-rx * 2)} 0 Z`, [t[0], t[1], t[2], mix(t[3], t[4], 0.4), t[4]], { w: 0.8 });
    },
    // A pointed roof on a tower, its lower edge swings out.
    cone(x, y, radius, z, h, ramp) {
      const r = tone(ramp);
      const [cx, low] = P(x, y, z), high = P(x, y, z + h)[1];
      const [rx, ry] = [n(radius * U * 1.41), n(radius * U * 0.707)];
      const shape = `M${cx} ${high} Q${n(cx - rx * 0.3)} ${n(low - (low - high) * 0.3)} ${n(cx - rx)} ${low} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${low} Q${n(cx + rx * 0.3)} ${n(low - (low - high) * 0.3)} ${cx} ${high} Z`;
      pencil.cel(shape, r, { inside() {
        for (let i = 0, b = low; b > high + 3; b -= 4.6, i++) {
          const by = `Q${cx} ${n(b + ry * 1.7 * ((b - high) / (low - high)))} ${n(cx + rx)} ${n(b - 1)}`;
          pencil.line(`M${n(cx - rx)} ${n(b - 1)} ${by}`, r[2], 1.1);
        }
        pencil.fill(`M${cx} ${high - 2} Q${n(cx + rx * 0.1)} ${n((low + high) / 2)} ${n(cx + rx * 0.25)} ${low + ry + 3} H${n(cx + rx + 3)} Z`, r[2]);
        pencil.fill(`M${cx} ${high - 2} Q${n(cx + rx * 0.3)} ${n((low + high) / 2)} ${n(cx + rx * 0.7)} ${low + ry + 3} H${n(cx + rx + 3)} Z`, r[1]);
        pencil.fill(`M${cx - 0.5} ${high + 3} Q${n(cx - rx * 0.25)} ${n((low + high) / 2)} ${n(cx - rx * 0.6)} ${low + 2} L${n(cx - rx * 0.42)} ${low + 3} Q${n(cx - rx * 0.12)} ${n((low + high) / 2)} ${cx} ${high + 6} Z`, r[4]);
      } });
    },

    // ---------- windows, doors and light ----------
    // side: 'left' or 'right'. from, to: along that side, in places.
    window(side, place, from, to, z0, z1, { arch = true } = {}) {
      p[side](place, () => {
        const [a, b] = side === 'left' ? [from * U, to * U] : [-to * U, -from * U];
        const [t, g] = [-z1 * U, -z0 * U], w = b - a;
        const d = arch ? `M${n(a)} ${n(g)} V${n(t + w * 0.4)} Q${n(a)} ${n(t)} ${n(a + w / 2)} ${n(t)} Q${n(b)} ${n(t)} ${n(b)} ${n(t + w * 0.4)} V${n(g)} Z` : `M${n(a)} ${n(g)} V${n(t)} H${n(b)} V${n(g)} Z`;
        const f = side === 'left' ? tone(BARK) : dim(tone(BARK));
        pencil.line(d, f[0], 3.4); pencil.line(d, f[3], 1.9);
        pencil.fill(d, later ? '#4a6070' : LIGHT.glass);
        if (!later) pencil.fill(`M${n(a)} ${n(g)} V${n(g - (g - t) * 0.45)} L${n(b)} ${n(g - (g - t) * 0.25)} V${n(g)} Z`, side === 'left' ? '#ffb851' : '#f09a3c');
        pencil.line(`M${n(a + w / 2)} ${n(t)} V${n(g)} M${n(a)} ${n((t + g) / 2)} H${n(b)}`, f[1], 0.9);
        pencil.line(`M${n(a - 1.4)} ${n(g + 0.8)} H${n(b + 1.4)}`, f[0], 2.6); pencil.line(`M${n(a - 1.4)} ${n(g + 0.6)} H${n(b + 1.4)}`, f[4], 1.2);
      });
    },
    door(side, place, from, to, z, z0 = 0) {
      p[side](place, () => {
        const [a, b] = side === 'left' ? [from * U, to * U] : [-to * U, -from * U];
        const [t, g] = [-z * U, -z0 * U], w = b - a;
        const d = `M${n(a)} ${n(g)} V${n(t + w * 0.45)} Q${n(a)} ${n(t)} ${n(a + w / 2)} ${n(t)} Q${n(b)} ${n(t)} ${n(b)} ${n(t + w * 0.45)} V${n(g)} Z`;
        const s = tone(STONE), f = tone(BARK);
        pencil.line(d, s[0], 4.6); pencil.line(d, side === 'left' ? s[4] : s[2], 2.8);
        pencil.cel(d, side === 'left' ? tone(WOOD) : dim(tone(WOOD)), { w: 0.7, inside() { for (let x = a + 3; x < b; x += 3.4) pencil.line(`M${n(x)} ${n(t)} V${n(g)}`, f[1], 0.8); pencil.line(`M${n(a)} ${n(t + (g - t) * 0.4)} H${n(b)} M${n(a)} ${n(t + (g - t) * 0.8)} H${n(b)}`, f[0], 1.3); } });
        pencil.fill(`M${n(b - 2.8)} ${n(t + (g - t) * 0.6)} h1.4 v1.4 h-1.4 Z`, tone(BRASS)[3]);
      });
    },
    shine(x, y, z, radius, strength = 0.7, rgb = LIGHT.shine) {
      if (later) return;
      const [cx, cy] = P(x, y, z), r = radius * U;
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      light.addColorStop(0, `rgba(${rgb},${strength})`); light.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    },
    // A paper lantern that hangs with its middle at this place.
    lantern(x, y, z, size = 0.2, light = 0.55) {
      p.shine(x, y, z, size * 4.4, light);
      p.on(x, y, z, () => {
        const b = tone(BRASS);
        const d = 'M-6 -5 C-9 -2 -9 4 -6 7 H6 C9 4 9 -2 6 -5 Z';
        pencil.cel(d, later ? ['#3c5060', '#5a7080', '#6c828e', '#8ca0a8', '#a8b8bc'] : ['#6a2418', '#d0602c', '#f08c34', LIGHT.paper, LIGHT.core], { w: 1.2, sh: 'M2 -7 C5 -2 5 4 2 9 H11 V-7 Z', inside() { if (!later) pencil.fill('M-4 1 a3 4.200 0 1 0 6 0 a3 4.200 0 1 0 -6 0 Z', LIGHT.core); } });
        pencil.line('M-7.600 1 H7.600', later ? '#5a7080' : '#d0602c', 0.8);
        pencil.cel('M-4.500 -8 H4.500 V-5 H-4.500 Z M-4 7 H4 V9.500 H-4 Z', b, { w: 0.9 });
      }, size * 2.3);
    },
    lanterns(count, from, to, size = 0.12) {
      const [a, b] = [P(...from), P(...to)];
      pencil.line(`M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + 3)} ${b.join(' ')}`, tone(BARK)[0], 1);
      for (let i = 0; i < count; i++) { const t = count === 1 ? 0.5 : i / (count - 1); p.lantern(...from.map((v, k) => v + (to[k] - v) * t - (k === 2 ? 0.1 + 0.12 * (1 - (2 * t - 1) ** 2) : 0)), size); }
    },

    // ---------- things that stand around ----------
    post(from, to, ramp = BARK, wide = 2.4) {
      const r = tone(ramp), d = `M${P(...from).join(' ')} L${P(...to).join(' ')}`;
      pencil.line(d, r[0], wide + 2); pencil.line(d, r[3], wide); pencil.at(-wide * 0.2, 0, 0, () => pencil.line(d, r[4], wide * 0.3));
    },
    flag(x, y, z, h, ramp) {
      p.post([x, y, z], [x, y, z + h]);
      p.on(x, y, z + h, () => { p.cel('M0 0 C6 -3 9 3 17 0 L13 5 L17 11 C9 13 6 7 0 10 Z', ramp, { sh: 'M0 6 C6 4 10 10 17 7 V14 H0 Z' }); pencil.cel('M-1.800 -1 a1.800 1.800 0 1 0 3.600 0 a1.800 1.800 0 1 0 -3.600 0 Z', tone(BRASS), { w: 0.7 }); });
    },
    ball(x, y, z, r, ramp) { p.on(x, y, z, () => p.cel(`M${-r} 0 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`, ramp, { w: 0.8, sh: `M${r * 0.1} ${-r} C${r * 0.8} 0 ${r * 0.4} ${r * 0.8} ${-r * 0.5} ${r} H${r * 1.2} V${-r} Z`, hi: `M${-r * 0.6} ${-r * 0.1} Q${-r * 0.5} ${-r * 0.6} 0 ${-r * 0.7} L${-r * 0.2} ${-r * 0.3} Z` })); },
    logs(x, y, rows, long) { // a pile, its cut ends to the right
      for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) {
        const py = y + (i + r / 2) * 0.27, z = 0.14 + r * 0.22;
        p.post([x, py, z], [x + long, py, z], i % 2 ? WOOD : BARK, 4.4);
        p.on(x + long, py, z, () => { p.cel('M-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 Z', STRAW, { w: 0.8 }); pencil.line('M-1.400 0 a1.400 1.400 0 1 0 2.800 0 a1.400 1.400 0 1 0 -2.800 0 Z', tone(STRAW)[1], 0.7); });
      }
    },
    rock(x, y, s, ramp = STONE) { p.on(x, y, 0, () => p.cel('M-9 2 L-8 -5 L-3 -10 L4 -9 L9 -3 L9 2 C4 5 -4 5 -9 2 Z', ramp, { sh: 'M1 -11 L4 -4 L2 6 H11 V-8 Z', hi: 'M-6 -4 L-3 -8 L2 -7 L-2 -4 Z' }), s); },
    barrel(x, y, s = 1, z = 0) { p.on(x, y, z, () => p.cel('M-5 1 C-7 -4 -7 -8 -5 -12 C-2 -14 2 -14 5 -12 C7 -8 7 -4 5 1 C2 3 -2 3 -5 1 Z', WOOD, { sh: 'M1 -14 C4 -8 4 -3 1 4 H9 V-14 Z', inside() { p.paint('M-6 -12 C-2 -9 2 -9 6 -12 V-15 H-6 Z', WOOD, 4); pencil.line('M-8 -8.500 C-2 -6 2 -6 8 -8.500 M-8 -2.500 C-2 0 2 0 8 -2.500', tone(SLATE)[1], 1.5); } }), s); },
    crate(x, y, s, z = 0) { p.box(x, y, x + s, y + s, z, z + s * 0.85, WOOD); p.left(y + s, () => pencil.line(`M${n(x * U + 1)} ${n(-z * U - 1)} L${n((x + s) * U - 1)} ${n(-(z + s * 0.85) * U + 1)}`, tone(WOOD)[1], 1.2)); },
    bush(x, y, s, ramp = MOSS) { p.on(x, y, 0, () => p.cel('M-10 2 C-14 -3 -10 -9 -6 -8 C-5 -14 4 -15 6 -9 C11 -10 14 -3 10 2 C4 4 -4 4 -10 2 Z', ramp, { sh: 'M-12 -1 C-4 2 4 0 8 -8 H15 V5 H-12 Z', hi: 'M-5 -8 C-3 -12 2 -12 3 -9 C0 -9 -3 -8 -5 -8 Z' }), s); },
    ivy(side, place, from, z, long) { // climbs up a wall
      p[side](place, () => { const a = (side === 'left' ? from : -from) * U; for (let i = 0; i < long; i++) { const x = a + Math.sin(i * 1.7) * 2.6 + q() * 2, y = -z * U + i * 2.4; p.paint(`M${n(x - 2.4)} ${n(y)} Q${n(x)} ${n(y - 3)} ${n(x + 2.4)} ${n(y)} Q${n(x)} ${n(y + 3)} ${n(x - 2.4)} ${n(y)} Z`, MOSS, 1 + (i % 3)); } });
    },
  };
  return p;
}
