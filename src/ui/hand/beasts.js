// The monsters and bosses of the Lantern Road, drawn by hand. They face left, with their feet at (0, 0).
// Each is a function (p, m): p is the pen, m says what the body does in this drawing.
//   sq: pressed down a little (breathing), lean: turn of the body, arm: -1 pulled back to 1 all the way out, open: mouth, out: dazed
import { pen } from './pen.js';

export const BEAST_POSES = {
  idle: { sq: 0, lean: 0, arm: 0, open: 0 },
  idle2: { sq: 1, lean: 0, arm: 0.12, open: 0 },
  ready: { sq: 1.6, lean: 0.1, arm: -1, open: 0 },
  strike: { sq: -1, lean: -0.13, arm: 1, open: 1 },
  dazed: { sq: 1.4, lean: 0.12, arm: 0.1, open: 0, out: true },
};
export function beastPoseAt({ time = 0, swing = 0, dazed = false }) {
  if (dazed) return 'dazed';
  const p = 1 - swing;
  if (swing > 0 && p < 0.14) return 'ready';
  if (swing > 0 && p < 0.6) return 'strike';
  return time % 1 < 0.5 ? 'idle' : 'idle2';
}

// ---------- Colours: line, deep, shade, base, light ----------
const MOSS = ['#173a2e', '#226044', '#3d8c48', '#79bf4a', '#c4e96e'];
const DEEP_MOSS = ['#10302e', '#1c5048', '#2f7a52', '#58a656', '#a6d97a'];
const OLD_MOSS = ['#33381c', '#5c6430', '#8a9446', '#bfc46a', '#eef0a8'];
const STONE = ['#33303f', '#5c586c', '#8a8698', '#b9b4be', '#e6e2e2'];
const SLATE = ['#1e2440', '#3a4468', '#5e6c96', '#90a2c8', '#d0e0f4'];
const WATER = ['#12386a', '#1f64a4', '#3696d6', '#6ccdf2', '#d6f8ff'];
const PLUM = ['#2c1450', '#4c2a86', '#7448b8', '#a47ae0', '#e2ccff'];
const TIDE = ['#0c3f4a', '#147066', '#22a08c', '#58d2b0', '#ccffe8'];
const LEAF = ['#16402c', '#25693a', '#42944a', '#7cc458', '#d0f088'];
const PETAL = ['#6a1444', '#a82c62', '#e0568a', '#ff96b2', '#ffd8e0'];
const BAT = ['#24103e', '#432066', '#6a3698', '#9a5cc8', '#d8a8f4'];
const EMBER = ['#5a1a1c', '#a83a26', '#e8702c', '#ffae48', '#ffe69a'];
const NIGHT = ['#0e1238', '#1c2660', '#304494', '#5676ce', '#a8c8ff'];
const SOOT = ['#17121e', '#2e2636', '#4c4256', '#72667c', '#aca0b4'];
const FUR = ['#3e1e18', '#6e3a24', '#a4602e', '#d49248', '#f8cc84'];
const RED_FUR = ['#3c1018', '#6c1e26', '#a43a32', '#d8664a', '#ffb088'];
const GREY_FUR = ['#22263a', '#444a62', '#6c748c', '#a0a8b8', '#dce2e8'];
const THORN = ['#14302a', '#22563e', '#3a8450', '#6fb45c', '#c0e680'];
const BONE = ['#5a4238', '#a8907a', '#dcc8a8', '#fff4dc', '#ffffff'];
const GOLD = ['#6a3414', '#b4661e', '#eca02c', '#ffd65a', '#fff6b8'];
const CLOTH = ['#4c0f26', '#841e38', '#bc3444', '#ec5c56', '#ffa08a'];
const WOOD = ['#34201c', '#5e3a2a', '#8e5c38', '#be8a50', '#ecc284'];
const BARK = ['#2e1c1e', '#523430', '#7c5240', '#a87a56', '#dcb486'];
const PIG = ['#6a2430', '#b85a5c', '#e89488', '#ffc4b0', '#ffe6dc'];
const MOUTH = ['#33142c', '#5a1a34', '#5a1a34', '#7a2440', '#ff8a8a'];

// ---------- Parts for everybody ----------
const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
const ball = (p, x, y, r, cols, w) => p.cel(oval(x, y, r), cols, { w, sh: `M${x - r * 0.2} ${y + r * 1.2} C${x + r * 0.7} ${y + r * 0.6} ${x + r * 0.8} ${y - r * 0.3} ${x + r * 0.3} ${y - r * 1.2} H${x + r * 1.4} V${y + r * 1.4} H${x - r} Z`, hi: oval(x - r * 0.4, y - r * 0.42, r * 0.24, r * 0.18) });
// Two big eyes with a brow. x1 is the one in front. iris: middle and light of the eye.
function eyes(p, x1, x2, y, s, m, { iris = ['#c2661a', '#ffc23e'], white = '#fff8dc', dark = '#2c1636', brow = null, angry = 1, w = 2.4 } = {}) {
  for (const [x, k, way] of [[x1, 0.92, 1], [x2, 1, -1]]) p.at(x, y, 0, () => {
    if (m.out) return p.line('M-3.500 -3.500 L3.500 3.500 M3.500 -3.500 L-3.500 3.500', dark, 2.200);
    p.fill('M-4.800 -1.500 C-4.800 -6.800 4.800 -6.800 4.800 -1.500 V1.800 C4.800 6.600 -4.800 6.600 -4.800 1.800 Z', dark);
    p.fill('M-3.900 -1.500 C-3.900 -5.600 3.900 -5.600 3.900 -1.500 V1.800 C3.900 5.600 -3.900 5.600 -3.900 1.800 Z', white);
    p.fill('M-3.800 -2.500 C-3.800 -4.800 2 -4.800 2 -2.500 V2 C2 4.800 -3.800 4.800 -3.800 2 Z', dark);
    p.fill('M-3.200 .6 H1.400 V2 C1.200 4 -3 4 -3.200 2 Z', iris[0]); p.fill('M-2.400 2 H.6 V2.600 C.4 3.600 -2.200 3.600 -2.400 2.600 Z', iris[1]);
    p.fill('M-2.900 -2.900 h2 v2.200 h-2 Z', '#ffffff');
    if (brow) p.line(way > 0 ? `M-6 ${-5.500 - angry * 1.600} L5.500 ${-5.500 + angry * 1.800}` : `M-5.500 ${-5.500 + angry * 1.800} L6 ${-5.500 - angry * 1.600}`, brow, w);
  }, s * k, s);
}
// A mouth with teeth: a grin, or wide open.
function mouth(p, x, y, w, m, { teeth = 2, tall = 1, fang = '#fff8e4' } = {}) {
  const h = w * (m.open ? 0.72 : 0.3) * tall;
  if (m.out) return p.line(`M${x - w * 0.6} ${y + 3} C${x - w * 0.3} ${y} ${x + w * 0.3} ${y} ${x + w * 0.6} ${y + 3}`, MOUTH[0], 1.8);
  p.cel(`M${x - w} ${y} C${x - w * 0.4} ${y + 2} ${x + w * 0.4} ${y + 2} ${x + w} ${y - 0.5} C${x + w * 0.9} ${y + h * 1.25} ${x - w * 0.9} ${y + h * 1.25} ${x - w} ${y} Z`, [MOUTH[0], MOUTH[1], MOUTH[1], MOUTH[1], '#fff'], { w: 1, inside() {
    if (m.open) p.fill(oval(x, y + h * 0.95, w * 0.55, h * 0.36), '#ff7a80');
    for (let i = 0; i < teeth; i++) { const u = teeth === 1 ? 0 : (i / (teeth - 1)) * 2 - 1; const tx = x + u * w * 0.68, t = w * (teeth > 3 ? 0.17 : 0.2); p.fill(`M${tx - t} ${y - 1} H${tx + t} L${tx} ${y + 2 + h * 0.52} Z`, fang); }
    if (m.open && teeth > 2) for (let i = 0; i < teeth - 1; i++) { const tx = x + ((i + 0.5) / (teeth - 1) * 2 - 1) * w * 0.6; p.fill(`M${tx - w * 0.13} ${y + h * 1.2} H${tx + w * 0.13} L${tx} ${y + h * 0.62} Z`, fang); }
  } });
}
const rock = (p, x, y, s, turn, cols = STONE) => p.at(x, y, turn, () => p.cel('M-8 3 L-7 -5 L-1 -8 L7 -5 L8 3 L3 7 L-5 6.500 Z', cols, { sh: 'M1 -9 L9 -6 V9 H-3 L2 1 Z M-9 4 H9 V9 H-9 Z', hi: 'M-5.500 -4 L-1 -6.500 L0 -4 L-4.500 -1.500 Z', inside: () => p.line('M-3 3 L-1 0 L-2.500 -2', cols[1], 0.900) }), s);
const cap = (p, x, y, s, turn, cols) => p.at(x, y, turn, () => { // a mushroom
  p.cel('M-2.500 1 L-2 -8 H2.200 L3 1 Z', BONE, { sh: 'M.5 -9 H4 V2 H0 Z' });
  p.cel('M-9 -7 C-9 -15 9 -15.500 9.500 -7 C5 -5 -5 -5 -9 -7 Z', cols, { sh: 'M3 -15 C7 -10 5 -7 0 -5 H11 V-15 Z', hi: 'M-6 -9 C-5 -12 -3 -13 -1 -13 L-3 -9.500 Z', inside: () => { p.fill(oval(1, -10.500, 1.800, 1.400), BONE[3]); p.fill(oval(6, -8.200, 1.200, 1), BONE[3]); } });
}, s);
const candle = (p, x, y, h, turn = 0) => p.at(x, y, turn, () => {
  p.cel(`M-3 1 V${-h} C-2 ${-h - 1.500} 2 ${-h - 1.500} 3 ${-h} V1 Z`, BONE, { sh: `M.6 ${-h - 2} H4 V2 H.6 Z`, inside: () => p.fill(`M-3.500 ${-h - 1} H1 V${-h + 5} C0 ${-h + 7} -1 ${-h + 6} -1.200 ${-h + 3} C-2 ${-h + 4} -3.500 ${-h + 3} -3.500 ${-h} Z`, '#ffffff') });
  p.cel(`M0 ${-h - 0.500} C-4 ${-h - 3} -2.500 ${-h - 7} .6 ${-h - 12} C3.500 ${-h - 7} 4 ${-h - 3} 0 ${-h - 0.500} Z`, EMBER, { w: 0.900, sh: '', hi: `M0 ${-h - 1} C-2 ${-h - 3} -1 ${-h - 5} .4 ${-h - 7} C2 ${-h - 5} 2 ${-h - 3} 0 ${-h - 1} Z` });
});
const crown = (p, x, y, s, turn, gem = PETAL) => p.at(x, y, turn, () => {
  p.cel('M-12 0 L-14.500 -13 L-7 -7 L-5 -17 L0 -8.500 L5 -17 L7 -7 L14.500 -13 L12 0 C5 2.500 -5 2.500 -12 0 Z', GOLD, { sh: 'M1 -18 L16 -16 V4 H-2 L4 -4 Z M-13 -1.500 C-4 1 4 1 13 -1.500 V4 H-13 Z', hi: 'M-10.500 -8 L-7.500 -5.500 L-8 -2 L-10 -2.500 Z' });
  p.cel('M0 -6 L3 -2.700 L0 .6 L-3 -2.700 Z', gem, { w: 0.800, hi: 'M-1.500 -2.900 L0 -4.800 L.3 -2.900 Z' });
}, s);
// An arm from the body to a hand. It is drawn before the body, so it grows out of it.
const link = (p, x1, y1, x2, y2, w, cols) => { const d = `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 3} ${x2} ${y2}`; p.line(d, cols[0], w + 2.6); p.line(d, cols[2], w); p.at(0, -w * 0.18, 0, () => p.line(d, cols[3], w * 0.55)); };
const claws = (p, x, y, s, turn, cols, n = 3) => p.at(x, y, turn, () => { for (let i = 0; i < n; i++) p.cel(`M${-6 + i * 4} 1 L${-8.500 + i * 4} 8 L${-2.500 + i * 4} 2 Z`, BONE, { w: 0.900 }); ball(p, 0, 0, 6.500, cols); }, s);
const leaf = (p, x, y, s, turn, cols = LEAF) => p.at(x, y, turn, () => p.cel('M0 0 C-7 -5 -7 -14 0 -21 C7 -14 7 -5 0 0 Z', cols, { sh: 'M0 0 V-22 H9 V1 Z', inside: () => p.line('M0 0 V-16', cols[1], 1) }), s);
const spines = (p, list, cols) => { for (const [x, y, l, w, a] of list) p.at(x, y, a, () => p.cel(`M${-w} 2 L0 ${-l} L${w} 2 Z`, cols, { sh: `M.6 3 V${-l - 1} L${w + 2} 3 Z`, hi: `M${-w * 0.5} -1 L-.5 ${-l * 0.7} L-.2 -1 Z` })); };
const press = (p, m, draw, x = 0) => p.at(x, 0, m.lean, draw, 1 + m.sq * 0.012, 1 - m.sq * 0.022);

// ---------- The four small ones ----------
function mossling(p, m) {
  for (const x of [-10, 9]) p.cel(`M${x - 6} 0 C${x - 7} -7 ${x + 6} -8 ${x + 6} 0 Z`, STONE, { sh: `M${x - 1} -8 H${x + 8} V1 H${x - 3} Z` });
  const hand = [-25 - Math.max(0, m.arm) * 13, -9 - Math.max(0, -m.arm) * 15 - Math.max(0, m.arm) * 4];
  link(p, -12, -13, ...hand, 5, STONE); rock(p, 25 - m.arm * 2, -11 - Math.max(0, -m.arm) * 8, 0.75, 0.3);
  press(p, m, () => p.at(0, -2, 0, () => {
    p.cel('M15 -24 L23 -30 L28 -23 L25 -12 L15 -10 Z', STONE, { sh: 'M20 -32 L30 -26 V-8 H16 L21 -18 Z', hi: 'M17 -24 L22 -28 L20 -21 Z' });
    p.cel('M-22 -16 C-24 -4 -14 0 0 0 C15 0 24 -4 23 -16 C22 -32 -20 -34 -22 -16 Z', STONE, { sh: 'M6 2 C14 -4 16 -14 14 -26 H26 V2 Z M-24 -6 C-10 -1 6 -2 26 -8 V2 H-24 Z', inside: () => p.line('M13 -12 L16 -8 L14 -4', STONE[1], 1) });
    eyes(p, -13.500, 0, -15, 0.88, m, { brow: MOSS[0] });
    mouth(p, -6, -7.500, 7.500, m, { tall: 0.9 });
    p.cel('M-26 -17 C-29 -34 -16 -45 1 -45 C19 -45 29 -34 27 -17 C27 -13 25 -10 23 -8 C22 -13 20 -16 17 -18 C16 -15 14 -13 11 -12 C11 -17 9 -21 6 -24 C4 -20 1 -18 -3 -19 C-2 -22 -4 -24 -6 -26 C-8 -22 -12 -20 -17 -20 C-17 -22 -17 -23 -18 -24 C-22 -21 -24 -20 -26 -17 Z', MOSS, { sh: 'M12 -44 C16 -34 15 -26 8 -23 L11 -10 L25 -5 L30 -30 Z M-6 -26 C-8 -24 -11 -22 -17 -22 V-17 H-2 Z M-28 -24 L-18 -27 L-20 -18 H-28 Z M6 -24 L2 -20 L-4 -21 V-16 H8 Z', deep: 'M21 -34 C22 -24 21 -18 17 -17 L24 -6 L30 -24 Z', hi: 'M-19 -33 C-14 -41 -5 -43 4 -42 L6 -38 L1 -39 L-2 -35 L-6 -39 L-10 -33 L-13 -36 Z', inside: () => p.line('M10 -33 C12 -30 12 -28 10.500 -26 M-15 -30 C-14 -28 -14 -27 -15 -25', MOSS[1], 1.100) });
    p.line('M2 -43 C4 -54 -5 -58 -12 -55 C-15 -53 -16 -51 -16 -49', MOSS[0], 4); p.line('M2 -43 C4 -54 -5 -58 -12 -55 C-15 -53 -16 -51 -16 -49', MOSS[3], 1.800);
    p.cel('M2 -50 C6 -59 14 -60 21 -57 C17 -50 9 -47 2 -50 Z', MOSS, { sh: 'M2 -50 C9 -53 15 -55 22 -58 V-46 H2 Z' });
    p.cel('M-16 -51 C-11 -47 -11 -40 -16 -38.500 C-21 -40 -21 -47 -16 -51 Z', GOLD, { sh: 'M-15 -51 C-12 -46 -13 -42 -20 -39 L-10 -36 V-50 Z', hi: 'M-18.500 -45 C-18.500 -47 -17 -48 -16.500 -48.500 L-16.500 -43 Z' });
  }));
  rock(p, ...hand, 0.85, -0.2 - m.arm * 0.4);
}
function puddlekin(p, m) {
  const r = Math.max(0, m.arm); // an arm of water shoots out
  p.at(-17, -14, 0.05, () => p.cel(`M4 -5 C-2 -8 -${6 + r * 9} -7 -${8 + r * 14} -8 L-${15 + r * 18} -9 L-${11 + r * 15} -4 L-${17 + r * 19} -1 L-${11 + r * 15} 2 L-${13 + r * 16} 7 C-${5 + r * 8} 6 0 6 4 4 Z`, WATER, { sh: 'M-60 1 H6 V9 H-60 Z', hi: `M-2 -4.500 H-${5 + r * 10} V-3 H-2 Z` }));
  p.cel('M-29 0 C-33 -4 -27 -7 -23 -6 H22 C28 -8 33 -3 28 0 C10 3 -10 3 -29 0 Z', WATER, { sh: 'M-30 -1 H30 V4 H-30 Z', hi: 'M-24 -4 H-14 V-3 H-24 Z' });
  press(p, m, () => {
    p.cel('M21 -20 C28 -22 31 -17 29 -11 C33 -9 31 -4 25 -5 L19 -8 Z', WATER, { sh: 'M20 -12 L32 -14 V-2 H18 Z' });
    p.cel('M-23 -4 C-26 -20 -22 -39 0 -40 C22 -39 26 -20 24 -4 C16 0 -15 0 -23 -4 Z', WATER, { sh: 'M8 -42 C18 -30 18 -12 6 0 H27 V-42 Z M-26 -7 C-8 -1 12 -2 27 -8 V2 H-26 Z', hi: 'M-19 -24 C-19 -30 -16 -33 -13 -34 L-15 -22 Z', inside: () => { p.fill(oval(15, -14, 2.600), WATER[4]); p.fill(oval(11, -22, 1.600), WATER[4]); p.line('M8 -7 C11 -5 15 -5 18 -7', WATER[1], 1.200); } });
    eyes(p, -14.500, 0.500, -20, 0.95, m, { iris: ['#d0486a', '#ffa0b0'], brow: WATER[0], angry: 0.7 });
    mouth(p, -7, -11, 8, m, { teeth: 3, tall: 0.95 });
    p.cel('M-30 -31 C-24 -44 0 -51 19 -43 C27 -39 30 -33 28 -28 C22 -31 17 -31 12 -29 L8 -34 L4 -28 C-8 -27 -20 -28 -30 -31 Z', LEAF, { sh: 'M-32 -30 C-14 -31 6 -34 30 -36 V-24 H-32 Z M10 -48 C20 -40 18 -34 14 -28 L32 -26 V-44 Z', hi: 'M-22 -36 C-16 -42 -8 -45 0 -45 L-4 -42 C-10 -41 -16 -38 -20 -35 Z', inside: () => p.line('M19 -42 C6 -38 -10 -35 -26 -33 M4 -44 L-2 -37 M-8 -43 L-12 -36', LEAF[1], 1.200) });
    p.at(13, -44, 0.15, () => { for (const [a, s] of [[-0.8, 0.42], [0.8, 0.42], [-0.35, 0.52], [0.35, 0.52], [0, 0.58]]) leaf(p, 0, 0, s, a, PETAL); });
  });
}
const wing = (p, x, y, up, flip, cols, inner, s = 1) => p.at(x, y, 0, () => {
  p.cel(`M0 0 C8 ${-12 - up} 18 ${-20 - up * 1.300} 33 ${-19 - up * 1.500} C35 ${-10 - up} 35 ${-2 - up * 0.600} 31 ${7 - up * 0.300} C28 ${1 - up * 0.300} 25 0 21.500 ${9 - up * 0.200} C19 3 15 3 12 10 C9 6 5 5 1 7 Z`, inner, { sh: `M0 2 C12 ${-8 - up} 22 ${-13 - up} 34 ${-13 - up * 1.300} L30 ${-19 - up * 1.500} C18 ${-20 - up * 1.300} 8 ${-12 - up} 0 -2 Z M20 0 L36 -4 V14 H16 Z`, inside: () => p.line(`M33 ${-19 - up * 1.500} C28 -12 23 -2 21.500 8 M33 ${-19 - up * 1.500} C22 -13 14 -3 12 9`, cols[0], 1.200) });
  p.cel(`M-1 1 C7 ${-13 - up} 17 ${-22 - up * 1.300} 33 ${-21 - up * 1.500} L36 ${-27 - up * 1.500} L38 ${-18 - up * 1.500} C24 ${-18 - up * 1.300} 10 ${-9 - up} 3 4 Z`, cols, { hi: `M6 ${-10 - up} C12 ${-16 - up} 18 ${-18 - up * 1.200} 24 ${-19 - up * 1.300} L23 ${-18 - up * 1.300} C16 ${-15 - up} 12 ${-12 - up} 8 -7 Z` });
}, flip * s, s);
const batHead = (p, m, cols, inner, look) => { // a body that is almost all head
  for (const [x, a] of [[-9, -0.24], [10, 0.3]]) p.at(x, -12, a, () => { p.cel('M-7 2 C-8 -10 -4 -19 1 -24 C6 -17 8 -8 7 2 Z', cols, { sh: 'M2 -26 C6 -16 6 -8 4 3 H10 V-26 Z' }); p.fill('M-3.500 1 C-4 -7 -1.500 -13 .8 -16 C3 -12 4 -5 3.500 1 Z', inner[2]); });
  p.cel('M-19 2 C-20 -11 -11 -18 1 -18 C13 -18 21 -10 20 3 L23 6 L18 8 L18 13 L12 12.500 L9 18 L4 14.500 L-1 19 L-5 14.500 L-11 17 L-12 11.500 L-18 11 L-16.500 7 L-22 5 Z', cols, { sh: 'M7 -20 C16 -10 16 6 6 20 H26 V-20 Z M-20 9 C-8 14 8 14 22 6 V22 H-20 Z', hi: 'M-14 -6 C-12 -11 -8 -14 -3 -15 L-6 -11 L-10 -9 L-11 -4 Z' });
  eyes(p, -10, 5, -1, 1.02, m, look);
  mouth(p, -2.500, 7, 8, m, { teeth: 2, tall: 1.05 });
};
function cinderBat(p, m) {
  p.at(0, -34, m.lean, () => {
    const up = m.arm < 0 ? 12 : m.arm > 0.5 ? -8 : m.sq ? -4 : 6;
    wing(p, 14, -2, up, 1, BAT, EMBER); wing(p, -13, -1, up, -1, BAT, EMBER, 0.92);
    for (const x of [-6, 7]) claws(p, x, 17, 0.55, 0.1, BAT, 3);
    batHead(p, m, BAT, EMBER, { brow: BAT[0], iris: ['#e0502a', '#ffc24a'] });
    p.cel('M-6 -17 C-10 -24 -5 -27 -5 -34 C1 -30 1 -26 4 -29 C8 -24 7 -20 4 -16 C1 -14 -4 -14 -6 -17 Z', EMBER, { hi: 'M-3 -17 C-5 -21 -2 -23 -2 -26 C2 -23 3 -19 1 -16 Z' });
  });
}
const hog = (p, m, cols, spikes, { snout = PIG, tusk = 1, back, brow, more } = {}) => { // low, long and full of spines
  for (const x of [-14, -3, 12, 21]) p.cel(`M${x - 4} -8 L${x - 4.500} 0 H${x + 4.500} L${x + 4} -8 Z`, cols, { sh: `M${x} -9 H${x + 6} V1 H${x - 1} Z`, inside: () => p.fill(`M${x - 5} -2 H${x + 5} V1 H${x - 5} Z`, cols[0]) });
  press(p, m, () => {
    back?.();
    spines(p, m.arm > 0.5 ? spikes.map(([x, y, l, w, a]) => [x, y, l * 1.2, w, a]) : m.arm < 0 ? spikes.map(([x, y, l, w, a]) => [x, y, l * 0.8, w, a + 0.12]) : spikes, more ?? THORN);
    p.cel('M-31 -13 C-30 -25 -17 -31 0 -30 C18 -30 29 -21 28 -10 C27 -4 16 -3 0 -3 C-15 -3 -29 -4 -31 -13 Z', cols, { sh: 'M-32 -8 C-14 -3 10 -3 30 -14 V0 H-32 Z M12 -32 C22 -22 20 -10 12 -2 H32 V-32 Z', hi: 'M-20 -24 C-14 -28 -6 -28 0 -28 L-4 -25 C-10 -25 -14 -24 -18 -21 Z', inside: () => p.line('M6 -20 L10 -17 M12 -23 L16 -20 M9 -12 L13 -10 M17 -15 L20 -12', cols[1], 1.300) });
    p.cel('M-36 -20 C-41 -18 -41 -8 -36 -6 C-31 -5 -28 -8 -28 -13 C-28 -18 -31 -21 -36 -20 Z', snout, { sh: 'M-40 -8 C-34 -8 -31 -12 -31 -20 L-25 -20 V-4 H-40 Z', inside: () => { p.fill(oval(-37.500, -14, 1.200, 2), snout[0]); p.fill(oval(-33.500, -14, 1.200, 2), snout[0]); } });
    eyes(p, -25, -12.500, -19, 0.8, m, { brow: brow ?? cols[0], w: 2.800 });
    if (m.open) mouth(p, -23, -9, 6, m, { teeth: 2 });
    p.cel(`M-27 -7 C-31 -8 -33 -12 -32 -${15 + tusk * 3} C-29 -13 -25 -12 -23 -8 Z`, BONE, { sh: 'M-28 -6 L-26 -14 H-20 V-5 Z' });
  });
};
function bramblehog(p, m) {
  hog(p, m, FUR, [[27, -13, 19, 5, 1.35], [22, -20, 22, 5.5, 0.95], [-10, -26, 17, 5, -0.35], [15, -25, 26, 6, 0.6], [-2, -28, 23, 5.5, -0.05], [7, -27, 27, 6, 0.28]], { brow: '#3a1420' });
  p.at(0, 0, m.lean, () => { for (const [x, y] of [[-6, -33], [13, -35]]) ball(p, x, y, 3.4, CLOTH, 1); });
}

// ---------- The ten bosses. They are drawn small too, with a thinner line, and shown big ----------
function bigMoss(p, m) { // a walking hill with a little forest on it
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  const hand = [-38 - r * 11, -10 - b * 25 - r * 5];
  link(p, -20, -16, ...hand, 8, STONE); link(p, 22, -16, 36, -13, 8, STONE);
  for (const x of [-15, 14]) p.cel(`M${x - 9} 0 C${x - 11} -9 ${x + 9} -10 ${x + 9} 0 Z`, STONE, { sh: `M${x} -10 H${x + 11} V1 H${x - 3} Z` });
  press(p, m, () => {
    for (const [x, y, s] of [[12, -48, 0.9], [-3, -51, 1.1]]) p.at(x, y, 0.05, () => { p.cel('M-2 2 V-8 H2 V2 Z', WOOD, {}); p.cel('M0 -31 L6 -21 H3 L9 -12 H5 L11 -3 H-11 L-5 -12 H-9 L-3 -21 H-6 Z', LEAF, { sh: 'M0 -32 H12 V0 H2 Z', hi: 'M-1 -27 L-4 -22 H-1 Z M-3 -18 L-6.500 -13 H-2 Z' }); }, s);
    cap(p, 21, -40, 1, 0.35, CLOTH); cap(p, -20, -40, 0.8, -0.3, EMBER);
    p.cel('M-29 -8 C-36 -30 -22 -52 1 -52 C25 -52 37 -30 30 -8 C20 1 -20 1 -29 -8 Z', DEEP_MOSS, { sh: 'M10 -54 C24 -36 20 -12 4 2 H38 V-54 Z M-32 -10 C-14 -2 12 -4 34 -14 V4 H-32 Z', deep: 'M22 -40 C30 -24 26 -10 16 0 H38 V-40 Z', hi: 'M-23 -31 C-19 -42 -9 -48 1 -48 L-2 -44 L-7 -44 L-9 -39 L-14 -39 L-16 -32 L-20 -28 Z', inside: () => p.line('M14 -38 C17 -34 17 -31 15 -28 M20 -24 C22 -21 22 -18 20 -15 M4 -45 C7 -42 7 -40 6 -38 M8 -10 C11 -8 11 -6 10 -4', DEEP_MOSS[1], 1.300) });
    p.cel('M-25 -28 C-20 -36 8 -36 13 -28 C15 -14 8 -3 -7 -3 C-21 -3 -28 -14 -25 -28 Z', STONE, { sh: 'M2 -35 C8 -22 4 -8 -8 -2 H16 V-35 Z', inside: () => p.line('M6 -14 L9 -10 L7 -6 M-22 -14 L-19 -11', STONE[1], 1) });
    p.cel('M-28 -26 C-22 -40 10 -41 16 -27 L10 -30 L7 -25 L2 -30 L-3 -25 L-8 -30 L-13 -25 L-18 -30 L-22 -24 Z', DEEP_MOSS, { sh: 'M-28 -28 L-6 -31 L17 -29 V-22 H-28 Z' });
    eyes(p, -16, 1, -20, 1, m, { brow: DEEP_MOSS[0], iris: ['#c2661a', '#ffd04a'] });
    mouth(p, -7, -12, 10, m, { teeth: 4, tall: 0.8 });
  });
  for (const [x, y, s, a] of [[36, -13, 1.15, 0.2], [...hand, 1.35, -0.3 - m.arm * 0.15]]) { rock(p, x, y, s, a); p.at(x, y - 7 * s, a, () => p.cel('M-9 3 C-9 -5 8 -6 9 2 L5 0 L2 4 L-2 0 L-5 4 Z', DEEP_MOSS, { sh: 'M0 -7 H10 V5 H0 Z' }), s); }
}
function puddleDuke(p, m) { // a fine gentleman of water
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  link(p, -16, -15, -31 - r * 8, -14 - b * 8, 6, PLUM);
  press(p, m, () => {
    p.cel('M-12 -34 L14 -36 C28 -28 36 -12 37 2 L28 -1 L22 3 L14 -2 L-22 0 Z', CLOTH, { sh: 'M12 -38 C24 -26 26 -10 24 4 H40 V-38 Z', inside: () => p.line('M35 0 C34 -12 28 -26 16 -34', BONE[3], 3) });
    p.cel('M-28 0 C-34 -4 -28 -8 -25 -10 C-27 -28 -20 -45 0 -45 C20 -45 26 -28 23 -10 C28 -8 31 -3 26 0 C10 3 -12 3 -28 0 Z', PLUM, { sh: 'M6 -46 C16 -32 16 -10 4 4 H34 V-46 Z M-32 -4 C-10 1 12 0 32 -6 V5 H-32 Z', hi: 'M-20 -24 C-20 -33 -16 -38 -12 -39 L-15 -23 Z', inside: () => { p.fill(oval(13, -12, 2.600), PLUM[4]); p.fill(oval(9, -21, 1.600), PLUM[4]); } });
    p.cel('M-17 -9 L-7 -5 L3 -9 L3 1 L-7 -3 L-17 1 Z', GOLD, { sh: 'M-7 -5 L4 -10 V2 L-7 -3 Z' }); ball(p, -7, -4, 2.600, CLOTH, 0.900);
    eyes(p, -15, 0.500, -26, 0.98, m, { iris: ['#5e2aa8', '#c89aff'], brow: PLUM[0], angry: 0.6 });
    if (!m.out) p.line('M7.500 -26 a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0 M7 -24 C12 -20 12 -14 10 -10', GOLD[2], 1.500); // a glass for one eye
    mouth(p, -7, -13, 6, m, { teeth: 2 });
    p.cel('M-7 -17 C-11 -20 -17 -18 -21 -21 C-21 -13 -12 -11 -7 -14 C-2 -11 7 -13 7 -21 C3 -18 -3 -20 -7 -17 Z', SOOT, { sh: 'M-7 -14 L8 -17 V-10 H-20 Z' }); // a moustache
    crown(p, 1, -43, 1.05, 0.12);
  });
  p.at(-31 - r * 8, -14 - b * 8, -0.25 - m.arm * (b ? 0.35 : 0.95), () => { p.cel('M-1.500 14 V-26 H1.500 V14 Z', GOLD, { sh: 'M.2 -27 H3 V15 H.2 Z' }); ball(p, 0, -31, 6, WATER); p.cel('M-5 -26 L5 -26 L3 -21 H-3 Z', GOLD, {}); ball(p, 0, 0, 5.500, PLUM); }, 1.050);
}
function nightFlapper(p, m) { // the night sky with teeth
  p.at(0, -37, m.lean, () => {
    const up = m.arm < 0 ? 15 : m.arm > 0.5 ? -9 : m.sq ? -4 : 7;
    for (const [x, f] of [[13, 1], [-12, -1]]) { wing(p, x, 0, up, f, NIGHT, PLUM, 1.12); p.at(x + f * 21, 2 - up * 0.9, 0, () => { p.fill('M0 -4 L1.200 -1.200 L4 0 L1.200 1.200 L0 4 L-1.200 1.200 L-4 0 L-1.200 -1.200 Z M9 -9 L9.700 -7 L12 -6 L9.700 -5 L9 -3 L8.300 -5 L6 -6 L8.300 -7 Z', '#fff2b0'); }, f, 1); }
    p.cel('M3 14 C10 20 14 28 10 34 C7 30 5 32 4 36 C0 30 -2 24 -3 16 Z', NIGHT, { sh: 'M4 14 H16 V38 H4 Z' });
    for (const x of [-7, 7]) claws(p, x, 18, 0.62, 0.1, NIGHT, 3);
    batHead(p, m, NIGHT, PLUM, { brow: NIGHT[0], iris: ['#d8a020', '#fff2a0'], angry: 1.2 });
    p.cel('M-6 -13 C-17 -17 -18 -31 -6 -35 C-11 -29 -9 -21 0 -20 C9 -21 11 -29 6 -35 C18 -31 17 -17 6 -13 C2 -11 -2 -11 -6 -13 Z', GOLD, { sh: 'M0 -21 C9 -21 11 -30 7 -36 L20 -34 V-10 H0 Z', hi: 'M-13 -24 C-13 -28 -11 -31 -9 -32 C-12 -27 -11 -23 -9 -20 Z' }); // the moon as horns
  });
}
function thornback(p, m) { // an iron hog with a helmet
  hog(p, m, GREY_FUR, [[28, -12, 22, 6.500, 1.350], [23, -20, 25, 7, 0.950], [-11, -27, 18, 6, -0.400], [16, -26, 29, 7.500, 0.600], [-3, -29, 26, 7, -0.080], [7, -29, 31, 7.500, 0.260]], { more: SLATE, tusk: 2.2, brow: SLATE[0] });
  p.at(0, 0, m.lean, () => {
    p.cel('M4 -28 C16 -29 26 -22 28 -12 L20 -8 L16 -13 L10 -8 L6 -14 L0 -10 C-2 -17 0 -24 4 -28 Z', SLATE, { sh: 'M14 -30 C22 -22 20 -12 14 -6 H32 V-30 Z M-2 -14 H30 V-6 H-2 Z', hi: 'M4 -24 L10 -25.500 L8 -20 L3 -18 Z', inside: () => { for (const [x, y] of [[7, -18], [16, -18], [23, -14]]) p.fill(oval(x, y, 1.300), GOLD[3]); } });
    p.cel('M-31 -24 C-30 -35 -14 -40 -5 -31 C-3 -28 -3 -24 -5 -20 L-9 -25 C-14 -28 -20 -28 -24 -25 L-29 -20 Z', SLATE, { sh: 'M-14 -38 C-8 -32 -8 -26 -6 -18 H0 V-38 Z', hi: 'M-26 -29 C-24 -33 -19 -35 -16 -35 L-19 -31 Z' });
    p.cel('M-19 -34 L-22 -52 L-12 -36 Z', BONE, { sh: 'M-16 -34 L-22 -54 L-8 -34 Z' });
  });
}
function grandfatherMoss(p, m) { // very old, with candles on his head and a long beard
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  link(p, -18, -14, -35 - r * 10, -12 - b * 14, 7, STONE); link(p, 20, -14, 33, -12, 7, STONE);
  for (const x of [-13, 13]) p.cel(`M${x - 8} 0 C${x - 9} -7 ${x + 8} -8 ${x + 8} 0 Z`, STONE, { sh: `M${x} -8 H${x + 10} V1 H${x - 3} Z` });
  press(p, m, () => {
    candle(p, -9, -50, 9, -0.1); candle(p, 13, -48, 7, 0.16); candle(p, 2, -52, 13, 0.02);
    p.cel('M-27 -6 C-34 -30 -22 -53 1 -53 C25 -53 35 -30 28 -6 C20 0 -20 0 -27 -6 Z', OLD_MOSS, { sh: 'M10 -55 C24 -36 20 -12 6 2 H36 V-55 Z M-30 -8 C-12 -2 12 -3 32 -12 V3 H-30 Z', hi: 'M-22 -32 C-18 -43 -8 -49 2 -49 L-2 -45 L-8 -44 L-11 -38 L-16 -36 L-19 -29 Z', inside: () => p.line('M16 -36 C19 -32 19 -29 17 -26 M21 -22 C23 -19 23 -16 21 -13', OLD_MOSS[1], 1.300) });
    p.cel('M-24 -30 C-19 -38 8 -38 12 -30 C13 -18 6 -12 -7 -12 C-20 -12 -26 -19 -24 -30 Z', STONE, { sh: 'M2 -38 C7 -26 4 -16 -6 -11 H15 V-38 Z', inside: () => p.line('M-14 -33 C-10 -34 -4 -34 0 -33', STONE[1], 1.200) });
    eyes(p, -15, 0.500, -25, 0.86, m, { iris: ['#7a8a2a', '#e6ee80'] });
    if (m.open) mouth(p, -7, -15, 7, m, { teeth: 1 });
    p.cel(`M-7 -17 C-14 -20 -22 -18 -27 -15 C-28 -10 -25 -4 -20 -0.500 L-17 -5 L-13 1 L-9 -4 L-5 1 L-2 -5 L4 -1 C10 -5 12 -10 11 -15 C6 -18 -1 -20 -7 -17 Z`, BONE, { sh: 'M2 -20 C6 -10 4 0 0 10 H14 V-20 Z M-26 -8 L-22 -12 L-19 2 L-24 6 Z', inside: () => p.line('M-20 -12 C-20 -6 -18 -2 -17 1 M-11 -12 C-11 -6 -10 -2 -9 1 M-2 -12 C-1 -7 -2 -3 -2 0', BONE[1], 1.200) });
    p.cel('M-26 -29 C-24 -36 -14 -36 -8 -29 L-13 -30 L-16 -26 L-19 -30 Z M-6 -29 C0 -37 12 -36 14 -28 L8 -30 L5 -26 L1 -30 Z', BONE, { sh: 'M-28 -29 H16 V-24 H-28 Z' }); // bushy brows
  });
  rock(p, 33, -12, 1.05, 0.2);
  p.at(-35 - r * 10, -12 - b * 14, -0.1 - m.arm * (b ? 0.3 : 0.75), () => { p.cel('M-2 14 L-2.500 -20 C-3 -34 -17 -34 -16 -23 C-15 -18 -10 -19 -10.500 -23 C-9 -27 -5 -25 -4 -20 L2 -20 L2.500 14 Z', WOOD, { sh: 'M.3 -26 H6 V16 H.3 Z' }); rock(p, 0, 0, 1.050, -0.200); });
}
function theOverflow(p, m) { // a wave that carries off everything
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  press(p, m, () => {
    p.cel(`M-37 0 C-42 -6 -34 -10 -30 -9 C-32 -22 -26 -34 -14 -40 C-${18 + r * 6} -50 -${28 + r * 9} -52 -${35 + r * 10} -${46 - r * 6} C-${33 + r * 6} -60 -10 -70 8 -60 C28 -50 36 -26 32 -9 C38 -9 42 -3 36 0 C14 4 -14 4 -37 0 Z`, TIDE, { sh: 'M8 -64 C26 -44 24 -14 6 4 H44 V-64 Z M-42 -4 C-14 1 14 0 42 -6 V6 H-42 Z', deep: 'M22 -50 C32 -30 28 -12 18 2 H44 V-50 Z', hi: 'M-23 -21 C-22 -30 -16 -36 -9 -39 C-6 -42 -6 -46 -8 -50 C-1 -46 -2 -38 -8 -35 C-14 -32 -18 -26 -19 -18 Z', inside: () => { p.line('M12 -52 C22 -42 26 -28 24 -14 M4 -48 C13 -40 17 -28 16 -16', TIDE[4], 1.800); } });
    p.cel(`M-${34 + r * 10} -${47 - r * 6} C-31 -60 -10 -70 8 -60 C2 -61 -2 -59 -4 -56 C-8 -60 -13 -58 -14 -53 C-18 -56 -23 -54 -24 -49 C-28 -51 -32 -50 -${34 + r * 10} -${47 - r * 6} Z`, ['#0c3f4a', '#9ae0d0', '#c0f4e6', '#ffffff', '#fff'], { w: 1, sh: 'M-30 -48 C-18 -52 -6 -56 8 -58 V-50 H-36 Z' }); // foam
    p.at(22, -46, 0.55, () => { p.cel('M-10 9 L-12 -8 H12 L10 9 Z', WOOD, { sh: 'M2 -9 H14 V10 H0 Z', inside: () => { p.line('M-4 -9 V10 M4 -9 V10', WOOD[1], 1.200); p.line('M-13 4 H13', SLATE[3], 2.400); } }); p.fill(oval(0, -8, 11, 2.600), WOOD[0]); }, 0.85); // somebody's bucket
    p.at(12, -5, 0.2, () => { p.cel('M-7 0 C-3 -5 4 -5 7 0 L12 -4 V4 L7 1 C4 5 -3 5 -7 0 Z', EMBER, { sh: 'M-8 1 H13 V6 H-8 Z' }); p.fill(oval(-3.500, -0.800, 1), EMBER[0]); }); // and a fish
    eyes(p, -17, 0, -24, 1.050, m, { iris: ['#128a78', '#a0ffe0'], brow: TIDE[0], w: 2.800 });
    mouth(p, -8, -14, 12, m, { teeth: 5, tall: 0.85 });
  });
  if (b) p.fill('M-40 -20 C-44 -24 -42 -28 -40 -31 C-38 -28 -36 -24 -40 -20 Z', TIDE[3]);
}
function sootMother(p, m) { // round, dark, and never without her little ones
  const flap = m.arm < 0 ? 13 : m.arm > 0.5 ? -8 : m.sq ? -3 : 7;
  p.at(0, -31, m.lean, () => {
    wing(p, 17, -4, flap, 1, SOOT, BAT, 1.05); wing(p, -16, -3, flap, -1, SOOT, BAT, 0.98);
    for (const [x, a] of [[-11, -0.35], [13, 0.4]]) p.at(x, -18, a, () => { p.cel('M-8 4 C-9 -8 -4 -16 2 -20 C8 -13 9 -5 8 4 Z', SOOT, { sh: 'M3 -22 C7 -12 6 -4 4 5 H12 V-22 Z' }); p.fill('M-3.500 2 C-4 -5 -1 -10 1.500 -12 C4 -8 4.500 -3 4 2 Z', PETAL[1]); });
    p.cel('M-25 2 C-27 -17 -14 -26 1 -26 C17 -26 28 -16 26 3 L30 8 L24 10 L25 17 L18 16 L15 23 L8 19 L2 26 L-4 19 L-11 23 L-14 16 L-22 17 L-21 10 L-28 8 Z', SOOT, { sh: 'M8 -28 C22 -14 20 8 8 28 H34 V-28 Z M-28 12 C-10 18 12 18 32 6 V30 H-28 Z', hi: 'M-17 -11 C-14 -18 -9 -21 -3 -22 L-7 -17 L-12 -14 L-13 -8 Z' });
    p.cel('M-21 -9 C-20 -22 -4 -26 7 -18 C14 -13 13 -3 8 1 L7 7 L2 5 L-1 9 L-5 5 L-9 9 L-12 4 L-17 4 C-21 1 -22 -4 -21 -9 Z', BONE, { sh: 'M2 -24 C8 -12 6 0 0 10 H16 V-24 Z', inside: () => { p.line('M-2 -21 L0 -16 L-3 -13', BONE[1], 1.300); } }); // a mask of bone
    for (const x of [-14, 0]) p.fill(oval(x, -5, 5.500, 6), SOOT[0]);
    if (m.out) eyes(p, -14, 0, -5, 0.8, m, { dark: '#ffb060' }); else for (const x of [-15, -1]) { p.fill(oval(x, -5, 3, 3.800), EMBER[2]); p.fill(oval(x - 0.300, -4, 1.700, 2.300), EMBER[4]); }
    if (m.open) mouth(p, -5, 11, 7, m, { teeth: 3 });
    for (const [x, y, s] of [[17, 12, 0.330], [-18, 17, 0.300], [21, -8, 0.270]]) p.at(x, y, 0.1, () => { wing(p, 12, 0, flap, 1, BAT, EMBER, 0.9); wing(p, -12, 0, flap, -1, BAT, EMBER, 0.9); batHead(p, m, BAT, EMBER, {}); }, s);
  });
}
function bristleKing(p, m) { // a hog on two legs, who took a crown
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  link(p, -10, -22, -29 - r * 7, -19 - b * 5, 7, RED_FUR);
  for (const x of [-9, 11]) p.cel(`M${x - 6} -10 L${x - 8} 0 H${x + 6} L${x + 6} -10 Z`, RED_FUR, { sh: `M${x} -11 H${x + 8} V1 H${x - 1} Z`, inside: () => p.fill(`M${x - 9} -3 H${x + 8} V1 H${x - 9} Z`, RED_FUR[0]) });
  press(p, m, () => {
    spines(p, [[25, -16, 20, 5, 1.500], [25, -26, 24, 5.500, 1.150], [-7, -52, 17, 4.500, -0.350], [21, -38, 26, 6, 0.850], [13, -47, 25, 6, 0.500], [3, -51, 22, 5.500, 0.120]].map(([x, y, l, w, a]) => [x, y, l * (1 + r * 0.15), w, a]), SOOT);
    p.cel('M10 -36 C24 -34 33 -18 35 0 L28 -3 L23 2 L17 -3 L8 0 Z', CLOTH, { sh: 'M20 -36 C28 -20 27 -8 25 3 H38 V-36 Z' });
    p.cel('M-19 -10 C-24 -26 -18 -40 1 -40 C20 -40 27 -26 23 -10 C16 -3 -12 -3 -19 -10 Z', RED_FUR, { sh: 'M6 -42 C16 -28 14 -12 2 -2 H28 V-42 Z', hi: 'M-15 -22 C-15 -28 -13 -32 -10 -34 L-11 -20 Z' });
    p.cel('M-15 -11 C-19 -20 -14 -28 -5 -28 C4 -28 8 -20 5 -11 C0 -7 -10 -7 -15 -11 Z', FUR, { w: 0.800, sh: 'M-2 -29 C4 -20 2 -12 -3 -7 H10 V-29 Z' });
    p.cel('M-25 -36 C-26 -50 -12 -57 2 -56 C17 -55 23 -44 20 -34 C14 -26 -16 -24 -25 -36 Z', RED_FUR, { sh: 'M6 -57 C16 -46 12 -34 4 -27 H24 V-57 Z', hi: 'M-17 -47 C-13 -51 -7 -53 -2 -53 L-6 -49 L-13 -46 Z' });
    p.cel('M-28 -42 C-34 -41 -34 -30 -28 -28 C-22 -27 -18 -30 -18 -35 C-18 -40 -22 -43 -28 -42 Z', PIG, { sh: 'M-32 -30 C-25 -30 -22 -34 -22 -42 L-16 -42 V-26 H-32 Z', inside: () => { p.fill(oval(-29, -35, 1.300, 2.200), PIG[0]); p.fill(oval(-24.500, -35, 1.300, 2.200), PIG[0]); } });
    eyes(p, -15.500, -1.500, -42, 0.86, m, { brow: RED_FUR[0], w: 3, iris: ['#b01c2c', '#ff8a50'] });
    if (m.open) mouth(p, -13, -31, 7, m, { teeth: 2 });
    p.cel('M-17 -27 C-22 -28 -24 -33 -23 -40 C-19 -37 -14 -34 -12 -29 Z', BONE, { sh: 'M-18 -26 L-16 -38 H-8 V-25 Z' });
    p.cel('M-18 -29 C-8 -24 8 -24 20 -30 C24 -26 23 -21 18 -20 L13 -23 L9 -18 L4 -23 L-1 -18 L-6 -23 L-11 -19 L-15 -24 C-19 -23 -20 -27 -18 -29 Z', BONE, { sh: 'M4 -26 L22 -30 V-16 H2 Z M-20 -25 H24 V-17 H-20 Z' }); // a collar of fur
    crown(p, 0, -54, 0.95, 0.08, CLOTH);
  });
  claws(p, 24, -17, 0.85, -0.3, RED_FUR);
  p.at(-29 - r * 7, -19 - b * 5, -0.5 - m.arm * (b ? 0.250 : 1.050), () => { // a club of thorns
    p.cel('M-2 9 L-2.500 -12 L-6 -20 C-8 -31 8 -31 6 -20 L2.500 -12 L2 9 Z', WOOD, { sh: 'M.4 -30 H9 V10 H.4 Z' }); spines(p, [[-5, -21, 8, 2.600, -1.300], [5, -21, 8, 2.600, 1.300], [0, -27, 8, 2.600, 0], [-4, -26, 7, 2.400, -0.700], [4, -26, 7, 2.400, 0.700]], SLATE); claws(p, 0, 0, 0.900, 0.200, RED_FUR);
  }, 1.050);
}
function stoneJaw(p, m) { // a stone head with a jaw like a gate
  const jaw = m.open ? 11 : m.arm < 0 ? -2 : m.sq;
  for (const x of [-16, 16]) p.cel(`M${x - 9} 0 L${x - 8} -8 H${x + 8} L${x + 9} 0 Z`, SLATE, { sh: `M${x} -9 H${x + 11} V1 H${x - 2} Z` });
  press(p, { ...m, sq: 0 }, () => {
    for (const [x, y, l, a] of [[20, -47, 17, 0.6], [-15, -49, 13, -0.35], [11, -52, 23, 0.24], [0, -53, 18, -0.08]]) p.at(x, y, a, () => p.cel(`M-5 3 L-5 ${-l * 0.6} L0 ${-l} L5 ${-l * 0.55} L5 3 Z`, WATER, { sh: `M.5 ${-l - 2} L7 ${-l * 0.5} V4 H.5 Z`, hi: `M-3.500 0 V${-l * 0.55} L-1.500 ${-l * 0.75} V0 Z` }));
    p.cel(`M-31 -21 L-33 ${-9 + jaw * 0.5} L-24 ${-1 + jaw * 0.2} L16 0 L29 -7 L30 -22 Z`, SLATE, { sh: 'M4 -24 L8 2 H34 V-24 Z M-34 -5 H34 V4 H-34 Z', inside: () => p.line('M12 -14 L16 -8 L13 -3 M22 -16 L25 -11', SLATE[1], 1.300) }); // the jaw
    p.fill(`M-28 -34 L-29 ${-13 + jaw * 0.4} L14 ${-12 + jaw * 0.4} L22 -14 L24 -34 Z`, MOUTH[0]);
    for (const x of [-25, -14, -3, 8]) p.cel(`M${x - 4.500} ${-9 + jaw * 0.45} L${x - 3} ${-18 + jaw * 0.3} L${x + 3} ${-18 + jaw * 0.3} L${x + 4.500} ${-9 + jaw * 0.45} Z`, BONE, { w: 0.900, sh: `M${x} -30 H${x + 6} V4 H${x} Z` });
    p.at(0, -jaw * 0.35, 0, () => {
      p.cel('M-34 -22 L-31 -38 L-20 -50 L8 -54 L26 -46 L34 -30 L32 -19 L18 -22 L12 -26 L-24 -26 Z', SLATE, { sh: 'M8 -56 L16 -40 L12 -18 H38 V-56 Z M-36 -28 H36 V-16 H-36 Z', deep: 'M24 -48 L28 -34 L24 -16 H38 V-48 Z', hi: 'M-27 -37 L-18 -46 L-4 -49 L-8 -45 L-17 -42 L-22 -34 Z', inside: () => p.line('M4 -53 L8 -46 L4 -41 M20 -38 L24 -33 L21 -28', SLATE[1], 1.300) });
      for (const x of [-20, -9, 2]) p.cel(`M${x - 4.500} -27 L${x} -18 L${x + 4.500} -27 Z`, BONE, { w: 0.900, sh: `M${x} -28 H${x + 6} L${x} -17 Z` });
      p.cel('M-30 -36 L-10 -31 L12 -38 L10 -43 L-10 -38 L-28 -43 Z', SLATE, { w: 1, sh: 'M-30 -36 L-10 -34 L12 -40 V-30 H-30 Z' });
      for (const x of [-20, 0]) if (m.out) p.line(`M${x - 3} -35 L${x + 3} -29 M${x + 3} -35 L${x - 3} -29`, WATER[4], 2.200); else { p.fill(oval(x, -32, 4.600, 3.600), SLATE[0]); p.fill(oval(x - 0.500, -32, 2.900, 2.400), WATER[3]); p.fill(oval(x - 1, -32.500, 1.400, 1.200), '#ffffff'); }
    });
  });
}
function oldStump(p, m) { // the old tree at the end of the road, with the lantern it stole
  const r = Math.max(0, m.arm), b = Math.max(0, -m.arm);
  const bough = (x, y, a, s, flip) => p.at(x, y, a, () => p.cel('M4 6 C-6 5 -14 2 -20 -4 L-31 -3 L-23 -8 L-32 -14 L-21 -12 L-24 -22 L-16 -12 C-10 -7 -3 -6 4 -7 Z', BARK, { sh: 'M6 0 C-8 0 -16 -3 -22 -7 L-34 -1 V8 H6 Z', hi: 'M-14 -7 C-9 -4 -4 -3 1 -3.500 V-2 C-5 -2 -11 -4 -14 -7 Z' }), s * flip, s);
  bough(24, -28 - m.sq, -0.25, 0.95, -1);
  const x = -19 - r * 13, y = -26 - b * 14 + r * 3; // the long arm, and the lantern at its end
  bough(x + 4, y, 0.05 + b * 0.7 - r * 0.18, 1.080, 1);
  press(p, m, () => {
    p.cel('M-33 1 C-28 -3 -24 -8 -23 -16 C-26 -28 -25 -40 -23 -50 L-16 -45 L-12 -58 L-5 -47 L2 -61 L7 -48 L15 -55 L18 -45 L25 -50 C27 -38 27 -26 24 -15 C25 -8 29 -3 35 1 L24 0 L19 4 L12 -1 L3 4 L-6 -1 L-14 4 L-21 0 Z', BARK, { sh: 'M8 -62 C18 -44 16 -20 8 6 H38 V-62 Z M-36 -3 C-14 -1 14 -2 38 -6 V6 H-36 Z', deep: 'M20 -52 C24 -34 20 -14 18 4 H38 V-52 Z', hi: 'M-20 -40 L-17 -41 L-18 -28 L-20 -24 Z M-10 -48 L-7 -44 L-9 -40 Z', inside: () => p.line('M14 -42 C15 -34 13 -30 15 -24 M20 -36 C21 -28 19 -22 21 -14 M-4 -46 C-3 -42 -4 -40 -3 -37 M10 -12 C12 -8 11 -5 13 -2', BARK[1], 1.500) });
    p.cel('M7 -49 C16 -56 28 -52 29 -44 C26 -45 24 -42 23 -38 C20 -41 17 -41 15 -37 C13 -42 9 -44 7 -49 Z', MOSS, { sh: 'M14 -52 C22 -48 20 -42 16 -36 H32 V-52 Z', hi: 'M12 -49 C15 -52 19 -52 22 -51 L18 -49 L14 -47 Z' });
    leaf(p, -11, -56, 0.62, -0.5, LEAF); leaf(p, -11, -56, 0.55, 0.35, LEAF);
    for (const x of [-16, 3]) { p.fill(oval(x, -28, 7.500, 7), BARK[0]); if (m.out) p.line(`M${x - 3} -31 L${x + 3} -25 M${x + 3} -31 L${x - 3} -25`, EMBER[3], 2.200); else { p.fill(oval(x - 0.500, -27.500, 4.200, 4.600), EMBER[2]); p.fill(oval(x - 0.800, -26.500, 2.600, 3), EMBER[4]); } }
    p.cel('M-27 -36 L-8 -30 L-7 -35 L-24 -42 Z M15 -37 L-4 -30 L-5 -35 L11 -43 Z', BARK, { w: 1.100, sh: 'M-28 -35 L-8 -32 L16 -37 V-28 H-28 Z' });
    mouth(p, -7, -16, 12, m, { teeth: 4, tall: 0.8, fang: '#ecc284' });
    p.at(20, -16, 0.5, () => { p.cel('M-1.500 -2 L-2 -21 H2 L1.500 -2 Z', WOOD, {}); p.cel('M-8 2 C-9 -3 -5 -6 -2 -6 L6 -6 L8 1 C3 4 -4 5 -8 2 Z', SLATE, { sh: 'M-9 1 H9 V6 H-9 Z' }); }, 0.95); // an axe somebody left there
  });
  p.at(x - 27 + b * 9, y + 1 - b * 20, r * 0.5 - b * 0.3, () => { p.line('M0 -8 V-1', BARK[0], 2); p.cel('M-5 1 L-7 6 V15 L-4 19 H4 L7 15 V6 L5 1 C2 -2 -2 -2 -5 1 Z', GOLD, { sh: 'M1 -2 H9 V20 H2 Z' }); p.fill('M-4 6 H4 V14 L2 16 H-2 L-4 14 Z', '#fff6c0'); }, 1.050);
}

// scale: how much bigger it is shown. flies: it beats its wings and bobs up and down.
export const BEASTS = {
  mossling: { draw: mossling, scale: 0.86 }, puddlekin: { draw: puddlekin, scale: 0.92 }, cinderBat: { draw: cinderBat, scale: 0.94, flies: true }, bramblehog: { draw: bramblehog, scale: 0.9 },
  bigMoss: { draw: bigMoss, scale: 1.62 }, puddleDuke: { draw: puddleDuke, scale: 2.2 }, nightFlapper: { draw: nightFlapper, scale: 2.2, flies: true }, thornback: { draw: thornback, scale: 2.05 },
  grandfatherMoss: { draw: grandfatherMoss, scale: 1.85 }, theOverflow: { draw: theOverflow, scale: 2.35 }, sootMother: { draw: sootMother, scale: 2.15, flies: true }, bristleKing: { draw: bristleKing, scale: 1.85 },
  stoneJaw: { draw: stoneJaw, scale: 1.9 }, oldStump: { draw: oldStump, scale: 1.95 },
};
export const isBeast = (kind) => kind in BEASTS;
export function paintBeast(ctx, kind, pose) {
  const { draw, scale } = BEASTS[kind];
  ctx.save();
  ctx.scale(scale, scale);
  draw(pen(ctx, { lw: scale > 1.2 ? 0.95 : 1.15 }), BEAST_POSES[pose]);
  ctx.restore();
}
