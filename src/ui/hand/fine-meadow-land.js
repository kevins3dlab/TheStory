// The brushes for the Sunken Meadow, above the water: houses, mills, the leaning tower, boats, lamps and willows. Where they stand is in meadow.js.
// The light comes from the upper left, from a sun that has just come up.
import { around, n, random } from './scenery.js';
import { dot, groove, grooves, pits, rivet, shine } from './fine.js';

export const WOOD = ['#33242f', '#584044', '#7d6156', '#a3816a', '#cfae8a'];
export const WILLOW = ['#1b4a52', '#286464', '#3d8570', '#68a877', '#a5cd8a'];
const WALL = ['#4f4a68', '#6d6682', '#8f859d', '#b5a4b0', '#dcc7c1'];
const ROOF = ['#43304f', '#5f4260', '#80566c', '#a56f77', '#cb917f'];
const POST = ['#252a3e', '#3b4358', '#565f72', '#79828f', '#a9b0b3'];
const GLASS = ['#1d4c42', '#37805c', '#69b574', '#a3d98a', '#dcf5b4'];
const WARM = '#f0c98c';

// Rows of shingles between two slanted sides. at(u, v): u across from 0 to 1, v from the top down
function shingles(p, at, rows, many, seed) {
  const q = random(seed);
  for (let r = 0; r < rows; r++) for (let i = -1; i <= many; i++) {
    const u = (i + (r % 2) * 0.5) / many;
    const [a, b] = at(u, r / rows);
    const [c, d] = at(u + 1 / many, (r + 1) / rows);
    const drop = q() * 1.2;
    p.fill(`M${n(a)} ${n(b)} H${n(c)} V${n(d + drop - 0.8)} Q${n((a + c) / 2)} ${n(d + drop + 0.9)} ${n(a)} ${n(d + drop - 0.8)} Z`, ROOF[q() < 0.22 ? 2 : u > 0.62 ? 2 : q() < 0.2 ? 4 : 3]);
    p.line(`M${n(a)} ${n(b)} V${n(d + drop - 0.8)} Q${n((a + c) / 2)} ${n(d + drop + 0.9)} ${n(c)} ${n(d + drop - 0.8)}`, ROOF[1], 0.45);
  }
}
const windowAt = (p, x, y, w, h, lit) => {
  p.fill(`M${x - 1.2} ${y - 1.2} h${w + 2.4} v${h + 2.4} h${-w - 2.4} Z`, WOOD[1]);
  p.fill(`M${x} ${y} h${w} v${h} h${-w} Z`, lit ? WARM : WALL[0]);
  if (!lit) p.fill(`M${x} ${y} h${w * 0.5} l${-w * 0.5} ${h * 0.7} Z`, WALL[1]);
  p.line(`M${x + w / 2} ${y} v${h} M${x} ${y + h * 0.45} h${w}`, WOOD[1], 0.8);
  p.line(`M${x - 1.6} ${y - 1.4} h${w + 3.2}`, WOOD[3], 0.6);
};
// How high the water once stood: a dark, green edge on everything
const wet = (p, w, y = -7) => { p.fill(`M${-w} ${y} q${w * 0.3} 1.500 ${w * 0.6} 0 t${w * 0.7} .4 t${w * 0.9} -.4 V12 H${-w} Z`, 'rgba(52,92,98,.42)'); p.line(`M${-w} ${y} q${w * 0.3} 1.500 ${w * 0.6} 0 t${w * 0.7} .4 t${w * 0.9} -.4`, 'rgba(120,160,130,.6)', 0.7); };

export function house(p, w, lit, seed) {
  const q = random(seed);
  p.cel(`M${-w} 8 V-18 H${w} V8 Z`, WALL, { w: 0.7, sh: `M${w * 0.3} -20 H${w + 2} V10 H${w * 0.2} Z M${-w} -18 H${w} V-13 L${-w} -14.500 Z`, inside() {
    for (let i = 0; i < 12; i++) pits(p, [[(q() * 2 - 1) * w, -14 + q() * 16, 0.6 + q() * 0.6]], WALL[2], WALL[4]); // old plaster
    p.line(`M${-w + 1} -18 V8 M${w - 1} -18 V8 M${-w * 0.12} -18 V8 M${-w} -16 H${w}`, WOOD[2], 1.700); // beams
    p.line(`M${w * 0.55} 8 L${w * 0.95} -14 M${-w * 0.95} -14 L${-w * 0.7} 6`, WOOD[2], 1.200);
    for (const x of [-0.6, 0.08]) windowAt(p, x * w, -13, w * 0.3, 8, lit);
    wet(p, w, -2.500);
  } });
  if (lit) p.cel(`M${w * 0.38} -22 V-46 H${w * 0.7} V-22 Z`, WALL, { w: 0.7, sh: `M${w * 0.55} -48 H${w} V-20 H${w * 0.55} Z`, inside: () => { for (let y = -44; y < -22; y += 3.4) p.line(`M${w * 0.3} ${y} H${w} M${w * (0.45 + (y % 2 ? 0.1 : 0))} ${y} v3.400`, WALL[1], 0.45); } });
  if (lit) p.cel(`M${w * 0.33} -47.500 H${w * 0.75} V-44.500 H${w * 0.33} Z`, WALL, { w: 0.6 });
  p.cel(`M${-w - 7} -15 Q${-w * 0.8} -24 ${-w * 0.58} -39 H${w * 0.6} Q${w * 0.85} -24 ${w + 7} -15 Z`, ROOF, { w: 0.8, inside() {
    shingles(p, (u, v) => [(-w * 0.62 - v * (w * 0.46 + 7)) * (1 - u) + (w * 0.64 + v * (w * 0.44 + 7)) * u, -39 + v * 24], 6, Math.round(w / 2.6), seed);
    if (!lit) { p.fill(`M${-w * 0.2} -31 L${w * 0.02} -33 L${w * 0.12} -25 L${-w * 0.1} -21 L${-w * 0.3} -25 Z`, ROOF[0]); p.line(`M${-w * 0.2} -31 L${-w * 0.18} -22 M${w * 0.02} -33 V-23 M${-w * 0.28} -27 L${w * 0.1} -28.500`, WOOD[2], 1.100); } // a hole, and the beams in it
    for (let i = 0; i < 7; i++) p.fill(dot((q() * 2 - 1) * w, -17 - q() * 7, 2 + q() * 2.500, 1.100), i % 2 ? '#6f8f74' : '#587c6e'); // moss
  } });
  p.line(`M${-w * 0.6} -39.500 H${w * 0.62}`, ROOF[4], 1);
}

export function mill(p) {
  p.cel('M-19 8 L-11 -62 H11 L19 8 Z', WALL, { w: 0.8, sh: 'M2 -64 H14 L22 10 H6 Z', deep: 'M8 -64 H14 L22 10 H15 Z', inside() {
    const q = random(4);
    for (let r = 0; r < 13; r++) for (let i = 0; i < 5; i++) if (q() < 0.42) { // stones that show where the plaster is gone
      const [x, y] = [-17 + i * 8 + (r % 2) * 4, -60 + r * 5.2];
      p.line(`M${n(x)} ${n(y)} h${n(4 + q() * 3)} v3.400 h${n(-3 - q() * 3)}`, x > 3 ? WALL[1] : WALL[2], 0.6);
      if (x < 0) p.line(`M${n(x)} ${n(y + 0.8)} h3`, WALL[4], 0.5);
    }
    windowAt(p, -4, -42, 7, 9, true);
    p.fill('M-5 9 V-7 C-5 -13 5 -13 5 -7 V9 Z', WOOD[1]); p.line('M-2 9 V-10 M1.500 9 V-10', WOOD[2], 0.8);
    p.line('M-16.500 -22 H16.500', WOOD[2], 1.600); p.line('M-16.500 -22.800 H4', WOOD[4], 0.5);
    wet(p, 22, -1);
  } });
  p.cel('M-15 -60 C-12 -74 -5 -82 0 -84 C5 -82 12 -74 15 -60 Z', ROOF, { w: 0.8, inside: () => shingles(p, (u, v) => [(u * 2 - 1) * (2 + 14 * Math.pow(v, 0.7)), -84 + v * 24], 6, 7, 8) });
  p.cel('M-16 -61 H16 V-58 H-16 Z', WOOD, { w: 0.6, sh: 'M3 -62 H18 V-56 H3 Z' });
}

export function tower(p) { // only the top of the old bell tower still looks out, and it leans
  p.cel('M-13 10 V-58 H13 V10 Z', WALL, { w: 0.8, sh: 'M3 -60 H16 V12 H5 Z', deep: 'M9 -60 H16 V12 H10 Z', inside() {
    const q = random(6);
    for (let r = 0; r < 13; r++) p.line(`M-13 ${-55 + r * 5} H13 M${n(-9 + q() * 6)} ${-55 + r * 5} v5 M${n(q() * 9)} ${-55 + r * 5} v5`, r % 3 ? WALL[2] : WALL[1], 0.5);
    p.fill('M-6 -33 V-45 C-6 -53 6 -53 6 -45 V-33 Z', WALL[1]); p.fill('M-4.500 -33 V-45 C-4.500 -50.500 4.500 -50.500 4.500 -45 V-33 Z', WALL[0]);
    p.fill('M-3 -38 C-2.500 -40 -2.500 -45 0 -45.500 C2.500 -45 2.500 -40 3 -38 Z', '#a98458'); p.line('M-1.600 -39.500 C-1.500 -42 -1 -44 0 -44.500', '#dcbc88', 0.6);
    p.line('M-7 -32.500 H7', WALL[4], 1.200);
    p.line('M-13 -24 H13', WALL[1], 2); p.line('M-13 -25 H4', WALL[4], 0.6);
    grooves(p, [[-8, -20, -5, -14, -9, -4, 1], [-6, -13, -2, -11, -1, -6, 0.7]], WALL[1], WALL[4]);
    wet(p, 14, -3);
  } });
  p.cel('M-17 -56 L0 -92 L17 -56 Z', ROOF, { w: 0.8, inside: () => shingles(p, (u, v) => [(u * 2 - 1) * 18 * v, -92 + v * 36], 9, 7, 3) });
  p.line('M0 -91 V-105', ROOF[0], 1.300); p.fill('M0 -105 Q5 -106 11 -102 Q5 -101.500 0 -99 Z', ROOF[4]);
}

// A rowing boat from the side. sunk: how far it has gone down at one end
export function boat(p, x, y, s, { sunk = 0, oar = false } = {}) {
  p.ctx.save(); p.ctx.beginPath(); p.ctx.rect(x - 60 * s, y - 50 * s, 120 * s, 53 * s); p.ctx.clip(); // the rest is under water
  p.at(x, y, sunk, () => {
    if (oar) { p.line('M8 -9 L30 -26', WOOD[0], 2.800); p.line('M8 -9 L30 -26', WOOD[3], 1.500); p.cel('M29 -23 C31 -28 36 -33 40 -33 C40 -29 35 -24 31 -22 Z', WOOD, { w: 0.6 }); }
    p.fill('M-31 -9 Q0 -13 32 -10 L28 -4 H-26 Z', WOOD[0]); // the inside
    for (const a of [-14, 2, 16]) p.cel(`M${a} -11.500 h6 l1.500 4 h-7 Z`, WOOD, { w: 0.5 });
    p.cel('M-35 -13 Q-31 -8 -20 -7.500 Q0 -6 20 -7.500 Q31 -8 37 -14 Q35 0 25 8 H-23 Q-33 0 -35 -13 Z', WOOD, { w: 0.8, sh: 'M-36 1 Q0 5 36 -2 V10 H-36 Z', inside() {
      p.line('M-34 -7 Q-24 -2.500 0 -2 Q24 -2.500 35 -8 M-31 -1 Q-20 2.500 0 3 Q20 2.500 32 -2', WOOD[1], 0.8);
      p.line('M-33 -8.500 Q-22 -4 0 -3.500 Q12 -3.500 20 -4.500', WOOD[4], 0.5);
      grooves(p, [[-24, -4, -16, -3, -8, -3.500, 0.6], [4, 1, 12, 1.500, 19, 0, 0.6], [-14, 1, -8, 2, -2, 1.500, 0.5]], WOOD[2]);
      p.line('M-20 -8 L-17 8 M4 -7 V8 M23 -8 L20 8', WOOD[1], 0.6);
      p.fill('M-36 4 Q0 6 36 3 V9 H-36 Z', '#5c7c68');
    } });
    p.line('M-35 -13.500 Q-31 -8.500 -20 -8 Q0 -6.500 20 -8 Q31 -8.500 37 -14.500', WOOD[4], 1.100);
    rivet(p, -30, -7.500, 0.8, POST);
  }, s);
  p.ctx.restore();
}

// A short jetty that has lost some of its boards.
export function jetty(p, x, y) {
  p.at(x, y, 0, () => {
    for (const [a, h] of [[-30, 16], [-8, 13], [16, 14], [36, 21]]) p.cel(`M${a - 2} 6 L${a - 1.700} ${-h} H${a + 2} L${a + 2.300} 6 Z`, WOOD, { w: 0.7, sh: `M${a + 0.4} -30 H${a + 4} V8 H${a + 0.4} Z`, inside: () => { groove(p, [a - 0.8, -h + 2, a - 0.4, -4, a - 0.8, 4, 0.5], WOOD[1], WOOD[4]); p.fill(`M${a - 4} 0 h8 v8 h-8 Z`, 'rgba(60,100,96,.55)'); } });
    p.cel('M-36 -10 H18 V-7 H-36 Z', WOOD, { w: 0.6, sh: 'M-36 -8.500 H20 V-6 H-36 Z' });
    for (const [i, a] of [-36, -30, -23.500, -17, -4, 2.500, 9].entries()) p.cel(`M${a} ${-11 - (i % 2) * 0.6} h5.600 v3.200 h-5.600 Z`, WOOD, { w: 0.5, sh: `M${a} -9 h7 v3 h-7 Z` });
    p.line('M36 -15 C30 -6 22 -5 16 -10', '#b8a07c', 1);
  });
}

// A lamp of the lake people: an iron post with a glass of green light. It stays soft, because it hangs where the faces are.
export const LAMP = [-24, -69];
export function lamp(p, x, foot) {
  p.at(x, foot, 0, () => {
    shine(p, LAMP[0], LAMP[1], 25, '205,245,170', 0.24);
    p.cel('M-3.600 24 L-3 -88 H3 L3.600 24 Z', POST, { w: 0.8, sh: 'M.4 -90 H6 V26 H.4 Z', deep: 'M2 -90 H6 V26 H2 Z', inside() {
      const q = random(Math.round(x));
      p.line('M-2 -86 V20', POST[4], 0.6);
      for (let i = 0; i < 13; i++) { const y = -80 + i * 7.700; pits(p, [[-1.500 + q() * 3, y, 0.7]], POST[1]); if (i > 7) p.fill(dot(-2 + q() * 4, y, 1.200, 1.800), i % 2 ? '#6d5a58' : '#5b7a6c'); } // rust and weed
    } });
    for (const y of [-84, -52, -8]) { p.cel(`M-4.400 ${y} H4.400 V${y + 4} H-4.400 Z`, POST, { w: 0.6, sh: `M1 ${y - 1} H6 V${y + 6} H1 Z` }); rivet(p, -1.500, y + 2, 0.7, POST); }
    p.cel('M-5 -86 C2 -97 -20 -101 -26 -90 L-23 -88 C-19 -94 -8 -93 -3 -84 Z', POST, { w: 0.8, sh: 'M-22 -94 H4 V-84 H-10 Z', inside: () => p.line('M-24.500 -90 C-19 -97 -6 -97 -3 -89', POST[4], 0.6) });
    p.line('M-3 -76 C-9 -77 -13 -83 -13 -93', POST[0], 1.800); p.line('M-3 -76.300 C-9 -77.300 -13 -83 -13 -93', POST[3], 0.8);
    p.line('M-24 -89 V-83', POST[0], 1.600);
    p.cel('M-32 -80 H-16 L-18 -60 H-30 Z', GLASS, { w: 0.8, sh: 'M-22 -82 H-14 V-58 H-23 Z', hi: 'M-30.500 -78 H-28 L-28.500 -63 H-29.500 Z', inside() { shine(p, LAMP[0], LAMP[1], 8, '240,255,215', 0.85); p.line('M-27.500 -80 L-26.500 -60 M-20.500 -80 L-21.500 -60 M-32 -71 H-16', POST[1], 0.7); } });
    p.cel('M-34 -79 C-31 -87 -17 -87 -14 -79 Z', POST, { w: 0.7, sh: 'M-22 -88 H-12 V-78 H-22 Z', inside: () => p.line('M-31.500 -80.500 C-29 -84.500 -25 -85 -23 -85', POST[4], 0.6) });
    p.cel('M-31 -61 H-17 L-19 -57 H-29 Z M-26 -57 H-22 L-24 -54 Z', POST, { w: 0.7, sh: 'M-23 -62 H-15 V-53 H-23 Z' });
    for (let k = 0; k < 4; k++) { p.line(`M-4 ${-40 + k * 2.300} Q0 ${-37.500 + k * 2.300} 4 ${-39 + k * 2.300}`, WOOD[1], 2.300); p.line(`M-4 ${-40.300 + k * 2.300} Q0 ${-37.800 + k * 2.300} 4 ${-39.300 + k * 2.300}`, '#c2a888', 1.300); } // a rope
    p.line('M3 -33 C6 -28 3 -25 5 -21', '#a89078', 1.200);
  });
}

// The long branches of a willow. Those behind are dark and those in front light, and each leaf hangs.
export function strands(p, mid, wide, long, seed, many = 1) {
  around(mid, wide + 24, (x) => {
    const q = random(seed);
    const all = Math.round(wide / 3 * many);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < all; i++) {
      const u = (i + q()) / all * 2 - 1;
      const [sx, h, bow] = [x + u * wide, long * (0.5 + q() * 0.55) * (1 - u * u * 0.25) * (pass ? 0.86 : 1), u * 9 + q() * 6 - 1];
      p.line(`M${n(sx)} 0 q${n(bow * 0.2)} ${n(h * 0.55)} ${n(bow)} ${n(h)}`, WILLOW[pass], 0.7);
      let [back, lit] = ['', ''];
      for (let y = 6 + q() * 4; y < h; y += 3.6) {
        const k = y / h;
        const lx = sx + bow * k * k;
        const s = (5.6 + q() * 2.4) * (1 - k * 0.4);
        const side = Math.round(y / 3.6) % 2 ? 1 : -1;
        const leaf = `M${n(lx)} ${n(y)} q${n(side * s * 0.52)} ${n(s * 0.3)} ${n(side * s * 0.34)} ${n(s * 1.25)} q${n(-side * s * 0.4)} ${n(-s * 0.4)} ${n(-side * s * 0.34)} ${n(-s * 1.25)} Z `;
        if (side < 0) lit += leaf; else back += leaf;
      }
      if (back) p.fill(back, WILLOW[pass + 1]);
      if (lit) p.fill(lit, WILLOW[pass + (i % 3 ? 1 : 2)]);
    }
  });
}
