// The Sunken Meadow at sunrise, painted by hand: a village that the water took, and a path of planks through it.
// The further away, the paler and the simpler. What is behind the fighters stays calm, so the fight is what you look at.
// How a house, a boat or a plank is painted: fine-meadow-land.js and fine-meadow-land-water.js.
import { across, around, cloud, G, HEIGHT, LOOP, n, over, random, scenery } from './scenery.js';
import { dot, shine, tufts } from './fine.js';
import { bunch, trunk } from './fine-forest.js';
import { boat, house, jetty, LAMP, lamp, mill, strands, tower, WILLOW, WOOD } from './fine-meadow-land.js';
import { cattail, mirrored, mud, PAD, pad, planks, reed, rings, ripples, wetStone } from './fine-meadow-land-water.js';

const LAMPS = [200, 520, 840];
const MILLS = [180, 690]; // the windmills, where they stand on their strip
const MILL_TOP = 128;
const SUN = [520, 138];
const FAR = ['#959bc2', '#9ca2c6', '#a5a8c9', '#b0afcd', '#c0b9d1'];
const LIT = ['#286464', '#3d8570', '#5fa076', '#92c182', '#d0e39c']; // leaves in the sun
const SHORE = ['#4b8086', '#58908e', '#6ba197', '#86b5a1', '#a8cbb0'];
const TRUNK = ['#2b2438', '#453850', '#64546a', '#81707d', '#ab9a98'];
const REED = [['#2a6656', '#4c8f60', '#86b674'], ['#245a54', '#3f8060', '#74a86e'], ['#3a7258', '#6a9f62', '#a9c67e']];
const TAIL = ['#3a6a52', '#3b2a34', '#76503f', '#b08a62'];
const DARK = [['#12333f', '#1b4752', '#2c6066'], ['#0f2c38', '#173e4a', null]];

// Soft mist that lies over the water. a: how thick
function mist(p, many, from, to, a, seed) {
  const q = random(seed);
  for (let i = 0; i < many; i++) {
    const [at, y, w, h] = [q() * LOOP, from + q() * (to - from), 90 + q() * 90, 5 + q() * 7];
    around(at, 190, (x) => p.at(x, y, 0, () => shine(p, 0, 0, 1, '226,226,236', a), w, h));
  }
}

const PAINT = {
  sky(p) {
    across(p, ['#6f8fc8', '#8da1d1', '#b3b0d5', '#dbbccb', '#f3cbbb', '#fbdcb8'], 0, 196);
    const q = random(12);
    for (let i = 0; i < 22; i++) { // long soft strokes of the brush
      const [y, wide] = [4 + q() * 165, 70 + q() * 130];
      around(q() * LOOP, wide, (x) => p.fill(`M${n(x - wide)} ${n(y)} Q${n(x - wide * 0.3)} ${n(y - 8)} ${n(x + wide)} ${n(y - 1)} Q${n(x + wide * 0.2)} ${n(y + 6)} ${n(x - wide)} ${n(y)} Z`, i % 2 ? 'rgba(255,226,214,.14)' : 'rgba(118,132,196,.1)'));
    }
    shine(p, ...SUN, 150, '255,226,180', 0.7); // the sun has just come up
    p.fill(dot(...SUN, 37), '#fbdfb2'); p.fill(dot(SUN[0] - 1, SUN[1] - 1, 32), '#fde8c2');
    for (const [mid, y, s, seed] of [[110, 46, 1.25, 2], [300, 90, 0.7, 5], [430, 36, 0.8, 8], [660, 64, 1.15, 11], [845, 34, 0.95, 17], [780, 106, 0.6, 21]]) around(mid, 90, (x) => cloud(p, x, y, s * 1.3, seed, ['#b9a0c6', '#e3bfcb', '#fcdccd'], s * 0.62));
    for (const [mid, y, w] of [[210, 72, 60], [560, 84, 80], [905, 82, 70], [390, 112, 50], [700, 128, 64]]) around(mid, 100, (x) => p.fill(`M${x - w} ${y} Q${x - w * 0.2} ${y - 4} ${x + w} ${y - 1} Q${x + w * 0.1} ${y + 3} ${x - w} ${y} Z`, 'rgba(255,224,212,.5)')); // thin clouds
  },
  far(p) { // hills and woods in the mist, and where the lake begins
    const ridge = (y, high, color, seed) => { const q = random(seed); const ys = Array.from({ length: 12 }, () => y - q() * high); let d = `M0 ${n((ys[11] + ys[0]) / 2)}`; ys.forEach((a, i) => { d += ` Q${i * 80 + 40} ${n(a)} ${(i + 1) * 80} ${n((a + ys[(i + 1) % 12]) / 2)}`; }); p.fill(`${d} V${HEIGHT} H0 Z`, color); };
    ridge(158, 38, '#c3b1d0', 4); ridge(168, 26, '#b3a6cb', 9);
    const q = random(3);
    for (let i = 0; i < 25; i++) bunch(p, i * (LOOP / 25) + q() * 14, 176 - q() * 17, 22 + q() * 10, 16 + q() * 8, FAR, i + 3, { leaf: 4.4, many: 0.75, bright: -0.05, edge: false });
    const water = p.ctx.createLinearGradient(0, 182, 0, 222);
    water.addColorStop(0, '#b3bcd3'); water.addColorStop(1, '#8db6c6');
    p.fill(`M0 183 q60 1.500 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, water);
    for (let i = 0; i < 25; i++) around(i * (LOOP / 25) + 10, 40, (x) => p.fill(dot(x, 185, 24, 4 + (i * 7) % 5), 'rgba(140,148,190,.28)')); // the woods in the water
    ripples(p, 110, 186, 216, ['#c9cddc', '#eedccd', '#a3bccd'], 5, 34);
    mist(p, 14, 176, 190, 0.5, 8);
  },
  village(p) {
    const water = p.ctx.createLinearGradient(0, 210, 0, 262);
    water.addColorStop(0, '#7fb2ba'); water.addColorStop(0.35, '#66a1ac'); water.addColorStop(1, '#4d8997');
    p.fill(`M0 212 q60 -1.500 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, water);
    ripples(p, 80, 215, 262, ['#8cc0c4', '#528d9b', '#5c97a3'], 9, 34);
    const things = [[60, 0, 212, 30, 20, (q) => house(q, 24, true, 3)], [MILLS[0], 0, 212, 18, 32, mill], [292, -0.1, 213, 34, 18, (q) => house(q, 30, false, 5)], [398, 0.09, 214, 17, 40, tower], [500, 0.05, 212, 26, 20, (q) => house(q, 22, true, 7)], [588, -0.16, 214, 32, 18, (q) => house(q, 27, false, 9)], [MILLS[1], 0, 212, 18, 32, mill], [806, 0.06, 213, 36, 20, (q) => house(q, 32, true, 11)], [906, -0.12, 214, 24, 18, (q) => house(q, 20, false, 13)]];
    things.forEach(([mid, turn, y, wide, tall, paint], i) => around(mid, 60, (x) => {
      mirrored(p, x, y, wide, tall, '#6aa4af', i + 2, () => paint(p));
      p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(x - 70, 0, 140, y); p.ctx.clip(); // the rest is under water
      p.at(x, y, turn, () => paint(p));
      p.ctx.restore();
      rings(p, x, y, wide * 0.95);
    }));
    [[122, 13], [240, 11], [452, 13], [636, 12], [748, 14], [862, 12]].forEach(([mid, r], i) => { around(mid, 30, (x) => p.fill(dot(x, 215, r * 1.1, 4), 'rgba(60,116,126,.4)')); bunch(p, mid, 209, r, r * 0.7, SHORE, i + 5, { leaf: 3.2 }); }); // tops of drowned trees
    for (const [mid, s, sunk] of [[346, 0.5, 0.02], [955, 0.45, -0.2]]) around(mid, 30, (x) => { boat(p, x, 221, s, { sunk }); rings(p, x, 221, 15); });
    ripples(p, 34, 224, 262, ['#a7d0cf', '#e6d6c6', '#97c6c8'], 14, 22);
    over(p, () => across(p, ['rgba(196,196,216,.12)', 'rgba(190,202,218,.2)', 'rgba(182,208,216,.36)'], 110, 236)); // morning air
  },
  mist(p) { mist(p, 16, 198, 226, 0.34, 6); },
  trees(p) {
    const trees = [[96, 27, -8, 0.8], [404, 34, 10, 1.2], [742, 29, -6, 1]];
    for (const [mid, w] of trees) around(mid, 90, (x) => { // the little islands that the willows hold together
      p.fill(dot(x, G + 2, w * 2.500, 7), 'rgba(44,92,104,.5)');
      p.fill(`M${x - w * 2.200} ${G + 4} Q${x - w * 1.300} ${G - 7} ${x} ${G - 8} Q${x + w * 1.400} ${G - 7} ${x + w * 2.300} ${G + 4} Z`, '#5c5058');
      p.fill(`M${x - w * 2} ${G + 1} Q${x - w * 1.200} ${G - 8} ${x} ${G - 9} Q${x + w * 1.300} ${G - 8} ${x + w * 2} ${G + 1} Q${x} ${G - 5} ${x - w * 2} ${G + 1} Z`, PAD[2]);
    });
    around(565, 50, (x) => { boat(p, x, G - 6, 0.92, { sunk: -0.03, oar: true }); rings(p, x, G - 6, 32); });
    around(238, 50, (x) => { boat(p, x, G - 5, 0.78, { sunk: 0.24 }); rings(p, x - 3, G - 5, 20); });
    around(880, 60, (x) => { jetty(p, x, G - 5); rings(p, x, G - 5, 36); });
    trees.forEach(([x, w, lean, moss], i) => trunk(p, x, w, { lean, seed: i + 5, bark: TRUNK, green: PAD, moss, knots: [[[0.2, 110, 0.8]], [[-0.3, 150, 1], [0.3, 84, 0.7]], [[0.1, 128, 0.9]]][i] }));
    trees.forEach(([x, , lean], i) => {
      strands(p, x + lean - 62, 46, [122, 104, 126][i], i * 7 + 3); strands(p, x + lean + 60, 48, [98, 126, 108][i], i * 7 + 4); strands(p, x + lean, 30, 58, i * 7 + 5, 0.8);
      [[-78, -4, 40, 22], [78, -4, 42, 22], [-36, 2, 36, 20], [40, 2, 38, 21], [0, 0, 44, 24]].forEach(([dx, y, rx, ry], k) => bunch(p, x + lean + dx, y, rx, ry, WILLOW, i * 41 + k, { leaf: 4.6, bright: k === 4 ? 0 : -0.2, veins: true }));
      for (const [dx, y, r] of [[-64, 0, 12], [-20, 5, 14], [30, 2, 13], [72, 2, 13]]) bunch(p, x + lean + dx, y, r * 1.3, r * 0.75, LIT, i * 13 + r + dx, { leaf: 4.2, veins: true, bright: 0.08 });
    });
    [[52, 16], [140, 13], [352, 15], [456, 18], [698, 14], [790, 16]].forEach(([x, r], i) => bunch(p, x, G - r * 0.35, r, r * 0.68, WILLOW, i + 20, { leaf: 3.4, bright: -0.1 }));
    const q = random(8);
    for (let i = 0; i < 54; i++) { const [mid, h, l] = [[62, 128, 215, 300, 368, 440, 520, 640, 705, 780, 835, 930][i % 12] + q() * 22, 12 + q() * 22, q() * 9 - 4.5]; around(mid, 20, (x) => reed(p, x, G + 3, h, l, REED[i % 3])); }
    for (const [mid, s, k] of [[30, 1, 0], [172, 0.8, 1], [186, 0.5, 2], [326, 0.95, 2], [484, 0.7, 1], [656, 0.9, 0], [672, 0.55, 1], [812, 0.8, 2]]) around(mid, 20, (x) => { wetStone(p, x, G - 3, s, k); rings(p, x, G - 0.5, 9 * s); });
    over(p, () => across(p, ['rgba(176,190,212,.27)', 'rgba(178,196,212,.34)', 'rgba(178,202,212,.46)'], 0, G)); // morning mist, so the fight in front stands out
  },
  road(p) {
    const q = random(77);
    const behind = [30, 62, 250, 284, 330, 440, 566, 604, 640, 742, 866, 905];
    for (let i = 0; i < 74; i++) { const [mid, h, l] = [behind[i % 12] + q() * 26 - 8, 9 + q() * q() * 27, q() * 10 - 5]; around(mid, 20, (x) => reed(p, x, G + 4, h, l, REED[i % 3])); } // reeds behind the path
    for (const [mid, h, l] of [[44, 34, 3], [53, 25, 5], [262, 31, -3], [277, 38, 2], [574, 32, 4], [606, 37, -2], [614, 27, 3], [868, 35, 3], [879, 26, 5]]) around(mid, 20, (x) => cattail(p, x, G + 4, h, l, TAIL));
    LAMPS.forEach((mid) => around(mid, 50, (x) => lamp(p, x, G)));
    over(p, () => p.fill(`M0 ${G - 104} H${LOOP} V${G} H0 Z`, 'rgba(176,200,212,.26)')); // all this stands a little behind the fighters
    const water = p.ctx.createLinearGradient(0, G + 14, 0, HEIGHT);
    water.addColorStop(0, '#1c4759'); water.addColorStop(0.3, '#286173'); water.addColorStop(1, '#1f5063');
    p.fill(`M0 ${G - 1} H${LOOP} V${HEIGHT} H0 Z`, water);
    ripples(p, 60, G + 24, G + 54, ['#2f6e80', '#1b485b', '#35778a'], 21, 44);
    for (let i = 0; i < 12; i++) { // posts under the path, and their picture in the water
      const [x, foot, lean] = [i * 80 + 30 + q() * 10, G + 32 + q() * 3, q() * 1.6 - 0.8];
      for (let k = 0; k < 7; k++) p.fill(dot(n(x + 4.500 + Math.sin(k * 1.9 + i) * 1.500), n(foot + 2.5 + k * 2.300), 5 - k * 0.4, 0.9), 'rgba(20,48,62,.55)');
      p.cel(`M${n(x)} ${G + 14} H${n(x + 9)} L${n(x + 9.500 + lean)} ${n(foot)} Q${n(x + 4)} ${n(foot + 1.600)} ${n(x - 0.500 + lean)} ${n(foot)} Z`, WOOD, { w: 0.7, sh: `M${n(x + 4.500)} ${G + 12} H${n(x + 12)} V${G + 40} H${n(x + 4)} Z`, deep: `M${n(x - 2)} ${G + 12} H${n(x + 12)} V${G + 20} H${n(x - 2)} Z`, inside() {
        p.line(`M${n(x + 2)} ${G + 14} l${n(lean)} 18 M${n(x + 6)} ${G + 16} l${n(lean)} 12`, WOOD[1], 0.6);
        p.fill(`M${n(x - 2)} ${n(foot - 5)} q3 -2 6 0 t8 0 V${n(foot + 4)} H${n(x - 2)} Z`, '#48705c');
      } });
      rings(p, n(x + 4.500), n(foot), 8, 'rgba(150,204,204,.7)');
    }
    planks(p, 41);
    for (const [mid, w, seed] of [[128, 21, 1], [352, 15, 2], [492, 24, 3], [700, 18, 4], [905, 16, 5]]) mud(p, mid, w, seed);
    for (const [mid, w] of [[70, 20], [250, 13], [316, 27], [446, 15], [590, 22], [664, 13], [780, 24], [940, 19]]) { // moss that grew over the edge
      const all = [];
      for (let i = 0; i < w * 1.7; i++) { const [a, b, s, t] = [q() * 2 - 1, q(), 0.7 + q() * 0.55, q() * 0.6 - 0.3]; around(mid + a * w, 40, (x) => all.push([x, G + 10.500 + b * 8 * (1 - a * a), s, t])); }
      tufts(p, all.sort((a, b) => a[1] - b[1]), PAD);
    }
    for (let i = 0; i < 60; i++) { const [mid, h, l] = [q() * LOOP, 2 + q() * 4, q() * 4 - 2]; around(mid, 8, (x) => p.fill(`M${n(x - 0.9)} ${G + 1.500} L${n(x + l)} ${n(G + 1 - h)} L${n(x + 0.9)} ${G + 1.500} Z`, PAD[2 + i % 2])); } // short grass, so the far edge is not a straight line
    ripples(p, 46, G + 32, G + 53, ['#4b919c', '#6fb0b2', '#3f8593'], 25, 20);
    for (const [mid, y, s, k] of [[22, 45, 1.1, 1], [160, 46, 0.7, 2], [298, 48, 1.250, 0], [440, 46, 0.8, 2], [668, 47, 1.200, 1], [686, 50, 0.7, 0], [848, 48, 0.9, 2]]) around(mid, 24, (x) => { wetStone(p, x, G + y, s, k); rings(p, x, G + y + 3, 9.500 * s, 'rgba(150,204,204,.6)'); });
    [[70, 43, 14, 1], [100, 49, 10, 0], [236, 44, 12, 0], [366, 42, 14, 1], [400, 49, 11, 0], [492, 43, 9, 0], [566, 47, 15, 0], [620, 41, 11, 1], [738, 47, 13, 0], [804, 42, 12, 0], [890, 46, 14, 1], [925, 41, 9, 0]].forEach(([mid, y, r, flower], i) => around(mid, 30, (x) => pad(p, x, G + y, r, i, flower)));
  },
  front(p) { // dark reeds close to the eye. They end below the feet of everybody
    const q = random(31);
    for (const mid of [40, 215, 400, 545, 700, 870]) for (let i = 0; i < 12; i++) {
      const [dx, h, lean] = [(i - 5.5) * 4 + q() * 4, 14 + q() * 20, (i - 5.5) * 2.4 + q() * 3];
      around(mid + dx, 50, (x) => (i % 5 === 2 ? cattail(p, x, HEIGHT + 3, h * 0.8 + 6, lean * 0.6, ['#17404c', '#0f2c38', '#24343f', '#40505a']) : reed(p, x, HEIGHT + 3, h, lean * 1.4, DARK[i % 2])));
    }
  },
};
const { lay, forget } = scenery({
  sky: [PAINT.sky, 0, 0.02, 0.6], far: [PAINT.far, 90, 0.1, 0.6], village: [PAINT.village, 90, 0.25], mist: [PAINT.mist, 180, 1, 0.25], trees: [PAINT.trees, 0, 0.6], road: [PAINT.road, 140, 1], front: [PAINT.front, 245, 1.3],
});
export const forgetMeadow = forget;

export function drawMeadow(ctx, width, height, ground, camera, time = 0, calm = false) {
  const now = calm ? 0 : time;
  for (const name of ['sky', 'far', 'village']) lay(ctx, name, width, camera);
  const dots = ctx.getTransform().a || 1; // the sails move in whole dots, like the tower behind them
  const whole = (speed) => Math.round(((camera * speed) % LOOP) * dots) / dots;
  sails(ctx, width, whole(0.25), now);
  lay(ctx, 'mist', width, camera * 0.35 + now * 3); // it drifts
  lay(ctx, 'trees', width, camera);
  lay(ctx, 'road', width, camera);
  ctx.fillStyle = `rgba(236,255,205,${0.3 + Math.sin(now * 2.3) * 0.1})`; // the lamps breathe a little
  ctx.beginPath();
  for (const mid of LAMPS) for (let x = mid + LAMP[0] - whole(1); x < width + 8; x += LOOP) if (x > -8) { ctx.moveTo(x + 4.5, G + LAMP[1]); ctx.ellipse(x, G + LAMP[1], 4.5, 6.5, 0, 0, 6.283); }
  ctx.fill();
}

function sails(ctx, width, by, time) { // they still turn
  for (const at of MILLS) for (let x = at - by - LOOP; x < width + 60; x += LOOP) if (x > -60) {
    ctx.save();
    ctx.translate(x, MILL_TOP + 16);
    ctx.rotate(time * 0.22 + at);
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = k % 2 ? '#dcc8c6' : '#cbb6bf';
      ctx.fillRect(1.2, -43, 8.6, k === 1 ? 19 : 32); // one cloth is torn
      ctx.strokeStyle = '#8d7787'; ctx.lineWidth = 0.7;
      ctx.beginPath(); for (let y = -43; y < -10; y += 5.4) { ctx.moveTo(0, y); ctx.lineTo(9.8, y); } ctx.moveTo(9.8, -43); ctx.lineTo(9.8, -11); ctx.moveTo(5.5, -43); ctx.lineTo(5.5, -11); ctx.stroke();
      ctx.strokeStyle = '#665266'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -45); ctx.stroke();
    }
    ctx.fillStyle = '#665266'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

// In front of the fight: reeds at the lower edge, and small lights that dance over the water.
export function drawMeadowFront(ctx, width, height, camera, time, calm = false) {
  lay(ctx, 'front', width, camera);
  if (calm) return; // for people who asked for less motion
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const wide = width + 40;
    const x = ((((i * 137 - camera * 0.85 + Math.sin(time * 0.5 + i * 3) * 24) % wide) + wide) % wide) - 20;
    const y = 120 + ((i * 53) % 110) + Math.sin(time * 0.9 + i) * 10;
    const light = 0.4 + 0.35 * Math.sin(time * 1.9 + i * 1.7);
    ctx.globalAlpha = Math.max(0, light) * 0.3;
    ctx.fillStyle = '#d4ff9c';
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    ctx.globalAlpha = Math.max(0, light);
    ctx.fillStyle = '#f8ffd8';
    ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 7); ctx.fill();
  }
  ctx.restore();
}
