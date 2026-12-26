// The Ember Wood at dusk, painted by hand: a wood that burned and still glows, with the kilns of the charcoal burners.
// The further away, the paler and the simpler. What is behind the fighters stays calm, so the fight is what you look at.
// How a kiln, a tree or the road is painted: fine-ember-land.js and fine-ember-land-road.js.
import { across, around, cloud, G, HEIGHT, LOOP, n, over, random, scenery } from './scenery.js';
import { flame } from './brushes.js';
import { dot, shine } from './fine.js';
import { bunch } from './fine-forest.js';
import { basket, burnt, CHAR, coal, FIRE, GLOW, hut, kiln } from './fine-ember-land.js';
import { crust, roots, under } from './fine-ember-land-road.js';

const BASKETS = [230, 530, 820];
const SUN = [300, 134];
const LEAVES = ['#561d38', '#84303f', '#ae4a40', '#d4743f', '#f0a458'];
const LIT = ['#84303f', '#ae4a40', '#cf6a40', '#eb9c50', '#ffd084'];
const BUSH = ['#6e3850', '#85445a', '#a05862', '#bd736c', '#d8957c'];
const FLAMES = [GLOW[0], GLOW[0], '#cf5a30', '#ec9448', '#ffdc98'];
const GRASS = ['#7c3a48', '#96484a', '#b4604e'];
const HILLS = ['#ab5f80', '#9a5479', '#8a4b74', '#7b446e'];

// Smoke that hangs between the trees
function haze(p, many, from, to, rgb, a, seed) {
  const q = random(seed);
  for (let i = 0; i < many; i++) {
    const [at, y, w, h] = [q() * LOOP, from + q() * (to - from), 90 + q() * 90, 6 + q() * 9];
    around(at, 190, (x) => p.at(x, y, 0, () => shine(p, 0, 0, 1, rgb, a), w, h));
  }
}
const blade = (p, x, y, h, lean, color, tip) => {
  p.fill(`M${n(x - 1.3)} ${y} Q${n(x + lean * 0.1 - 0.6)} ${n(y - h * 0.6)} ${n(x + lean)} ${n(y - h)} Q${n(x + lean * 0.3 + 1.2)} ${n(y - h * 0.5)} ${n(x + 1.3)} ${y} Z`, color);
  if (tip) p.line(`M${n(x + lean * 0.7)} ${n(y - h * 0.78)} L${n(x + lean)} ${n(y - h)}`, tip, 0.9);
};
// A trunk far away, broken off
function stump(p, x, y, h, w, color, light) {
  p.fill(`M${x - w * 1.7} ${y} C${n(x - w)} ${n(y - h * 0.4)} ${n(x - w)} ${n(y - h * 0.7)} ${n(x - w * 0.6)} ${n(y - h)} l${n(w * 0.4)} 5 l${n(w * 0.3)} -9 l${n(w * 0.5)} 6 C${n(x + w * 0.8)} ${n(y - h * 0.6)} ${n(x + w * 0.8)} ${n(y - h * 0.4)} ${n(x + w * 1.8)} ${y} Z`, color);
  for (const [f, s, l] of [[0.6, 1, 17], [0.76, -1, 14], [0.44, -1, 9]]) p.fill(`M${x} ${n(y - h * f + 2)} Q${n(x + s * l * 0.7)} ${n(y - h * f)} ${n(x + s * l)} ${n(y - h * f - l)} Q${n(x + s * l * 0.5)} ${n(y - h * f - 4)} ${x} ${n(y - h * f - 3)} Z`, color);
  p.line(`M${n(x - w * 0.5)} ${n(y - h * 0.92)} C${n(x - w * 0.8)} ${n(y - h * 0.6)} ${n(x - w * 0.8)} ${n(y - h * 0.4)} ${n(x - w * 1.3)} ${y - 3}`, light, 0.9);
}

const PAINT = {
  sky(p) {
    across(p, ['#4c3a78', '#6a4384', '#95528a', '#c2687f', '#e28a72', '#f2ac74'], 0, 186);
    const q = random(14);
    for (let i = 0; i < 24; i++) { // long soft strokes of the brush
      const [y, wide] = [4 + q() * 160, 80 + q() * 140];
      around(q() * LOOP, wide, (x) => p.fill(`M${n(x - wide)} ${n(y)} Q${n(x - wide * 0.3)} ${n(y - 9)} ${n(x + wide)} ${n(y - 1)} Q${n(x + wide * 0.2)} ${n(y + 7)} ${n(x - wide)} ${n(y)} Z`, i % 2 ? 'rgba(255,170,130,.1)' : 'rgba(70,44,112,.12)'));
    }
    shine(p, ...SUN, 165, '255,190,120', 0.7);
    p.fill(dot(...SUN, 42), '#f9c07e'); p.fill(dot(SUN[0] - 1, SUN[1] - 1, 36), '#fcd296');
    for (const [mid, y, s, seed] of [[90, 52, 1.5, 2], [250, 24, 1, 5], [440, 72, 1.35, 8], [600, 34, 1.6, 11], [760, 88, 1, 17], [890, 26, 1.150, 23]]) around(mid, 110, (x) => { // smoke, lit from below
      cloud(p, x + 1, y + 2.2 * s, s * 1.14, seed, ['#dd8478', '#c4707c', '#a55c80'], s * 0.62);
      cloud(p, x - 1, y - 0.6 * s, s * 1.17, seed, ['#85507f', '#6d4681', '#5f417f'], s * 0.56);
    });
    for (const [mid, y, w] of [[180, 92, 60], [350, 104, 80], [540, 112, 60], [680, 60, 60], [940, 106, 70]]) around(mid, 100, (x) => p.fill(`M${x - w} ${y} Q${x - w * 0.2} ${y - 4} ${x + w} ${y - 1} Q${x + w * 0.1} ${y + 3} ${x - w} ${y} Z`, 'rgba(120,66,120,.42)'));
  },
  far(p) { // hills with rivers of embers, and woods in the haze
    const hill = (mid, top, wide, foot) => around(mid, wide + 20, (x) => {
      p.fill(`M${x - wide} ${foot} C${x - wide * 0.6} ${foot - 6} ${x - wide * 0.4} ${top + 8} ${x - wide * 0.1} ${top} L${x - wide * 0.03} ${top + 3} L${x + wide * 0.05} ${top - 1} C${x + wide * 0.35} ${top + 6} ${x + wide * 0.6} ${foot - 10} ${x + wide} ${foot} Z`, HILLS[0]);
      p.fill(`M${x + wide * 0.05} ${top - 1} C${x + wide * 0.35} ${top + 6} ${x + wide * 0.6} ${foot - 10} ${x + wide} ${foot} H${x + wide * 0.2} L${x + wide * 0.1} ${top + 46} L${x + wide * 0.16} ${top + 28} Z`, HILLS[1]);
      const q = random(mid);
      for (let i = 0; i < 12; i++) { const [a, b] = [(q() - 0.5) * wide * 0.9, q()]; const y = top + 14 + Math.abs(a) * 0.55 + b * 28; p.line(`M${n(x + a)} ${n(y)} q${a < 0 ? -3 : 3} 7 ${a < 0 ? -8 : 8} ${n(11 + b * 6)}`, a < 0 ? '#ba6c86' : HILLS[2], 1); }
    });
    hill(86, 100, 150, 206); hill(250, 140, 120, 206); hill(410, 96, 160, 206); hill(585, 136, 120, 206); hill(740, 104, 150, 206); hill(905, 138, 110, 206);
    p.fill(`M0 176 q60 -8 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, HILLS[1]);
    [[84, 102], [410, 98], [738, 106]].forEach(([x, y], i) => {
      for (const [color, w] of [['rgba(226,110,70,.2)', 7], ['#b4504a', 2.6], ['#e8935c', 1.1]]) p.line(`M${x} ${y} q-5 7 -3 14 t2 13 t-4 15 t3 18 M${x} ${y + 27} q9 4 11 12 t6 14`, color, w - i * 0.1); // too far away for small bends
    });
    const q = random(26);
    for (let i = 0; i < 44; i++) { // burnt firs far away
      const [mid, h, w, c] = [i * (LOOP / 44) + q() * 14, 24 + q() * 30, 6 + q() * 4, i % 2 ? HILLS[2] : '#83476f'];
      around(mid, 20, (x) => { let d = `M${n(x - 0.8)} 202 V${n(196 - h)} h1.600 V202 Z `; for (let k = 0; k < 6; k++) { const y = 196 - h + 6 + k * h / 7; const l = w * (0.25 + k * 0.15); d += `M${n(x)} ${n(y - 3)} L${n(x + l)} ${n(y + 3)} L${n(x)} ${n(y + 1)} L${n(x - l * 0.8)} ${n(y + 3.5)} Z `; } p.fill(d, c); });
    }
    p.fill(`M0 190 q40 -6 80 0 ${'t80 0 '.repeat(11)} V${HEIGHT} H0 Z`, HILLS[3]);
    haze(p, 14, 172, 194, '232,150,136', 0.32, 7);
  },
  kilns(p) {
    p.fill(`M0 208 q60 -9 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, '#6d4266');
    for (const [at, h] of [[24, 92], [150, 118], [228, 84], [372, 110], [476, 96], [610, 122], [700, 90], [842, 114], [930, 98]]) around(at, 40, (x) => stump(p, x, 214, h, 4.4, '#754870', '#8b5a7c'));
    const q = random(18);
    [[92, (k) => kiln(k, 0.9, true, 2)], [300, (k) => hut(k, 3)], [424, (k) => kiln(k, 0.75, false, 4)], [548, (k) => kiln(k, 1, true, 5)], [764, (k) => kiln(k, 0.8, true, 6)], [890, (k) => hut(k, 7)]].forEach(([mid, paint]) => around(mid, 60, (x) => { p.fill(dot(x, 216, 44, 5), 'rgba(52,28,56,.4)'); p.at(x, 211, 0, () => paint(p)); }));
    p.fill(`M0 218 q40 -5 80 0 ${'t80 0 '.repeat(11)} V${HEIGHT} H0 Z`, '#5f3a60');
    for (let i = 0; i < 90; i++) { const [mid, y, w] = [q() * LOOP, 219 + q() * 26, 5 + q() * 12]; around(mid, 26, (x) => p.fill(`M${n(x - w)} ${n(y)} q${n(w)} -2 ${n(w * 2)} 0 q${n(-w)} 1.600 ${n(-w * 2)} 0 Z`, ['#6d4569', '#543357', '#7a5070'][i % 3])); } // ash and trodden earth
    [[40, 12], [196, 14], [250, 10], [362, 11], [476, 13], [640, 15], [700, 11], [828, 13]].forEach(([x, r], i) => bunch(p, x, 213, r, r * 0.68, BUSH, i + 3, { leaf: 3.2, bright: -0.1 }));
    for (let i = 0; i < 40; i++) { const [mid, y, h, l] = [q() * LOOP, 222 + q() * 14, 5 + q() * 8, q() * 6 - 3]; around(mid, 12, (x) => blade(p, x, y, h, l, i % 2 ? '#80506c' : '#925c70')); }
    over(p, () => across(p, ['rgba(190,108,122,.1)', 'rgba(176,100,122,.2)', 'rgba(150,88,118,.34)'], 90, 240)); // smoky air
  },
  mist(p) { haze(p, 15, 200, 228, '206,140,146', 0.26, 5); },
  trees(p) {
    burnt(p, 70, 26, 8, 4, { knots: [[-0.3, 142, 0.8]], cracks: [[[-0.1, 62], [0.2, 78], [-0.15, 96], [0.1, 118]], [[-0.2, 158], [-0.4, 176], [0.05, 194], [-0.2, 218], [0, 236]]] });
    burnt(p, 372, 32, -9, 13, { knots: [[0.35, 72, 0.9]], cracks: [[[0, 90], [-0.25, 108], [0.1, 126], [-0.1, 148]], [[0.1, 176], [-0.15, 194], [0.2, 212], [0, 238]]] });
    burnt(p, 688, 28, 7, 22, { knots: [[-0.2, 126, 0.9]], cracks: [[[0.1, 48], [-0.2, 68], [0.1, 84], [-0.05, 102]], [[-0.1, 164], [0.2, 182], [-0.15, 200], [0.1, 226]]] });
    [[70, 8], [372, -9], [688, 7]].forEach(([x, lean], i) => { // some of the crown is still there, in the colour of fire
      [[-72, -4, 34, 19], [68, -3, 36, 20], [-32, -4, 36, 22], [34, -5, 40, 23], [0, -8, 42, 26]].forEach(([dx, y, rx, ry], k) => bunch(p, x + lean + dx, y, rx, ry, LEAVES, i * 37 + k, { leaf: 4.8, veins: true, bright: k === 4 ? 0 : -0.18 }));
      for (const [dx, y, r] of [[-60, -2, 12], [-14, 2, 14], [46, 1, 14]]) bunch(p, x + lean + dx, y, r * 1.2, r * 0.7, LIT, i * 11 + r, { leaf: 4.2, veins: true, bright: 0.05 });
    });
    [[30, 16], [112, 13], [334, 17], [418, 14], [646, 15], [732, 17], [500, 12], [842, 14], [925, 11]].forEach(([x, r], i) => bunch(p, x, G - r * 0.35, r, r * 0.68, LEAVES, i + 50, { leaf: 3.4, bright: -0.12 }));
    [[132, 0.9, 0, false], [146, 0.55, 1, false], [292, 1.100, 2, true], [308, 0.6, 0, false], [446, 0.8, 1, false], [566, 1, 0, true], [582, 0.55, 2, false], [770, 0.9, 1, false], [884, 1.150, 2, false], [900, 0.6, 1, false]].forEach(([mid, s, k, hot]) => around(mid, 20, (x) => { p.fill(dot(x, G + 1, 12 * s, 3), 'rgba(150,120,136,.6)'); coal(p, x, G - 3 * s, s, k, 0, hot); }));
    over(p, () => across(p, ['rgba(196,112,120,.16)', 'rgba(188,108,122,.28)', 'rgba(170,100,122,.42)'], 0, G)); // warm haze, so the fight in front stands out
  },
  road(p) {
    const q = random(53);
    const places = [20, 46, 170, 300, 330, 440, 580, 620, 760, 900];
    for (let i = 0; i < 110; i++) { const [mid, h, l] = [places[i % 10] + q() * 40 - 6, 5 + q() * q() * 21, q() * 10 - 5]; around(mid, 20, (x) => blade(p, x, G + 3, h, l, GRASS[i % 3], i % 6 ? null : GLOW[2])); }
    BASKETS.forEach((mid) => around(mid, 50, (x) => basket(p, x)));
    over(p, () => p.fill(`M0 ${G - 104} H${LOOP} V${G} H0 Z`, 'rgba(172,104,124,.2)')); // all this stands a little behind the fighters
    under(p); crust(p); roots(p);
    for (let i = 0; i < 90; i++) { const [mid, h, l] = [q() * LOOP, 1.5 + q() * 3.5, q() * 4 - 2]; around(mid, 8, (x) => blade(p, x, G + 1.5, h, l, GRASS[i % 3])); } // so the far edge is not a straight line
    for (let i = 0; i < 46; i++) { // leaves that fell, and ash
      const [mid, y, t, s] = [q() * LOOP, G + 2 + q() * 13, q() * 6, 1.6 + q() * 1.5];
      around(mid, 8, (x) => p.at(x, y, t, () => { p.fill('M-1.150 .2 C-.5 -.7 .4 -.7 1.150 .2 C.4 .8 -.5 .8 -1.150 .2 Z', CHAR[1]); p.fill('M-1 0 C-.5 -.62 .35 -.6 1 0 C.35 .5 -.5 .52 -1 0 Z', i % 3 ? LEAVES[2 + i % 2] : '#b9a4a8'); }, s, s * 0.7));
    }
  },
  front(p) { // dark grass close to the eye, its tips still glowing. It ends below the feet of everybody
    const q = random(19);
    for (const mid of [70, 240, 385, 560, 705, 880]) {
      around(mid + 12, 40, (x) => coal(p, x, HEIGHT - 1, 1.300, mid % 3, 0.1));
      for (let i = 0; i < 15; i++) { const [dx, h, lean] = [(i - 7) * 3.4 + q() * 4, 12 + q() * 20, (i - 7) * 2.4 + q() * 3]; around(mid + dx, 50, (x) => blade(p, x, HEIGHT + 3, h, lean, ['#1c1228', '#2a1834', '#382040'][i % 3], i % 4 === 1 ? '#b8553a' : null)); }
    }
  },
};
const { lay, forget } = scenery({
  sky: [PAINT.sky, 0, 0.02, 0.6], far: [PAINT.far, 85, 0.1, 0.6], kilns: [PAINT.kilns, 85, 0.25], mist: [PAINT.mist, 180, 1, 0.25], trees: [PAINT.trees, 0, 0.6], road: [PAINT.road, 140, 1], front: [PAINT.front, 245, 1.3],
});
export const forgetEmber = forget;

const wrap = (v, by) => ((v % by) + by) % by;

export function drawEmber(ctx, width, height, ground, camera, time = 0, calm = false) {
  const now = calm ? 0 : time;
  for (const name of ['sky', 'far', 'kilns']) lay(ctx, name, width, camera);
  lay(ctx, 'mist', width, camera * 0.35 + now * 4); // it drifts
  lay(ctx, 'trees', width, camera);
  lay(ctx, 'road', width, camera);
  const dots = ctx.getTransform().a || 1;
  const by = Math.round(wrap(camera, LOOP) * dots) / dots; // the same whole dots as the road, so the fire stays in its basket
  ctx.globalAlpha = 0.86;
  BASKETS.forEach((mid, i) => { for (let x = mid - by; x < width + 20; x += LOOP) if (x > -20) for (const [dx, h, w, k] of [[-6, 13, 5, 1], [6.5, 15, 5, 2], [0, 23, 7.5, 3]]) flame(ctx, x + dx, G + FIRE - 2, h + Math.sin(now * (6 + k) + i * 2 + k) * 2.2, w, FLAMES, Math.sin(now * 4.3 + i + k * 2) * 2.4); });
  ctx.globalAlpha = 1;
  if (calm) return; // for people who asked for less motion
  ctx.fillStyle = 'rgba(222,196,200,.5)'; // ash that sinks, behind the fighters
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const x = wrap(i * 97 - camera * 0.6 - now * (5 + i % 4) + Math.sin(now * 0.7 + i * 2) * 12, width + 20) - 10;
    const y = wrap(i * 67 + now * (7 + (i % 5) * 2), 236);
    const [s, t] = [1 + (i % 3) * 0.45, now * 0.9 + i];
    const [a, b] = [Math.cos(t) * s * 1.5, Math.sin(t) * s];
    ctx.moveTo(x - a, y - b); ctx.lineTo(x + b * 0.7, y - a * 0.5); ctx.lineTo(x + a, y + b); ctx.lineTo(x - b * 0.7, y + a * 0.5); ctx.closePath();
  }
  ctx.fill();
}

// In front of the fight: grass at the lower edge, and sparks that the warm air carries up.
export function drawEmberFront(ctx, width, height, camera, time, calm = false) {
  lay(ctx, 'front', width, camera);
  if (calm) return; // for people who asked for less motion
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const up = (time * (0.07 + (i % 5) * 0.018) + i * 0.37) % 1;
    const x = wrap(i * 113 - camera * 0.85 + time * 14 + Math.sin(time * 1.3 + i * 2) * 14, width + 40) - 20;
    const s = 1.1 + (i % 3) * 0.4;
    ctx.globalAlpha = Math.sin(up * Math.PI) * (0.6 + 0.3 * Math.sin(time * 7 + i));
    ctx.fillStyle = i % 3 ? GLOW[2] : GLOW[3];
    ctx.beginPath(); ctx.ellipse(x, 262 - up * 250, s * 0.75, s * 1.3, Math.sin(time * 1.3 + i * 2) * 0.6, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}
