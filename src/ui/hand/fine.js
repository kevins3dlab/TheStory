// Fine detail inside a simple shape: what something is made of. Everything here is drawn inside cel(), so it never leaves the shape.
// A groove is thin at both ends and has a lit edge, so it looks cut in and not painted on.

// x1, y1 to x2, y2, bent towards cx, cy. w: how wide in the middle.
export function groove(p, [x1, y1, cx, cy, x2, y2, w = 1], dark, light) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const far = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / far, dx / far];
  if (light) p.line(`M${x1 + (x2 - x1) * 0.12 - nx * w * 0.7} ${y1 + (y2 - y1) * 0.12 - ny * w * 0.7} Q${cx - nx * w * 1.5} ${cy - ny * w * 1.5} ${x2 - dx * 0.12 - nx * w * 0.7} ${y2 - dy * 0.12 - ny * w * 0.7}`, light, 0.55);
  p.fill(`M${x1} ${y1} Q${cx - nx * w} ${cy - ny * w} ${x2} ${y2} Q${cx + nx * w} ${cy + ny * w} ${x1} ${y1} Z`, dark);
}
export const grooves = (p, list, dark, light) => { for (const one of list) groove(p, one, dark, light); };

// Small tufts of moss or fur, in rows. at: [x, y, size, turn], the lower ones last, so each lies on the one behind.
export function tufts(p, at, [line, , shade, base, light]) {
  for (const [x, y, s = 1, turn = 0] of at) p.at(x, y, turn, () => {
    p.fill('M-3.4 -1.8 L-3 1.6 L-1.7 .3 L-.9 3.4 L.4 .8 L1.6 2.9 L2.2 .2 L3.5 1.2 L3.4 -1.8 Z', line);
    p.fill('M-3.4 -2.6 L-3 .7 L-1.7 -.6 L-.9 2.4 L.4 -.2 L1.6 1.9 L2.2 -.8 L3.5 .3 L3.4 -2.6 Z', shade);
    p.fill('M-3 -3 L-2.6 -.4 L-1.5 -1.4 L-.8 1 L.3 -1.2 L1.5 .6 L2 -1.8 L3 -1 L3 -3 Z', base);
    p.line('M-1.900 -2.4 L-1 -.8 M.8 -2.4 L1.300 -1', light, 0.5);
  }, s);
}

// Little pits and flakes. at: [x, y, size].
export const pits = (p, at, dark, light) => { for (const [x, y, r = 0.7] of at) { p.fill(`M${x - r} ${y} L${x} ${y - r * 0.8} L${x + r} ${y - r * 0.1} L${x + r * 0.3} ${y + r * 0.8} Z`, dark); if (light) p.line(`M${x - r * 0.4} ${y + r * 1.2} L${x + r} ${y + r * 0.7}`, light, 0.45); } };

// Stitches along a line from one point to another.
export function stitches(p, x1, y1, x2, y2, n, color, l = 1.6) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  for (let i = 0; i < n; i++) p.at(x1 + (x2 - x1) * (i + 0.5) / n, y1 + (y2 - y1) * (i + 0.5) / n, a, () => p.line(`M${-l / 2} 0 H${l / 2}`, color, 0.75));
}
export const rivet = (p, x, y, r, [line, , shade, base, light]) => { p.fill(dot(x, y, r + 0.5), line); p.fill(dot(x, y, r), shade); p.fill(dot(x - r * 0.15, y - r * 0.2, r * 0.75), base); p.fill(dot(x - r * 0.35, y - r * 0.4, r * 0.32), light); };
export const dot = (x, y, r, ry = r) => `M${x - r} ${y} a${r} ${ry} 0 1 0 ${r * 2} 0 a${r} ${ry} 0 1 0 ${-r * 2} 0 Z`;

// Soft light from something that glows, on what is around it.
export function shine(p, x, y, r, rgb, strength = 0.5) {
  const g = p.ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${strength})`); g.addColorStop(1, `rgba(${rgb},0)`);
  p.fill(dot(x, y, r), g);
}
