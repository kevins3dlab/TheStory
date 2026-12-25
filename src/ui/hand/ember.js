// The Ember Wood at dusk, painted by hand: a wood that burned and still glows, with the kilns of the charcoal burners.
import { around, G, HEIGHT, leaves, LOOP, random, scenery } from './scenery.js';

const CHAR = ['#1c1226', '#30203a', '#4a3148', '#6a4656', '#96656a'];
const GLOW = ['#9c2c1c', '#e8602a', '#ffa040', '#ffd878', '#fff4c4'];
const LEAVES = ['#5c1c38', '#8c2c3c', '#c04a38', '#e87a3c', '#ffb454'];
const ROCK = ['#241a34', '#3c2e4a', '#584660', '#7c6474', '#ac8c8e'];
const KILN = ['#4a2c4c', '#6a405a', '#8c5866', '#b47a74', '#dca488'];
const IRON = ['#181424', '#2c2838', '#464252', '#686474', '#9894a0'];

// A crack with fire in it: wide and dark red first, then thin and light.
const crack = (p, d, w = 2) => { p.line(d, GLOW[0], w * 2); p.line(d, GLOW[1], w * 1.2); p.line(d, GLOW[3], w * 0.5); };
const fire = (p, x, y, s, lean = 0) => p.at(x, y, lean, () => {
  p.fill('M-7 0 C-12 -8 -8 -14 -6 -20 C-4 -16 -3 -15 -2 -14 C-3 -22 1 -28 4 -33 C4 -25 7 -21 8 -16 C9 -18 10 -19 10 -22 C14 -13 13 -5 8 0 Z', GLOW[1]);
  p.fill('M-5 0 C-9 -6 -5 -11 -4 -14 C-2 -11 0 -11 0 -11 C0 -17 2 -21 4 -25 C4 -18 7 -14 7 -9 C8 -10 9 -12 9 -14 C11 -8 10 -3 6 0 Z', GLOW[2]);
  p.fill('M-3 0 C-5 -5 0 -8 2 -14 C3 -9 7 -6 4 0 Z', GLOW[3]);
}, s, s);

// A burnt trunk with bare branches. cols from dark to light.
function burnt(p, mid, w, lean, seed, cols, glows) {
  around(mid, 130, (x) => {
    const t = x + lean;
    const q = random(seed);
    for (const [y, side, long, up] of [[64, 1, 58, 40], [38, -1, 64, 34], [104, -1, 34, 26], [92, 1, 30, 30]]) {
      const from = t + (x - t) * (y / 250), h = side * long * (0.8 + q() * 0.4), k = w * 0.17;
      p.cel(`M${from} ${y - k} C${from + h * 0.4} ${y - k} ${from + h * 0.7} ${y - up * 0.5} ${from + h} ${y - up} C${from + h * 0.8} ${y - up * 0.3} ${from + h * 0.5} ${y + k} ${from} ${y + k * 2.4} Z`, cols, { w: 0.8, sh: `M${from} ${y} C${from + h * 0.4} ${y + 2} ${from + h * 0.7} ${y - up * 0.3} ${from + h} ${y - up} V${y + 30} H${from} Z` });
      p.cel(`M${from + h * 0.52} ${y - up * 0.28 - k * 0.6} Q${from + h * 0.62} ${y - up} ${from + h * 0.55} ${y - up * 1.4} Q${from + h * 0.8} ${y - up * 0.9} ${from + h * 0.7} ${y - up * 0.44} Z`, cols, { w: 0.8 });
    }
    p.cel(`M${t - w * 0.42} -10 C${x - w * 0.8} 80 ${x - w * 0.2} 170 ${x - w * 1.35} ${G + 5} H${x + w * 1.3} C${x + w * 0.5} 180 ${x + w * 0.2} 80 ${t + w * 0.45} -10 Z`, cols, { w: 0.9, inside() {
      p.fill(`M${t + w * 0.05} -10 C${x - w * 0.2} 80 ${x + w * 0.2} 170 ${x + w * 0.1} ${G + 6} H${x + w * 3} V-10 Z`, cols[2]);
      for (let i = 0; i < 14; i++) { const y = q() * 236, a = x - w * 0.5 + q() * w; p.fill(`M${a} ${y} q-3 10 0 20 q3 -10 0 -20 Z`, i % 3 ? cols[1] : cols[4]); }
      if (!glows) return;
      crack(p, `M${t - w * 0.1} 60 l5 14 l-7 13 l6 16 l-3 12`, w * 0.085);
      crack(p, `M${x - w * 0.15} 150 l-5 15 l8 14 l-6 17 l4 14 M${x + 2} 179 l9 9 l-1 12`, w * 0.095);
      crack(p, `M${x + w * 0.35} 214 l-3 11 l6 12`, w * 0.07);
    } });
  });
}
// A mound of earth in which wood slowly turns into charcoal.
function kiln(p, s, door) {
  p.at(0, 0, 0, () => {
    p.cel('M-34 6 C-34 -22 -18 -44 0 -45 C18 -44 34 -22 34 6 Z', KILN, { w: 0.8, sh: 'M6 -47 C14 -30 14 -10 10 8 H38 V-47 Z', hi: 'M-26 -8 C-24 -22 -17 -33 -8 -38 C-14 -28 -18 -18 -19 -8 Z', inside: () => p.line('M-32 -10 q8 3 14 0 M2 -14 q8 3 15 0 M-16 -29 q7 3 12 0 M10 -31 q6 3 10 0 M16 -3 q7 3 13 0', KILN[1], 1.2) });
    p.cel('M-6 -42 L-5 -55 H6 L7 -42 Z', KILN, { w: 0.8, sh: 'M1 -57 H9 V-40 H1 Z' });
    if (door) { p.fill('M-13 6 V-8 C-13 -20 7 -20 7 -8 V6 Z', GLOW[0]); p.fill('M-10 6 V-7 C-10 -16 4 -16 4 -7 V6 Z', GLOW[2]); p.fill('M-7 6 V-4 C-7 -10 1 -10 1 -4 V6 Z', GLOW[3]); }
    else crack(p, 'M-13 -4 l4 -8 l5 5 l4 -10', 1.1);
  }, s, s);
}
function hut(p) {
  p.cel('M-26 6 V-20 H26 V6 Z', KILN, { w: 0.8, sh: 'M6 -22 H28 V8 H4 Z', inside: () => { p.fill('M-17 -13 h10 v10 h-10 Z', GLOW[3]); p.line('M-12 -13 v10 M-17 -8 h10', KILN[0], 1.2); p.fill('M4 6 V-10 H14 V6 Z', KILN[0]); } });
  p.cel('M-35 -16 L-3 -46 L35 -16 Z', CHAR, { w: 0.8, sh: 'M0 -48 L38 -14 H6 Z', inside: () => p.line('M-28 -23 H28 M-20 -31 H20', CHAR[1], 1) });
}
const blade = (p, x, y, h, lean, color, tip) => {
  p.fill(`M${x - 1.8} ${y} Q${x + lean * 0.2} ${y - h * 0.6} ${x + lean} ${y - h} Q${x + lean * 0.4 + 2} ${y - h * 0.5} ${x + 1.8} ${y} Z`, color);
  if (tip) p.fill(`M${x + lean * 0.76 - 0.6} ${y - h * 0.8} L${x + lean} ${y - h} L${x + lean * 0.76 + 1.6} ${y - h * 0.76} Z`, tip);
};

const PAINT = {
  sky(p) {
    ['#4c3a78', '#74488a', '#a65a8c', '#d8747c', '#f59a6a', '#ffc474'].forEach((color, i) => {
      let d = `M0 ${HEIGHT} V${i * 31}`;
      for (let x = 0; x < LOOP; x += 120) d += ` q30 ${-9 + (i * x / 120) % 6} 60 0 t60 0`;
      p.fill(i ? `${d} V${HEIGHT} Z` : `M0 0 H${LOOP} V${HEIGHT} H0 Z`, color);
    });
    for (const [r, color] of [[66, '#ffb468'], [50, '#ffcc7c'], [35, '#fff0b8']]) p.fill(`M${300 - r} 138 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`, color);
    for (const [mid, y, s] of [[90, 50, 1], [250, 26, 0.7], [440, 70, 0.9], [600, 34, 1.1], [760, 84, 0.7], [890, 28, 0.8]]) around(mid, 110, (x) => p.at(x, y, 0, () => { // smoke, lit from below
      p.fill('M-90 4 C-70 -10 -52 -3 -40 -12 C-26 -22 -6 -16 4 -10 C20 -20 38 -12 46 -5 C64 -8 78 0 92 6 C50 12 -50 12 -90 4 Z', '#5c4080');
      p.fill('M-72 5 C-50 0 -34 4 -20 0 C-4 -4 14 2 30 1 C46 0 60 3 74 6 C40 11 -40 11 -72 5 Z', '#f08c78');
    }, s));
  },
  far(p) { // hills with rivers of embers, and woods in the haze
    let d = `M0 ${HEIGHT} V152`;
    for (let x = 0; x < LOOP; x += 320) d += ' c34 -8 52 -52 86 -56 c40 -2 60 46 104 50 c50 4 70 -26 130 6';
    p.fill(`${d} V${HEIGHT} Z`, '#a0587c');
    for (const x of [86, 406, 726]) { crack(p, `M${x} 99 l-6 13 l9 12 l-7 16 l8 16 l-5 20`, 1.5); crack(p, `M${x + 3} 124 l15 11 l3 14 l12 12`, 1); }
    for (let i = 0; i < 24; i++) { // pointed trees far away
      const at = i * 40 + (i % 3) * 9, h = 26 + ((i * 17) % 24);
      around(at, 20, (x) => p.fill(`M${x - 10} 200 L${x - 2} ${188 - h} L${x} ${180 - h} L${x + 3} ${190 - h} L${x + 11} 200 Z`, i % 2 ? '#8a4c74' : '#7c4470'));
    }
    p.fill(`M0 186 q60 -8 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, '#7c4470');
  },
  kilns(p) {
    p.fill(`M0 208 q60 -9 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, '#64385e');
    for (const [at, h] of [[24, 92], [150, 118], [228, 84], [372, 110], [476, 96], [610, 122], [700, 90], [842, 114], [930, 98]]) around(at, 40, (x) => { // trunks in the haze
      p.fill(`M${x - 7} 214 C${x - 3} ${214 - h * 0.5} ${x - 4} ${214 - h * 0.8} ${x - 2} ${214 - h} L${x + 2} ${212 - h} C${x + 3} ${214 - h * 0.6} ${x + 3} ${214 - h * 0.4} ${x + 8} 214 Z`, '#70406a');
      p.line(`M${x} ${214 - h * 0.62} q12 -5 17 -19 M${x} ${214 - h * 0.76} q-11 -3 -15 -17`, '#70406a', 2.6);
    });
    for (const [mid, paint] of [[92, (q) => kiln(q, 0.9, true)], [300, hut], [424, (q) => kiln(q, 0.75, false)], [548, (q) => kiln(q, 1, true)], [764, (q) => kiln(q, 0.8, true)], [890, hut]]) around(mid, 60, (x) => p.at(x, 211, 0, () => paint(p)));
    for (const [x, r] of [[40, 11], [196, 13], [250, 10], [470, 12], [640, 14], [700, 10], [820, 12]]) leaves(p, x, 212, r, ['#7a3450', '#a84850', '#d06a50'], x, 1);
    p.fill(`M0 219 q40 -5 80 0 ${'t80 0 '.repeat(11)} V${HEIGHT} H0 Z`, '#54305a');
  },
  trees(p) {
    const trees = [[70, 23, 8], [372, 28, -9], [688, 25, 7]];
    trees.forEach(([x, w, lean], i) => burnt(p, x, w, lean, i * 9 + 4, CHAR, true));
    trees.forEach(([x, , lean], i) => { // some of the crown is still there, in the colour of fire
      for (const [dx, y, r] of [[-70, -4, 30], [66, -2, 32], [-30, -8, 32], [30, -9, 36]]) leaves(p, x + lean + dx, y, r, LEAVES, i * 37 + r, 1.1);
    });
    for (const [x, r] of [[34, 15], [108, 12], [336, 17], [412, 13], [650, 14], [728, 17], [500, 11], [842, 13]]) leaves(p, x, G - r * 0.35, r, LEAVES, x, 1.2);
    p.ctx.globalCompositeOperation = 'source-atop'; // warm haze, so the fight in front stands out
    p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, 'rgba(214,120,120,.26)');
  },
  road(p) {
    const q = random(53);
    for (let i = 0; i < 54; i++) {
      const at = [20, 46, 170, 300, 330, 440, 580, 620, 760, 900][i % 10] + q() * 28, h = 10 + q() * 17, lean = q() * 10 - 5;
      around(at, 20, (x) => blade(p, x, G + 4, h, lean, i % 2 ? '#8c3a44' : '#b8543c', i % 3 ? null : GLOW[2]));
    }
    for (const mid of [230, 530, 820]) around(mid, 40, (x) => p.at(x, G, 0, () => { // baskets of iron with fire in them
      p.line('M-9 8 L-2 -38 M9 8 L2 -38 M-6 -12 H6', IRON[0], 4.4); p.line('M-9 8 L-2 -38 M9 8 L2 -38 M-6 -12 H6', IRON[3], 2);
      fire(p, -1, -50, 1.05);
      p.cel('M-15 -56 H15 L9 -37 H-9 Z', IRON, { w: 1, sh: 'M2 -58 H18 V-35 H2 Z', inside: () => p.fill('M-10 -52 h4 l1 10 h-3 Z M-2 -52 h4 v10 h-4 Z M7 -52 h4 l-2 10 h-3 Z', GLOW[2]) });
      p.cel('M-17 -59 H17 V-55 H-17 Z', IRON, { w: 1, sh: 'M3 -60 H18 V-54 H3 Z' });
    }));
    p.fill(`M0 ${G - 1} H${LOOP} V${HEIGHT} H0 Z`, ROCK[1]);
    p.fill(`M0 ${G + 14} H${LOOP} V${HEIGHT} H0 Z`, GLOW[0]); // the glow between the stones
    p.fill(`M0 ${G + 22} H${LOOP} V${G + 36} H0 Z`, GLOW[1]);
    let row = 0;
    for (const [y, h, many] of [[15, 13, 24], [29, 13, 20], [43, 13, 24]]) { // dark stones below the path
      const w = LOOP / many, off = row % 2 ? w / 2 : 0;
      for (let i = 0; i < many; i++) around(i * w + off, w, (x) => {
        const a = (i * 7 + row * 5) % 4, cols = a === 1 ? [ROCK[0], ROCK[0], ROCK[1], ROCK[2], ROCK[3]] : [ROCK[0], ROCK[1], '#4a3a56', '#665268', '#8c747e'];
        p.cel(`M${x + 2} ${G + y + 3} L${x + 6} ${G + y} H${x + w - 5} L${x + w - 1.500} ${G + y + 4} V${G + y + h - 4} L${x + w - 6} ${G + y + h - 1} H${x + 5} L${x + 1.500} ${G + y + h - 4} Z`, cols, { w: 0.8, sh: `M${x} ${G + y + h * 0.55} L${x + w * 0.6} ${G + y + h * 0.6} L${x + w * 0.75} ${G + y - 2} H${x + w + 2} V${G + y + h + 2} H${x} Z` });
      });
      row++;
    }
    for (let i = 0; i < 20; i++) { // broad slabs to walk on
      const w = LOOP / 20, x = i * w, down = (i * 5) % 3, light = (i * 7) % 3;
      const cols = [ROCK[0], ROCK[1], ['#7a6070', '#846676', '#6e586a'][light], ['#a4868c', '#ae8e90', '#967a84'][light], '#d4b4a8'];
      p.cel(`M${x + 1.500} ${G + down + 1} L${x + 4} ${G + down - 1} H${x + w - 4} L${x + w - 1.500} ${G + down + 1} V${G + 12 + down} H${x + 1.500} Z`, cols, { w: 0.9, hi: `M${x + 5} ${G + down + 1.500} H${x + w * 0.6} L${x + w * 0.5} ${G + down + 4} H${x + 5} Z`, inside: () => p.line(`M${x + 9} ${G + 8 + down} h12 M${x + 27} ${G + 5 + down} h9`, cols[2], 1.2) });
      p.fill(`M${x + 1.500} ${G + 11 + down} H${x + w - 1.500} V${G + 15 + down} H${x + 1.500} Z`, ROCK[1]);
      if (i % 5 === 2) crack(p, `M${x + 16} ${G + 2 + down} l5 4 l-3 3 l6 5`, 0.8);
    }
    for (const [mid, r] of [[60, 10], [186, 8], [348, 11], [470, 8], [604, 10], [742, 9], [912, 11]]) leaves(p, mid, G + 15, r, LEAVES, mid, 1.1); // fallen leaves
  },
  front(p) { // dark grass close to the eye, its tips still glowing
    const q = random(19);
    for (const mid of [70, 240, 385, 560, 705, 880]) for (let i = 0; i < 10; i++) {
      const dx = (i - 4.5) * 5 + q() * 4, h = 16 + q() * 20, lean = (i - 4.5) * 3.2;
      around(mid + dx, 50, (x) => blade(p, x, HEIGHT + 3, h, lean, i % 2 ? '#1c1228' : '#321c38', i % 3 === 1 ? GLOW[1] : null));
    }
  },
};
const { lay, forget } = scenery({
  sky: [PAINT.sky, 0, 0.02, 0.6], far: [PAINT.far, 85, 0.1, 0.6], kilns: [PAINT.kilns, 85, 0.25], trees: [PAINT.trees, 0, 0.6], road: [PAINT.road, 140, 1], front: [PAINT.front, 235, 1.3],
});
export const forgetEmber = forget;

export function drawEmber(ctx, width, height, ground, camera) {
  for (const name of ['sky', 'far', 'kilns', 'trees', 'road']) lay(ctx, name, width, camera);
}

// In front of the fight: grass at the lower edge, and sparks that the warm air carries up.
export function drawEmberFront(ctx, width, height, camera, time, calm = false) {
  lay(ctx, 'front', width, camera);
  if (calm) return; // for people who asked for less motion
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const wide = width + 40;
    const up = (time * (0.07 + (i % 5) * 0.018) + i * 0.37) % 1;
    const x = ((((i * 113 - camera * 0.85 + time * 14 + Math.sin(time * 1.3 + i * 2) * 14) % wide) + wide) % wide) - 20;
    const y = 262 - up * 250;
    ctx.globalAlpha = Math.sin(up * Math.PI) * (0.7 + 0.3 * Math.sin(time * 7 + i));
    ctx.fillStyle = i % 3 ? GLOW[2] : GLOW[3];
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * 1.5 + i);
    const s = 1.4 + (i % 3) * 0.6;
    ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2);
    ctx.restore();
  }
  ctx.restore();
}
