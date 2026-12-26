// The tools the buildings of the kingdom are painted with: walls, roofs and towers. What they are made of is in fine-town-stuff.js,
// windows, lanterns and all the small things are in fine-town-parts.js.
// Inside a building x runs down to the right, y down to the left and z up, all in places of the land.
// Only the sides that look at us are painted: the left one (y stays the same) and the right one (x stays the same), which lies in the shade.
import { pen } from './pen.js';
import { random } from './scenery.js';
import { parts } from './fine-town-parts.js';
import { mix, n, stuff } from './fine-town-stuff.js';

export const U = 20; // half the width of one place in the units of the pen

// Colours: line, deep, shade, base, light.
export const STONE = ['#33304a', '#5f5b72', '#928b99', '#c4bab0', '#f0e8d2'];
export const SLATE = ['#25243e', '#43425f', '#64617e', '#8a869c', '#c0bac4'];
export const PLASTER = ['#5a3648', '#b0806c', '#dcb88e', '#f8e0b4', '#fff9e2'];
export const WOOD = ['#3a2028', '#613a34', '#8f5c40', '#c08a54', '#ebbf80'];
export const BARK = ['#2c1a2c', '#4a2c38', '#6e4640', '#94664a', '#c49268'];
export const RED = ['#4a1228', '#8a2838', '#bc4038', '#e4643e', '#ffb068'];
export const BLUE = ['#1a2450', '#2c4888', '#3c6cb8', '#5a9ae2', '#a8daff'];
export const GREEN = ['#143a30', '#206046', '#36884a', '#6ab44a', '#c2e272'];
export const TEAL = ['#103646', '#1c6072', '#2a8e98', '#52c2ba', '#b4f2de'];
export const PURPLE = ['#2a1848', '#4c2f80', '#7048ac', '#9a6cd4', '#d2aef8'];
export const BRASS = ['#5e2c1c', '#a0522a', '#d98a34', '#ffc84e', '#fff2a8'];
export const STEEL = ['#2a2c52', '#5d6a9c', '#93a6cc', '#d8e7f4', '#ffffff'];
export const IRON = ['#1c1a34', '#363a5c', '#565c80', '#8088a8', '#c4cce0'];
export const STRAW = ['#5a3a20', '#a87430', '#d8a040', '#f4cc68', '#fff0b0'];
export const MOSS = ['#1c4432', '#2e6a40', '#4c9446', '#86c24e', '#d0ec80'];
export const ROCK = ['#33304a', '#5a5874', '#837e94', '#ada6ae', '#dcd6cc'];
export const EMBER = ['#8a2a1c', '#d4502a', '#f08434', '#ffb850', '#ffeaa0'];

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
  const way = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  const within = (d, draw) => { ctx.save(); ctx.clip(new Path2D(d)); draw(); ctx.restore(); };
  const plane = (a, b, c, d, e, f, draw) => { ctx.save(); ctx.transform(a, b, c, d, e, f); draw(); ctx.restore(); };

  const p = {
    ...pencil, ctx, P, path, way, tone, dim, later, q, within,
    cel: (d, r, o) => pencil.cel(d, tone(r), o),
    paint: (d, r, i) => pencil.fill(d, tone(r)[i]),
    ink: (d, r, i, w) => pencil.line(d, tone(r)[i], w),
    // Painting flat on the left or the right side. There a runs to the right and b down, in units of the pen: a = x * U or -y * U, b = -z * U.
    left(y, draw) { plane(1, 0.5, 0, 1, -y * U, (y * U) / 2, draw); },
    right(x, draw) { plane(1, -0.5, 0, 1, x * U, (x * U) / 2, draw); },
    flat(z, draw) { plane(1, 0.5, -1, 0.5, 0, -z * U, draw); }, // on something that lies: a = x * U, b = y * U
    // Upright at a place, as if it looked at us.
    on(x, y, z, draw, s = 1) { const [a, b] = P(x, y, z); pencil.at(a, b, 0, draw, s); },

    // tex: what it is made of. shade: how far down the shadow of a roof falls on it. open: 'x' or 'y' if it goes on at both ends in the next place.
    box(x0, y0, x1, y1, z0, z1, ramp, { tex = null, top = ramp, shade = 0, open = null, quoin = !open, green = 1 } = {}) {
      const r = tone(ramp), d = dim(r), t = tone(top);
      const edge = open === 'x' ? `${way([P(x0, y1, z0), P(x1, y1, z0)])} ${way([P(x0, y0, z1), P(x1, y0, z1)])}` : open === 'y' ? `${way([P(x1, y0, z0), P(x1, y1, z0)])} ${way([P(x0, y0, z1), P(x0, y1, z1)])}`
        : path([P(x0, y1, z1), P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)]);
      pencil.line(edge, r[0], 2.1);
      const [l, s] = [path([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)]), path([P(x1, y1, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0)])];
      pencil.fill(path([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]), mix(t[3], t[4], 0.35));
      pencil.fill(l, r[3]);
      pencil.fill(s, d[3]);
      const [b0, b1] = [n(-z1 * U), n(-z0 * U)];
      const side = (shape, turn, place, a0, a1, c, shaded) => within(shape, () => p[turn](place, () => {
        if (tex) made.WALLS[tex](n(a0), n(a1), b0, b1, c, { shaded, quoin: quoin && a1 - a0 > 14 && b1 - b0 > 7, green });
        else pencil.line(`M${n(a0)} ${n(b1 - 0.8)} H${n(a1)}`, c[2], 1.6);
        if (shade) pencil.fill(`M${n(a0)} ${b0} H${n(a1)} V${n(b0 + shade * U)} H${n(a0)} Z`, 'rgba(26,12,50,.3)');
      }));
      side(l, 'left', y1, x0 * U, x1 * U, r, false);
      side(s, 'right', x1, -y1 * U, -y0 * U, d, true);
      pencil.line(way([P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)]), r[1], 0.8);
      if (!open) pencil.line(way([P(x1, y1, z1), P(x1, y1, z0)]), r[1], 0.8);
      pencil.line(way([P(x0 + 0.03, y1, z1 - 0.04), P(x1 - 0.02, y1, z1 - 0.04)]), r[4], 0.7); // light on the edge
    },
    // A band of metal or wood around a box or a tower. It has no lid, so it can go on last.
    band(x0, y0, x1, y1, z0, z1, ramp) {
      const r = tone(ramp), d = dim(r), l = path([P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)]), s = path([P(x1, y1, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0)]);
      pencil.line(`${l} ${s}`, r[0], 1.5); pencil.fill(l, r[3]); pencil.fill(s, d[3]);
      pencil.line(way([P(x0, y1, z1 - 0.015), P(x1, y1, z1 - 0.015)]), r[4], 0.6);
      p.rivets([[P(x0, y1, (z0 + z1) / 2), P(x1, y1, (z0 + z1) / 2), Math.round((x1 - x0) * 8)], [P(x1, y1, (z0 + z1) / 2), P(x1, y0, (z0 + z1) / 2), Math.round((y1 - y0) * 8)]], ramp);
    },
    hoop(x, y, radius, z, wide, ramp) {
      const r = tone(ramp), [cx, cy] = P(x, y, z), [rx, ry] = [n(radius * U * 1.41), n(radius * U * 0.707)], d = `M${n(cx - rx)} ${cy} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${cy}`;
      pencil.line(d, r[0], wide + 1.6); pencil.line(d, r[3], wide); pencil.at(0, -wide * 0.25, 0, () => pencil.line(`M${n(cx - rx)} ${cy} A${rx} ${ry} 0 0 0 ${n(cx + rx * 0.3)} ${n(cy + ry * 0.95)}`, r[4], wide * 0.3));
      pencil.line(`M${n(cx + rx * 0.72)} ${n(cy + ry * 0.69)} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${cy}`, r[2], wide);
    },
    // Joints of slabs on something that lies, every so many places.
    slabs(x0, y0, x1, y1, z, ramp, by = 0.3) {
      let d = '';
      for (let y = y0, i = 0; y < y1 - 0.05; y += by, i++) { if (i) d += `M${n(x0 * U)} ${n(y * U)} H${n(x1 * U)}`; for (let x = x0 + (i % 2 ? by : by * 0.5); x < x1; x += by * 1.3) d += `M${n(x * U)} ${n(y * U)} V${n(Math.min(y1, y + by) * U)}`; }
      p.flat(z, () => pencil.line(d, tone(ramp)[2], 0.6));
    },

    // One side of a roof with rows of shingles: a, b below from left to right, c, d above from right to left.
    slope(a, b, c, d, r, { bow = 0, ...how } = {}) {
      const mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
      const [m1, m2] = [mid(a, b), mid(d, c)];
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]), high = Math.hypot(m2[0] - m1[0], m2[1] - m1[1]);
      const shape = path([a, b, c, d, a], [0, -bow, 0, -bow]);
      pencil.line(shape, r[0], 2.1);
      pencil.fill(shape, r[2]);
      within(shape, () => plane((b[0] - a[0]) / wide, (b[1] - a[1]) / wide, (m1[0] - m2[0]) / high, (m1[1] - m2[1]) / high, ...m1, () => made.shingles(wide, high, r, how)));
    },
    // The caps along the edge where two sides of a roof meet. by: how far it hangs.
    ridge(a, b, ramp, { by = 0, wide = 1.9 } = {}) {
      const r = tone(ramp), d = `M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + by)} ${b.join(' ')}`;
      pencil.line(d, r[0], wide + 1.5); pencil.line(d, r[3], wide); pencil.at(-0.3, -wide * 0.24, 0, () => pencil.line(d, r[4], wide * 0.32));
      const many = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.4);
      let caps = '';
      for (let i = 1; i < many; i++) { const t = i / many, u = 1 - t; caps += `M${n(u * u * a[0] + 2 * u * t * (a[0] + b[0]) / 2 + t * t * b[0])} ${n(u * u * a[1] + 2 * u * t * ((a[1] + b[1]) / 2 + by) + t * t * b[1] - wide * 0.45)} v${n(wide * 0.9)}`; }
      if (caps) pencil.line(caps, r[1], 0.55);
    },
    // A roof with its ridge along x. The wall under it shows as a triangle on the right. trim: the colours of its ridge.
    gable(x0, y0, x1, y1, z, h, ramp, wall, { over = 0.14, tex = null, trim = ramp, ...how } = {}) {
      const r = tone(ramp), w = dim(tone(wall));
      const m = (y0 + y1) / 2, low = z - over * 0.6;
      pencil.cel(path([P(x0 - over, y0 - over, low), P(x1 + over, y0 - over, low), P(x1 + over, m, z + h), P(x0 - over, m, z + h)]), dim(r));
      pencil.cel(path([P(x1, y1, z), P(x1, m, z + h * 0.95), P(x1, y0, z)]), w, { inside() {
        p.right(x1, () => { if (tex) made.WALLS[tex](n(-y1 * U), n(-y0 * U), n(-(z + h) * U), n(-z * U), w, { shaded: true, quoin: false, green: 0, brace: false }); });
        pencil.line(way([P(x1, y1, z), P(x1, m, z + h * 0.95), P(x1, y0, z)]), 'rgba(26,12,50,.34)', 6);
      } });
      const [a, b, c, d] = [P(x0 - over, y1 + over, low), P(x1 + over, y1 + over, low), P(x1 + over, m, z + h), P(x0 - over, m, z + h)];
      p.slope(a, b, c, d, r, { bow: 0.05, ...how });
      // The boards along the edges of the roof.
      const board = tone(BARK), back = P(x1 + over, y0 - over * 0.3, z);
      const edge = `M${b.join(' ')} Q${n((b[0] + c[0]) / 2 + 1.2)} ${n((b[1] + c[1]) / 2 + 1.6)} ${c.join(' ')} L${back.join(' ')}`;
      pencil.line(edge, board[0], 3.4); pencil.line(edge, board[3], 2.1); pencil.at(-0.4, -0.4, 0, () => pencil.line(edge, board[4], 0.5));
      p.ridge(d, c, trim, { wide: 2.3 });
      p.rivets([[b, c, 4], [c, back, 3]], trim === ramp ? BARK : trim);
    },
    rivets(rows, ramp, w = 0.8) { let d = ''; for (const [a, b, many] of rows) for (let i = 0; i < many; i++) { const t = (i + 0.5) / many; d += `M${n(a[0] + (b[0] - a[0]) * t)} ${n(a[1] + (b[1] - a[1]) * t)} h.1`; } pencil.line(d, tone(ramp)[ramp === BARK ? 0 : 4], w); },
    // A roof with four sides that swings out at the bottom. cut: 0 ends in a point, more leaves a flat top.
    hip(x0, y0, x1, y1, z, h, ramp, cut = 0, { trim = ramp, ...how } = {}) {
      const r = tone(ramp);
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const up = (x, y) => P(mx + (x - mx) * cut, my + (y - my) * cut, z + h);
      pencil.cel(path([P(x0, y1, z), P(x0, y0, z), P(x1, y0, z), up(x1, y0), up(x0, y0), up(x0, y1)], [0, 0, -0.08, 0, 0, -0.08]), dim(r));
      p.slope(P(x1, y1, z), P(x1, y0, z), up(x1, y0), up(x1, y1), dim(r), { bow: 0.09, ...how });
      p.slope(P(x0, y1, z), P(x1, y1, z), up(x1, y1), up(x0, y1), r, { bow: 0.09, ...how });
      const e = tone(BARK), eaves = way([P(x0, y1, z), P(x1, y1, z), P(x1, y0, z)]);
      pencil.at(0, 0.9, 0, () => { pencil.line(eaves, e[0], 2.2); pencil.line(eaves, tone(trim === ramp ? BARK : trim)[3], 1); });
      if (cut) pencil.cel(path([up(x0, y0), up(x1, y0), up(x1, y1), up(x0, y1)]), r, { w: 0.8, sh: path([up(mx, my), up(x1, y0), up(x1, y1)]) });
      p.ridge(P(x1, y1, z), up(x1, y1), trim, { by: 2 });
    },
    round(x, y, radius, z0, z1, ramp, { tex = null, top = ramp, green = 0.6 } = {}) {
      const r = tone(ramp), t = tone(top);
      const [cx, low] = P(x, y, z0), high = P(x, y, z1)[1];
      const [rx, ry] = [n(radius * U * 1.41), n(radius * U * 0.707)];
      pencil.cel(`M${n(cx - rx)} ${high} V${low} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${low} V${high} Z`, r, { w: 0.9, inside() {
        if (tex) { pencil.fill(`M${n(cx - rx)} ${n(high - 9)} H${n(cx + rx)} V${n(low + ry + 2)} H${n(cx - rx)} Z`, mix(r[2], r[1], 0.6)); made.around(cx, low, high, rx, ry, r, { green }); return; }
        pencil.fill(`M${n(cx + rx * 0.15)} ${high - 20} H${cx + rx + 3} V${low + 20} H${n(cx + rx * 0.25)} Z`, r[2]);
        pencil.fill(`M${n(cx + rx * 0.68)} ${high - 20} H${cx + rx + 3} V${low + 20} H${n(cx + rx * 0.72)} Z`, r[1]);
        pencil.fill(`M${n(cx - rx * 0.7)} ${high - 20} h${n(rx * 0.22)} V${low + 20} h${n(-rx * 0.22)} Z`, r[4]);
      } });
      pencil.cel(`M${n(cx - rx)} ${high} a${rx} ${ry} 0 1 0 ${n(rx * 2)} 0 a${rx} ${ry} 0 1 0 ${n(-rx * 2)} 0 Z`, [t[0], t[1], t[2], mix(t[3], t[4], 0.3), t[4]], { w: 0.7 });
      pencil.line(`M${n(cx - rx + 0.8)} ${high} a${n(rx - 0.8)} ${n(ry - 0.5)} 0 0 0 ${n((rx - 0.8) * 2)} 0`, t[4], 0.6);
    },
    // A pointed roof on a tower, its lower edge swings out.
    cone(x, y, radius, z, h, ramp, { trim = null } = {}) {
      const r = tone(ramp);
      const [cx, low] = P(x, y, z), high = P(x, y, z + h)[1];
      const [rx, ry] = [n(radius * U * 1.41), n(radius * U * 0.707)], tall = low - high;
      const shape = `M${cx} ${high} Q${n(cx - rx * 0.3)} ${n(low - tall * 0.3)} ${n(cx - rx)} ${low} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${low} Q${n(cx + rx * 0.3)} ${n(low - tall * 0.3)} ${cx} ${high} Z`;
      const at = (s) => [rx * (1 - s) ** 2 + 0.6 * rx * s * (1 - s), low - tall * (0.6 * s * (1 - s) + s * s)];
      pencil.cel(shape, r, { w: 0.9, inside: () => made.pointed(cx, rx, ry, at, tall, r) });
      const hem = `M${n(cx - rx)} ${low} A${rx} ${ry} 0 0 0 ${n(cx + rx)} ${low}`;
      if (trim) { pencil.line(hem, tone(trim)[0], 2.4); pencil.line(hem, tone(trim)[3], 1.3); }
    },
  };
  const made = stuff(p, q, { bark: tone(BARK), moss: tone(MOSS), brick: tone(RED), dim });
  return Object.assign(p, parts(p, U, { STONE, SLATE, WOOD, BARK, BRASS, STRAW, MOSS, STEEL, IRON, RED, PLASTER }), { mossy: made.mossy });
}
