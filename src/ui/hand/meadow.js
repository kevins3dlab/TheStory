// The Sunken Meadow at sunrise, painted by hand: a village that the water took, and a path of planks through it.
import { around, G, HEIGHT, leaves, LOOP, random, scenery } from './scenery.js';

const PLANK = ['#3a2430', '#5e3e42', '#8a6250', '#b98c62', '#e6c08a'];
const POST = ['#22283c', '#3a4256', '#565e70', '#7c8490', '#acb0b0'];
const GLASS = ['#1c5040', '#3c9a64', '#8ce078', '#d4ff9c', '#ffffff'];
const WILLOW = ['#16464e', '#236660', '#3a8a6a', '#6cb472', '#b4d882'];
const TRUNK = ['#241c34', '#3a2e48', '#56465a', '#785f66', '#a08478'];
const WALL = ['#4a4666', '#6a6484', '#8e84a0', '#baa8b4', '#e6cfc4'];
const ROOF = ['#3e2c50', '#5e3e64', '#86546e', '#b07078', '#e09c84'];
const PAD = ['#184a44', '#276a50', '#418c56', '#7cb858', '#c4e280'];
const MILLS = [180, 690]; // the windmills, where they stand on their strip
const MILL_TOP = 128;

const wave = (p, x, y, w, color, h = 1.6) => p.fill(`M${x} ${y} q${w * 0.5} ${-h} ${w} 0 q${-w * 0.5} ${h} ${-w} 0 Z`, color);
function waves(p, many, from, to, colors, seed, wide = 30) {
  const q = random(seed);
  for (let i = 0; i < many; i++) {
    const at = q() * LOOP, deep = q(), w = wide * (0.4 + deep * 0.6) * (0.6 + q() * 0.8);
    around(at, wide * 1.5, (x) => wave(p, x, from + deep * (to - from), w, colors[i % colors.length], 1 + deep));
  }
}
// The picture of a thing in the water: the same thing upside down, flat and pale.
const mirrored = (p, x, y, paint) => { p.ctx.globalAlpha = 0.28; p.at(x, y, 0, paint, 1, -0.4); p.ctx.globalAlpha = 1; };

function house(p, w, chimney) {
  p.cel(`M${-w} 8 V-18 H${w} V8 Z`, WALL, { w: 0.8, sh: `M${w * 0.3} -20 H${w + 2} V10 H${w * 0.2} Z` });
  for (const x of [-0.55, 0.1]) p.fill(`M${x * w} -13 h${w * 0.3} v9 h${-w * 0.3} Z`, chimney ? '#ffd890' : WALL[1]);
  if (chimney) p.cel(`M${w * 0.4} -24 V-46 H${w * 0.72} V-24 Z`, WALL, { w: 0.8, sh: `M${w * 0.56} -48 H${w} V-20 H${w * 0.56} Z` });
  p.cel(`M${-w - 7} -15 L${-w * 0.55} -39 H${w * 0.6} L${w + 7} -15 Z`, ROOF, { w: 0.8, sh: `M${w * 0.2} -41 H${w + 9} V-13 H${w * 0.35} Z`, hi: `M${-w * 0.8} -21 L${-w * 0.45} -36 H${-w * 0.1} L${-w * 0.4} -21 Z`, inside: () => p.line(`M${-w - 6} -23 H${w + 6} M${-w} -31 H${w}`, ROOF[1], 0.9) });
}
function mill(p) {
  p.cel('M-19 8 L-11 -62 H11 L19 8 Z', WALL, { w: 0.9, sh: 'M2 -64 H14 L22 10 H6 Z', inside: () => { p.fill('M-4 -42 h8 v10 h-8 Z', '#ffd890'); p.line('M-14 -18 L-9 -17 M4 -26 L10 -25 M-11 -50 L-6 -49 M6 -6 L12 -5', WALL[1], 1.2); } });
  p.cel('M-15 -60 C-12 -74 -5 -82 0 -84 C5 -82 12 -74 15 -60 Z', ROOF, { w: 0.9, sh: 'M3 -86 L18 -58 H4 Z' });
}
function chapel(p) { // only the tower still looks out, and it leans
  p.cel('M-13 10 V-58 H13 V10 Z', WALL, { w: 0.9, sh: 'M3 -60 H16 V12 H5 Z', inside: () => { p.fill('M-5 -34 V-44 C-5 -51 5 -51 5 -44 V-34 Z', WALL[0]); p.line('M-13 -24 H13', WALL[1], 1.4); } });
  p.cel('M-17 -56 L0 -92 L17 -56 Z', ROOF, { w: 0.9, sh: 'M0 -94 L20 -54 H4 Z' });
  p.line('M0 -92 V-104', ROOF[0], 1.6); p.fill('M0 -104 L10 -101 L0 -98 Z', '#e09c84');
}
function willow(p, mid, w, lean, seed) {
  around(mid, 130, (x) => {
    const q = random(seed), t = x + lean;
    p.cel(`M${t - w * 0.4} -10 C${x - w * 0.9} 90 ${x - w * 0.2} 170 ${x - w * 1.2} ${G + 4} H${x + w * 1.2} C${x + w * 0.5} 180 ${x + w * 0.1} 90 ${t + w * 0.45} -10 Z`, TRUNK, { w: 0.9, inside() {
      p.fill(`M${t + w * 0.1} -10 C${x - w * 0.2} 90 ${x + w * 0.2} 170 ${x + w * 0.1} ${G + 5} H${x + w * 3} V-10 Z`, TRUNK[2]);
      for (let i = 0; i < 9; i++) { const y = q() * 220, a = x - w * 0.3 + q() * w * 0.6; p.fill(`M${a} ${y} q-3 12 0 24 q2 -12 0 -24 Z`, i % 3 ? TRUNK[1] : TRUNK[4]); }
    } });
  });
}
function strands(p, mid, wide, long, seed) { // long branches that hang down
  around(mid, wide + 20, (x) => {
    const q = random(seed), many = Math.round(wide / 4.2);
    for (let i = 0; i < many; i++) {
      const u = (i / (many - 1)) * 2 - 1, sx = x + u * wide + q() * 5, h = long * (0.62 + q() * 0.5) * (1 - u * u * 0.25), bow = u * 8 + q() * 4;
      const c = i % 4;
      p.line(`M${sx} 0 q${bow * 0.3} ${h * 0.5} ${bow} ${h}`, WILLOW[c > 2 ? 1 : 0], 1.1);
      for (let y = -4; y < h; y += 5.5) {
        const k = y / h, lx = sx + bow * k * k, s = 5.4 * (1 - k * 0.45);
        for (const side of [-1, 1]) p.at(lx, y, side * 0.5, () => p.fill(`M0 0 q${side * s * 0.55} ${s * 0.5} 0 ${s * 1.7} q${-side * s * 0.35} ${-s * 0.8} 0 ${-s * 1.7} Z`, WILLOW[Math.min(4, 1 + ((c + (side > 0 ? 0 : 1) + (k > 0.7 ? 1 : 0)) % 4))]));
      }
    }
  });
}
const cattail = (p, x, y, h, lean, dark) => {
  p.line(`M${x} ${y} Q${x} ${y - h * 0.6} ${x + lean} ${y - h}`, dark ?? PAD[1], 1.8);
  p.line(`M${x + lean} ${y - h + 1} l${lean * 0.12} -9`, dark ? '#3a2436' : '#6a4238', 4.4);
  if (!dark) p.line(`M${x + lean - 0.7} ${y - h} l${lean * 0.12} -7`, '#b07c50', 1.4);
};
const blade = (p, x, y, h, lean, color) => p.fill(`M${x - 1.8} ${y} Q${x + lean * 0.2} ${y - h * 0.6} ${x + lean} ${y - h} Q${x + lean * 0.4 + 2} ${y - h * 0.5} ${x + 1.8} ${y} Z`, color);

const PAINT = {
  sky(p) {
    ['#6f8fc8', '#93a4d2', '#bdb4d4', '#e6c0c8', '#fcd2b4', '#ffe6b8'].forEach((color, i) => {
      let d = `M0 ${HEIGHT} V${i * 32}`;
      for (let x = 0; x < LOOP; x += 80) d += ` q20 ${-7 + (i * x / 80) % 5} 40 0 t40 0`;
      p.fill(i ? `${d} V${HEIGHT} Z` : `M0 0 H${LOOP} V${HEIGHT} H0 Z`, color);
    });
    for (const [r, color] of [[62, '#ffe2ae'], [46, '#ffecc0'], [31, '#fff8dc']]) p.fill(`M${520 - r} 142 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`, color); // the sun has just come up
    for (const [mid, y, s] of [[110, 44, 1], [300, 88, 0.6], [430, 34, 0.7], [660, 66, 0.9], [845, 30, 0.8], [780, 108, 0.5]]) around(mid, 100, (x) => p.at(x, y, 0, () => {
      p.fill('M-80 8 C-70 -2 -50 0 -42 -5 C-34 -16 -14 -17 -6 -8 C6 -18 28 -14 32 -4 C48 -7 66 -1 80 8 C40 11 -40 11 -80 8 Z', '#c89cc0');
      p.fill('M-66 5 C-54 -1 -44 0 -38 -6 C-30 -14 -14 -14 -8 -6 C4 -15 24 -12 28 -3 C40 -5 52 -1 62 4 C30 1 -20 2 -66 5 Z', '#ffd8cc');
    }, s));
  },
  far(p) { // hills and woods in the mist, and where the lake begins
    let d = `M0 ${HEIGHT} V150`;
    for (let x = 0; x < LOOP; x += 240) d += ' c40 -34 70 -40 120 -18 s80 22 120 18';
    p.fill(`${d} V${HEIGHT} Z`, '#b9a8cc');
    for (let i = 0; i < 26; i++) leaves(p, i * 37, 172 - ((i * 37) % 5) * 6, 24, ['#9196bf', '#a3a4c6', '#bdb4cc'], i + 3, 0.8);
    p.fill(`M0 182 H${LOOP} V${HEIGHT} H0 Z`, '#a9b8d0');
    p.fill(`M0 190 H${LOOP} V${HEIGHT} H0 Z`, '#94b8c8');
    waves(p, 90, 184, 215, ['#d8d0dc', '#ffe6c8', '#c0c8d8'], 5, 44);
  },
  village(p) {
    p.fill(`M0 212 q60 -2 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, '#62a0ac');
    const things = [[60, 0, 212, (q) => house(q, 24, true)], [MILLS[0], 0, 212, mill], [292, -0.1, 213, (q) => house(q, 30, false)], [398, 0.09, 214, chapel], [500, 0.05, 212, (q) => house(q, 22, true)], [588, -0.16, 214, (q) => house(q, 27, false)], [MILLS[1], 0, 212, mill], [806, 0.06, 213, (q) => house(q, 32, true)], [906, -0.12, 214, (q) => house(q, 20, false)]];
    for (const [mid, turn, y, paint] of things) around(mid, 60, (x) => {
      mirrored(p, x, y, () => paint(p));
      p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(x - 70, 0, 140, y); p.ctx.clip(); // the rest is under water
      p.at(x, y, turn, () => paint(p));
      p.ctx.restore();
      wave(p, x - 42, y, 84, '#cfe8e2', 2);
    });
    for (const x of [130, 246, 452, 640, 752, 862]) leaves(p, x, 211, 12, ['#3e7c80', '#549484', '#7cb08c'], x, 1);
    waves(p, 120, 218, 262, ['#8cc4c4', '#4a8898', '#ffe0c0', '#7ab4b8'], 9, 40);
  },
  trees(p) {
    const trees = [[96, 24, -8], [404, 30, 10], [742, 26, -6]];
    trees.forEach(([x, w, lean], i) => willow(p, x, w, lean, i + 5));
    trees.forEach(([x, , lean], i) => {
      for (const [dx, y, r] of [[-76, -6, 34], [76, -6, 36], [-34, 0, 34], [38, 0, 36], [0, -8, 48]]) leaves(p, x + lean + dx, y, r, WILLOW, i * 41 + r, 1.1);
      strands(p, x + lean - 58, 42, [138, 118, 150][i], i * 7 + 3); strands(p, x + lean + 56, 46, [112, 146, 124][i], i * 7 + 4); strands(p, x + lean, 26, 66, i * 7 + 5);
    });
    for (const [x, r] of [[60, 18], [128, 14], [372, 17], [440, 20], [716, 16], [776, 19]]) leaves(p, x, G - r * 0.35, r, WILLOW, x, 1.2);
    p.ctx.globalCompositeOperation = 'source-atop'; // morning mist, so the fight in front stands out
    p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, 'rgba(170,190,205,.3)');
  },
  road(p) {
    const q = random(77);
    for (let i = 0; i < 46; i++) { // reeds behind the path
      const at = [30, 60, 250, 280, 330, 560, 590, 640, 850, 880][i % 10] + q() * 26, h = 16 + q() * 26, lean = q() * 10 - 5;
      around(at, 20, (x) => blade(p, x, G + 4, h, lean, PAD[1 + (i % 3)]));
    }
    for (const [at, h, lean] of [[44, 42, 3], [262, 38, -3], [276, 48, 2], [572, 40, 4], [604, 46, -2], [866, 44, 3]]) around(at, 20, (x) => cattail(p, x, G + 4, h, lean));
    p.fill(`M0 ${G - 1} H${LOOP} V${HEIGHT} H0 Z`, '#2f7484');
    p.fill(`M0 ${G + 28} q40 -4 80 0 ${'t80 0 '.repeat(LOOP / 80 - 1)} V${HEIGHT} H0 Z`, '#286274');
    waves(p, 80, G + 25, G + 52, ['#4a96a0', '#7cc0bc', '#1f5268'], 21, 34);
    for (const mid of [200, 520, 840]) around(mid, 40, (x) => p.at(x, G, 0, () => { // posts with green lamps
      p.cel('M-3.600 24 L-3 -88 H3 L3.600 24 Z', POST, { sh: 'M.4 -90 H6 V26 H.4 Z' });
      p.cel('M-5 -86 C2 -97 -20 -101 -26 -90 L-23 -88 C-19 -94 -8 -93 -3 -84 Z', POST, { sh: 'M-22 -94 H4 V-84 H-10 Z' });
      p.line('M-24 -89 V-83', POST[0], 1.8);
      p.fill('M-41 -70 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0 Z', 'rgba(200,255,150,.22)');
      p.cel('M-32 -80 H-16 L-18 -60 H-30 Z', GLASS, { sh: 'M-22 -82 H-14 V-58 H-23 Z', hi: 'M-30 -78 H-26 L-27 -63 H-28.500 Z' });
      p.cel('M-34 -79 C-31 -87 -17 -87 -14 -79 Z M-31 -61 H-17 V-57 H-31 Z', POST, { sh: 'M-22 -88 H-12 V-55 H-22 Z' });
      p.line('M-4 -40 C2 -37 4 -37 4 -34 M-4 -36 C2 -33 4 -33 4 -30', '#d8b888', 1.8);
    }));
    p.fill(`M0 ${G + 17} H${LOOP} V${G + 27} H0 Z`, '#1d4456'); // shadow under the path
    for (let i = 0; i < 12; i++) p.cel(`M${i * 80 + 32} ${G + 14} H${i * 80 + 41} V${G + 34} H${i * 80 + 32} Z`, PLANK, { w: 0.9, sh: `M${i * 80 + 37} ${G + 12} H${i * 80 + 43} V${G + 36} H${i * 80 + 37} Z` });
    let at = 0;
    for (let i = 0; i < 40; i++) { // forty planks
      const w = 24, down = (i * 7) % 3, tone = (i * 5) % 4;
      const cols = tone === 3 ? [PLANK[0], PLANK[1], '#7c584a', '#a67c5a', '#d8b080'] : tone === 1 ? [PLANK[0], PLANK[1], '#94705a', '#c89c70', '#f0d09c'] : PLANK;
      p.cel(`M${at + 0.8} ${G + down} H${at + w - 0.8} V${G + 13 + down} H${at + 0.8} Z`, cols, { w: 0.8, inside: () => p.line(`M${at + 4} ${G + 5 + down} h9 M${at + 11} ${G + 9 + down} h8`, cols[2], 1) });
      p.cel(`M${at + 0.8} ${G + 13 + down} H${at + w - 0.8} V${G + 18 + down} H${at + 0.8} Z`, [cols[0], cols[1], cols[1], cols[2], cols[3]], { w: 0.8 });
      p.fill(`M${at + 3} ${G + 2.500 + down} h1.600 v1.600 h-1.600 Z M${at + w - 5} ${G + 2.500 + down} h1.600 v1.600 h-1.600 Z`, PLANK[0]);
      at += w;
    }
    for (const [mid, w] of [[90, 26], [316, 32], [446, 20], [664, 30], [780, 22], [930, 24]]) around(mid, 40, (x) => { // moss that grew over the edge
      p.cel(`M${x - w} ${G - 1} C${x - w * 0.5} ${G - 5} ${x + w * 0.5} ${G - 5} ${x + w} ${G - 1} C${x + w * 0.9} ${G + 6} ${x + w * 0.7} ${G + 7} ${x + w * 0.6} ${G + 2} C${x + w * 0.4} ${G + 12} ${x + w * 0.1} ${G + 11} ${x} ${G + 3} C${x - w * 0.2} ${G + 9} ${x - w * 0.5} ${G + 9} ${x - w * 0.55} ${G + 2} C${x - w * 0.8} ${G + 6} ${x - w} ${G + 4} ${x - w} ${G - 1} Z`, PAD, { w: 0.8, sh: `M${x} ${G + 1} H${x + w + 2} V${G + 14} H${x - w} V${G + 4} Z` });
    });
    for (const [mid, y, r, flower] of [[70, 42, 15, 1], [104, 48, 10, 0], [236, 44, 12, 0], [368, 40, 14, 1], [402, 47, 11, 0], [480, 43, 9, 0], [566, 46, 15, 0], [622, 40, 11, 1], [730, 47, 13, 0], [806, 41, 12, 0], [884, 45, 15, 1], [920, 40, 9, 0]]) around(mid, 30, (x) => {
      p.cel(`M${x} ${G + y} L${x + r} ${G + y - 2.500} C${x + r * 0.8} ${G + y - r * 0.42} ${x - r * 0.8} ${G + y - r * 0.42} ${x - r} ${G + y} C${x - r * 0.8} ${G + y + r * 0.4} ${x + r * 0.8} ${G + y + r * 0.4} ${x + r} ${G + y + 1} Z`, PAD, { w: 0.9, sh: `M${x - r} ${G + y + 1} H${x + r + 1} V${G + y + r} H${x - r} Z` });
      if (flower) for (const a of [-1.1, 1.1, -0.55, 0.55, 0]) p.at(x - 2, G + y - 2, a, () => p.cel('M0 0 C-4 -3 -3.500 -8 0 -11 C3.500 -8 4 -3 0 0 Z', ['#8a2c62', '#d05a90', '#ff9cc0', '#ffd0e0', '#fff'], { w: 0.7, sh: 'M0 0 V-12 H5 V0 Z' }));
    });
  },
  front(p) { // dark reeds close to the eye
    const q = random(31);
    for (const mid of [40, 215, 400, 545, 700, 870]) for (let i = 0; i < 9; i++) {
      const dx = (i - 4) * 5 + q() * 4, h = 20 + q() * 20, lean = (i - 4) * 2.4;
      around(mid + dx, 50, (x) => (i % 4 === 2 ? cattail(p, x, HEIGHT + 3, h, lean, '#17404c') : blade(p, x, HEIGHT + 3, h, lean * 1.5, i % 2 ? '#123440' : '#1c4c54')));
    }
  },
};
const { lay, forget } = scenery({
  sky: [PAINT.sky, 0, 0.02, 0.6], far: [PAINT.far, 90, 0.1, 0.6], village: [PAINT.village, 90, 0.25], trees: [PAINT.trees, 0, 0.6], road: [PAINT.road, 140, 1], front: [PAINT.front, 235, 1.3],
});
export const forgetMeadow = forget;

export function drawMeadow(ctx, width, height, ground, camera, time, calm = false) {
  for (const name of ['sky', 'far', 'village']) lay(ctx, name, width, camera);
  const m = ctx.getTransform(); // the sails move in whole dots, like the tower behind them
  const by = Math.round(((camera * 0.25) % LOOP) * m.a) / m.a;
  for (const at of MILLS) for (let x = at - by - LOOP; x < width + 60; x += LOOP) if (x > -60) { // the sails still turn
    ctx.save();
    ctx.translate(x, MILL_TOP + 16);
    ctx.rotate((calm ? 0 : time * 0.22) + at);
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = k % 2 ? '#ecd2c4' : '#d8b8b8'; ctx.fillRect(1.5, -43, 9, 32);
      ctx.strokeStyle = ROOF[0]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -45); ctx.stroke();
    }
    ctx.restore();
  }
  lay(ctx, 'trees', width, camera);
  lay(ctx, 'road', width, camera);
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
    const light = 0.45 + 0.4 * Math.sin(time * 1.9 + i * 1.7);
    ctx.globalAlpha = Math.max(0, light) * 0.35;
    ctx.fillStyle = '#d4ff9c';
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fill();
    ctx.globalAlpha = Math.max(0, light);
    ctx.fillStyle = '#f8ffd8';
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
  }
  ctx.restore();
}
