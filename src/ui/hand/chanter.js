// The Chanter, drawn by hand: a dancer of the desert with two big war fans, in sun yellow and wine red, with small bells.
// simple: a head scarf and fans of paper and wood. lantern: a golden wing in the hair, a long veil and fans with blades that glow.
import { face } from './body.js';
import { grooves, stitches } from './fine.js';
import { edge, gem, NIGHT, oval, TRIM } from './bits.js';
import { blob, poly } from './brushes.js';

const SKIN = ['#4a201c', '#a05c40', '#c8845a', '#e8a874', '#ffd4a0'];
const HAIR = ['#160818', '#2e122c', '#4a1e3e', '#6c3050', '#b8687c'];
const SUNNY = ['#6e3410', '#c67618', '#f0a324', '#ffd548', '#fff3ac'];
const WINE = ['#2a0a20', '#4e1434', '#782444', '#a43650', '#e07268'];
const DUSK = ['#22081e', '#40102e', '#64193c', '#8c2848', '#d0606a']; // the wine red of the Lantern gear, darker
const RUBY = ['#5a0c34', '#a01c54', '#e23c78', '#ff86a8', '#ffffff'];
const CREAM = ['#5a4034', '#b08e6c', '#dcc09a', '#fdeccc', '#ffffff'];
const LEATHER = ['#33191a', '#64362a', '#8e5636', '#c08848', '#ecc080'];
const EDGE = ['#2a2c4a', '#6a789c', '#a4b4cc', '#e6eef4', '#ffffff'];
const DAWN = ['#6e3410', '#e08a24', '#ffc860', '#fff6cc', '#ffffff']; // blades with light in them
const GLEAM = ['#8a4a10', '#d88818', '#ffb830', '#ffe070', '#fff8c8'];

const bell = (p, x, y, r = 2.6) => { p.cel(oval(x, y, r), TRIM, { w: 0.9, sh: `M${x - r} ${y + 0.5} H${x + r} V${y + r + 1} H${x - r} Z`, hi: oval(x - r * 0.35, y - r * 0.4, r * 0.34) }); p.line(`M${x - r * 0.6} ${y + r * 0.45} H${x + r * 0.6}`, TRIM[0], 0.8); };

// ---------- The fans: the hand is at (0, 0) where the ribs meet, the middle of the fan points to the right ----------
// open: 0 is a closed fan, 1 is as wide as it goes. look: the colours and how long it is.
const PAPER_FAN = { leaf: CREAM, band: WINE, rib: LEATHER, tip: EDGE, long: 34, sharp: 3.5 };
const DAWN_FAN = { leaf: DUSK, band: GLEAM, rib: NIGHT, tip: DAWN, long: 39, sharp: 7.5, rich: true };
const RIBS = 6;
export function fan(p, x, y, turn, open = 1, look = DAWN_FAN) {
  const { leaf, band, rib, tip, long, sharp, rich } = look, wide = 0.09 + open * 1.02;
  const at = (i, r) => { const a = (i / RIBS - 0.5) * 2 * wide; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const to = (points) => points.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ');
  const all = Array.from({ length: RIBS + 1 }, (_, i) => i), folds = Array.from({ length: RIBS * 2 + 1 }, (_, i) => i / 2);
  p.at(x, y, turn, () => {
    // the sharp metal edge, one blade for each rib
    // shut, all blades lie on top of each other and are one point
    if (open < 0.05) p.cel(`M${long - 6} -4.600 L${long + sharp} -2 L${long + sharp - 2} 2.500 L${long - 6} 4.600 Z`, tip, { w: 1.1, sh: `M${long - 8} .5 H${long + 12} V6 H${long - 8} Z` });
    else p.cel(`${to([at(-0.12, long - 7), ...all.flatMap((i) => [at(i - 0.3, long - 1), at(i, long + sharp), at(i + 0.3, long - 1)]), at(RIBS + 0.12, long - 7)])} Z`, tip, { w: 1.1, sh: `${to([at(RIBS / 2, 0), ...all.filter((i) => i >= RIBS / 2).map((i) => at(i, long + 12)), at(RIBS + 1, long + 12)])} Z` });
    // the leaf with its folds: every second half fold lies in the shade
    p.cel(`${to([at(0, 11), ...folds.map((i) => at(i, long - (i % 1 ? 3.4 : 1.6))), ...folds.map((i) => at(RIBS - i, 11))])} Z`, leaf, { w: 1.1, inside() {
      for (const i of all.slice(0, RIBS)) p.fill(`${to([at(i + 0.5, 6), at(i + 0.5, long + 1), at(i + 1, long + 1), at(i + 1, 6)])} Z`, leaf[2]);
      const ring = (a, b, color, dark) => { for (const i of folds.slice(0, -1)) p.fill(`${to([at(i, a), at(i, b), at(i + 0.5, b), at(i + 0.5, a)])} Z`, i % 1 ? dark : color); };
      if (rich) { ring(8, long * 0.42, leaf[2], leaf[1]); ring(long * 0.42, long * 0.47, band[3], band[2]); ring(long * 0.84, long * 0.95, band[3], band[2]); } else ring(long * 0.74, long * 0.87, band[3], band[2]);
    } });
    if (rich && open > 0.4) for (const i of [1.5, 3, 4.5]) { const [a, b] = at(i, long * 0.65); gem(p, a, b, 2.6, 3.4, GLEAM, 0.7); }
    for (const i of all) { const [a, b] = at(i, long - 2.5), outer = i === 0 || i === RIBS; p.line(`M0 0 L${a.toFixed(1)} ${b.toFixed(1)}`, rib[0], outer ? 4 : 2.2); p.line(`M0 0 L${a.toFixed(1)} ${b.toFixed(1)}`, rib[outer ? 3 : 2], outer ? 2 : 0.9); }
    // a tassel with a bell, straight down
    p.at(-3, 0, -turn, () => {
      p.line('M0 2 C1 6 -1 8 0 11', WINE[0], 2.6); p.line('M0 2 C1 6 -1 8 0 11', rich ? TRIM[3] : WINE[3], 1.2);
      bell(p, 0, 13, 2.4); if (rich) p.cel('M-2 15 L-3 23 L0 21 L3 23 L2 15 Z', WINE, { w: 0.9, sh: 'M0 14 H4 V24 H0 Z' });
    });
    p.cel(oval(0, 0, 3), TRIM, { w: 0.9 });
  });
}
// A fan of light, for whatever flies. (x, y) is where its ribs meet, and it opens along turn. Only 8 pieces, so two of them can fly at once.
export const SILK = ['#6a2c10', '#d88a1c', '#ffc93c', '#fff0a8', '#ffffff']; // line, deep, base, light, white
export function lightFan(ctx, x, y, s, turn, open = 1, cols = SILK) {
  if (s <= 0.03) return;
  const wide = 0.1 + open, N = 6, at = (i, r) => { const a = (i / N - 0.5) * 2 * wide; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const all = Array.from({ length: N + 1 }, (_, i) => i);
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s);
  const blades = (g) => [at(0, 0), ...all.flatMap((i) => [at(i - 0.32, 30 + g), at(i, 42 + g * 1.6), at(i + 0.32, 30 + g)])];
  poly(ctx, blades(2.2), cols[0]); poly(ctx, blades(0), cols[4]);
  poly(ctx, [at(0, 7), ...all.flatMap((i) => (i < N ? [at(i, 31), at(i + 0.5, 28.5)] : [at(i, 31)])), at(N, 7)], cols[2]);
  ctx.fillStyle = cols[3]; ctx.beginPath(); // every second half fold lies in the light
  for (let i = 0; i < N; i++) { ctx.moveTo(...at(i, 7)); ctx.lineTo(...at(i, 31)); ctx.lineTo(...at(i + 0.5, 28.5)); ctx.lineTo(...at(i + 0.5, 7)); }
  ctx.fill();
  ctx.strokeStyle = cols[1]; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, 0, 21, -wide, wide); ctx.stroke();
  ctx.strokeStyle = cols[0]; ctx.lineWidth = 1.5; ctx.beginPath(); for (const i of all) { ctx.moveTo(0, 0); ctx.lineTo(...at(i, 30)); } ctx.stroke();
  blob(ctx, 0, 0, 4, 4, cols[0]);
  ctx.restore();
}
// pull: how far each fan is open, [far, near]. Below zero the hand is empty, because the fan flies.
const holding = (look, side) => (p, x, y, turn, pull) => { const open = pull?.[side] ?? 1; if (open >= 0) fan(p, x, y, turn, open, look); };

// ---------- The body ----------
const loose = (cols, band, trim) => (p, x, y, t, L) => p.at(x, y, t, () => { // a wide sleeve that ends before the hand, and a bracelet
  p.cel(`M-3 -4.200 L${L - 3} -6.600 L${L - 1.500} -1 L${L - 2.500} 7.400 L-3 4.400 Z`, cols, { sh: `M-4 .8 L${L} 1.200 V9 H-4 Z`, detail() { grooves(p, [[0, -2, L * 0.4, -2.500, L - 3, -3.500, 0.6], [0, 1.500, L * 0.4, 2, L - 3.500, 4.500, 0.7]], cols[1], cols[4]); } });
  p.line(`M${L - 3.300} -6 L${L - 2} -1 L${L - 3} 6.800`, trim, 1.500);
  p.cel(`M${L - 2} -3.700 H${L + 0.6} V3.700 H${L - 2} Z`, band, { w: 0.8, sh: `M${L - 3} .5 H${L + 2} V5 H${L - 3} Z` });
});
// One long strip of silk that flies back: from (x, y), its end at (tx, ty), wide at the end.
function silk(p, x, y, tx, ty, wide, cols, trim, bend = 8) {
  const mx = (x + tx) / 2, my = (y + ty) / 2 + bend;
  p.cel(`M${x} ${y - 2.6} C${mx + 6} ${my - wide} ${mx - 6} ${my - wide - 3} ${tx} ${ty - wide} L${tx + 5} ${ty} L${tx - 2} ${ty + wide} C${mx - 4} ${my + wide * 0.7} ${mx + 6} ${my + wide * 0.4} ${x + 1} ${y + 3} Z`, cols, {
    sh: `M${x + 2} ${y + 1} C${mx + 6} ${my} ${mx - 6} ${my - 1} ${tx - 3} ${ty + 1} V${ty + wide + 9} H${x + 3} Z`, hi: `M${x - 3} ${y - 1.500} C${mx + 5} ${my - wide + 1.500} ${mx - 5} ${my - wide - 1} ${tx + 4} ${ty - wide + 1.800} L${mx} ${my - wide * 0.45} Z`, detail() { grooves(p, [[x - 2, y - 0.5, mx, my - wide * 0.6, tx + 7, ty - wide * 0.35, 0.9], [x - 2, y + 1.500, mx, my + wide * 0.2, tx + 6, ty + wide * 0.45, 0.8]], cols[1], cols[4]); for (const k of [6, 11]) p.fill(`M${tx + k} ${ty - 1.500} l1.500 1.500 l-1.500 1.500 l-1.500 -1.500 Z`, trim ?? cols[4]); } });
  if (trim) p.line(`M${tx} ${ty - wide} L${tx + 5} ${ty} L${tx - 2} ${ty + wide}`, trim, 1.600);
}
const trousers = (p, cols, trim) => { // the top of the wide trousers
  p.cel('M-8 -18 L12.500 -18 C16 -14 16.500 -10 15.500 -6 L6 -5 L3.500 -10 L.5 -5 L-10 -6 C-11 -10 -10 -14 -8 -18 Z', cols, { sh: 'M-13 -18 H-3 C-4 -13 -4.500 -9 -5 -3 H-13 Z M4 -12 L6 -3 H10 L8 -14 Z', detail() { grooves(p, [[-5, -14, -7.5, -10, -9, -6.5, 0.7], [-1, -13, -2, -9, -3.5, -6, 0.6], [9, -14, 12, -10, 14, -7, 0.7]], cols[1], cols[4]); } });
  if (trim) edge(p, 'M-9.500 -6.600 L0 -5.800 M6.500 -5.800 L15 -6.600', 1);
};
function tunic(p, cols, lapel, trim) { // two halves that cross over the chest
  p.cel('M-8 -33 L13 -33 C15.500 -27 14 -20 13 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', cols, { sh: 'M-12 -34 H-2 C-5 -27 -5 -20 -3 -14 H-12 Z M-12 -36 H17 V-28 C9 -25.500 -2 -25.500 -12 -28 Z', detail() { grooves(p, [[-7, -26, -6, -21, -4, -17, 0.6], [12.5, -27, 11, -21, 8, -17, 0.7], [7, -24, 5, -20, 2, -17, 0.6]], cols[1], cols[4]); } });
  p.cel('M-5 -33 L10 -33 L4 -25 Z', lapel, { w: 0.9, sh: 'M-6 -34 H11 L9 -29.500 H-3 Z' });
  p.line('M10.500 -33 L-3 -18 M-5.500 -33 L3.300 -25.500', trim[0], 3.200); p.line('M10.500 -33 L-3 -18 M-5.500 -33 L3.300 -25.500', trim[3], 1.500);
}
function sash(p, cols, trim) { // wound twice around, with a knot on the hip
  p.cel('M-9 -20.500 C-2 -18.200 7 -18.200 13.400 -20.500 L14 -12.600 C6 -10.400 -2 -10.400 -10 -12.600 Z', cols, { sh: 'M-11 -15.500 C0 -13 7 -13 15 -15.500 V-8 H-11 Z', inside: () => p.line('M-9 -17 C0 -14.500 7 -14.500 14 -17.500', cols[1], 1), detail() { grooves(p, [[-9, -15, -2, -12.8, 5, -12.8, 0.6], [2, -17, 8, -17, 13.5, -19, 0.6]], cols[1], cols[4]); } });
  if (trim) p.line('M-9.500 -13.400 C-2 -11.200 6 -11.200 13.600 -13.400', trim, 1.200);
}

// ---------- The head ----------
function visage(p, mood, sharp) {
  face(p, { eye: ['#1e0c18', '#8c1450', '#ec4a86', '#ffc4d4'], brow: HAIR[0], mood, skin: SKIN, sharp, blush: '#e8745c', shadow: 'M-16 -76 H30 V-55 C27 -57 24 -58 21 -58 C14 -55 4 -55 -4 -57 C-7 -53 -8.500 -47 -9 -39 H-16 Z ' });
  if (mood !== 'out') { p.fill('M-5 -39.600 l1.300 1.600 l-1.300 1.600 l-1.300 -1.600 Z M23.500 -38.800 l1 1.300 l-1 1.300 l-1 -1.300 Z', SUNNY[3]); p.line('M-6 -45 L-9 -46.500 M-6 -47.500 L-8.500 -50', HAIR[0], 1.300); } // golden points on the cheeks, dark lashes
}
function curls(p, w, streak) { // long waves down the back
  const far = w * 0.7;
  p.cel(`M2 -74 C-20 -76 -30 -62 -26 -51 C-34 -49 ${-(37 + far)} -41 ${-(31 + far * 0.6)} ${-(36 + w * 0.2)} C${-(40 + far)} ${-(34 + w * 0.4)} ${-(43 + far)} ${-(23 + w * 0.5)} ${-(34 + far)} ${-(18 + w * 0.6)} C${-(39 + far)} ${-(13 + w * 0.7)} ${-(36 + far)} ${-(6 + w * 0.7)} ${-(28 + far)} ${-(7 + w * 0.6)} C-24 -3 -16 -7 -16 -14 C-10 -12 -5 -20 -5 -30 Z`, HAIR, {
    sh: `M-8 -54 C-20 -48 -16 -38 -24 -34 C-20 -26 -28 -22 ${-(30 + far)} -4 L-4 -4 L0 -30 V-58 Z`, deep: 'M-8 -44 C-14 -36 -10 -28 -18 -16 L-8 -8 L0 -30 Z',
    hi: `M-22 -62 C-26 -56 -24 -52 -21 -50 C-28 -47 -31 -43 -28 -39 C-24 -42 -20 -46 -17 -50 C-20 -54 -20 -58 -18 -64 Z`,
    inside: () => { p.line(`M-16 -58 C-24 -48 -16 -42 -24 -36 C-30 -30 -22 -26 ${-(29 + far)} ${-(18 + w * 0.4)} M-12 -44 C-18 -36 -12 -28 -20 -20`, HAIR[1], 1.300); if (streak) p.line(`M-19 -46 C-28 -42 -22 -34 ${-(31 + far)} ${-(28 + w * 0.4)} M-13 -34 C-20 -28 -16 -22 ${-(26 + far)} ${-(12 + w * 0.6)}`, streak, 1.700); }, detail() { grooves(p, [[-8, -64, -24, -60, -24, -49, 1.1], [-12, -51, -31, -47, -33, -35, 1.1], [-8, -46, -22, -32, -37, -20, 1.1], [-6, -36, -16, -22, -28, -8.5, 1.1], [-8, -26, -12, -18, -18, -7, 0.9]], HAIR[1], HAIR[4]); } });
}
function fringe(p, w) { // parted at the side, with a curl at each temple
  p.cel(`M-14 -56 C-14 -70 -2 -78 9 -78 C22 -78 32 -70 31 -57 C28 -61 25 -63 21 -64.500 C22 -61 22 -58.500 21 -56.500 C17 -58 14 -61 12.500 -65 C10 -59 3 -54 -4 -53.500 C-3 -55.500 -2.500 -57 -2.500 -58.500 C-6 -55 -8 -51 -8.500 -46 Z`, HAIR, { w: 1.1, sh: 'M12 -66 C16 -62 24 -62 32 -55 L24 -56 L16 -58 Z M-15 -50 C-12 -58 -8 -62 -2 -64 L-3 -58 L-9 -46 H-15 Z', hi: 'M8 -70 C2 -69 -3 -65 -5 -60 C-1 -62.500 5 -64 9 -67.500 Z', detail() { grooves(p, [[1, -75, -8, -68, -11, -55, 0.9], [7, -75, 1, -66, -3, -56, 0.9], [14, -76, 20, -70, 20.5, -58, 0.9], [20, -75, 28, -68, 29.5, -59, 0.8]], HAIR[1], HAIR[4]); } });
  p.cel(`M-10 -56 C-16 -50 -9 -44 -14 -39 C-18 -35 -13 -31 ${-(15 + w * 0.3)} ${-(26 - w * 0.2)} C-8 -29 -6 -35 -8.500 -39 C-5 -44 -8 -50 -7 -55 Z`, HAIR, { w: 1, sh: 'M-10 -56 C-14 -50 -8 -44 -12 -38 C-15 -34 -12 -31 -14 -26 H-19 V-56 Z' });
  p.cel(`M27.500 -62 C32 -56 27 -50 31 -45 C33 -41 30 -38 ${31 - w * 0.2} -34 C26.500 -37 26.500 -42 28 -45 C25.500 -50 27.500 -55 25 -60 Z`, HAIR, { w: 1, sh: 'M29 -62 L32 -34 H36 V-62 Z' });
}
function headScarf(p, w) {
  silk(p, -14, -65, -43 - w * 0.8, -52 - w * 1.4, 5, SUNNY, WINE[3], -3); silk(p, -14, -64, -36 - w * 0.7, -39 - w * 1.1, 4.500, SUNNY, WINE[3], -2);
}
function scarfTop(p) { // folded cloth, wound around and tied at the back
  p.cel('M-16 -58 C-19 -70 -12 -79 0 -82 C6 -86 14 -85 18 -82 C28 -80 34 -71 32.500 -60 C27 -67 19 -70 10 -70 C0 -70 -9 -67 -16 -58 Z', SUNNY, {
    sh: 'M-20 -56 C-20 -72 -12 -79 -4 -80 C-9 -74 -9 -68 -8 -60 Z M-18 -60 C-6 -72 22 -74 34 -62 V-56 H-18 Z M4 -84 C10 -80 20 -80 28 -74 L22 -84 Z', hi: 'M-6 -76 C0 -80 8 -80 14 -79 C8 -78 2 -76 -4 -72 Z',
    inside: () => p.line('M-15 -64 C-8 -74 4 -78 20 -81 M-10 -64 C0 -73 14 -76 30 -72', SUNNY[1], 1.300), detail() { grooves(p, [[-14, -61, -9, -73, 4, -80, 1], [-6, -66, 4, -75, 22, -79, 0.9], [4, -70, 16, -73, 28, -69, 0.8]], SUNNY[1], SUNNY[4]); } });
  p.cel('M-17 -57 C-10 -68 0 -71.500 10 -71.500 C21 -71.500 29 -68 33.500 -60 L32 -55 C27 -62 19 -65.500 10 -65.500 C0 -65.500 -9 -62 -16 -52.500 Z', WINE, { w: 1.1, sh: 'M-17 -54 C-8 -65 24 -69 33 -57 V-50 H-17 Z', inside: () => { for (const [x, y] of [[-8, -64], [-1, -67.300], [21, -67.300], [27.500, -64]]) p.fill(`M${x} ${y - 1.800} l1.800 1.800 l-1.800 1.800 l-1.800 -1.800 Z`, SUNNY[3]); } });
  p.cel('M-12 -60 C-13 -68 -23 -72 -25 -66 C-27 -61 -20 -58 -12 -58 Z M-13 -59 C-20 -58 -25 -53 -21 -50 C-17 -48 -13 -53 -11 -57 Z', WINE, { w: 1.1, sh: 'M-26 -63 H-12 V-48 H-22 Z' }); p.cel(oval(-13, -59, 3.200), WINE, { w: 1 }); // the knot
  bell(p, 10, -65, 3.200);
}
function wing(p) { // three golden blades swept back over the ear, with one bell
  for (const [x, y, a, l] of [[-12, -63, 3.0, 24], [-11, -68, -2.86, 33], [-7, -73, -2.44, 40]]) p.at(x, y, a, () => p.cel(`M-3 -4 C${l * 0.3} -7 ${l * 0.65} -3 ${l} 9 C${l * 0.66} 4.500 ${l * 0.3} 5 -3 4 Z`, TRIM, { w: 1.2, sh: `M-4 .5 C${l * 0.3} -.5 ${l * 0.65} 2 ${l + 1} 9.500 V14 H-4 Z`, hi: `M1 -4.500 C${l * 0.3} -5.500 ${l * 0.5} -3.500 ${l * 0.66} .5 C${l * 0.45} -2 ${l * 0.3} -2.500 1 -2.500 Z`, detail() { grooves(p, [[0, -1, l * 0.45, -3.5, l * 0.88, 5, 0.9], [2, 2, l * 0.35, 1.500, l * 0.62, 3.500, 0.6]], TRIM[1], TRIM[4]); } }));
}
function crown(p, w) {
  edge(p, 'M-13 -58 C-7 -66 2 -69.500 11 -69.500 C20 -69.500 28 -66 31.500 -59', 2.200);
  for (const [x, y] of [[-2, -64.500], [22, -65]]) bell(p, x, y, 2.300);
  p.cel('M10 -82 C13 -76 18 -73 18 -68 C18 -63 14 -60.500 10 -59 C6 -60.500 2.500 -63 2.500 -68 C2.500 -73 7 -76 10 -82 Z', TRIM, { w: 1.200, sh: 'M10 -83 C12 -74 14 -66 10 -58 H20 V-83 Z', detail() { grooves(p, [[7, -63, 4.5, -68, 9, -76, 0.6], [13.5, -63, 16.5, -68, 12, -75, 0.6]], TRIM[1], TRIM[4]); } });
  gem(p, 10.200, -67.500, 4, 5.200, RUBY, 0.9);
  p.cel('M-12 -61 C-17 -62 -19 -67 -16 -71 C-11 -74 -5 -71 -5 -66 C-5 -62.500 -8 -60.500 -12 -61 Z', TRIM, { w: 1.100, sh: 'M-19 -66 H-4 V-59 H-19 Z' }); gem(p, -11, -66.500, 2.600, 3.200, WINE, 0.8);
  p.line(`M-14 -61 C-16 -56 -15 -52 ${-(16 + w * 0.2)} -48`, TRIM[0], 2.600); p.line(`M-14 -61 C-16 -56 -15 -52 ${-(16 + w * 0.2)} -48`, TRIM[3], 1.100); bell(p, -16 - w * 0.2, -46, 2.800);
}

// ---------- Poses: the fans are open like two wings ----------
const wings = (dx, dy, turn = 0) => ({ far: [[21, -18 + dy], [27 + dx, -21 + dy], -0.42 + turn], near: [[-17, -20 + dy], [-16 - dx, -14 + dy], -2.62 - turn], pull: [0.8, 0.8] });
const poses = {
  idle: wings(0, 0), idle2: wings(0.6, 1.2, 0.07), walk1: wings(1, 0, 0.05), walk2: wings(0, -0.6, -0.03), walk3: wings(-1, 0, -0.08), walk4: wings(0, -0.6, 0),
  ready: { far: [[16, -16], [22, -14], 0.12], near: [[-19, -23], [-20, -18], -2.5], pull: [0.1, 0.8] },
  strike: { far: [[30, -22], [40, -24], -0.42], near: [[-17, -22], [-21, -15], -2.7], pull: [0.9, 0.6] },
  hold: { far: [[28, -20], [37, -19], -0.24], near: [[-17, -22], [-21, -14], -2.65], pull: [0.75, 0.7] },
  cast: { far: [[24, -30], [32, -35], -0.56], near: [[-18, -29], [-23, -30], -2.5], pull: [0.9, 0.9] },
  fallen: { far: [[18, -18], [19, -19], -0.3], near: [[-15, -14], [-18, -8], -2.5], pull: [0, 0.45] },
  // moves of their own, see MOVES
  gather: { far: [[17, -14], [21, -13], 0.1], near: [[-14, -14], [-9, -9], 3.02], pull: [0, 0] }, // both fans shut
  cross: { far: [[28, -22], [38, -26], -0.95], near: [[8, -10], [33, -12], 0.06], pull: [0.6, 0.28] },
  snap: { far: [[28, -22], [40, -26], -0.5], near: [[8, -10], [31, -11], 0.12], pull: [0.28, 0.2] }, // like the jaws of scissors
  windup: { far: [[13, -14], [18, -15], 0.2], near: [[-21, -30], [-26, -31], -2.4], pull: [0.2, 1] },
  gust: { far: [[28, -22], [39, -25], -0.6], near: [[8, -10], [31, -11], 0.05], pull: [0.9, 0.28] },
  swap: { far: [[25, -32], [31, -37], -0.75], near: [[-18, -18], [-22, -11], 3], pull: [1, 0] },
  twirl: { far: [[24, -32], [31, -37], -0.62], near: [[-20, -24], [-25, -23], -2.95], pull: [1, 1] },
  sing: { far: [[26, -24], [34, -27], -0.42], near: [[-19, -27], [-26, -27], -2.72], pull: [1, 1] },
  throw: { far: [[30, -26], [40, -29], -0.1], near: [[12, -14], [35, -15], 0], pull: [-1, -1] },
  beat: { far: [[26, -33], [33, -39], -0.9], near: [[-18, -20], [-20, -13], -2.75], pull: [0, 0.6] },
  whirl: { far: [[28, -22], [39, -21], -0.36], near: [[-19, -26], [-27, -27], -2.75], pull: [0.85, 0.9] },
  spin: { far: [[25, -24], [34, -29], -0.62], near: [[8, -12], [27, -15], 0.18], pull: [1, 0.32] },
};
const stance = {
  idle: { back: [[-5, -8], [-9, 0], 0], front: [[9, -8], [9, 0], 0], wind: 1 }, idle2: { back: [[-5.5, -7.5], [-9, 0], 0], front: [[9.5, -7.5], [9, 0], 0], wind: 2.4 },
  gather: { body: [-3, 3], lean: -0.05, head: [0, 1, 0.03], back: [[-10, -7], [-9, 0], 0], front: [[9, -9], [6, 0], 0], wind: -2, mood: 'shut' },
  cross: { body: [10, 2], lean: 0.28, head: [2, 1, -0.16], back: [[0, -6], [-6, 0], 0.2], front: [[22, -10], [21, 0], 0], wind: 6, mood: 'shout' },
  snap: { body: [11, 3], lean: 0.3, head: [2, 1, -0.18], back: [[1, -6], [-6, 0], 0.25], front: [[23, -10], [23, 0], 0], wind: 7, mood: 'shout' },
  windup: { body: [-5, 2], lean: -0.16, head: [1, 1, 0.08], back: [[-13, -7], [-13, 0], 0], front: [[8, -10], [10, -2], -0.3], wind: -2, mood: 'calm' },
  gust: { body: [8, 2], lean: 0.2, head: [2, 1, -0.12], back: [[-2, -6], [-8, 0], 0.2], front: [[20, -10], [20, 0], 0], wind: 7, mood: 'shout' },
  swap: { body: [2, -2], lean: -0.1, head: [1, 0, 0.08], back: [[-2, -8], [-2, 0], 0], front: [[15, -15], [8, -8], 0.5], wind: 4, mood: 'calm' }, // on one leg
  twirl: { body: [3, -7], lean: -0.14, head: [1, 0, 0.1], back: [[-2, -10], [-2, -3], 0.5], front: [[17, -17], [26, -10], -0.35], wind: 6, mood: 'shout' },
  sing: { body: [0, -2], lean: -0.1, head: [1, 0, -0.05], back: [[-6, -8], [-9, 0], 0], front: [[10, -8], [11, 0], 0], wind: 5, mood: 'shout' },
  throw: { body: [10, 2], lean: 0.26, head: [2, 1, -0.16], back: [[-1, -6], [-8, 0], 0.25], front: [[22, -10], [21, 0], 0], wind: 6, mood: 'shout' },
  beat: { body: [0, -2], lean: -0.1, head: [1, 0, -0.02], back: [[-6, -8], [-8, 0], 0], front: [[10, -9], [10, 0], 0], wind: 3, mood: 'calm' },
  whirl: { body: [6, 5], lean: 0.16, head: [1, 1, -0.08], back: [[-6, -8], [-15, 0], 0.15], front: [[18, -9], [19, 0], 0], wind: 8, mood: 'shout' },
  spin: { body: [4, -6], lean: 0.1, head: [1, 0, -0.05], back: [[-5, -11], [-12, -7], 0.7], front: [[10, -9], [7, -3], 0.3], wind: 9, mood: 'shout' },
};
// Which drawings follow each other. combo: the two fans take turns.
export const MOVES = {
  combo: [['ready', 'strike', 'hold'], ['gather', 'cross', 'hold']],
  fanSnap: ['gather', 'snap', 'snap', 'strike'],
  fanWave: ['windup', 'gust', 'gust', 'gust'],
  changeOfTune: ['gather', 'swap', 'swap', 'cast'],
  encore: ['gather', 'twirl', 'twirl', 'swap'],
  flyingFans: ['windup', 'throw', 'throw', 'throw'],
  bellOfEchoes: ['beat', 'beat', 'strike', 'hold'],
  secondVoice: ['gather', 'sing', 'sing', 'sing'],
  danceOfSilk: ['gather', 'whirl', 'spin', 'whirl'],
};
const shared = { farOver: true, poses, stance, wide: [5, 6.4, 4.6] };
const thin = [4, 3.8, 3.4];
export const simple = {
  ...shared, trousers: CREAM, boot: LEATHER, top: WINE,
  far: { sleeve: SUNNY, hand: SKIN, w: thin, cuff: loose(SUNNY, LEATHER, WINE[3]), weapon: holding(PAPER_FAN, 0) },
  near: { sleeve: SUNNY, hand: SKIN, w: thin, cuff: loose(SUNNY, LEATHER, WINE[3]), weapon: holding(PAPER_FAN, 1) },
  back(p, wind) { const w = Math.max(0, wind); silk(p, -4, -17, -28 - w, -7 - w, 5, WINE, SUNNY[3], 3); silk(p, -3, -16, -19 - w * 0.8, -2 - w * 0.7, 4.500, WINE, SUNNY[3], 2); },
  torso(p) {
    trousers(p, CREAM);
    p.cel('M-9 -17 L13 -17 L16 -7 L10 -9 L6 -4 L1 -9 L-5 -4 L-8 -9 L-13 -6 Z', SUNNY, { sh: 'M-14 -14 H-3 L-6 -2 H-14 Z M-10 -18 H16 V-12 C6 -10 0 -10 -11 -12 Z', detail() { grooves(p, [[-6, -15, -8, -11, -11, -8, 0.6], [-1, -14, -2, -10, -4.5, -6, 0.6], [6, -14, 6.5, -10, 6, -6, 0.6], [11, -15, 12.5, -11, 14.5, -8, 0.6]], SUNNY[1], SUNNY[4]); } });
    tunic(p, SUNNY, CREAM, WINE); sash(p, WINE); bell(p, 1, -9.500, 2.500); bell(p, 6.500, -10, 2.100);
  },
  head(p, w, mood) { headScarf(p, w); curls(p, w * 0.6); visage(p, mood, 0); fringe(p, w); scarfTop(p); },
};
export const lantern = {
  ...shared, trousers: DUSK, boot: NIGHT, top: TRIM,
  far: { sleeve: SUNNY, hand: SKIN, w: thin, cuff: loose(SUNNY, TRIM, WINE[3]), weapon: holding(DAWN_FAN, 0) },
  near: { sleeve: SUNNY, hand: SKIN, w: thin, cuff: loose(SUNNY, TRIM, WINE[3]), weapon: holding(DAWN_FAN, 1), shoulder: (p, x, y) => p.at(x - 2, y, -0.1, () => { // a petal of gold over a petal of silk
    p.cel('M-5 6 C-11 5 -15 1 -17 -5 C-10 -4 -7 -8 -3 -9 C3 -9 6 -5 6 0 L3 6 C0 4 -2 4.500 -5 6 Z', DUSK, { sh: 'M-18 -1 C-8 1 0 0 7 1 V8 H-18 Z', detail() { grooves(p, [[-4, 3, -9, 1, -14, -3, 0.6], [1, 3, 1, -2, -1, -6, 0.6]], DUSK[1], DUSK[4]); } });
    p.cel('M-4 1.500 C-9 0 -11 -4 -12 -8 C-7 -7 -5 -10 -1 -10.500 C4 -10 6 -6 5 -2 C2 -2.500 -1 -1 -4 1.500 Z', TRIM, { w: 1, sh: 'M-13 -5 C-6 -4 0 -5 7 -5 V3 H-13 Z', hi: 'M-5 -7 C-2 -9 1 -8.500 3 -7 L-1 -6.500 Z', detail() { grooves(p, [[-3, -1, -6, -4, -10, -6.5, 0.6], [1, -3, 1, -6, -1, -9, 0.5]], TRIM[1], TRIM[4]); } });
  }, 0.72) },
  back(p, wind) { // three strips of silk that open like the tail of a bird
    const w = Math.max(0, wind);
    silk(p, -4, -29, -40 - w * 1.1, -23 - w * 1.8, 7, DUSK, TRIM[3], 7); silk(p, -4, -18, -36 - w * 1.1, -7 - w * 1.2, 6, SUNNY, WINE[3], 4);
    silk(p, -3, -16, -25 - w * 0.9, 0.5 - w * 0.7, 5, DUSK, TRIM[3], 3);
  },
  torso(p) {
    trousers(p, DUSK, true);
    p.cel('M-9 -17 L13 -17 L19 -4 L12 -7 L9 -1 L5 -8 L-1 -8 L-6 -1 L-9 -7 L-16 -3 Z', CREAM, { sh: 'M-17 -14 H-3 L-6 0 H-17 Z M-10 -18 H17 V-12 C6 -10 0 -10 -13 -12 Z', detail() { grooves(p, [[-6, -15, -9, -10, -13, -6, 0.6], [-2, -14, -3, -9, -5.5, -4, 0.6], [9, -14, 9.5, -9, 9, -4, 0.6], [12, -15, 14, -10, 17, -6, 0.6]], CREAM[1], CREAM[4]); } });
    p.line('M18 -4.600 L12 -7.800 L9 -2 L5 -9 M-1 -9 L-6 -2 L-9 -7.800 L-15 -4', TRIM[3], 1.400);
    p.cel('M-2.500 -13 H7 L8 -3 L2.500 3 L-3 -3 Z', DUSK, { sh: 'M2.500 -14 H10 V5 H2.500 Z', detail() { p.line('M2.500 -7.500 L4.500 -4.500 L2.500 -1.500 L0.500 -4.500 Z', TRIM[3], 0.8); } }); edge(p, 'M-2.500 -4 L2.500 1.800 L7.500 -4', 1.200);
    tunic(p, DUSK, SUNNY, TRIM); sash(p, SUNNY, WINE[3]);
    p.cel('M2.500 -21.500 L8.500 -16 L2.500 -10.500 L-3.500 -16 Z', TRIM, { w: 1.1, sh: 'M2.500 -22 H10 V-10 H2.500 Z' }); gem(p, 2.500, -16, 3, 3.400, RUBY, 0.8);
    bell(p, -6, -10.500, 2.300); bell(p, 11, -10.500, 2.300);
  },
  head(p, w, mood) {
    silk(p, -10, -70, -50 - w, -47 - w * 1.6, 8, SUNNY, WINE[3], -5);
    wing(p); curls(p, w * 0.7, TRIM[2]);
    silk(p, -14, -62, -39 - w * 0.9, -31 - w * 1.2, 5.500, SUNNY, WINE[3], -1);
    p.cel('M-15 -56 C-17 -74 -5 -83 9 -83 C24 -83 34 -73 32 -56 C26 -66 0 -70 -15 -56 Z', HAIR, { sh: 'M-18 -56 C-17 -70 -12 -76 -6 -78 C-9 -70 -9 -64 -10 -56 Z M-12 -62 C0 -72 24 -72 33 -58 V-54 H-12 Z', hi: 'M-3 -76 C3 -80 14 -81 20 -77 C14 -77 10 -75 6 -75 L1 -73 Z', detail() { grooves(p, [[-12, -62, -11, -75, 4, -81, 1], [-5, -71, 3, -78, 14, -80, 0.9], [30, -64, 27, -74, 16, -81, 0.9]], HAIR[1], HAIR[4]); } });
    visage(p, mood, 1); fringe(p, w); crown(p, w);
  },
};
