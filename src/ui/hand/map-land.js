// The land behind the path on the Map page, one painting for each area. It is calm in the middle, because the stages stand on it.
import { pen } from './pen.js';
import { random } from './scenery.js';
import { BRASS, GREEN, RED, SLATE, STONE, WOOD } from './town-kit.js';

const LOOKS = [
  { ground: ['#2f6a58', '#3b7d5c', '#285a56'], tree: ['#0f2f36', '#1a5248', '#2a7654', '#4a9e58', '#a4d86c'], kind: 'pine', water: null },
  { ground: ['#3c8a78', '#52a37c', '#2f7674'], tree: ['#143a30', '#206046', '#36884a', '#6ab44a', '#c2e272'], kind: 'reed', water: ['#1c5a78', '#2f86a4', '#74c8d4'] },
  { ground: ['#8a4848', '#a45c4c', '#743c4a'], tree: ['#3a1430', '#7a2438', '#b83c38', '#e8703c', '#ffb85c'], kind: 'round', water: ['#7a2418', '#f07028', '#ffd05a'] },
];

const n = (v) => v.toFixed(1);
const patch = (x, y, w, h) => `M${n(x - w)} ${n(y)} C${n(x - w)} ${n(y - h)} ${n(x - w * 0.3)} ${n(y - h * 1.2)} ${n(x + w * 0.2)} ${n(y - h)} C${n(x + w * 0.8)} ${n(y - h * 0.9)} ${n(x + w)} ${n(y - h * 0.4)} ${n(x + w)} ${n(y)} C${n(x + w)} ${n(y + h * 0.8)} ${n(x + w * 0.2)} ${n(y + h)} ${n(x - w * 0.3)} ${n(y + h * 0.8)} C${n(x - w * 0.8)} ${n(y + h * 0.8)} ${n(x - w)} ${n(y + h * 0.5)} ${n(x - w)} ${n(y)} Z`;

function plant(p, x, y, size, { kind, tree }) {
  p.at(x, y, 0, () => {
    p.fill('M-11 1 a11 4 0 1 0 22 0 a11 4 0 1 0 -22 0 Z', 'rgba(20,16,44,.28)');
    if (kind === 'reed') {
      for (const [a, h] of [[-5, 17], [0, 23], [5, 15]]) { p.line(`M${a} 1 Q${a} ${n(-h / 2)} ${a + 1} ${-h}`, tree[2], 2.2); p.cel(`M${a - 1.500} ${-h - 4} h5 v8 h-5 Z`, WOOD, { w: 1 }); }
      return;
    }
    p.cel('M-2.500 2 L-2 -10 H2 L2.500 2 Z', WOOD, { w: 1.1 });
    if (kind === 'pine') for (const [b, w, h] of [[-5, 12, 14], [-14, 9, 12], [-21, 6, 11]]) p.cel(`M${-w} ${b} L0 ${b - h} L${w} ${b} Q0 ${b + 4} ${-w} ${b} Z`, tree, { w: 1.1, sh: `M1 ${b - h} L${n(w * 0.2)} ${b + 4} H${w + 2} V${b - h} Z` });
    else p.cel('M-12 -10 C-17 -16 -13 -23 -8 -23 C-8 -31 5 -33 8 -25 C14 -25 17 -15 12 -10 C6 -5 -6 -5 -12 -10 Z', tree, { w: 1.2, sh: 'M-14 -12 C-4 -8 6 -12 9 -26 H18 V-3 H-14 Z', hi: 'M-8 -21 C-7 -28 1 -30 4 -26 C0 -26 -4 -24 -8 -21 Z' });
  }, size);
}

const THINGS = [
  (p) => { // a lantern on a post
    p.cel('M-1.500 2 V-20 H1.500 V2 Z', WOOD, { w: 1.1 }); p.fill('M-13 -20 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 Z', 'rgba(255,214,110,.28)');
    p.cel('M-5 -26 H5 L4 -14 H-4 Z', BRASS, { w: 1.2 }); p.cel('M-7 -26 L0 -32 L7 -26 Z', RED, { w: 1.2 });
  },
  (p) => { // a pillar that sank
    p.cel('M-6 2 L-5 -20 H5 L6 2 Z', STONE, { w: 1.2, sh: 'M1 -22 H8 V4 H1 Z' }); p.cel('M-8 -20 H8 L6 -25 L1 -23 L-3 -27 L-7 -24 Z', STONE, { w: 1.2 }); p.cel('M-8 3 C-6 -2 6 -2 8 3 Z', GREEN, { w: 1 });
  },
  (p) => { // a kiln with fire
    p.cel('M-13 2 C-14 -12 -7 -20 0 -20 C7 -20 14 -12 13 2 Z', SLATE, { w: 1.3, sh: 'M3 -21 C6 -10 4 0 2 4 H16 V-21 Z' }); p.fill('M-6 2 V-5 C-6 -12 6 -12 6 -5 V2 Z', '#ffb03c'); p.fill('M-3 2 C-4 -4 0 -4 0 -9 C3 -5 4 -2 3 2 Z', '#fff0a0');
  },
];

// The picture is stretched over the whole path, so it is painted in the size it has there. road: how far a point is from the path, so nothing stands on it.
export function drawMapLand(ctx, width, height, area, fromRoad) {
  const look = LOOKS[(area - 1) % LOOKS.length];
  const p = pen(ctx), r = random(area * 7919);
  ctx.fillStyle = look.ground[0]; ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 26; i++) p.fill(patch(r() * width, r() * height, 30 + r() * 70, 12 + r() * 22), look.ground[1 + (i % 2)]);
  if (look.water) for (const [x, y, w, h] of [[0.5, 0.42, 0.17, 0.1], [0.08, 0.46, 0.1, 0.08]]) {
    const d = patch(x * width, y * height, w * width, h * height);
    p.line(d, '#1a1230', 5); p.fill(d, look.water[0]);
    p.fill(patch(x * width, y * height + 2, w * width * 0.9, h * height * 0.72), look.water[1]);
    p.fill(patch(x * width - w * width * 0.25, y * height - 2, w * width * 0.3, 2.5), look.water[2]);
  }
  const free = (x, y) => fromRoad((x / width) * 100, ((y - 12) / height) * 100, width, height) > 40 && !(look.water && y > height * 0.28 && y < height * 0.58 && x < width * 0.7);
  const stands = [];
  for (let i = 0; i < 260 && stands.length < width / 14; i++) {
    const [x, y] = [r() * width, 26 + r() * (height - 28)];
    if (free(x, y) && stands.every(([a, b]) => Math.hypot(a - x, (b - y) * 1.6) > 22)) stands.push([x, y, r()]);
  }
  stands.sort((a, b) => a[1] - b[1]).forEach(([x, y, k], i) => (i % 7 === 3 ? p.at(x, y, 0, () => THINGS[(area - 1) % THINGS.length](p), 0.95) : plant(p, x, y, 0.75 + k * 0.4, look)));
}
