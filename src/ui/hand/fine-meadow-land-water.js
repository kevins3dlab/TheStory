// The brushes for the Sunken Meadow, in and on the water: ripples, pads, reeds, wet stones, and the path of planks. Where they are is in meadow.js.
import { around, G, LOOP, n, random, round } from './scenery.js';
import { dot, groove, pits, tufts } from './fine.js';

export const PAD = ['#1c4c48', '#2b6a54', '#43875a', '#70a962', '#aece80'];
const PLANK = ['#38262f', '#5a4042', '#85644f', '#ad8662', '#dbb98a'];
const PLANKS = [PLANK, ['#38262f', '#5a4042', '#7b5e4e', '#9f7c60', '#cdab84'], ['#38262f', '#5a4042', '#8c6c56', '#b8946e', '#e4c698'], ['#38262f', '#544248', '#76655c', '#978474', '#c2b094']];
const MUD = ['#4a3638', '#5d463f', '#6f5649', '#846955', '#b39a7c'];
const ROCK = ['#2f3a50', '#4a586c', '#66768a', '#8596a2', '#b9c6c6'];
const PETAL = ['#863a66', '#b9588a', '#dc85a8', '#f0b4c8', '#fdebee'];

// A ripple is a thin leaf of light, pointed at both ends.
export function ripples(p, many, from, to, colors, seed, wide = 30) {
  const q = random(seed);
  for (let i = 0; i < many; i++) {
    const [at, deep] = [q() * LOOP, q()];
    const w = wide * (0.35 + deep * 0.65) * (0.5 + q() * 0.9);
    const h = 0.5 + deep * 0.9;
    around(at, wide * 1.6, (x) => { const y = from + deep * (to - from); p.fill(`M${n(x)} ${n(y)} q${n(w * 0.3)} ${n(-h)} ${n(w * 0.55)} ${n(-h * 0.2)} t${n(w * 0.45)} 0 q${n(-w * 0.5)} ${n(h * 1.3)} ${n(-w)} ${n(h * 0.2)} Z`, colors[i % colors.length]); });
  }
}
// Rings around something that stands in the water.
export const rings = (p, x, y, w, light = 'rgba(205,232,228,.6)') => {
  p.line(`M${n(x - w)} ${y} q${n(w)} ${n(w * 0.13 + 1)} ${n(w * 2)} 0`, light, 0.9);
  p.line(`M${n(x - w * 1.35)} ${y + 1.6} q${n(w * 0.7)} ${n(w * 0.16 + 1)} ${n(w * 1.4)} ${n(w * 0.04)} M${n(x + w * 0.5)} ${y + 2.6} q${n(w * 0.5)} -.2 ${n(w)} ${-1.2}`, light, 0.6);
};
// The picture of a thing in the water: upside down, flat and pale, and cut by the ripples.
export function mirrored(p, x, y, wide, tall, color, seed, paint) {
  p.ctx.save(); p.ctx.globalAlpha = 0.3; p.at(x, y, 0, paint, 1, -0.42); p.ctx.restore();
  const q = random(seed);
  for (let d = 2; d < tall; d += 2.2) { const w = wide * (0.3 + q() * 0.9); p.fill(`M${n(x - wide + q() * wide)} ${n(y + d)} q${n(w * 0.5)} -1.100 ${n(w)} 0 q${n(-w * 0.5)} 1.200 ${n(-w)} 0 Z`, color); }
}

export function reed(p, x, y, h, lean, [back, front, vein]) {
  p.fill(`M${n(x - 1.6)} ${y} Q${n(x + lean * 0.1 - 1)} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)} Q${n(x + lean * 0.3 + 1.5)} ${n(y - h * 0.5)} ${n(x + 1.6)} ${y} Z`, back);
  p.fill(`M${n(x - 1.4)} ${y} Q${n(x + lean * 0.1 - 0.9)} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)} Q${n(x + lean * 0.2 + 0.4)} ${n(y - h * 0.5)} ${n(x + 0.2)} ${y} Z`, front);
  if (vein) p.line(`M${n(x - 0.6)} ${y} Q${n(x + lean * 0.12 - 0.4)} ${n(y - h * 0.55)} ${n(x + lean * 0.7)} ${n(y - h * 0.8)}`, vein, 0.35);
}
export function cattail(p, x, y, h, lean, [stalk, line, body, light]) {
  p.line(`M${x} ${y} Q${x} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)} l${n(lean * 0.2)} -14`, stalk, 1.100);
  p.at(x + lean, y - h, lean * 0.02, () => {
    p.fill('M-2.300 0 C-2.600 -3 -2.500 -8 -1.500 -10.500 C-.8 -11.600 .8 -11.600 1.500 -10.500 C2.500 -8 2.600 -3 2.300 0 C1.500 1.200 -1.500 1.200 -2.300 0 Z', line);
    p.fill('M-1.700 -.2 C-2 -3 -1.900 -8 -1 -10 C0 -11 1 -10.500 1.200 -9.500 C1.900 -7 1.900 -3 1.600 -.2 Z', body);
    if (light) p.line('M-1 -1.500 C-1.200 -4 -1 -7.500 -.5 -9', light, 0.7);
  });
}

export function pad(p, x, y, r, seed, flower) {
  p.fill(dot(x + 1, y + r * 0.16, r * 1.02, r * 0.4), 'rgba(16,52,68,.45)');
  p.cel(`M${n(x + r * 0.12)} ${y} L${n(x + r)} ${n(y - r * 0.12)} C${n(x + r * 0.85)} ${n(y - r * 0.44)} ${n(x - r * 0.8)} ${n(y - r * 0.46)} ${x - r} ${y} C${n(x - r * 0.8)} ${n(y + r * 0.42)} ${n(x + r * 0.8)} ${n(y + r * 0.42)} ${n(x + r * 0.98)} ${n(y + r * 0.1)} Z`, PAD, { w: 0.7, sh: `M${x - r} ${n(y + r * 0.06)} Q${x} ${n(y + r * 0.2)} ${x + r + 1} ${n(y + r * 0.02)} V${y + r} H${x - r} Z`, inside() {
    for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.66; p.line(`M${n(x + r * 0.1)} ${y} L${n(x + Math.cos(a) * r * 0.9)} ${n(y + Math.sin(a) * r * 0.33)}`, PAD[2], 0.5); }
    p.line(`M${n(x - r * 0.9)} ${n(y - r * 0.04)} C${n(x - r * 0.7)} ${n(y - r * 0.35)} ${n(x + r * 0.3)} ${n(y - r * 0.38)} ${n(x + r * 0.7)} ${n(y - r * 0.24)}`, PAD[4], 0.7);
    if (seed % 3 === 0) p.fill(dot(x - r * 0.4, y + r * 0.1, r * 0.09, r * 0.05), PAD[1]); // a snail was hungry
    if (seed % 2) { p.fill(dot(x + r * 0.35, y - r * 0.12, 1.300, 0.9), '#c6e2dc'); p.fill(dot(x + r * 0.3, y - r * 0.15, 0.5, 0.35), '#ffffff'); }
  } });
  if (flower) p.at(x - 2, y - 1.500, 0, () => {
    for (const [a, s] of [[-1.35, 0.8], [1.35, 0.8], [-0.95, 0.95], [0.95, 0.95], [-0.5, 1.05], [0.5, 1.05], [0, 1.08], [-0.75, 0.68], [0.75, 0.68], [-0.28, 0.72], [0.28, 0.72]]) p.at(0, 0, a, () => p.cel('M0 0 C-3 -3 -2.700 -8 0 -11 C2.700 -8 3 -3 0 0 Z', PETAL, { w: 0.5, sh: 'M.3 0 V-12 H5 V0 Z M-3 0 V-3 H3 V0 Z', inside: () => p.line('M0 -2 V-8.500', PETAL[2], 0.4) }), s);
    p.fill(dot(0, -1.500, 1.800, 1.200), '#e2ae5c'); p.fill(dot(-0.4, -1.900, 0.8, 0.5), '#f8dc98');
  });
}

const STONES = ['M-8 4 L-8.500 -1 L-5 -6 L1 -7 L7 -4 L9 1 L7 5 Z', 'M-9 4 L-7 -3 L-2 -5.500 L5 -5 L9 0 L8.500 4 Z', 'M-6 4 L-7 -3 L-3 -8 L3 -7 L6.500 -1 L7 4 Z'];
export function wetStone(p, x, y, s, kind, mossy = true) {
  p.at(x, y, 0, () => {
    p.cel(STONES[kind % 3], ROCK, { w: 0.7, sh: 'M2 -9 L10 -7 V8 H-5 L1 1 Z M-9 2 H10 V8 H-9 Z', hi: 'M-6.500 -1.500 L-3.500 -5.200 L1 -5.800 L-1 -3.800 Z', inside() {
      groove(p, kind % 2 ? [3, -6, 2, -2, 5, 1, 0.7] : [-2, 4, 0, 1, -1, -3, 0.7], ROCK[1], ROCK[4]);
      pits(p, [[-4, 0.5, 0.7], [4, -2, 0.6]], ROCK[1], ROCK[4]);
      p.line('M-9 2 Q0 3.200 9 1.800', ROCK[1], 0.9); p.line('M-6 1.200 Q-2 2 1 1.800', '#d8e6e2', 0.5); // as high as the water comes
    } });
    if (mossy) tufts(p, [[-3, -5, 0.55, -0.4], [0, -5.500, 0.6, 0.1], [3, -4.600, 0.5, 0.4]], PAD);
  }, s);
}

// The path: planks of different width, worn by many feet, with mud and moss that water left on them.
export function planks(p, seed) {
  const q = random(seed);
  const wide = Array.from({ length: 42 }, () => 17 + q() * 12);
  const all = wide.reduce((a, b) => a + b);
  let at = 0;
  for (const part of wide) {
    const w = part * LOOP / all;
    const [x, y, cols, h] = [at, G + q() * 1.600 - 0.4, PLANKS[Math.floor(q() * 4)], 12.600 + q()];
    const chip = q();
    const [a, b] = [x + 0.5, x + w - 0.5];
    // the worn top, seen a little from above
    p.cel(`M${n(a + 0.6)} ${n(y)} L${n(a + w * 0.4)} ${n(y - 0.4 + q() * 0.8)} L${n(b - 0.6)} ${n(y)} L${n(b)} ${n(y + h)} H${n(a)} Z`, cols, { w: 0.6, sh: `M${n(b - 2)} ${n(y - 1)} H${n(b + 1)} V${n(y + h + 1)} H${n(b - 2.6)} Z`, inside() {
      for (let i = 0; i < 5; i++) { // the grain runs towards us
        const f = a + w * (0.12 + i * 0.19) + q() * 1.5;
        groove(p, [f, y + q() * 4, f + q() * 1.4 - 0.7, y + h * 0.5, f + q() - 0.5, y + h * (0.6 + q() * 0.5), 0.35 + q() * 0.45].map(n), cols[i % 2 ? 1 : 2], i % 2 ? cols[4] : null);
      }
      if (chip < 0.4) { const [kx, ky] = [n(a + w * (0.3 + q() * 0.4)), n(y + 4 + q() * 4)]; p.fill(dot(kx, ky, 1.900, 1.400), cols[2]); p.line(dot(kx, ky, 2.600, 2), cols[2], 0.4); p.fill(dot(kx, ky, 0.9, 0.7), cols[1]); } // a knot
      p.line(`M${n(a + 1)} ${n(y + 0.7)} H${n(b - 3)}`, cols[4], 0.7);
    } });
    for (const nx of [a + 3, b - 3.600]) { p.fill(dot(n(nx), n(y + 2.600), 0.75, 0.6), cols[0]); p.fill(dot(n(nx - 0.2), n(y + 2.400), 0.3, 0.25), cols[4]); }
    // the sawn end, darker and wet
    const low = chip > 0.86 ? 2.6 : 4.4 + q() * 1.2;
    p.cel(`M${n(a)} ${n(y + h)} H${n(b)} V${n(y + h + low)} L${n(a + w * 0.6)} ${n(y + h + low + q() * 0.8 - 0.4)} L${n(a)} ${n(y + h + low)} Z`, [cols[0], cols[0], cols[1], cols[1], cols[2]], { w: 0.6, inside() {
      p.line(`M${n(a + 1)} ${n(y + h + 0.7)} H${n(b - 1)}`, cols[2], 0.7);
      p.line(`M${n(a + w * 0.3)} ${n(y + h + 4)} q${n(w * 0.2)} -4 ${n(w * 0.4)} 0 M${n(a + w * 0.4)} ${n(y + h + 4)} q${n(w * 0.1)} -2 ${n(w * 0.2)} 0`, cols[0], 0.45);
    } });
    at += w;
  }
}

// Mud that the water left on the planks: thin at the ends, with drops that run over the edge, and wet in the middle.
export function mud(p, mid, w, seed) {
  const q = random(seed);
  const row = (from, y, wild) => Array.from({ length: 9 }, (_, i) => { const f = -1 + i / 4; return [f * w * from, y + (q() - 0.5) * wild]; });
  const back = row(0.82, G + 4.200, 2.400);
  const near = row(1, G + 11.500, 1.500).reverse();
  const drips = [-0.55 + q() * 0.3, 0.2 + q() * 0.4].map((f) => [f * w, 1 + q() * 3.4, 1.6 + q() * 1.6]);
  const specks = Array.from({ length: 12 }, () => [(q() * 2.8 - 1.4) * w, G + 2 + q() * 10, 0.5 + q() * 1.200]);
  around(mid, w * 1.5 + 10, (x) => {
    for (const [a, long, r] of drips) p.fill(`M${n(x + a - r * 2.6)} ${G + 11} Q${n(x + a - r * 0.7)} ${G + 12.5} ${n(x + a - r * 0.35)} ${n(G + 13 + long)} Q${n(x + a)} ${n(G + 14.4 + long)} ${n(x + a + r * 0.35)} ${n(G + 13 + long)} Q${n(x + a + r * 0.9)} ${G + 12.5} ${n(x + a + r * 3)} ${G + 11} Z`, MUD[1]);
    p.fill(round([...back, ...near].map(([a, b]) => [x + a, b])), MUD[1]);
    p.fill(round([...back, ...near].map(([a, b]) => [x + a * 0.93 - 0.6, G + 7.300 + (b - G - 7.300) * 0.8])), MUD[2]);
    for (const [a, b, r] of specks) p.fill(dot(n(x + a), n(b), n(r * 1.500), n(r * 0.7)), MUD[r > 1 ? 1 : 2]);
    for (let i = 0; i < 6; i++) p.line(`M${n(x - w * 0.7 + i * w * 0.24)} ${n(G + 5.500 + (i % 3) * 1.700)} q${n(w * 0.08)} -.9 ${n(w * 0.17)} 0`, i % 2 ? MUD[3] : MUD[1], 0.7); // smeared by feet
    p.fill(`M${n(x - w * 0.34)} ${G + 8} q${n(w * 0.12)} -2 ${n(w * 0.3)} -1.300 t${n(w * 0.32)} .8 q${n(-w * 0.1)} 1.900 ${n(-w * 0.34)} 1.300 t${n(-w * 0.28)} -.8 Z`, '#71828a');
    p.fill(`M${n(x - w * 0.24)} ${G + 7.500} q${n(w * 0.16)} -1.100 ${n(w * 0.36)} -.3 q${n(-w * 0.14)} .7 ${n(-w * 0.36)} .3 Z`, '#9fb0b4');
  });
}
