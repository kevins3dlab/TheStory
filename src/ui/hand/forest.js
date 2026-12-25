// The Lantern Road by day, painted by hand: a forest in layers. Far layers move slower than near ones.
// Each layer is painted once as a strip that fits onto its own end, and then only moved.
import { pen } from './pen.js';

const LOOP = 960; // how long a strip is
const HEIGHT = 300;
const G = 246; // where the ground begins
const BARK = ['#2c1c30', '#4a2e3c', '#6e4844', '#96684e', '#c4926a'];
const LEAVES = ['#123a34', '#1f6048', '#3a8c4c', '#77bd4c', '#cbe573'];
const LAMP = ['#5e2c1c', '#a0522a', '#f0a030', '#ffd45e', '#fff6c0'];

// The same start always gives the same "random" numbers, so a tree looks the same every time.
const random = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// Near the end of the strip a thing is painted at both ends, so nobody sees where it begins again.
function around(x, wide, paint) {
  for (const by of [-LOOP, 0, LOOP]) if (x + by > -wide && x + by < LOOP + wide) paint(x + by);
}

// A cloud of leaves: many small dabs from dark to light. The light comes from the upper left.
function leaves(p, mid, y, r, cols, seed, many = 1) {
  around(mid, r * 1.5, (x) => {
    const q = random(seed);
    cols.forEach((color, i) => {
      const wide = r * (1 - i * 0.17);
      const cx = x - r * 0.13 * i;
      const cy = y - r * 0.15 * i;
      if (i === 0) p.fill(`M${cx - wide * 0.95} ${cy} a${wide * 0.95} ${wide * 0.74} 0 1 0 ${wide * 1.9} 0 a${wide * 0.95} ${wide * 0.74} 0 1 0 ${-wide * 1.9} 0 Z`, color);
      for (let j = 0; j < r * (1.5 - i * 0.2) * many; j++) {
        const a = q() * 6.283;
        const d = Math.sqrt(q()) * wide * (i ? 1 : 1.05);
        const s = (i ? 3.4 : 5) * (0.7 + q() * 0.6) * Math.min(1.3, r / 26);
        p.at(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.78, a * 0.4 + 0.6 + q() * 0.7, () => p.fill(`M${-s} 0 Q${-s * 0.2} ${-s * 0.8} ${s} 0 Q${-s * 0.2} ${s * 0.8} ${-s} 0 Z`, color));
      }
    });
  });
}

function trunk(p, mid, w, lean, seed) {
  around(mid, w * 2 + 20, (x) => {
    const q = random(seed);
    const top = -10;
    const base = G + 4;
    const t = x + lean;
    p.cel(`M${t - w * 0.42} ${top} C${x - w * 0.5} ${base - 90} ${x - w * 0.55} ${base - 30} ${x - w * 1.15} ${base} H${x + w * 1.2} C${x + w * 0.6} ${base - 30} ${x + w * 0.5} ${base - 90} ${t + w * 0.42} ${top} Z`, BARK, { w: 0.9, inside() {
      p.fill(`M${t + w * 0.05} ${top} C${x + w * 0.1} ${base - 80} ${x} ${base - 30} ${x + w * 0.2} ${base + 5} H${x + w * 2} V${top} Z`, BARK[2]);
      p.fill(`M${t + w * 0.3} ${top} C${x + w * 0.3} ${base - 80} ${x + w * 0.25} ${base - 20} ${x + w * 0.8} ${base + 5} H${x + w * 2} V${top} Z`, BARK[1]);
      for (let i = 0; i < 13; i++) {
        const a = x - w * 0.4 + q() * w * 0.8 + lean * 0.4;
        const y = top + q() * (base - top);
        const h = 10 + q() * 26;
        p.fill(`M${a} ${y} Q${a - 2.5} ${y + h * 0.5} ${a + 0.5} ${y + h} Q${a + 1.5} ${y + h * 0.5} ${a} ${y} Z`, i % 3 ? BARK[1] : BARK[4]);
      }
    } });
  });
}

const LAYERS = {
  sky(p) {
    ['#5fb6c9', '#7cc8cd', '#a0dacd', '#c6e8c8', '#eaf0c2'].forEach((color, i) => { // broad steps, like brush strokes
      let d = `M0 ${HEIGHT} V${i * 38}`;
      for (let x = 0; x < LOOP; x += 80) d += ` q20 ${-8 + (i * x / 80) % 5} 40 0 t40 0`;
      p.fill(i ? `${d} V${HEIGHT} Z` : `M0 0 H${LOOP} V${HEIGHT} H0 Z`, color);
    });
    for (const [mid, y, s] of [[90, 34, 0.7], [310, 56, 1], [470, 92, 0.5], [640, 30, 0.85], [860, 72, 0.7]]) around(mid, 60, (x) => p.at(x, y, 0, () => {
      p.fill('M-46 10 C-52 0 -38 -8 -30 -4 C-28 -18 -8 -20 -4 -8 C4 -22 26 -16 24 -3 C36 -8 48 2 42 10 Z', '#dff2e4');
      p.fill('M-34 4 C-30 -2 -26 -2 -22 0 C-22 -14 -10 -15 -6 -4 C2 -17 20 -13 20 0 C10 -3 0 4 -10 1 C-18 6 -28 2 -34 4 Z', '#fffdf0');
    }, s));
  },
  far(p) { // woods that are blue with distance
    p.fill(`M0 166 H${LOOP} V${HEIGHT} H0 Z`, '#6db3a8');
    for (let i = 0; i < 24; i++) leaves(p, i * 40, 168 - ((i * 37) % 5) * 9, 34, ['#6db3a8', '#7fc2ab', '#97d0ae'], i + 3, 0.8);
  },
  woods(p) {
    p.fill(`M0 201 H${LOOP} V${HEIGHT} H0 Z`, '#4a9a82');
    for (let i = 0; i < 20; i++) leaves(p, i * 48, 203 - ((i * 29) % 4) * 8, 33, ['#4a9a82', '#5fae83', '#83c486', '#a8d88a'], i + 40, 0.9);
    for (const [mid, seed] of [[210, 3], [690, 8]]) around(mid, 60, (x) => p.at(x, 214, 0, () => { // a hut of the lantern keepers, far away
      const lit = seed > 5;
      p.cel('M-19 0 V-24 H19 V0 Z', ['#5c4a50', '#a08478', '#c8ac90', '#ecd8b0', '#fff4d8'], { w: 0.8, sh: 'M6 -26 H22 V2 H6 Z' });
      p.cel('M-26 -22 L-2 -46 L25 -22 Z', ['#5a2a38', '#8a3c44', '#b45850', '#dc8062', '#ffb48a'], { w: 0.8, sh: 'M-2 -48 L28 -20 H4 Z' });
      p.fill('M-12 -17 h8 v9 h-8 Z M7 -15 h7 v15 h-7 Z', lit ? '#ffe08a' : '#7a5450');
    }));
    for (let i = 0; i < 12; i++) leaves(p, i * 80 + 20, 226, 24, ['#3f8f7c', '#54a67c', '#79be7c'], i + 80, 0.9);
  },
  trees(p) { // the near trees, whose tops are above the picture
    const trees = [[70, 38, -8], [262, 26, 9], [452, 34, 6], [668, 42, -10], [858, 28, 7]];
    trees.forEach(([x, w, lean], i) => trunk(p, x, w, lean, i + 5));
    trees.forEach(([x, w, lean], i) => {
      const tall = w / 38;
      for (const [dx, y, r] of [[-46, 14, 40], [44, 18, 34], [-4, 0, 50], [22, 30, 24]]) leaves(p, x + lean + dx * tall, y * tall, r * tall, LEAVES, i * 41 + Math.round(r), 1.15);
    });
    for (const [x, r] of [[20, 24], [128, 18], [212, 17], [318, 21], [400, 20], [512, 23], [596, 17], [736, 24], [802, 18], [914, 21]]) leaves(p, x, G + 3 - r * 0.45, r, LEAVES, x, 1.2);
    p.ctx.globalCompositeOperation = 'source-atop'; // a little haze, so the fight in front stands out
    p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, 'rgba(150,205,195,.24)');
  },
  road(p) { // what the squad walks on, with the lanterns of the keepers
    for (const mid of [150, 470, 790]) around(mid, 40, (x) => p.at(x, G, 0, () => {
      p.cel('M-3 2 L-2.4 -92 H2.4 L3 2 Z', BARK, { sh: 'M.3 -94 H5 V4 H.3 Z' });
      p.cel('M-3.500 -90 C6 -101 22 -99 26 -88 L23 -86.500 C19 -94 8 -94 -1 -86 Z', BARK, { sh: 'M4 -90 C12 -95 20 -92 24 -85 L28 -88 V-82 H2 Z' });
      p.cel('M2 -70 L14 -83 L15.500 -81 L2.500 -66 Z', BARK, { w: 0.9 });
      p.cel('M14 -82 H33 L30 -59 H17 Z', LAMP, { sh: 'M26 -84 H36 V-56 H24 Z', hi: 'M17.500 -79 H22 L21 -62 H19 Z' });
      p.cel('M11 -81 C15 -90 32 -90 36 -81 Z M15 -60 H32 V-56 H15 Z', BARK, { sh: 'M25 -92 H38 V-54 H25 Z' });
      p.cel('M-8 3 C-8 -5 -3 -7 0 -6 C5 -8 9 -4 8 3 Z', ['#4e2c2c', '#7d5a58', '#a88a80', '#d3b8a0', '#f0dcc0'], { w: 0.8, sh: 'M1 -9 H10 V5 H-2 Z' });
    }));
    const q = random(77);
    p.fill(`M0 ${G + 6} H${LOOP} V${HEIGHT} H0 Z`, '#8a5a42');
    p.fill(`M0 ${G + 30} q40 -5 80 0 ${'t80 0 '.repeat(LOOP / 80 - 1)} V${HEIGHT} H0 Z`, '#744636');
    for (let i = 0; i < 100; i++) {
      const at = q() * LOOP;
      const y = G + 16 + q() * 38;
      around(at, 20, (x) => p.fill(`M${x} ${y} q7 -3.5 13 0 q-5 3.5 -13 0 Z`, i % 2 ? '#744636' : '#a57150'));
    }
    for (let i = 0; i < 28; i++) {
      const at = i * (LOOP / 28) + q() * 16;
      const y = G + 27 + q() * 22;
      const s = 3 + q() * 4;
      around(at, 12, (x) => p.cel(`M${x - s} ${y + s * 0.7} C${x - s * 1.3} ${y - s * 0.6} ${x - s * 0.3} ${y - s} ${x + s * 0.4} ${y - s * 0.8} C${x + s * 1.4} ${y - s * 0.3} ${x + s * 1.2} ${y + s * 0.6} ${x + s * 0.8} ${y + s * 0.8} Z`, ['#4e2c2c', '#7d5a58', '#a88a80', '#d3b8a0', '#f0dcc0'], { w: 0.7, sh: `M${x} ${y - s * 2} L${x + s * 2} ${y - s} V${y + s} H${x - s} Z` }));
    }
    const hang = (deep, color, seed) => { // thick grass that hangs over the earth
      const r = random(seed);
      const many = 104;
      const w = LOOP / many;
      let d = `M0 ${G - 3} H${LOOP} V${G + deep}`;
      for (let i = 0; i < many; i++) { const h = 4 + r() * 7; d += ` q${-w * 0.15} ${h} ${-w * 0.5} ${h} q${-w * 0.35} 0 ${-w * 0.5} ${-h}`; }
      p.fill(`${d} Z`, color);
    };
    hang(13, '#5b3233', 4); hang(10, '#1f6048', 4); hang(7, '#3a8c4c', 8); hang(2.5, '#77bd4c', 12);
    for (let i = 0; i < 300; i++) {
      const at = q() * LOOP;
      const h = 3 + q() * 5;
      const t = q() * 4 - 2;
      around(at, 6, (x) => p.fill(`M${x - 1.4} ${G} Q${x + t * 0.3} ${G - h * 0.6} ${x + t} ${G - h} Q${x + t * 0.3 + 1.4} ${G - h * 0.5} ${x + 1.4} ${G} Z`, LEAVES[2 + (i % 3)]));
    }
    [40, 96, 214, 262, 330, 402, 436, 560, 616, 700, 742, 880, 928].forEach((x, i) => {
      p.line(`M${x} ${G} q1 -4 0 -8`, '#1f6048', 1.1);
      for (let k = 0; k < 5; k++) p.at(x, G - 9, k * 1.257, () => p.fill('M0 -.6 q-2 -3 0 -4.2 q2 1.2 0 4.2', i % 2 ? '#ffb0a0' : '#fff4d8'));
      p.fill(`M${x - 1.1} ${G - 9} a1.1 1.1 0 1 0 2.2 0 a1.1 1.1 0 1 0 -2.2 0`, '#f0a030');
    });
  },
  front(p) { // dark leaves close to the eye
    for (const [mid, s, turn] of [[60, 1, 0], [250, 0.8, 0.2], [395, 1.1, -0.1], [590, 0.85, 0.1], [745, 1.05, -0.2], [900, 0.8, 0.1]]) around(mid, 60, (x) => p.at(x, HEIGHT + 5, turn, () => {
      for (const [a, long, color] of [[-1.05, 34, '#123a34'], [1.05, 36, '#123a34'], [-0.55, 38, '#17503f'], [0.6, 36, '#17503f'], [0, 34, '#1f6048']]) p.at(0, 0, a, () => { p.fill(`M-4 0 C-9 ${-long * 0.4} -5 ${-long * 0.8} 0 ${-long} C5 ${-long * 0.8} 9 ${-long * 0.4} 4 0 Z`, color); p.line(`M0 0 V${-long * 0.8}`, '#0e2e2c', 0.9); });
    }, s));
  },
};
const TOP = { sky: 0, far: 90, woods: 130, trees: 0, road: 140, front: 245 }; // where a strip begins, so no memory is spent on air
const SPEED = { sky: 0.02, far: 0.1, woods: 0.25, trees: 0.6, road: 1, front: 1.3 };

let strips = {};
let sharp = 0; // how fine the strips are
let wanted = 0; // how fine they should be, and since when
let since = 0;
export function forgetForest() {
  for (const old of Object.values(strips)) old.width = old.height = 0; // some phones only give the memory back this way
  strips = {};
}
function strip(name, scale) {
  if (wanted !== scale) [wanted, since] = [scale, performance.now()];
  // While somebody pulls at the window, the old strips are stretched. They are painted again when it stays the same.
  if (sharp !== wanted && (!strips[name] || performance.now() - since > 300)) {
    forgetForest();
    sharp = wanted;
  }
  if (strips[name]) return strips[name];
  const detail = name === 'sky' || name === 'far' ? sharp * 0.6 : sharp; // soft and far away
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(LOOP * detail), height: Math.ceil((HEIGHT - TOP[name]) * detail) });
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / LOOP, 0, 0, detail, 0, -TOP[name] * detail);
  LAYERS[name](pen(ctx));
  canvas.addEventListener('contextrestored', () => { if (strips[name] === canvas) delete strips[name]; });
  return (strips[name] = canvas);
}
function lay(ctx, name, width, camera) {
  const m = ctx.getTransform();
  const picture = strip(name, Math.min(2.5, Math.max(1, Math.ceil(m.a * 4) / 4)));
  const by = Math.round(((camera * SPEED[name]) % LOOP) * m.a) / m.a; // whole dots, so nothing trembles
  for (let x = -by; x < width; x += LOOP) if (x + LOOP > 0) ctx.drawImage(picture, x, TOP[name], LOOP + 0.5, HEIGHT - TOP[name]);
}

export function drawForest(ctx, width, height, ground, camera) {
  for (const name of ['sky', 'far', 'woods', 'trees', 'road']) lay(ctx, name, width, camera);
}

// In front of the fight: big leaves at the lower edge, and small leaves that sail down.
export function drawForestFront(ctx, width, height, camera, time, calm = false) {
  lay(ctx, 'front', width, camera);
  if (calm) return; // for people who asked for less motion
  for (let i = 0; i < 7; i++) {
    const fall = (time * (0.05 + (i % 3) * 0.012) + i * 0.37) % 1;
    const wide = width + 60;
    const x = ((((i * 173 - camera * 0.9 + Math.sin(time * 0.9 + i * 2) * 16 - fall * 70) % wide) + wide) % wide) - 30;
    ctx.save();
    ctx.translate(x, 20 + fall * 215);
    ctx.rotate(Math.sin(time * 1.3 + i) * 1.1);
    ctx.globalAlpha = Math.min(1, fall * 8, (1 - fall) * 8) * 0.85;
    ctx.fillStyle = ['#cbe573', '#ffd45e', '#a3d47f'][i % 3];
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-1, -4, 5, 0); ctx.quadraticCurveTo(-1, 4, -5, 0); ctx.fill();
    ctx.restore();
  }
}
