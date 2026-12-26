// The brushes for the Ember Wood, from the ground down: the road of baked earth, and the charcoal that still glows under it.
import { around, G, HEIGHT, LOOP, n, over, random } from './scenery.js';
import { dot, groove, pits, shine } from './fine.js';
import { CHAR, coal, crack, GLOW } from './fine-ember-land.js';

const EARTH = ['#33222e', '#66464a', '#8a6563', '#a67f76', '#c9a28d'];
const TINTS = [EARTH, ['#33222e', '#66464a', '#835f60', '#9e7871', '#c09a88'], ['#33222e', '#66464a', '#916a66', '#ad867a', '#d2ab94']];
const ROCK = [['#1d152a', '#31263f', '#493b53', '#61516a', '#907c88'], ['#1d152a', '#2c2239', '#403349', '#554660', '#80707e'], ['#1d152a', '#382a42', '#534257', '#6e5b6e', '#a08a90']];

// Places along the strip that fit onto its own beginning
function cuts(q, least, more) {
  const wide = [];
  let all = 0;
  while (all < LOOP) { wide.push(least + q() * more); all += wide[wide.length - 1]; }
  let at = 0;
  return wide.map((w) => { const from = at; at += w * LOOP / all; return [from, at]; });
}

// Earth that the heat has baked and broken into plates.
export function crust(p) {
  const q = random(64);
  p.fill(`M0 ${G - 0.5} H${LOOP} V${G + 19} H0 Z`, EARTH[1]);
  for (let i = 0; i < 60; i++) { const [mid, y, w] = [q() * LOOP, G + 1 + q() * 13, 6 + q() * 14]; around(mid, 24, (x) => p.fill(dot(n(x), n(y), n(w), 1.2), i % 3 ? '#4f353f' : '#7b5655')); }
  const waves = [0, 1, 2, 3].map(() => [q() * 6, q() * 6]);
  const edge = (row, x) => [G + 0.2, G + 3.7, G + 8.2, G + 14][row] + (row ? Math.sin(x * 0.0720 + waves[row][0]) * 0.6 + Math.sin(x * 0.1964 + waves[row][1]) * 0.5 + Math.sin(x * 0.4189 + row) * (0.35 + row * 0.25) : Math.sin(x * 0.1309) * 0.4); // whole waves in a strip, so the ends meet
  for (let row = 0; row < 3; row++) for (const [a, b] of cuts(q, 11 + row * 3, 17 + row * 5)) {
    const [w, h, gap] = [b - a, edge(row + 1, a) - edge(row, a), 0.28 + row * 0.14];
    const [s1, s2] = [Math.sin(a * 5.7 + row) * (2 + row * 1.3), Math.sin((b > LOOP - 0.01 ? 0 : b) * 5.7 + row) * (2 + row * 1.3)]; // neighbours share their edge
    const [cols, mark] = [TINTS[Math.floor(q() * 3)], q()];
    around(a, 40, (x) => {
      const top = (f) => n(edge(row, a + w * f) + gap);
      const low = (f) => n(edge(row + 1, a + w * f) - gap);
      const d = `M${n(x + s1 + gap)} ${top(0)} L${n(x + w * 0.35)} ${top(0.35)} L${n(x + w * 0.7)} ${top(0.7)} L${n(x + w + s2 - gap)} ${top(1)} L${n(x + w - s2 - gap)} ${low(1)} L${n(x + w * 0.55)} ${low(0.55)} L${n(x - s1 + gap)} ${low(0)} Z`;
      p.cel(d, ['#4d333d', ...cols.slice(1)], { w: 0.35, sh: `M${n(x - 3)} ${n(low(0) - h * 0.22)} L${n(x + w + 3)} ${n(low(1) - h * 0.3)} V${G + 20} H${n(x - 3)} Z`, inside() {
        p.line(`M${n(x + s1 + gap + 0.7)} ${n(top(0) + 0.7)} L${n(x + w * 0.35)} ${n(top(0.35) + 0.6)} L${n(x + w * 0.62)} ${n(top(0.62) + 0.6)}`, cols[4], 0.45);
        if (mark < 0.7) { groove(p, [x + w * 0.4, top(0.4), x + w * 0.45, top(0.4) + h * 0.4, x + w * 0.34, low(0.4), 0.6].map(n), cols[1], cols[4]); groove(p, [x + w * 0.43, top(0.4) + h * 0.45, x + w * 0.6, top(0.5) + h * 0.4, x + w * 0.78, top(0.7) + h * 0.7, 0.5].map(n), cols[1]); } // it breaks on and on
        pits(p, [[n(x + w * 0.22), n(top(0.2) + h * 0.5), 0.5], [n(x + w * 0.74), n(top(0.7) + h * 0.55), 0.6]], cols[1]);
        if (mark > 0.7) p.fill(dot(n(x + w * 0.6), n(top(0.6) + h * 0.35), n(w * 0.16), 0.7), 'rgba(222,205,205,.45)'); // ash
      } });
    });
  }
  for (const [mid, long, seed] of [[96, 20, 2], [262, 14, 3], [398, 22, 4], [575, 16, 5], [716, 24, 6], [878, 15, 7]]) around(mid, 40, (x) => crack(p, [[x - long, G + 11.500], [x - long * 0.4, G + 8.200], [x + long * 0.1, G + 8.800], [x + long * 0.5, G + 4.200], [x + long, G + 4]], 0.7, { soft: 0.7, fork: false, seed }));
  // the broken edge of the road, seen from the front: earth that crumbles
  const lumps = [];
  for (const [a, b] of cuts(q, 3, 8)) lumps.push([a, 3.4 + Math.sin(a * 0.0785) * 1.3 + q() * 2.2], [(a + b) / 2, 3 + Math.sin(a * 0.0785) * 1.3 + q() * 1.6]);
  const low = (by, more) => `M0 ${G + 13.8} H${LOOP} V${n(G + 14 + (lumps[0][1] + more) * by)} ${lumps.slice().reverse().map(([x, y]) => `L${n(x)} ${n(G + 14 + (y + more) * by)}`).join(' ')} Z`;
  p.fill(low(1, 1.2), EARTH[0]); p.fill(low(1, 0), EARTH[1]); p.fill(low(0.55, 0), '#7a5656');
  p.line(`M0 ${G + 14} H${LOOP}`, EARTH[3], 0.6);
  for (let i = 0; i < 90; i++) { const [mid, y, t] = [q() * LOOP, G + 14.6 + q() * 2.6, q() * 2 - 1]; around(mid, 8, (x) => (i % 2 ? groove(p, [x, y - 0.6, x + t, y + 1.5, x + t * 0.4, y + 3.4, 0.5].map(n), EARTH[0], EARTH[2]) : pits(p, [[n(x), n(y), 0.7]], EARTH[0], EARTH[3]))); }
}

// Under the road: old charcoal, and here and there fire that never went out.
export function under(p) {
  const q = random(29);
  p.fill(`M0 ${G + 12} H${LOOP} V${HEIGHT} H0 Z`, '#43202e');
  for (let i = 0; i < 11; i++) around(i * (LOOP / 11) + q() * 50, 70, (x) => p.at(x, G + 36, 0, () => shine(p, 0, 0, 1, '214,88,46', 0.95), 60, 26));
  for (const [mid, y, r, k] of Array.from({ length: 110 }, () => [q() * LOOP, G + 20 + q() * 34, 0.25 + q() * 0.3, Math.floor(q() * 3)])) around(mid, 10, (x) => coal(p, x, y, r, k, q() - 0.5)); // crumbs between the big pieces
  [[G + 21.5, 10, 13, 15], [G + 33, 13, 15, 22], [G + 47, 15, 17, 26]].forEach(([y, h, least, more], row) => {
    for (const [a, b] of cuts(q, least, more)) {
      const w = b - a - 0.6;
      const tall = h * (0.8 + q() * 0.42);
      const points = Array.from({ length: 9 }, (_, i) => { const t = i * 0.698 + (q() - 0.5) * 0.4; const [c, s] = [Math.cos(t), Math.sin(t)]; return [Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w * (0.47 + q() * 0.09), Math.sign(s) * Math.pow(Math.abs(s), 0.72) * tall * (0.46 + q() * 0.13)]; });
      const [cols, tilt, mark, dy] = [ROCK[Math.floor(q() * 3)], (q() - 0.5) * 0.3, q(), (q() - 0.5) * 4];
      if (mark < 0.05 && row) continue; // here you look into the fire
      const d = `M${points.map(([x, z]) => `${n(x)} ${n(z)}`).join(' L')} Z`; // charcoal breaks with sharp edges
      around(a + w / 2, 40, (x) => p.at(x, y + dy, tilt, () => p.cel(d, cols, { w: 0.7, sh: `M${n(-w)} ${n(h * 0.16)} L${n(-w * 0.1)} ${n(h * 0.02)} L${n(w * 0.2)} ${n(-h)} H${n(w)} V${n(h)} H${n(-w)} Z`, deep: `M${n(-w)} ${n(h * 0.4)} L${n(w * 0.16)} ${n(h * 0.24)} L${n(w)} ${n(-h * 0.1)} V${n(h)} H${n(-w)} Z`, hi: `M${n(-w * 0.4)} ${n(-h * 0.1)} L${n(-w * 0.24)} ${n(-h * 0.42)} L${n(w * 0.02)} ${n(-h * 0.44)} L${n(-w * 0.18)} ${n(-h * 0.24)} Z`, inside() {
        groove(p, [-w * 0.1, h * 0.5, -w * 0.02, h * 0.1, -w * 0.14, -h * 0.2, 0.7].map(n), cols[1], cols[4]);
        if (mark < 0.55) groove(p, [w * 0.2, -h * 0.5, w * 0.16, 0, w * 0.34, h * 0.2, 0.6].map(n), cols[1]);
        pits(p, [[n(-w * 0.26), n(h * 0.1), 0.8], [n(w * 0.06), n(-h * 0.12), 0.6], [n(w * 0.32), n(-h * 0.1), 0.6]], cols[1], cols[3]);
        p.line(`M${n(-w * 0.4)} ${n(h * 0.42)} Q0 ${n(h * 0.54)} ${n(w * 0.4)} ${n(h * 0.36)}`, 'rgba(206,88,52,.55)', 1); // lit from below
        if (mark > 0.88 && row) crack(p, [[-w * 0.3, h * 0.3], [-w * 0.08, 0], [w * 0.1, h * 0.06], [w * 0.24, -h * 0.4]], 0.6, { fork: false, seed: row + 3 });
      } })));
    }
  });
  over(p, () => p.fill(`M0 ${G + 14} H${LOOP} V${G + 23} H0 Z`, 'rgba(28,16,36,.42)')); // the shadow of the road
}

// Burnt roots that come out of the edge. Some still glow at their end.
export function roots(p) {
  const q = random(12);
  for (let i = 0; i < 12; i++) {
    const [mid, l, t, y] = [i * 80 + q() * 46, 16 + q() * 22, q() < 0.5 ? -1 : 1, G + 14 + q() * 2];
    around(mid, 60, (x) => {
      const root = (x1, y1, x2, y2, x3, y3, w) => {
        p.fill(`M${n(x1 - w)} ${n(y1)} Q${n(x2 - w * 0.6)} ${n(y2 + w)} ${n(x3)} ${n(y3)} Q${n(x2 + w * 0.8)} ${n(y2 - w * 0.7)} ${n(x1 + w)} ${n(y1)} Z`, CHAR[0]);
        p.fill(`M${n(x1 - w * 0.5)} ${n(y1)} Q${n(x2 - w * 0.2)} ${n(y2 + w * 0.4)} ${n(x3)} ${n(y3)} Q${n(x2 + w * 0.5)} ${n(y2 - w * 0.4)} ${n(x1 + w * 0.6)} ${n(y1)} Z`, CHAR[3]);
        p.line(`M${n(x1 - w * 0.2)} ${n(y1 + 1)} Q${n(x2)} ${n(y2)} ${n((x2 + x3) / 2)} ${n((y2 + y3) / 2)}`, CHAR[4], 0.4);
      };
      root(x + t * l * 0.3, y + 9, x + t * l * 0.35, y + 18, x + t * l * 0.1, y + 24, 1.200);
      root(x, y, x + t * l * 0.25, y + 13, x + t * l, y + 11 + l * 0.35, 2.400);
      if (i % 3 === 0) p.fill(dot(n(x + t * l), n(y + 11 + l * 0.35), 1), GLOW[2]);
    });
  }
}
