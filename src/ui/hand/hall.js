// The hall of the Drowned Bell, painted by hand: a sunken tower with high windows, broken pillars and cold lanterns. Water stands on the floor.
import { around, G, HEIGHT, LOOP, random, scenery } from './scenery.js';
import { glow } from '../sprites.js';

const WALL = ['#12243e', '#1c3a58', '#285470', '#38708a', '#5c9cac'];
const PILLAR = ['#10203a', '#26405e', '#3e6480', '#6492a4', '#a8d4d0'];
const FLOOR = ['#14283e', '#2c4c62', '#4c7884', '#7cacac', '#c4e8dc'];
const WEED = ['#123a38', '#1e5c4c', '#348a5c', '#62b86c', '#b4e48c'];
const BRONZE = ['#2a2030', '#5c4a3c', '#8c7044', '#bc9c58', '#ecd894'];
const LAMPS = [[118, 92], [438, 74], [760, 100]]; // on the layer of the pillars: place, height

const arch = (x, top, low, w) => `M${x - w} ${low} V${top + w} C${x - w} ${top + w * 0.3} ${x - w * 0.5} ${top - w * 0.25} ${x} ${top - w * 0.6} C${x + w * 0.5} ${top - w * 0.25} ${x + w} ${top + w * 0.3} ${x + w} ${top + w} V${low} Z`;
const weed = (p, x, y, long, seed) => { // hangs down
  const q = random(seed);
  for (let i = 0; i < 3; i++) {
    const a = x + (i - 1) * 6, h = long * (0.6 + q() * 0.5);
    p.cel(`M${a - 2.500} ${y} C${a - 7} ${y + h * 0.35} ${a + 4} ${y + h * 0.6} ${a - 2} ${y + h} C${a + 9} ${y + h * 0.65} ${a - 1} ${y + h * 0.35} ${a + 3} ${y} Z`, WEED, { w: 0.8, sh: `M${a + 1} ${y - 2} C${a - 2} ${y + h * 0.4} ${a + 6} ${y + h * 0.6} ${a} ${y + h + 2} H${a + 14} V${y - 2} Z` });
  }
};

const PAINT = {
  wall(p) {
    p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, WALL[1]);
    p.fill(`M0 70 q60 -14 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, '#21466a');
    p.fill(`M0 150 q60 -14 120 0 ${'t120 0 '.repeat(7)} V${HEIGHT} H0 Z`, WALL[2]);
    const q = random(77);
    for (let y = 6, row = 0; y < 250; y += 18, row++) for (let x = (row % 2) * 16; x < LOOP; x += 34) { // some stones stand out
      const c = q();
      if (c < 0.3 && x + 31 < LOOP) p.fill(`M${x + 2} ${y + 3} L${x + 5} ${y} H${x + 28} L${x + 31} ${y + 3} V${y + 13} L${x + 28} ${y + 15} H${x + 4} L${x + 2} ${y + 13} Z`, c < 0.15 ? 'rgba(18,36,62,.38)' : 'rgba(104,170,186,.2)');
    }
    for (const mid of [120, 360, 600, 840]) { // high windows with the moon behind them
      p.line(arch(mid, 44, 158, 34), WALL[0], 15); p.line(arch(mid, 44, 158, 34), WALL[3], 11); p.line(arch(mid, 42, 158, 38), WALL[4], 1.8);
      p.fill(arch(mid, 44, 158, 34), '#7fd0d8');
      p.ctx.save(); p.ctx.clip(new Path2D(arch(mid, 44, 158, 34)));
      p.fill(`M${mid - 40} 0 H${mid + 40} V74 q-20 12 -40 2 t-40 4 Z`, '#b8f0e8');
      if (mid === 360 || mid === 840) { p.fill(`M${mid - 14} 78 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0 Z`, '#f4fff0'); p.fill(`M${mid - 3} 72 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 Z M${mid + 9} 86 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z`, '#d4f4e4'); }
      p.fill(`M${mid - 40} 140 q14 -16 28 -5 q12 -16 26 -3 q12 -10 28 6 V170 H${mid - 40} Z`, '#4fa4b4');
      p.ctx.restore();
      p.line(`M${mid} 22 V158 M${mid - 34} 84 H${mid + 34} M${mid - 34} 122 H${mid + 34}`, WALL[0], 3.6);
      p.cel(`M${mid - 46} 156 H${mid + 46} L${mid + 42} 168 H${mid - 42} Z`, WALL, { w: 1, sh: `M${mid - 48} 163 H${mid + 48} V170 H${mid - 48} Z` });
      weed(p, mid - 26, 166, 34, mid); 
    }
    for (const mid of [240, 720]) p.at(mid, 0, 0, () => { // chains with small bells
      p.line('M0 0 V74', WALL[0], 4); p.line('M0 0 V74', WALL[3], 1.6);
      p.cel('M-17 108 C-10 102 -11 92 -9 84 C-7 74 7 74 9 84 C11 92 10 102 17 108 C10 114 -10 114 -17 108 Z', BRONZE, { w: 1, sh: 'M2 72 C7 88 5 102 0 116 H20 V72 Z', hi: 'M-7 86 L-4 80 L-3 98 L-9 102 Z' });
    });
    for (const mid of [120, 360, 600, 840]) { // the light that falls through
      p.fill(`M${mid - 34} 60 H${mid + 34} L${mid - 30} ${HEIGHT} H${mid - 150} Z`, 'rgba(190,250,240,.1)');
      p.fill(`M${mid - 18} 60 H${mid + 20} L${mid - 52} ${HEIGHT} H${mid - 116} Z`, 'rgba(210,255,246,.1)');
    }
  },
  pillars(p) {
    for (const [mid, top, seed] of [[60, -10, 3], [300, 138, 8], [560, -10, 5], [860, 168, 9]]) around(mid, 70, (x) => {
      const broken = top > 0;
      const shaft = broken ? `M${x - 21} ${G} V${top + 16} L${x - 13} ${top + 4} L${x - 4} ${top + 14} L${x + 5} ${top - 6} L${x + 13} ${top + 9} L${x + 21} ${top + 2} V${G} Z` : `M${x - 21} ${G} V-10 H${x + 21} V${G} Z`;
      p.cel(shaft, PILLAR, { w: 1.2, sh: `M${x + 4} ${top - 10} H${x + 30} V${G + 4} H${x + 4} Z`, deep: `M${x + 14} ${top - 10} H${x + 30} V${G + 4} H${x + 14} Z`, inside() {
        p.fill(`M${x - 17} ${top - 10} h4 V${G} h-4 Z`, PILLAR[4]);
        for (let y = Math.max(6, top + 34), i = 0; y < G - 24; y += 40, i++) p.line(`M${x - 22} ${y} Q${x} ${y + 7} ${x + 22} ${y}`, PILLAR[0], 1.6);
        p.line(`M${x - 6} ${top + 60} l6 12 l-5 10 l7 14 M${x + 8} ${G - 66} l-6 11 l5 9`, PILLAR[0], 1.4);
      } });
      p.cel(`M${x - 30} ${G + 6} V${G - 12} L${x - 24} ${G - 20} H${x + 24} L${x + 30} ${G - 12} V${G + 6} Z`, PILLAR, { w: 1.2, sh: `M${x + 6} ${G - 22} H${x + 32} V${G + 8} H${x + 2} Z`, hi: `M${x - 27} ${G - 12} L${x - 22} ${G - 17} H${x} V${G - 14} Z` });
      weed(p, x + 8, broken ? top + 10 : 26, broken ? 44 : 74, seed);
      p.cel(`M${x - 34} ${G + 2} C${x - 38} ${G - 12} ${x - 20} ${G - 16} ${x - 12} ${G - 4} L${x - 8} ${G + 6} Z`, WEED, { w: 0.9, sh: `M${x - 36} ${G - 2} L${x - 8} ${G - 6} V${G + 8} H${x - 38} Z` });
    });
    for (const [x, y] of LAMPS) { // the light of these is added in every frame
      p.line(`M${x} -4 V${y - 12}`, PILLAR[0], 3.4); p.line(`M${x} -4 V${y - 12}`, PILLAR[3], 1.2);
      p.cel(`M${x - 9} ${y - 7} C${x - 13} ${y} ${x - 12} ${y + 10} ${x - 7} ${y + 15} H${x + 7} C${x + 12} ${y + 10} ${x + 13} ${y} ${x + 9} ${y - 7} Z`, ['#0e2c40', '#1c8c9c', '#3cc4c4', '#84f4e4', '#f0fffa'], { w: 1.1, sh: `M${x + 3} ${y - 9} C${x + 7} ${y} ${x + 7} ${y + 8} ${x + 2} ${y + 17} H${x + 14} V${y - 9} Z`, inside: () => p.fill(`M${x - 6} ${y + 4} a5 7 0 1 0 10 0 a5 7 0 1 0 -10 0 Z`, '#f4fffa') });
      p.cel(`M${x - 11} ${y - 6} L${x} ${y - 16} L${x + 11} ${y - 6} Z M${x - 7} ${y + 14} H${x + 7} V${y + 18} H${x - 7} Z`, BRONZE, { w: 1, sh: `M${x + 1} ${y - 18} H${x + 13} V${y + 20} H${x + 1} Z` });
    }
  },
  road(p) {
    p.fill(`M0 ${G - 3} H${LOOP} V${HEIGHT} H0 Z`, FLOOR[1]);
    let row = 0;
    for (const [y, h, many] of [[-2, 14, 16], [12, 14, 13], [26, 15, 15], [41, 15, 12]]) {
      const w = LOOP / many, off = row % 2 ? w / 2 : 0;
      for (let i = 0; i < many; i++) around(i * w + off, w, (x) => {
        const c = (i * 7 + row * 3) % 4;
        const cols = row ? [FLOOR[0], '#1c3850', ['#2c566a', '#30606f', '#284e64', '#2c566a'][c], ['#3a6c7c', '#427884', '#346274', '#3e7280'][c], '#6cacac'] : [FLOOR[0], FLOOR[1], FLOOR[2], ['#74a4a8', '#82b0ae', '#6c9ca2', '#7aaaaa'][c], FLOOR[4]];
        p.cel(`M${x + 1.500} ${G + y + 3} L${x + 5} ${G + y} H${x + w - 5} L${x + w - 1.500} ${G + y + 3} V${G + y + h - 3} L${x + w - 5} ${G + y + h - 1} H${x + 4} L${x + 1.500} ${G + y + h - 3} Z`, cols, { w: 0.9, sh: `M${x} ${G + y + h * 0.62} H${x + w} V${G + y + h} H${x} Z`, hi: `M${x + 5} ${G + y + 1} H${x + w * 0.62} L${x + w * 0.5} ${G + y + 3.500} H${x + 5} Z` });
      });
      row++;
    }
    for (const [x, w] of [[40, 90], [210, 130], [430, 80], [590, 140], [800, 110]]) p.fill(`M${x} ${G + 24} q${w * 0.25} -9 ${w * 0.5} -5 t${w * 0.5} 3 q${-w * 0.1} 10 ${-w * 0.45} 9 t${-w * 0.55} -7 Z`, 'rgba(150,240,232,.28)'); // puddles
    for (const [mid, s] of [[170, 1], [505, 0.8], [690, 1.1], [925, 0.9]]) around(mid, 40, (x) => p.at(x, G + 1, 0, () => { // stones that fell, and weed
      p.cel('M-20 3 L-17 -8 L-6 -14 L5 -9 L8 3 Z', PILLAR, { w: 1, sh: 'M-4 -15 L0 -6 L-6 4 H12 V-15 Z', hi: 'M-14 -7 L-6 -11 L-2 -9 L-9 -6 Z' });
      p.cel('M6 3 L9 -5 L17 -7 L22 3 Z', PILLAR, { w: 1, sh: 'M15 -8 L14 4 H24 V-8 Z' });
      p.cel('M-26 3 C-30 -8 -24 -12 -25 -20 C-19 -13 -23 -7 -17 3 Z', WEED, { w: 0.9, sh: 'M-22 -18 L-20 4 H-14 V-18 Z' });
    }, s));
  },
  front(p) { // weed close to the eye
    const q = random(23);
    for (const mid of [40, 300, 520, 800]) for (let i = 0; i < 7; i++) {
      const dx = (i - 3) * 8, h = 15 + q() * 17, bend = q() * 12 - 6;
      around(mid + dx, 40, (x) => p.fill(`M${x - 4} ${HEIGHT + 3} C${x - 7 + bend} ${HEIGHT - h * 0.4} ${x + 4 + bend} ${HEIGHT - h * 0.6} ${x + bend} ${HEIGHT - h} C${x + 9 + bend} ${HEIGHT - h * 0.6} ${x + bend} ${HEIGHT - h * 0.3} ${x + 5} ${HEIGHT + 3} Z`, i % 2 ? '#0c2434' : '#16404a'));
    }
  },
};
const { lay, forget } = scenery({ wall: [PAINT.wall, 0, 0.2, 0.7], pillars: [PAINT.pillars, 0, 0.6], road: [PAINT.road, 210, 1], front: [PAINT.front, 255, 1.3] });
export const forgetHall = forget;

export function drawHall(ctx, width, height, ground, camera, time, calm = false) {
  for (const name of ['wall', 'pillars']) lay(ctx, name, width, camera);
  for (const [x, y] of LAMPS) for (let at = x - ((camera * 0.6) % LOOP); at < width + 60; at += LOOP) if (at > -60) glow(ctx, at, y + 4, 54, 0.42 + (calm ? 0 : Math.sin(time * 1.7 + x) * 0.07), '84,228,240');
  lay(ctx, 'road', width, camera);
}

// In front of the fight: weed, drops that fall from the ceiling and light on the water.
export function drawHallFront(ctx, width, height, camera, time, calm = false) {
  lay(ctx, 'front', width, camera);
  if (calm) return;
  ctx.save();
  const wide = width + 40;
  for (let i = 0; i < 9; i++) {
    const t = (time * 0.55 + i * 0.37) % 1.35;
    const x = ((((i * 127 - camera) % wide) + wide) % wide) - 20, y = G + 16 + (i % 4) * 8;
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = '#c8fff4'; ctx.lineWidth = 1.6;
    if (t < 1) { ctx.beginPath(); ctx.moveTo(x, t * t * y - 8); ctx.lineTo(x, t * t * y); ctx.stroke(); continue; }
    const r = (t - 1) / 0.35;
    ctx.globalAlpha = 0.7 * (1 - r);
    ctx.beginPath(); ctx.ellipse(x, y, 2 + r * 13, 1 + r * 4, 0, 0, 7); ctx.stroke();
  }
  ctx.restore();
}
