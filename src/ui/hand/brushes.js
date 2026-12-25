// The brushes for skills drawn by hand: flat layers from dark outside to white inside, torn edges, and pieces that fly.
// cols are always five colours: line, deep, base, light, white.
const TAU = Math.PI * 2;
export const out = (t) => 1 - (1 - t) ** 3; // quick start, soft end
export const clamp = (v) => Math.min(1, Math.max(0, v));
export const pick = (n) => { const v = Math.sin(n * 91.7) * 4375.85; return v - Math.floor(v); }; // always the same "random" number
export const held = (t, drawings = 7) => (Math.floor(Math.min(0.999, t) * drawings) + 0.5) / drawings; // moves in drawings, like a cartoon

export function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
export function stroke(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}
export function blob(ctx, x, y, rx, ry, color) {
  if (rx <= 0 || ry <= 0) return;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}

// The trail of a blade: a full head, a thin tail and a torn inner edge. from is the tail and to the head, as angles.
export function swoosh(ctx, r, from, to, w, cols, flat = 1, torn = 1) {
  const STEPS = 18;
  const at = (a, far) => [Math.cos(a) * far, Math.sin(a) * far * flat];
  const layer = (part, grow, color) => {
    const points = [];
    for (let i = 0; i <= STEPS; i++) points.push(at(from + (to - from) * (i / STEPS), r + grow));
    for (let i = STEPS; i >= 0; i--) {
      const u = i / STEPS;
      const thick = w * part * 1.5 * u ** 0.8 * (1 - u) ** 0.35;
      const tooth = torn * part * (i % 3 === 1 ? 0.4 : i % 3 === 2 ? 0.12 : 0) * thick;
      points.push(at(from + (to - from) * u, r - thick - tooth - grow));
    }
    poly(ctx, points, color);
  };
  layer(1, 1.6, cols[0]); layer(1, 0, cols[2]); layer(0.68, -0.5, cols[3]); layer(0.36, -1.5, cols[4]);
}

// A star of light where something hits. long: every second ray is shorter.
export function burst(ctx, x, y, r, rays, cols, turn = 0, thin = 0.34, tall = 0.86) {
  cols.forEach((color, i) => {
    const size = r * (1 - i * 0.24);
    if (size <= 0) return;
    poly(ctx, Array.from({ length: rays * 2 }, (_, k) => {
      const far = size * (k % 2 ? thin : k % 4 ? 0.66 : 1);
      const a = turn + (k * Math.PI) / rays;
      return [x + Math.cos(a) * far, y + Math.sin(a) * far * tall];
    }), color);
  });
}
// A small twinkle with four points.
export function twinkle(ctx, x, y, r, dark, light) {
  if (r <= 0) return;
  const cross = (s) => Array.from({ length: 8 }, (_, k) => { const far = k % 2 ? s * 0.26 : s; const a = (k * Math.PI) / 4 - Math.PI / 2; return [x + Math.cos(a) * far * 0.8, y + Math.sin(a) * far]; });
  poly(ctx, cross(r + 1.4), dark);
  poly(ctx, cross(r * 0.82), light);
}
// One tongue of fire, standing on (x, y).
export function flame(ctx, x, y, h, w, cols, lean = 0) {
  for (const [part, color] of [[1.1, cols[0]], [1, cols[2]], [0.68, cols[3]], [0.4, cols[4]]]) {
    const [a, b] = [w * part, h * part];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + 2 * part);
    ctx.bezierCurveTo(x - a, y + 1, x - a * 1.05, y - b * 0.42, x - a * 0.2 + lean * 0.3, y - b * 0.62);
    ctx.quadraticCurveTo(x + lean * 0.4, y - b * 0.8, x + lean, y - b);
    ctx.bezierCurveTo(x + a * 0.35 + lean * 0.6, y - b * 0.7, x + a * 1.15, y - b * 0.4, x + a * 0.7, y - b * 0.12);
    ctx.quadraticCurveTo(x + a * 0.45, y + 2 * part, x, y + 2 * part);
    ctx.fill();
  }
}
// A round cloud: line, body, shade below, light on top.
export function puff(ctx, x, y, r, cols) {
  blob(ctx, x, y, r + 1.3, r + 1.3, cols[0]);
  blob(ctx, x, y, r, r, cols[2]);
  blob(ctx, x - r * 0.08, y - r * 0.12, r * 0.84, r * 0.8, cols[3]);
}
// Clouds that belong together: first all lines, then all bodies, so no line runs through the middle.
export function cloud(ctx, puffs, cols) {
  for (const [x, y, r] of puffs) blob(ctx, x, y, r + 1.4, r + 1.4, cols[0]);
  for (const [x, y, r] of puffs) blob(ctx, x, y, r, r, cols[2]);
  for (const [x, y, r] of puffs) blob(ctx, x - r * 0.12, y - r * 0.2, r * 0.76, r * 0.7, cols[3]);
}
// A pointed splinter of ice, stone or steel. The far half is darker.
export function shard(ctx, x, y, turn, l, w, cols) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
  poly(ctx, [at(l + 2, 0), at(l * 0.1, -w - 1.3), at(-l * 0.5 - 1.5, 0), at(l * 0.1, w + 1.3)], cols[0]);
  poly(ctx, [at(l, 0), at(l * 0.1, -w), at(-l * 0.5, 0)], cols[3]);
  poly(ctx, [at(l, 0), at(l * 0.1, w), at(-l * 0.5, 0)], cols[2]);
}
// A spike of ice or rock that breaks out of the ground, with a broken foot.
export function spike(ctx, x, y, h, w, lean, cols) {
  if (h <= 1) return;
  poly(ctx, [[x - w - 1.6, y + 2], [x - w * 0.5 + lean * 0.5 - 1.6, y - h * 0.55], [x + lean, y - h - 3], [x + w * 0.7 + lean * 0.5 + 1.6, y - h * 0.4], [x + w + 1.6, y + 2]], cols[0]);
  poly(ctx, [[x - w, y], [x - w * 0.5 + lean * 0.5, y - h * 0.55], [x + lean, y - h], [x + lean * 0.4 + w * 0.1, y]], cols[3]);
  poly(ctx, [[x + lean * 0.4 + w * 0.1, y], [x + lean, y - h], [x + w * 0.7 + lean * 0.5, y - h * 0.4], [x + w, y]], cols[2]);
  poly(ctx, [[x - w * 0.6, y], [x - w * 0.3 + lean * 0.5, y - h * 0.5], [x + lean * 0.8, y - h * 0.8], [x - w * 0.2, y]], cols[4]);
}
// A leaf or petal that tumbles.
export function petal(ctx, x, y, turn, s, dark, light) {
  if (s <= 0) return;
  const c = Math.cos(turn) * s, n = Math.sin(turn) * s;
  const leaf = (k) => { ctx.beginPath(); ctx.moveTo(x - 5 * k * c, y - 5 * k * n); ctx.quadraticCurveTo(x + 4 * k * n, y - 4 * k * c, x + 5 * k * c, y + 5 * k * n); ctx.quadraticCurveTo(x - 4 * k * n, y + 4 * k * c, x - 5 * k * c, y - 5 * k * n); ctx.fill(); };
  ctx.fillStyle = dark; leaf(1.28);
  ctx.fillStyle = light; leaf(0.85);
}
// Lightning: thick dark, thick colour, thin white.
export function lightning(ctx, points, cols, w = 5) {
  stroke(ctx, points, cols[0], w + 3); stroke(ctx, points, cols[2], w); stroke(ctx, points, cols[4], w * 0.4);
}
export function jag(x1, y1, x2, y2, bend, seed, parts = 5) {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1;
  return Array.from({ length: parts + 1 }, (_, i) => {
    const side = i % parts ? (pick(seed + i) - 0.5) * 2 * bend : 0;
    return [x1 + ((x2 - x1) * i) / parts - ((y2 - y1) / l) * side, y1 + ((y2 - y1) * i) / parts + ((x2 - x1) / l) * side];
  });
}
// An arrow with its point at (x, y), and a tail of light behind it.
export function dart(ctx, x, y, turn, l, cols, tail = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  if (tail) { poly(ctx, [[-l - tail, 0], [-8, -4.6], [-8, 4.6]], cols[2]); poly(ctx, [[-l - tail * 0.7, 0], [-8, -2.4], [-8, 2.4]], cols[3]); }
  stroke(ctx, [[-l, 0], [-6, 0]], cols[0], 4.2); stroke(ctx, [[-l, 0], [-6, 0]], cols[4], 1.8);
  poly(ctx, [[-l + 5, 0], [-l - 1, -5.6], [-l - 8, -5.6], [-l - 3, 0], [-l - 8, 5.6], [-l - 1, 5.6]], cols[0]);
  poly(ctx, [[-l + 3, 0], [-l - 1.5, -4], [-l - 5.5, -4], [-l - 1, 0], [-l - 5.5, 4], [-l - 1.5, 4]], cols[2]);
  poly(ctx, [[3, 0], [-12, -7.4], [-8, 0], [-12, 7.4]], cols[0]);
  poly(ctx, [[0.6, 0], [-9.6, -5], [-7, 0]], cols[4]); poly(ctx, [[0.6, 0], [-9.6, 5], [-7, 0]], cols[3]);
  ctx.restore();
}
// One straight cut: a long, thin leaf of light.
export function slit(ctx, x, y, turn, half, thick, cols) {
  if (half <= 0 || thick <= 0) return;
  const c = Math.cos(turn), s = Math.sin(turn);
  for (const [a, b, color] of [[half + 3, thick + 1.8, cols[0]], [half, thick, cols[2]], [half * 0.86, thick * 0.62, cols[3]], [half * 0.7, thick * 0.32, cols[4]]]) {
    poly(ctx, [[-a, 0], [-a * 0.1, -b], [a, 0], [a * 0.1, b]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), color);
  }
}
// A ring on the ground, or a wave in the air.
export function hoop(ctx, x, y, rx, ry, w, cols) {
  if (rx <= 0 || ry <= 0 || w <= 0) return;
  for (const [width, color] of [[w + 2.6, cols[0]], [w, cols[2]], [w * 0.4, cols[4]]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.stroke();
  }
}
export function plus(ctx, x, y, r, dark, light) {
  for (const [w, k, color] of [[r * 0.72 + 2.6, 1.1, dark], [r * 0.72, 1, light]]) { stroke(ctx, [[x - r * k, y], [x + r * k, y]], color, w); stroke(ctx, [[x, y - r * k], [x, y + r * k]], color, w); }
}
export function moon(ctx, x, y, r, turn, cols) {
  for (const [k, color] of [[1.09, cols[0]], [1, cols[3]], [0.86, cols[4]]]) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k); ctx.translate((1 - k) * r * 0.55, 0);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, 0, r, -1.9, 1.9); ctx.arc(-r * 0.62, 0, r * 0.99, 1.27, -1.27, true); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
export function snowflake(ctx, x, y, r, turn, dark, light, w = 3) {
  for (const [width, color] of [[w + 2.4, dark], [w, light]]) for (let i = 0; i < 6; i++) {
    const a = turn + (i * TAU) / 6;
    const at = (d, side = 0) => [x + Math.cos(a) * d - Math.sin(a) * side, y + Math.sin(a) * d + Math.cos(a) * side];
    stroke(ctx, [at(0), at(r)], color, width);
    stroke(ctx, [at(r * 0.88, r * 0.24), at(r * 0.58), at(r * 0.88, -r * 0.24)], color, width);
  }
}
