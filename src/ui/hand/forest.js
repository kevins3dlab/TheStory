// The Lantern Road by day, painted by hand: a forest in layers. Far layers move slower than near ones.
// The further away, the paler and the simpler. What is behind the fighters stays calm, so the fight is what you look at.
// How a tree or a lantern is painted: fine-forest.js.
import { around, G, HEIGHT, LOOP, random, scenery } from './scenery.js';
import { dot, groove, pits, tufts } from './fine.js';
import { BARK, bunch, fern, FLAME, hut, lantern, LEAVES, MOSS, mushroom, stone, trunk } from './fine-forest.js';

const LAMPS = [150, 470, 790];
const LIT = ['#2f7a50', '#3f8f50', '#68ad50', '#9acb5e', '#d9ec92']; // leaves in the sun
const FAR = ['#74b9ae', '#7dc0b0', '#8ac9b4', '#9bd3ba', '#b0dcc2'];
const WOODS = ['#559f89', '#5da78a', '#71b48c', '#8cc593', '#aed69c'];
const BUSH = ['#4b957f', '#549e80', '#66ab83', '#80bc88', '#a3cf94'];
const EARTH = ['#5e4038', '#734f41', '#87604b', '#9a7156', '#b48b69'];
const SLAB = ['#6d5548', '#8c7460', '#a58c73', '#bda68a', '#d8c6a6'];
const TINTS = [SLAB, ['#6d5548', '#8a7160', '#9f8872', '#b5a089', '#cfbf9f'], ['#6d5548', '#907560', '#ab8f72', '#c2a888', '#dac6a2']];
const RED = ['#5a2a30', '#8c3e3a', '#b25a48', '#cf7a5c', '#eda983'];
const TAN = ['#5a4030', '#8f6a48', '#b38a5c', '#d0ab78', '#ecd3a2'];

function across(p, colors, from, to) { // a soft change from top to bottom
  const g = p.ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, g);
}
const over = (p, paint) => { p.ctx.globalCompositeOperation = 'source-atop'; paint(); p.ctx.globalCompositeOperation = 'source-over'; }; // only where something is painted already

// a closed shape through points, with soft corners
function round(points) {
  const mid = (i) => { const [a, b] = [points[i % points.length], points[(i + 1) % points.length]]; return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; };
  return `M${mid(0)} ${points.map((_, i) => { const c = points[(i + 1) % points.length]; return `Q${n(c[0])} ${n(c[1])} ${mid(i + 1)}`; }).join(' ')} Z`;
}

function cloud(p, x, y, s, seed) {
  const q = random(seed);
  const puffs = Array.from({ length: 7 }, (_, i) => [(i - 3) * 11 + q() * 5, -4 - (3 - Math.abs(i - 3)) * 3.4 - q() * 4, 9 + (3 - Math.abs(i - 3)) * 2 + q() * 3]);
  p.at(x, y, 0, () => {
    for (const [a, b, r] of puffs) p.fill(dot(a, b + 2, r, r * 0.8), '#cfe9e2');
    p.fill('M-44 2 C-20 9 24 9 46 1 C30 -6 -30 -6 -44 2 Z', '#cfe9e2');
    for (const [a, b, r] of puffs) p.fill(dot(a - 1, b, r * 0.88, r * 0.68), '#e8f6ea');
    for (const [a, b, r] of puffs) p.fill(dot(a - 2.5, b - r * 0.2, r * 0.6, r * 0.42), '#fbfdf0');
  }, s);
}

const LAYERS = {
  sky(p) {
    across(p, ['#72c0d0', '#97d3d3', '#bfe5d2', '#e6f1cd', '#eef3cf'], 0, 215);
    const q = random(9);
    for (let i = 0; i < 16; i++) { // long soft strokes of the brush
      const y = 6 + q() * 150;
      const wide = 60 + q() * 110;
      around(q() * LOOP, wide, (x) => p.fill(`M${x - wide} ${y} Q${x - wide * 0.3} ${y - 9} ${x + wide} ${y - 1} Q${x + wide * 0.2} ${y + 7} ${x - wide} ${y} Z`, i % 2 ? 'rgba(255,255,240,.1)' : 'rgba(96,184,200,.07)'));
    }
    for (const [mid, y, s, seed] of [[90, 44, 0.7, 2], [310, 66, 1.05, 5], [470, 100, 0.5, 8], [650, 40, 0.85, 11], [860, 82, 0.72, 17]]) around(mid, 70, (x) => cloud(p, x, y, s, seed));
  },
  far(p) { // woods that are blue with distance: only shapes
    p.fill(`M0 178 H${LOOP} V${HEIGHT} H0 Z`, FAR[0]);
    const q = random(21);
    for (let i = 0; i < 26; i++) { // pointed firs between round trees
      const [y, tall, w] = [182 + q() * 6, 42 + q() * 30, 11 + q() * 5];
      around(i * (LOOP / 26) + q() * 18, 24, (x) => {
        let d = `M${x} ${y - tall}`;
        for (let k = 1; k <= 5; k++) d += ` L${x + w * k / 5} ${y - tall + tall * k / 5} L${x + w * k / 5 * 0.62} ${y - tall + tall * k / 5 - 1}`;
        for (let k = 5; k >= 1; k--) d += ` L${x - w * k / 5 * 0.62} ${y - tall + tall * k / 5 - 1} L${x - w * k / 5} ${y - tall + tall * k / 5}`;
        p.fill(`${d} Z`, FAR[i % 2]);
        p.line(`M${x - 1} ${y - tall + 5} L${x - w * 0.5} ${y - tall * 0.42}`, FAR[3], 1.2);
      });
    }
    for (let i = 0; i < 19; i++) bunch(p, i * (LOOP / 19) + q() * 16, 176 - q() * 20, 27 + q() * 11, 20 + q() * 8, FAR, i + 3, { leaf: 6, many: 0.8, bright: -0.05 });
  },
  woods(p) {
    const floor = p.ctx.createLinearGradient(0, 190, 0, 236);
    floor.addColorStop(0, 'rgba(98,172,152,0)'); floor.addColorStop(1, WOODS[0]);
    p.fill(`M0 190 H${LOOP} V${HEIGHT} H0 Z`, floor);
    const q = random(33);
    for (let i = 0; i < 17; i++) { // slim trunks in the half dark
      const at = i * (LOOP / 17) + q() * 26;
      const w = 2.4 + q() * 2.6;
      around(at, 12, (x) => { p.fill(`M${x - w * 0.8} 170 L${x - w * 1.3} 246 H${x + w * 1.4} L${x + w * 0.7} 170 Z`, '#6f9a88'); p.line(`M${x - w * 0.6} 172 L${x - w} 244`, '#93b79a', 0.9); });
    }
    for (let i = 0; i < 15; i++) {
      const [x, y, r] = [i * (LOOP / 15) + q() * 20, 188 - q() * 20, 24 + q() * 11];
      bunch(p, x + r * 0.55, y + 8, r * 0.8, r * 0.58, WOODS, i + 60, { leaf: 4.3, bright: -0.2 });
      bunch(p, x - r * 0.3, y - 2, r, r * 0.72, WOODS, i + 40, { leaf: 4.3 });
    }
    hut(p, 212, 222, 0.95, false); hut(p, 690, 223, 1.05, true);
    for (let i = 0; i < 18; i++) bunch(p, i * (LOOP / 18) + q() * 24, 233 - q() * 7, 17 + q() * 9, 11 + q() * 5, BUSH, i + 80, { leaf: 3.6, bright: -0.08 });
    over(p, () => across(p, ['rgba(214,238,214,0)', 'rgba(214,238,214,0)', 'rgba(210,236,212,.34)'], 0, 246)); // mist near the ground
  },
  trees(p) { // the near trees, whose tops are above the picture
    for (const [mid, y, reach, up] of [[76, 74, -34, 40], [66, 62, 36, 44], [262, 66, 27, 40], [455, 72, 38, 46], [446, 60, -32, 40], [672, 82, 44, 50], [664, 70, -38, 46], [861, 68, -26, 38]]) around(mid, 60, (x) => p.cel(`M${x} ${y + 9} C${x + reach * 0.3} ${y} ${x + reach * 0.7} ${y - up * 0.5} ${x + reach} ${y - up} L${x + reach * 0.8} ${y - up} C${x + reach * 0.5} ${y - up * 0.5} ${x + reach * 0.2} ${y - 8} ${x} ${y - 7} Z`, BARK, { w: 0.7, sh: `M${x} ${y + 12} C${x + reach * 0.3} ${y + 2} ${x + reach * 0.7} ${y - up * 0.4} ${x + reach} ${y - up} L${x + reach * 0.8} ${y - up} C${x + reach * 0.5} ${y - up * 0.4} ${x + reach * 0.2} ${y - 1} ${x} ${y + 1} Z` }));
    trunk(p, 70, 38, { lean: -8, seed: 5, knots: [[-0.2, 118, 1.1]], ivy: true });
    trunk(p, 262, 26, { lean: 9, seed: 6, knots: [[0.1, 92, 0.75]], moss: 0.8, shelf: true });
    trunk(p, 452, 34, { lean: 6, seed: 7, hollow: [-0.1, 128], moss: 1.2 });
    trunk(p, 668, 42, { lean: -10, seed: 8, knots: [[0.25, 98, 1.2], [-0.4, 172, 0.8]], moss: 1.3 });
    trunk(p, 858, 28, { lean: 7, seed: 9, knots: [[-0.1, 140, 0.8]], moss: 0.7 });
    const crowns = [ // bunches of leaves, the ones behind first: [x, y, rx, ry]
      [[112, 10, 40, 24], [18, 16, 40, 24], [88, 34, 24, 15], [62, 8, 46, 30]],
      [[238, 6, 30, 20], [306, 14, 30, 19], [270, 10, 34, 25]],
      [[410, 14, 36, 22], [500, 8, 40, 25], [440, 32, 22, 13], [462, 8, 38, 28]],
      [[606, 10, 38, 26], [722, 14, 44, 26], [690, 38, 26, 16], [652, 12, 50, 34]],
      [[828, 6, 30, 22], [898, 16, 30, 18], [862, 14, 36, 25]],
    ];
    crowns.flat().forEach(([x, y, rx, ry], i) => bunch(p, x, y, rx, ry, LEAVES, i * 7 + 90, { leaf: 5, veins: true, bright: i % 4 === 3 || rx > 45 ? 0 : -0.22 }));
    for (const [x, y, r] of [[40, 8, 17], [78, 20, 13], [252, 10, 14], [292, 6, 11], [446, 10, 16], [488, 14, 14], [636, 14, 20], [676, 26, 14], [712, 6, 15], [852, 10, 15], [884, 16, 11]]) bunch(p, x, y, r * 1.2, r * 0.72, LIT, x, { leaf: 4.4, veins: true, bright: 0.12 }); // where the sun gets in
    const q = random(15);
    for (const [mid, y, long] of [[22, 34, 20], [100, 44, 15], [238, 20, 17], [312, 28, 14], [418, 32, 18], [512, 28, 22], [600, 32, 16], [728, 34, 24], [697, 50, 15], [836, 24, 14], [900, 28, 18]]) around(mid, 20, (x) => { // sprigs that hang down
      p.line(`M${x} ${y} q${long * 0.1} ${long * 0.6} 0 ${long}`, LEAVES[0], 0.8);
      for (let k = 0; k < 7; k++) { const s = k % 2 ? 1 : -1; p.at(x + s * 1.6, y + long * (0.25 + k * 0.125), s > 0 ? 0.9 : 2.2, () => p.fill('M-1 0 C-.5 -.62 .35 -.6 1 0 C.35 .5 -.5 .52 -1 0 Z', LEAVES[k % 3 ? 2 : 3]), 3.7 - k * 0.22); }
    });
    [[128, 18], [212, 14], [330, 19], [512, 20], [596, 14], [748, 21], [914, 17]].forEach(([x, r], i) => bunch(p, x, G + 2 - r * 0.4, r, r * 0.66, LEAVES, x, { leaf: 3.4, bright: -0.12 }));
    [[24, 24], [172, 17], [300, 20], [398, 24], [556, 18], [622, 22], [802, 21], [890, 16]].forEach(([mid, r], i) => around(mid, 30, (x) => fern(p, x, G + 3, r, LEAVES.slice(1, 4), i + 3)));
    for (const [mid, s, c, t] of [[104, 0.9, RED, 0.1], [112, 0.6, RED, -0.1], [286, 0.7, TAN, 0], [424, 0.8, TAN, -0.1], [432, 0.55, TAN, 0.15], [712, 1, RED, 0.05], [723, 0.65, RED, 0.2]]) around(mid, 12, (x) => mushroom(p, x, G + 1, s, c, t));
    over(p, () => across(p, ['rgba(160,212,200,.12)', 'rgba(168,214,202,.26)', 'rgba(176,216,206,.42)'], 0, G)); // haze, so the fight in front stands out
    for (const [mid, w, long, a] of [[178, 26, 250, 0.2], [350, 14, 215, 0.13], [560, 34, 255, 0.2], [610, 12, 220, 0.13], [800, 22, 240, 0.17]]) around(mid, 160, (x) => { // light that falls between the trees
      const g = p.ctx.createLinearGradient(0, 0, 0, long);
      g.addColorStop(0, `rgba(255,250,205,${a})`); g.addColorStop(1, 'rgba(255,250,205,0)');
      p.fill(`M${x} 0 H${x + w} L${x + w * 1.9 - long * 0.42} ${long} H${x - long * 0.42} Z`, g);
    });
  },
  road(p) { // what the squad walks on, with the lanterns of the keepers
    LAMPS.forEach((mid, i) => around(mid, 40, (x) => lantern(p, x, i + 3, i === 1)));
    const q = random(77);
    const grass = (y, many, tall, colors) => { for (let i = 0; i < many; i++) {
      const [at, h, t, c, dy] = [q() * LOOP, tall * (0.5 + q() * 0.7), q() * 5 - 2.5, colors[Math.floor(q() * colors.length)], q() * 1.5];
      around(at, 8, (x) => p.fill(`M${n(x - 1.1)} ${n(y + dy)} Q${n(x + t * 0.2 - 0.4)} ${n(y - h * 0.6)} ${n(x + t)} ${n(y - h)} Q${n(x + t * 0.3 + 1)} ${n(y - h * 0.45)} ${n(x + 1.1)} ${n(y + dy)} Z`, c));
    } };
    grass(G + 1, 330, 8, MOSS.slice(1, 4)); // behind the road
    [40, 104, 226, 258, 334, 409, 560, 616, 702, 742, 884, 921].forEach((x, i) => { // small flowers
      p.line(`M${x} ${G + 1} q${i % 3 - 1} -5 0 -8`, MOSS[1], 0.8);
      for (let k = 0; k < 5; k++) p.at(x, G - 8, k * 1.257 + i, () => p.fill('M0 -.4 C-1.900 -1.600 -1.300 -3.500 0 -3.300 C1.300 -3.500 1.900 -1.600 0 -.4', ['#e9b3a4', '#f1ead2', '#c9b8dc'][i % 3]));
      p.fill(dot(x, G - 8, 0.9), '#dca24a');
    });
    p.fill(`M0 ${G} H${LOOP} V${HEIGHT} H0 Z`, EARTH[3]); // the trodden way
    for (let i = 0; i < 90; i++) { const [at, y, w] = [q() * LOOP, G + 2 + q() * 11, 5 + q() * 9]; around(at, 20, (x) => p.fill(`M${n(x - w)} ${n(y)} q${n(w)} -1.600 ${n(w * 2)} 0 q${n(-w)} 1.400 ${n(-w * 2)} 0 Z`, i % 2 ? EARTH[2] : EARTH[4])); }
    for (const [y, h, gap] of [[G + 2.6, 3, 4], [G + 6.6, 4.4, 3], [G + 11.6, 5.4, 3]]) for (let at = q() * 14; at < LOOP - 8;) { // old flat stones, worn round by many feet
      const wide = 11 + q() * q() * 24 + h;
      const mid = at + wide / 2;
      at += wide + gap * (0.4 + q() * 1.2);
      if (q() < 0.24) continue; // some are gone, and grass or earth is there
      const corners = Array.from({ length: 9 }, (_, i) => { const a = (i + (q() - 0.5) * 0.55) * 0.698; const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.7) * wide * (0.46 + q() * 0.06), Math.sign(s) * Math.pow(Math.abs(s), 0.75) * h * (0.5 + q() * 0.12) + (q() - 0.5) * 0.5]; });
      const [crack, mossy, lean, tint] = [q(), q(), (q() - 0.5) * 0.04, Math.floor(q() * 3)];
      around(mid, 26, (x) => p.at(x, y, lean, () => p.cel(round(corners), TINTS[tint], { w: 0.5, sh: `M${n(-wide)} ${n(h * 0.2)} Q0 ${n(h * 0.42)} ${n(wide)} ${n(-h * 0.15)} V${h} H${n(-wide)} Z`, inside() {
        p.line(`M${n(-wide * 0.34)} ${n(-h * 0.28)} Q${n(-wide * 0.1)} ${n(-h * 0.46)} ${n(wide * 0.2)} ${n(-h * 0.34)}`, SLAB[4], 0.6);
        if (crack < 0.4) { groove(p, [wide * 0.1, -h * 0.6, wide * 0.02, 0, wide * 0.14, h * 0.6, 0.7], SLAB[1], SLAB[4]); groove(p, [wide * 0.05, 0, wide * 0.2, h * 0.1, wide * 0.3, -h * 0.1, 0.5], SLAB[1]); }
        pits(p, [[-wide * 0.2, h * 0.1, 0.55], [wide * 0.32, h * 0.15, 0.5]], SLAB[1]);
        if (mossy < 0.3) for (const [a, r] of [[-0.42, 1.6], [-0.34, 1.1], [-0.27, 0.7]]) p.fill(dot(a * wide, h * 0.22, r * 1.5, r * 0.6), mossy < 0.15 ? '#7f9a5c' : '#6c8a58');
      } })));
      if (mossy > 0.72) around(at, 8, (x) => { for (const t of [-2.2, -0.6, 1, 2.6]) p.fill(`M${n(x + t * 0.4 - 0.7)} ${n(y + 1.5)} Q${n(x + t * 0.5)} ${n(y - 1.5)} ${n(x + t)} ${n(y - 3 + Math.abs(t) * 0.5)} Q${n(x + t * 0.8)} ${n(y - 0.5)} ${n(x + t * 0.4 + 0.7)} ${n(y + 1.5)} Z`, t > 0 ? '#5c9250' : '#76a856'); }); // a tuft between two stones
    }
    grass(G + 1.2, 210, 4, MOSS.slice(1, 4)); // so the far edge of the road is not a straight line
    // The earth below, cut open: darker further down, with stones and thin roots.
    const wave = (y, high, color, seed) => {
      const r = random(seed);
      const ys = Array.from({ length: 24 }, () => y + (r() - 0.5) * high);
      let d = `M0 ${n((ys[23] + ys[0]) / 2)}`;
      ys.forEach((a, i) => { d += ` Q${(i + 0.5) * 40} ${n(a)} ${(i + 1) * 40} ${n((a + ys[(i + 1) % 24]) / 2)}`; });
      p.fill(`${d} V${HEIGHT} H0 Z`, color);
    };
    wave(G + 15, 2, EARTH[0], 3); wave(G + 17, 3, EARTH[2], 5); wave(G + 32, 7, EARTH[1], 6); wave(G + 46, 6, '#674638', 7);
    for (let i = 0; i < 120; i++) { const [at, y, w] = [q() * LOOP, G + 20 + q() * 34, 2 + q() * 5]; around(at, 10, (x) => p.fill(`M${n(x - w)} ${n(y)} q${n(w)} -1.800 ${n(w * 2)} 0 q${n(-w)} 1.500 ${n(-w * 2)} 0 Z`, i % 3 ? EARTH[i % 2 ? 1 : 0] : EARTH[3])); }
    for (let i = 0; i < 11; i++) { // roots of the near trees
      const [at, y, l, t] = [i * 87 + q() * 50, G + 15 + q() * 5, 22 + q() * 26, q() < 0.5 ? -1 : 1];
      const root = (x1, y1, x2, y2, x3, y3, w) => { p.fill(`M${n(x1 - w)} ${n(y1)} Q${n(x2 - w * 0.5)} ${n(y2 + w * 0.8)} ${n(x3)} ${n(y3)} Q${n(x2 + w * 0.7)} ${n(y2 - w * 0.6)} ${n(x1 + w)} ${n(y1)} Z`, BARK[1]); p.fill(`M${n(x1 - w * 0.5)} ${n(y1)} Q${n(x2)} ${n(y2 + w * 0.2)} ${n(x3)} ${n(y3)} Q${n(x2 + w * 0.6)} ${n(y2 - w * 0.5)} ${n(x1 + w * 0.7)} ${n(y1)} Z`, '#8a6650'); };
      around(at, 60, (x) => { root(x + t * l * 0.25, y + 8, x + t * l * 0.3, y + 20, x + t * l * 0.05, y + 27, 1.1); root(x, y, x + t * l * 0.25, y + 15, x + t * l, y + 11 + l * 0.4, 2.2); root(x + t * l * 0.5, y + 12, x + t * l * 0.8, y + 13, x + t * l * 1.05, y + 8, 0.9); });
    }
    for (let i = 0; i < 30; i++) { const [at, y, s, t] = [i * (LOOP / 30) + q() * 18, G + 27 + q() * 21, 0.28 + q() * q() * q() * 1.05, q() - 0.5]; around(at, 14, (x) => stone(p, x, y, s, i, t)); }
    // Grass that hangs over the edge, in tufts of different length
    for (const [y, count, s, cols] of [[G + 18, 130, 1.5, [MOSS[0], MOSS[0], MOSS[0], MOSS[1], MOSS[1]]], [G + 16.5, 150, 1.25, [MOSS[0], MOSS[0], MOSS[1], MOSS[1], MOSS[2]]], [G + 14.5, 150, 1.1, MOSS]]) {
      const r = random(count);
      const all = [];
      for (let i = 0; i < count; i++) { const at = i * LOOP / count + r() * 5; const one = [at, y + (r() - 0.5) * 3 + Math.sin(at * 0.0393) * 0.9, s * (0.75 + r() * 0.6), (r() - 0.5) * 0.5]; if (r() < 0.86) around(at, 8, (x) => all.push([x, ...one.slice(1)])); }
      tufts(p, all, cols);
    }
    grass(G + 13.5, 170, 4, MOSS.slice(2, 4));
    over(p, () => p.fill(`M0 ${G - 104} H${LOOP} V${G} H0 Z`, 'rgba(176,216,206,.2)')); // the lanterns stand a little behind the fighters
  },
  front(p) { // ferns and leaves close to the eye. They end below the feet of everybody
    const DARK = ['#143a34', '#1a4a3c', '#235c45'];
    [[60, 31], [250, 25], [395, 33], [590, 27], [745, 32], [900, 25]].forEach(([mid, r], i) => around(mid, 60, (x) => {
      if (i % 3 !== 1) fern(p, x, HEIGHT + 3, r, DARK, i + 11, '#0f2e2c');
      else for (const [a, long, c] of [[-1.05, 0.95, 0], [1.05, 1, 0], [-0.52, 1.1, 1], [0.6, 1.05, 1], [0.04, 1.12, 2]]) p.at(x, HEIGHT + 5, a, () => { // broad leaves
        const l = r * long;
        p.fill(`M-3 0 C${n(-l * 0.32)} ${n(-l * 0.4)} ${n(-l * 0.18)} ${n(-l * 0.8)} 0 ${n(-l)} C${n(l * 0.18)} ${n(-l * 0.8)} ${n(l * 0.32)} ${n(-l * 0.4)} 3 0 Z`, DARK[c]);
        p.line(`M0 0 V${n(-l * 0.88)} M0 ${n(-l * 0.3)} l${n(-l * 0.15)} ${n(-l * 0.16)} M0 ${n(-l * 0.3)} l${n(l * 0.15)} ${n(-l * 0.16)} M0 ${n(-l * 0.55)} l${n(-l * 0.12)} ${n(-l * 0.13)} M0 ${n(-l * 0.55)} l${n(l * 0.12)} ${n(-l * 0.13)}`, '#0f2e2c', 0.7);
      });
    }));
  },
};
function n(v) { return Math.round(v * 10) / 10; }

const { lay, forget } = scenery({
  sky: [LAYERS.sky, 0, 0.02, 0.6], far: [LAYERS.far, 90, 0.1, 0.6], woods: [LAYERS.woods, 130, 0.25], trees: [LAYERS.trees, 0, 0.6], road: [LAYERS.road, 140, 1], front: [LAYERS.front, 245, 1.3],
});
export const forgetForest = forget;

const wrap = (v, by) => ((v % by) + by) % by;

export function drawForest(ctx, width, height, ground, camera, time = 0, calm = false) {
  for (const name of ['sky', 'far', 'woods', 'trees', 'road']) lay(ctx, name, width, camera);
  life(ctx, width, camera, calm ? 0 : time, calm);
}

// What moves: the flames, dots of light and falling leaves. All behind the fighters, so nothing ever covers a face or a number.
function life(ctx, width, camera, time, calm) {
  const dots = ctx.getTransform().a || 1;
  const by = Math.round(wrap(camera, LOOP) * dots) / dots; // the same whole dots as the road, so the flame stays in its lantern
  LAMPS.forEach((mid, i) => {
    for (let x = mid + FLAME[0] - by; x < width + 8; x += LOOP) if (x > -8) {
      const high = 6.4 + Math.sin(time * 7 + i * 2) * 0.7 + Math.sin(time * 11.3 + i) * 0.5;
      const lean = Math.sin(time * 5 + i * 3) * 0.8;
      const y = G + 2 + FLAME[1] + 4.5;
      for (const [s, color] of [[1, '#fff3b4'], [0.55, '#fffdf0']]) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(x + lean * s, y - high * s); ctx.quadraticCurveTo(x + 3.6 * s, y - 2 * s, x, y); ctx.quadraticCurveTo(x - 3.6 * s, y - 2 * s, x + lean * s, y - high * s); ctx.fill();
      }
    }
  });
  if (calm) return; // for people who asked for less motion
  ctx.save();
  ctx.fillStyle = '#fffbd2';
  for (let i = 0; i < 8; i++) { // dust in the light
    const x = wrap(i * 131 - camera * 0.6 + Math.sin(time * 0.4 + i) * 14, width + 20) - 10;
    const y = 60 + (i * 47) % 130 + Math.sin(time * 0.55 + i * 1.7) * 12;
    ctx.globalAlpha = 0.3 + Math.sin(time * 1.1 + i * 2.3) * 0.25;
    ctx.beginPath(); ctx.arc(x, y, 0.9 + (i % 3) * 0.35, 0, 6.283); ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    const fall = (time * (0.05 + (i % 3) * 0.012) + i * 0.37) % 1;
    ctx.save();
    ctx.translate(wrap(i * 173 - camera * 0.9 + Math.sin(time * 0.9 + i * 2) * 16 - fall * 70, width + 60) - 30, 20 + fall * 215);
    ctx.rotate(Math.sin(time * 1.3 + i) * 1.1);
    ctx.globalAlpha = Math.min(1, fall * 8, (1 - fall) * 8) * 0.8;
    ctx.fillStyle = ['#c0df78', '#efcf74', '#a3cf86'][i % 3];
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-1, -4, 5, 0); ctx.quadraticCurveTo(-1, 4, -5, 0); ctx.fill();
    ctx.restore();
  }
}

// In front of the fight: only ferns at the lower edge.
export function drawForestFront(ctx, width, height, camera) {
  lay(ctx, 'front', width, camera);
}
