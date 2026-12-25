// Colours and parts that several monsters and bosses share. The monsters: beasts.js, beasts-meadow.js and beasts-ember.js.
import { reach } from './pen.js';
// ---------- Colours: line, deep, shade, base, light ----------
export const MOSS = ['#173a2e', '#226044', '#3d8c48', '#79bf4a', '#c4e96e'];
export const DEEP_MOSS = ['#10302e', '#1c5048', '#2f7a52', '#58a656', '#a6d97a'];
export const OLD_MOSS = ['#33381c', '#5c6430', '#8a9446', '#bfc46a', '#eef0a8'];
export const STONE = ['#33303f', '#5c586c', '#8a8698', '#b9b4be', '#e6e2e2'];
export const SLATE = ['#1e2440', '#3a4468', '#5e6c96', '#90a2c8', '#d0e0f4'];
export const WATER = ['#12386a', '#1f64a4', '#3696d6', '#6ccdf2', '#d6f8ff'];
export const PLUM = ['#2c1450', '#4c2a86', '#7448b8', '#a47ae0', '#e2ccff'];
export const TIDE = ['#0c3f4a', '#147066', '#22a08c', '#58d2b0', '#ccffe8'];
export const LEAF = ['#16402c', '#25693a', '#42944a', '#7cc458', '#d0f088'];
export const PETAL = ['#6a1444', '#a82c62', '#e0568a', '#ff96b2', '#ffd8e0'];
export const BAT = ['#24103e', '#432066', '#6a3698', '#9a5cc8', '#d8a8f4'];
export const EMBER = ['#5a1a1c', '#a83a26', '#e8702c', '#ffae48', '#ffe69a'];
export const NIGHT = ['#0e1238', '#1c2660', '#304494', '#5676ce', '#a8c8ff'];
export const SOOT = ['#17121e', '#2e2636', '#4c4256', '#72667c', '#aca0b4'];
export const FUR = ['#3e1e18', '#6e3a24', '#a4602e', '#d49248', '#f8cc84'];
export const RED_FUR = ['#3c1018', '#6c1e26', '#a43a32', '#d8664a', '#ffb088'];
export const GREY_FUR = ['#22263a', '#444a62', '#6c748c', '#a0a8b8', '#dce2e8'];
export const THORN = ['#14302a', '#22563e', '#3a8450', '#6fb45c', '#c0e680'];
export const BONE = ['#5a4238', '#a8907a', '#dcc8a8', '#fff4dc', '#ffffff'];
export const GOLD = ['#6a3414', '#b4661e', '#eca02c', '#ffd65a', '#fff6b8'];
export const CLOTH = ['#4c0f26', '#841e38', '#bc3444', '#ec5c56', '#ffa08a'];
export const WOOD = ['#34201c', '#5e3a2a', '#8e5c38', '#be8a50', '#ecc284'];
export const BARK = ['#2e1c1e', '#523430', '#7c5240', '#a87a56', '#dcb486'];
export const PIG = ['#6a2430', '#b85a5c', '#e89488', '#ffc4b0', '#ffe6dc'];
export const MOUTH = ['#33142c', '#5a1a34', '#5a1a34', '#7a2440', '#ff8a8a'];

// ---------- Parts for everybody ----------
export const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
export const ball = (p, x, y, r, cols, w) => p.cel(oval(x, y, r), cols, { w, sh: `M${x - r * 0.2} ${y + r * 1.2} C${x + r * 0.7} ${y + r * 0.6} ${x + r * 0.8} ${y - r * 0.3} ${x + r * 0.3} ${y - r * 1.2} H${x + r * 1.4} V${y + r * 1.4} H${x - r} Z`, hi: oval(x - r * 0.4, y - r * 0.42, r * 0.24, r * 0.18) });
// Two big eyes with a brow. x1 is the one in front. iris: middle and light of the eye.
export function eyes(p, x1, x2, y, s, m, { iris = ['#c2661a', '#ffc23e'], white = '#fff8dc', dark = '#2c1636', brow = null, angry = 1, w = 2.4 } = {}) {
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
export function mouth(p, x, y, w, m, { teeth = 2, tall = 1, fang = '#fff8e4' } = {}) {
  const h = w * (m.open ? 0.72 : 0.3) * tall;
  if (m.out) return p.line(`M${x - w * 0.6} ${y + 3} C${x - w * 0.3} ${y} ${x + w * 0.3} ${y} ${x + w * 0.6} ${y + 3}`, MOUTH[0], 1.8);
  p.cel(`M${x - w} ${y} C${x - w * 0.4} ${y + 2} ${x + w * 0.4} ${y + 2} ${x + w} ${y - 0.5} C${x + w * 0.9} ${y + h * 1.25} ${x - w * 0.9} ${y + h * 1.25} ${x - w} ${y} Z`, [MOUTH[0], MOUTH[1], MOUTH[1], MOUTH[1], '#fff'], { w: 1, inside() {
    if (m.open) p.fill(oval(x, y + h * 0.95, w * 0.55, h * 0.36), '#ff7a80');
    for (let i = 0; i < teeth; i++) { const u = teeth === 1 ? 0 : (i / (teeth - 1)) * 2 - 1; const tx = x + u * w * 0.68, t = w * (teeth > 3 ? 0.17 : 0.2); p.fill(`M${tx - t} ${y - 1} H${tx + t} L${tx} ${y + 2 + h * 0.52} Z`, fang); }
    if (m.open && teeth > 2) for (let i = 0; i < teeth - 1; i++) { const tx = x + ((i + 0.5) / (teeth - 1) * 2 - 1) * w * 0.6; p.fill(`M${tx - w * 0.13} ${y + h * 1.2} H${tx + w * 0.13} L${tx} ${y + h * 0.62} Z`, fang); }
  } });
}
export const rock = (p, x, y, s, turn, cols = STONE) => p.at(x, y, turn, () => p.cel('M-8 3 L-7 -5 L-1 -8 L7 -5 L8 3 L3 7 L-5 6.500 Z', cols, { sh: 'M1 -9 L9 -6 V9 H-3 L2 1 Z M-9 4 H9 V9 H-9 Z', hi: 'M-5.500 -4 L-1 -6.500 L0 -4 L-4.500 -1.500 Z', inside: () => p.line('M-3 3 L-1 0 L-2.500 -2', cols[1], 0.900) }), s);
export const cap = (p, x, y, s, turn, cols) => p.at(x, y, turn, () => { // a mushroom
  p.cel('M-2.500 1 L-2 -8 H2.200 L3 1 Z', BONE, { sh: 'M.5 -9 H4 V2 H0 Z' });
  p.cel('M-9 -7 C-9 -15 9 -15.500 9.500 -7 C5 -5 -5 -5 -9 -7 Z', cols, { sh: 'M3 -15 C7 -10 5 -7 0 -5 H11 V-15 Z', hi: 'M-6 -9 C-5 -12 -3 -13 -1 -13 L-3 -9.500 Z', inside: () => { p.fill(oval(1, -10.500, 1.800, 1.400), BONE[3]); p.fill(oval(6, -8.200, 1.200, 1), BONE[3]); } });
}, s);
export const candle = (p, x, y, h, turn = 0) => p.at(x, y, turn, () => {
  p.cel(`M-3 1 V${-h} C-2 ${-h - 1.500} 2 ${-h - 1.500} 3 ${-h} V1 Z`, BONE, { sh: `M.6 ${-h - 2} H4 V2 H.6 Z`, inside: () => p.fill(`M-3.500 ${-h - 1} H1 V${-h + 5} C0 ${-h + 7} -1 ${-h + 6} -1.200 ${-h + 3} C-2 ${-h + 4} -3.500 ${-h + 3} -3.500 ${-h} Z`, '#ffffff') });
  p.cel(`M0 ${-h - 0.500} C-4 ${-h - 3} -2.500 ${-h - 7} .6 ${-h - 12} C3.500 ${-h - 7} 4 ${-h - 3} 0 ${-h - 0.500} Z`, EMBER, { w: 0.900, sh: '', hi: `M0 ${-h - 1} C-2 ${-h - 3} -1 ${-h - 5} .4 ${-h - 7} C2 ${-h - 5} 2 ${-h - 3} 0 ${-h - 1} Z` });
});
export const crown = (p, x, y, s, turn, gem = PETAL) => p.at(x, y, turn, () => {
  p.cel('M-12 0 L-14.500 -13 L-7 -7 L-5 -17 L0 -8.500 L5 -17 L7 -7 L14.500 -13 L12 0 C5 2.500 -5 2.500 -12 0 Z', GOLD, { sh: 'M1 -18 L16 -16 V4 H-2 L4 -4 Z M-13 -1.500 C-4 1 4 1 13 -1.500 V4 H-13 Z', hi: 'M-10.500 -8 L-7.500 -5.500 L-8 -2 L-10 -2.500 Z' });
  p.cel('M0 -6 L3 -2.700 L0 .6 L-3 -2.700 Z', gem, { w: 0.800, hi: 'M-1.500 -2.900 L0 -4.800 L.3 -2.900 Z' });
}, s);
// An arm from the body to a hand. It is drawn before the body, so it grows out of it.
// reaches: how far it comes. For the last part it stretches a little and gets thinner, by a fifth at most, so a strike looks alive.
export const GIVE = 1.2;
export const arms = []; // for the test: how far each hand is away, and how long the arm is at rest
export const link = (p, x1, y1, x2, y2, w, cols, reaches) => {
  const away = Math.hypot(x2 - x1, y2 - y1);
  const rest = reaches / GIVE;
  arms.push([away, rest]);
  if (arms.length > 200) arms.length = 0;
  const give = Math.min(GIVE, Math.max(1, away / (rest - 0.2)));
  const bone = rest * give / 2;
  const [elbow, hand] = reach([x1, y1], [(x1 + x2) / 2, Math.max(y1, y2) + 20], [x2, y2], bone, bone);
  const d = `M${x1} ${y1} Q${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`;
  const thick = w / Math.sqrt(give);
  p.line(d, cols[0], thick + 2.6); p.line(d, cols[2], thick); p.at(0, -w * 0.18, 0, () => p.line(d, cols[3], thick * 0.55));
};
export const claws = (p, x, y, s, turn, cols, n = 3) => p.at(x, y, turn, () => { for (let i = 0; i < n; i++) p.cel(`M${-6 + i * 4} 1 L${-8.500 + i * 4} 8 L${-2.500 + i * 4} 2 Z`, BONE, { w: 0.900 }); ball(p, 0, 0, 6.500, cols); }, s);
export const leaf = (p, x, y, s, turn, cols = LEAF) => p.at(x, y, turn, () => p.cel('M0 0 C-7 -5 -7 -14 0 -21 C7 -14 7 -5 0 0 Z', cols, { sh: 'M0 0 V-22 H9 V1 Z', inside: () => p.line('M0 0 V-16', cols[1], 1) }), s);
export const spines = (p, list, cols) => { for (const [x, y, l, w, a] of list) p.at(x, y, a, () => p.cel(`M${-w} 2 L0 ${-l} L${w} 2 Z`, cols, { sh: `M.6 3 V${-l - 1} L${w + 2} 3 Z`, hi: `M${-w * 0.5} -1 L-.5 ${-l * 0.7} L-.2 -1 Z` })); };
export const press = (p, m, draw, x = 0) => p.at(x, 0, m.lean, draw, 1 + m.sq * 0.012, 1 - m.sq * 0.022);
// The wing of a bat. up: how far it is raised, flip: -1 for the other side.
export const wing = (p, x, y, up, flip, cols, inner, s = 1) => p.at(x, y, 0, () => {
  p.cel(`M0 0 C8 ${-12 - up} 18 ${-20 - up * 1.300} 33 ${-19 - up * 1.500} C35 ${-10 - up} 35 ${-2 - up * 0.600} 31 ${7 - up * 0.300} C28 ${1 - up * 0.300} 25 0 21.500 ${9 - up * 0.200} C19 3 15 3 12 10 C9 6 5 5 1 7 Z`, inner, { sh: `M0 2 C12 ${-8 - up} 22 ${-13 - up} 34 ${-13 - up * 1.300} L30 ${-19 - up * 1.500} C18 ${-20 - up * 1.300} 8 ${-12 - up} 0 -2 Z M20 0 L36 -4 V14 H16 Z`, inside: () => p.line(`M33 ${-19 - up * 1.500} C28 -12 23 -2 21.500 8 M33 ${-19 - up * 1.500} C22 -13 14 -3 12 9`, cols[0], 1.200) });
  p.cel(`M-1 1 C7 ${-13 - up} 17 ${-22 - up * 1.300} 33 ${-21 - up * 1.500} L36 ${-27 - up * 1.500} L38 ${-18 - up * 1.500} C24 ${-18 - up * 1.300} 10 ${-9 - up} 3 4 Z`, cols, { hi: `M6 ${-10 - up} C12 ${-16 - up} 18 ${-18 - up * 1.200} 24 ${-19 - up * 1.300} L23 ${-18 - up * 1.300} C16 ${-15 - up} 12 ${-12 - up} 8 -7 Z` });
}, flip * s, s);
