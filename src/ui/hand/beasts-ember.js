// The monsters and bosses of the Ember Wood, drawn by hand. How a drawing works: see beasts.js.
import { BARK, BAT, BONE, CLOTH, EMBER, GOLD, SLATE, SOOT, WOOD, ball, claws, crown, eyes, link, mouth, oval, press, spines, wing } from './beast-kit.js';

// ---------- Colours: line, deep, shade, base, light ----------
const ASH = ['#1e1a30', '#3e3854', '#665e7e', '#9890aa', '#d8d0dc'];
const RUST = ['#3a1218', '#742a26', '#b04a30', '#e47e48', '#ffc48c'];
const PALE = ['#4a3448', '#a08494', '#d8c0c0', '#fff2e4', '#ffffff'];
const TAR = ['#140e24', '#2a2044', '#463868', '#6a5890', '#b8a6d4'];
const GREEN_TAR = ['#0e2426', '#1c4640', '#2f7058', '#58a274', '#b4e4a4'];
const RED_TAR = ['#2a0a1c', '#561a30', '#8c2e40', '#c45054', '#ffa488'];
const IRON = ['#1c1a2a', '#3c3a50', '#626078', '#9290a6', '#d2d0dc'];
const BRASS = ['#3e2414', '#7c4c22', '#b67c34', '#e8b354', '#ffe8a0'];
const CRIMSON = ['#360a24', '#6e1638', '#b02a4a', '#ea5464', '#ffaca0'];
const SMOKE = ['#2a2440', '#4c4468', '#786e92', '#a89eba', '#e4dce8'];
const CHAR = ['#1e1426', '#40303e', '#6a4e58', '#9c7a7a', '#dab8a8'];
const FIRE_EYES = ['#d8481a', '#ffc648'];

const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// ---------- Fire and coal ----------
const flame = (p, x, y, s, turn = 0) => p.at(x, y, turn, () => {
  p.cel('M-7 2 C-13 -6 -8 -13 -6 -21 C-2 -17 -2 -14 -1 -12 C2 -18 2 -25 6 -32 C8 -23 14 -16 12 -7 C11 -1 7 3 2 4 C-2 4 -5 4 -7 2 Z', EMBER, { w: 1, sh: 'M4 -34 C8 -20 10 -8 2 5 H16 V-34 Z' });
  p.fill('M-4 2 C-8 -4 -4 -8 -3 -13 C0 -10 1 -9 2 -8 C4 -11 4 -14 5 -17 C9 -10 9 -3 5 2 C2 4 -2 4 -4 2 Z', EMBER[4]);
}, s);
const glowing = (p, d, w = 1.8) => { p.line(d, EMBER[2], w); p.line(d, EMBER[4], w * 0.45); }; // cracks with fire in them
function fireMouth(p, x, y, w, m, teeth = 3, dark = TAR[0]) {
  const h = w * (m.open ? 0.95 : 0.5);
  if (m.out) return mouth(p, x, y, w, m);
  p.cel(`M${x - w} ${y} C${x - w * 0.4} ${y + 2} ${x + w * 0.4} ${y + 2} ${x + w} ${y - 0.5} C${x + w * 0.9} ${y + h * 1.2} ${x - w * 0.9} ${y + h * 1.2} ${x - w} ${y} Z`, [dark, EMBER[1], EMBER[2], EMBER[2], '#fff'], { w: 1.200, inside() {
    p.fill(oval(x, y + h, w * 0.75, h * 0.55), EMBER[4]);
    for (let i = 0; i < teeth; i++) { const tx = x + ((i + 0.5) / teeth * 2 - 1) * w * 0.85, t = w / teeth * 0.62; p.fill(`M${tx - t} ${y - 2} H${tx + t} L${tx} ${y + h * 0.62} Z`, dark); }
  } });
}

// ---------- Foxes ----------
const foxLeg = (p, x, turn, cols, top = -10) => p.at(x, top, turn, () => { p.cel(`M-4 -4 L-3 ${-top - 4} C-5 ${-top - 3} -6 ${-top} -5 ${-top} H4 L4.500 -4 C4 -8 -3 -8 -4 -4 Z`, cols, { sh: `M.5 -5 H6 V${-top + 1} H-1 Z`, inside: () => p.fill(`M-7 ${-top - 5} H6 V${-top + 1} H-7 Z`, cols[1]) }); p.fill(oval(0.2, -5, 3.9, 3.6), cols[3]); });
const foxTail = (p, turn, cols, x = 14, y = -12, s = 1) => p.at(x, y, turn, () => p.cel('M-3 5 C-5 -2 0 -5 6 -4 C16 -3 21 -12 18 -22 C16 -29 13 -33 16 -42 C20 -39 21 -36 22 -33 C24 -38 23 -42 27 -47 C28 -40 34 -34 34 -23 C34 -6 20 8 4 8 Z', cols, { sh: 'M-3 4 C14 6 26 -6 26 -24 L38 -30 V10 H-4 Z', inside() {
  p.fill('M8 -50 H40 V-21 L34 -25 L31 -18 L27 -24 L23 -17 L19 -22 L12 -18 Z', EMBER[3]); p.fill('M27 -50 H40 V-22 L34 -25 L31 -18 L28 -24 Z', EMBER[2]); p.fill('M17 -40 C20 -34 20 -30 21 -26 C24 -30 24 -38 26 -43 C27 -36 29 -30 26 -25 L23 -29 L20 -25 Z', EMBER[4]);
} }), s);
// The head sits at (0, 0), which is the middle of the face.
function foxHead(p, m, cols, { cheeks = PALE, look = {}, nose = 1, ears = EMBER } = {}) {
  p.cel('M-15 -10 C-19 -18 -20 -26 -17 -33 C-10 -28 -4 -22 -1 -16 Z', cols, { sh: 'M-14 -34 L2 -14 H-8 Z', inside: () => p.fill('M-13 -10 C-16 -17 -16 -22 -15 -27 C-10 -23 -7 -18 -5 -14 Z', ears[2]) });
  p.cel('M5 -16 C9 -24 14 -30 21 -34 C23 -26 22 -17 18 -9 Z', cols, { sh: 'M20 -36 L26 -8 H14 Z', inside: () => { p.fill('M9 -14 C12 -20 15 -25 19 -28 C20 -22 19 -16 16 -11 Z', ears[2]); p.fill('M12 -13 L17 -23 L16 -12 Z', ears[3]); } });
  p.cel('M-19 0 C-20 -12 -11 -18 1 -18 C13 -18 21 -11 20 0 L26 5 L20 7 L21 12 L14 11 C10 15 4 16 -2 16 C-8 16 -13 14 -16 10 L-23 11 L-20 6 L-25 3 Z', cols, { sh: 'M8 -20 C16 -10 16 4 8 18 H28 V-20 Z', hi: 'M-15 -7 C-12 -13 -7 -15 -2 -16 L-6 -11 L-11 -8 Z', inside() {
    p.fill('M-27 4 C-17 1 -13 6 -8 3 C-6 -1 -4 -4 -3 -8 C-1 -4 1 0 3 3 C8 7 14 2 28 5 V20 H-27 Z', cheeks[3]); p.fill('M10 6 C16 4 20 4 28 6 V20 H2 C8 16 10 12 10 6 Z', cheeks[2]);
  } });
  eyes(p, -10.500, 7, -2, 0.92, m, { brow: cols[0], iris: FIRE_EYES, ...look });
  p.cel(`M${-3 - 4 * nose} ${5 - nose} C${-3 - 3 * nose} ${4 - nose * 2.4} ${-3 + 3 * nose} ${4 - nose * 2.4} ${-3 + 4 * nose} ${5 - nose} C${-3 + 3 * nose} ${5 + nose * 2.4} ${-3 - 3 * nose} ${5 + nose * 2.4} ${-3 - 4 * nose} ${5 - nose} Z`, [TAR[0], TAR[0], TAR[1], TAR[2], TAR[4]], { w: 0.8, hi: oval(-3 - nose, 4 - nose * 0.8, nose * 1.1, nose * 0.7) });
  mouth(p, -3, 7.500 + nose, 5.500, m, { teeth: 2 });
}
function ashCub(p, m) { // a small fox that slept in the fire
  const [r, b] = both(m);
  foxTail(p, -b * 0.2 + r * 0.15 + m.sq * 0.04, ASH, 15, -13, 0.86);
  foxLeg(p, 16, r * 0.3, ASH); foxLeg(p, -4, -r * 0.2, ASH);
  press(p, m, () => {
    p.cel('M-14 -19 C-4 -25 14 -25 21 -17 C25 -11 22 -5 15 -5 H-10 C-19 -6 -20 -14 -14 -19 Z', ASH, { sh: 'M-20 -8 C0 -6 12 -10 26 -16 V0 H-20 Z' }); glowing(p, 'M8 -19 L11 -14 L8 -11 M15 -18 L17 -13 L15 -9');
  });
  foxLeg(p, 10, r * 0.4, ASH); foxLeg(p, -11, r * 1.15 - b * 0.3, ASH);
  press(p, m, () => p.at(-12 - r * 2 + b * 2, -25, -r * 0.06, () => foxHead(p, m, ASH)));
}

// ---------- Tar ----------
function tarling(p, m) { // hot tar that has learned to be angry
  const [r, b] = both(m);
  p.cel('M-29 0 C-33 -4 -27 -7 -23 -6 H22 C28 -8 33 -3 28 0 C10 3 -10 3 -29 0 Z', TAR, { sh: 'M-30 -1 H30 V4 H-30 Z', hi: 'M-24 -4 H-14 V-3 H-24 Z' });
  const hand = [-25 - r * 13, -11 - b * 13 - r * 4];
  link(p, -12, -13, ...hand, 6, TAR, 26.4);
  press(p, m, () => {
    p.cel('M-23 -3 C-27 -18 -23 -28 -17 -32 C-20 -38 -19 -43 -15 -46 C-13 -41 -10 -38 -6 -36 C-2 -38 4 -38 8 -36 C11 -39 13 -42 14 -47 C20 -43 21 -37 18 -31 C25 -26 27 -14 24 -3 C14 1 -14 1 -23 -3 Z', TAR, { sh: 'M8 -48 C20 -34 18 -12 8 2 H28 V-48 Z M-26 -6 C-8 -1 12 -2 28 -8 V3 H-26 Z', hi: 'M-19 -22 C-19 -27 -16 -30 -13 -31 L-15 -20 Z' });
    glowing(p, 'M16 -26 L13 -21 L17 -17 L14 -11 M20 -14 L18 -9 M4 -36 L6 -32 L3 -29');
    eyes(p, -14, 1, -21, 0.98, m, { iris: FIRE_EYES, brow: TAR[0] });
    fireMouth(p, -6.500, -11.500, 9, m);
  });
  ball(p, ...hand, 6.5, TAR);
}

// ---------- Beetles ----------
const beetleLeg = (p, x, y, flip, cols, s = 1) => p.at(x, y, 0, () => p.cel(`M-3 -3 C4 -9 11 -7 12 -1 L15 ${-y / s} L9.500 ${-y / s} L7 1 C5 -2 2 -1 0 3 Z`, cols, { w: 1, sh: `M0 1 C6 -4 9 0 14 ${-y / s} L9 ${-y / s} Z` }), s * flip, s);
function beetleHead(p, m, x, y, s, cols, horn, look = {}) {
  p.at(x, y, 0, () => {
    horn?.();
    p.cel('M-13 1 C-15 -9 -8 -14 1 -14 C11 -14 16 -7 14 3 C12 11 5 13 -2 12 C-9 12 -13 8 -13 1 Z', cols, { sh: 'M5 -16 C10 -6 8 6 0 14 H18 V-16 Z', hi: 'M-10 -4 C-8 -9 -4 -11 0 -11 L-3 -8 L-7 -3 Z' });
    eyes(p, -7, 4.500, -2, 0.84, m, { brow: cols[0], iris: FIRE_EYES, ...look });
    if (m.out || m.open) mouth(p, -2, 5, 5.500, m); else p.line('M-7 6 C-4 8 0 8 3 6', cols[0], 1.700);
  }, s);
}
function coalBeetle(p, m) { // a stove with legs
  const [r, b] = both(m);
  for (const x of [22, 13, 4]) beetleLeg(p, x, -8, 1, IRON, 0.9); beetleLeg(p, -6, -8, -1, IRON, 0.9);
  press(p, m, () => {
    p.at(22, -32, 0.2, () => { p.cel('M-3.500 5 V-9 H3.500 V5 Z', IRON, { sh: 'M.5 -10 H5 V6 H.5 Z' }); p.cel('M-5 -8 H5 V-12 H-5 Z', IRON, { w: 1 }); p.fill('M-1 -14 C-6 -18 3 -21 0 -26 C7 -22 4 -18 3 -14 Z', SMOKE[3]); });
    p.cel('M-13 -6 C-18 -25 -5 -37 10 -37 C27 -37 36 -23 33 -6 C20 -2 0 -2 -13 -6 Z', IRON, { sh: 'M18 -39 C28 -26 26 -12 14 0 H38 V-39 Z M-16 -9 C0 -4 20 -5 36 -12 V2 H-16 Z', hi: 'M-9 -20 C-8 -28 -3 -32 3 -33 L-1 -29 L-4 -18 Z', inside: () => { for (const [x, y] of [[0, -31], [12, -33], [24, -28], [30, -16]]) p.fill(oval(x, y, 1.300), IRON[1]); } });
    p.cel('M5 -9 V-20 C5 -28 23 -28 23 -20 V-9 Z', IRON, { w: 1.100, inside() { p.fill('M7.500 -10 V-19 C8 -25 20 -25 20.500 -19 V-10 Z', EMBER[2]); p.fill('M9 -9 C8 -16 12 -14 13 -20 C15 -15 20 -15 19 -9 Z', EMBER[4]); p.line('M11 -25 V-9 M14 -26 V-9 M17.500 -25 V-9', IRON[0], 1.500); } });
  });
  beetleHead(p, m, -20 - r * 5 + b * 2, -16 + r * 2, 1, IRON, () => p.at(-3, -11, -r * 0.5 + b * 0.25, () => p.cel('M-5 3 C-12 -4 -20 -12 -21 -25 L-16 -19 L-11 -26 C-9 -15 0 -10 7 -5 L6 3 Z', IRON, { sh: 'M-20 -22 C-14 -12 -6 -4 2 4 H10 V-8 L-11 -28 Z', inside: () => p.fill('M-24 -28 H-8 L-10 -19 H-22 Z', EMBER[2]) })));
}

// ---------- The ten bosses ----------
function ashNose(p, m) { // smells you long before you see it, and is there before you turn around
  const [r, b] = both(m);
  foxTail(p, 0.45 - b * 0.2 + r * 0.25 + m.sq * 0.04, ASH, 21, -17, 1.05);
  foxLeg(p, 24, r * 0.5, ASH, -14); foxLeg(p, -4, -r * 0.4, ASH, -14);
  press(p, m, () => {
    p.cel('M-16 -28 C-6 -33 18 -34 29 -23 C34 -16 30 -8 22 -8 H-12 C-22 -10 -24 -22 -16 -28 Z', ASH, { sh: 'M-22 -14 C0 -10 18 -14 36 -22 V0 H-22 Z', inside: () => p.line('M12 -27 L16 -23 M18 -27 L22 -22 M14 -18 L18 -14', ASH[1], 1.500) }); glowing(p, 'M4 -26 L8 -20 L4 -16 L7 -12');
    const f = r * 6; // the scarf flies behind
    p.cel(`M0 -30 C12 -40 22 ${-38 - f} 34 ${-46 - f} L31 ${-38 - f} L41 ${-37 - f} C30 ${-28 - f * 0.5} 16 -26 4 -22 Z`, CLOTH, { sh: `M4 -23 C18 -30 28 ${-34 - f} 42 ${-38 - f} V-18 H4 Z` });
  });
  foxLeg(p, 16, r * 0.6, ASH, -14); foxLeg(p, -13, r * 1.2 - b * 0.4, ASH, -14);
  press(p, m, () => {
    p.cel('M-26 -26 C-18 -18 -2 -18 8 -29 L11 -21 C2 -10 -18 -9 -27 -18 Z', CLOTH, { sh: 'M-28 -19 C-16 -13 0 -14 10 -24 V-6 H-28 Z' });
    p.at(-13 - r * 4 + b * 3, -37, -r * 0.08, () => { foxHead(p, m, ASH, { nose: 1.75, look: { angry: 1.300, w: 2.800 } }); p.line('M10 -13 L14 -5 M13 -14 L16 -8', CLOTH[2], 1.400); }, 1.080);
  });
}
function blackBubble(p, m) { // something that somebody cooked, and it did not want to be eaten
  const [r, b] = both(m);
  for (const x of [-19, 19]) p.cel(`M${x - 5} -9 L${x - 4} 0 H${x + 4} L${x + 5} -9 Z`, IRON, { sh: `M${x} -10 H${x + 7} V1 H${x} Z` });
  flame(p, -5, -1, 0.42); flame(p, 6, -1, 0.5, 0.1);
  const hand = [-31 - r * 8, -31 - b * 9 + r * 4];
  link(p, -14, -34, ...hand, 7, GREEN_TAR, 26.2);
  press(p, m, () => {
    p.cel('M-22 -26 C-26 -44 -18 -60 0 -60 C19 -60 26 -44 22 -26 Z', GREEN_TAR, { sh: 'M8 -62 C18 -48 18 -36 10 -24 H28 V-62 Z', hi: 'M-18 -42 C-17 -50 -13 -54 -8 -56 L-12 -50 L-14 -40 Z' });
    for (const [x, y, s] of [[13, -54, 6], [18, -44, 4], [5, -62, 4.500], [-9, -59, 3.500]]) ball(p, x, y, s, GREEN_TAR, 0.950);
    eyes(p, -11, 4, -45, 1, m, { iris: ['#6a9a14', '#e8ff7a'], brow: GREEN_TAR[0], w: 2.800 });
    fireMouth(p, -3.500, -35.500, 8, m, 3, GREEN_TAR[0]);
    p.cel('M-28 -27 C-32 -8 -20 -4 0 -4 C20 -4 32 -8 28 -27 Z', IRON, { sh: 'M10 -29 C16 -18 12 -8 0 -2 H34 V-29 Z M-32 -12 C-14 -6 14 -6 34 -14 V0 H-32 Z', hi: 'M-25 -20 C-25 -14 -22 -11 -19 -9 L-20 -20 Z', inside: () => glowing(p, 'M8 -22 L4 -16 L9 -12 L6 -6') }); // the pot it sits in
    p.cel('M-31 -30 C-20 -26 20 -26 31 -30 L31 -24 C20 -20 -20 -20 -31 -24 Z', IRON, { w: 1.100, sh: 'M-32 -25 C-10 -21 10 -21 32 -26 V-18 H-32 Z' });
    p.cel('M-17 -28 C-17 -20 -12 -20 -12 -26 Z M8 -27 C8 -13 15 -13 15 -28 Z', GREEN_TAR, { w: 1 }); // it boils over
  });
  p.at(...hand, -0.15 + b * 0.5 - r * 1.05, () => { p.cel('M-2 12 V-20 H2 V12 Z', WOOD, { sh: 'M.4 -21 H4 V13 H.4 Z' }); p.cel('M-7 -26 C-7 -36 7 -36 7 -26 C7 -20 3 -17 0 -17 C-3 -17 -7 -20 -7 -26 Z', WOOD, { sh: 'M2 -36 H9 V-15 H1 Z', inside: () => p.fill(oval(-0.500, -27, 4, 5), WOOD[1]) }); ball(p, 0, 0, 5.800, GREEN_TAR); }, 1.050);
}
function furnaceWing(p, m) { // a stove that learned to fly
  const up = m.arm < 0 ? 14 : m.arm > 0.5 ? -9 : m.sq ? -4 : 7;
  p.at(0, -36, m.lean, () => {
    wing(p, 15, -3, up, 1, IRON, EMBER, 1.18); wing(p, -14, -2, up, -1, IRON, EMBER, 1.1);
    for (const [x, a] of [[-12, -0.3], [13, 0.32]]) p.at(x, -17, a, () => { flame(p, 0, -13, 0.500); p.cel('M-4.500 5 V-11 H4.500 V5 Z', IRON, { sh: 'M.5 -12 H6 V6 H.5 Z' }); p.cel('M-6.500 -10 H6.500 V-15 H-6.500 Z', BRASS, { w: 1, sh: 'M1 -16 H8 V-9 H1 Z' }); }); // chimneys for ears
    for (const x of [-8, 9]) claws(p, x, 21, 0.62, 0.1, IRON, 3);
    p.cel('M-24 1 C-25 -15 -14 -23 1 -23 C17 -23 26 -14 25 2 C24 16 14 23 1 23 C-13 23 -23 15 -24 1 Z', IRON, { sh: 'M10 -25 C20 -10 18 10 6 25 H30 V-25 Z', hi: 'M-19 -6 C-17 -14 -11 -18 -5 -19 L-9 -15 L-14 -11 L-16 -4 Z', inside: () => { for (const [x, y] of [[-3, -20], [10, -18.500], [20, -9], [21.500, 5], [15, 16], [-20, 7]]) p.fill(oval(x, y, 1.400), BRASS[3]); } });
    eyes(p, -12.500, 3, -6, 1, m, { brow: IRON[0], iris: FIRE_EYES, angry: 1.300, w: 3 });
    const h = m.open ? 4 : 0; // the grate is its mouth
    p.cel(`M-19 4 H9 C10 ${13 + h} 4 ${17 + h} -5 ${17 + h} C-14 ${17 + h} -20 ${13 + h} -19 4 Z`, BRASS, { w: 1.100, inside() { p.fill(`M-16.500 6.500 H6.500 C7 ${12 + h} 2 ${14.500 + h} -5 ${14.500 + h} C-12 ${14.500 + h} -17 ${12 + h} -16.500 6.500 Z`, m.out ? EMBER[0] : EMBER[2]); if (!m.out) p.fill(`M-14 ${15 + h} C-14 9 -10 11 -9 7 C-6 11 -3 7 -2 7 C0 11 4 9 4 ${15 + h} Z`, EMBER[4]); p.line(`M-12.500 5 V${17 + h} M-7.500 5 V${17 + h} M-2.500 5 V${17 + h} M2.500 5 V${17 + h}`, IRON[0], 1.700); } });
  });
}
function anvil(p, m) { // the smith is long gone, the anvil is still hot, and it has learned to walk
  for (const x of [22, 11, 1]) beetleLeg(p, x, -12, 1, SLATE, 1.25); beetleLeg(p, -11, -12, -1, SLATE, 1.25);
  press(p, m, () => {
    p.at(23, -69, 0.5, () => { p.cel('M-2 8 V-15 H2 V8 Z', WOOD, { sh: 'M.4 -16 H4 V9 H.4 Z' }); p.cel('M-10 -1 H10 V9 H-10 Z', IRON, { sh: 'M-11 5 H11 V10 H-11 Z' }); }); // his hammer
    p.cel('M-42 -60 C-30 -64 -18 -64 -12 -64 H34 V-38 C27 -37 23 -33 23 -27 L32 -19 V-8 H-19 V-19 L-8 -27 C-8 -33 -12 -37 -19 -40 C-29 -44 -38 -51 -42 -60 Z', SLATE, {
      sh: 'M18 -66 C24 -52 22 -44 14 -38 C12 -28 16 -20 12 -6 H36 V-66 Z M-44 -56 C-32 -42 -18 -40 -8 -30 L-12 -26 L-44 -44 Z M-22 -12 H36 V-6 H-22 Z', hi: 'M-15 -17 L-5 -26 L-3 -24 L-11 -14 Z',
      inside() { p.fill('M-46 -66 H36 V-59.500 H-20 C-30 -59 -38 -57 -46 -56 Z', EMBER[2]); p.fill('M-32 -66 H30 V-61.500 H-32 Z', EMBER[4]); p.line('M2 -28 H14 M22 -14 L27 -14', SLATE[1], 1.500); },
    });
    eyes(p, -9, 9, -51, 1.05, m, { brow: SLATE[0], angry: 1.300, w: 3, iris: ['#1a6ac0', '#8ae8ff'] });
    fireMouth(p, 0, -41, 7, m, 2, SLATE[0]);
  });
}
function theSmoulder(p, m) { // a fire that nobody put out properly
  const [r, b] = both(m);
  const hand = [-34 - r * 9, -28 - b * 14 + r * 3];
  link(p, -14, -34, ...hand, 8, SMOKE, 30.6); link(p, 18, -34, 33, -22 - b * 8, 8, SMOKE, 19.6);
  press(p, m, () => {
    p.cel('M-25 -7 C-30 -26 -28 -44 -18 -54 C-20 -62 -14 -70 -5 -69 C-6 -76 4 -82 12 -77 C9 -74 10 -71 13 -69 C22 -66 24 -58 21 -52 C30 -42 31 -24 26 -7 Z', SMOKE, { sh: 'M6 -84 C22 -60 20 -28 8 -4 H34 V-84 Z', deep: 'M22 -56 C30 -36 26 -18 20 -4 H36 V-56 Z', hi: 'M-22 -34 C-22 -44 -17 -51 -11 -54 L-14 -46 L-18 -32 Z', inside: () => p.line('M12 -62 C17 -58 17 -53 14 -50 M20 -42 C24 -36 23 -30 20 -27', SMOKE[1], 1.700) });
    p.at(1, -8, 0, () => {
      p.cel('M-19 -39 C-18 -50 8 -51 10 -39 C12 -27 6 -21 -5 -21 C-15 -21 -20 -28 -19 -39 Z', TAR, { sh: 'M2 -50 C8 -40 6 -28 -2 -20 H14 V-50 Z' }); // a dark hood
      eyes(p, -12, 2, -37, 0.96, m, { dark: '#120a20', iris: FIRE_EYES, white: '#ffe6a0', brow: EMBER[2], angry: 1 });
      fireMouth(p, -5, -29.500, 6.500, m, 2);
    });
  });
  ball(p, 33, -21 - b * 8, 6.500, SMOKE); ball(p, ...hand, 7.500, SMOKE); flame(p, hand[0], hand[1] - 5, 0.62, -r * 0.7);
  flame(p, -17, -8, 0.66, -0.15); flame(p, 16, -8, 0.72, 0.12); flame(p, 0, -7, 0.42);
  for (const [x, y, a, s] of [[3, -4, 0, 1.1], [-4, -7, 0.32, 1], [6, -7, -0.34, 1]]) p.at(x, y, a, () => p.cel('M-27 -5 H22 C27 -5 27 5 22 5 H-27 C-31 5 -31 -5 -27 -5 Z', BARK, { sh: 'M-32 1 H28 V7 H-32 Z', inside: () => { p.line('M-18 -2 H-6 M2 2 H14', BARK[1], 1.300); p.fill(oval(-27, 0, 3, 4.600), WOOD[3]); p.line('M-27 -2 V2', WOOD[1], 1); glowing(p, 'M8 -4 L12 0 L9 3'); } }), s, s);
}
function burningPitch(p, m) { // came out of a barrel, and still wears it
  const [r, b] = both(m);
  const left = [-35 - r * 7, -17 - b * 34 + r * 5], right = [35 - r * 3, -17 - b * 34];
  link(p, -16, -38, ...left, 11, RED_TAR, 37); link(p, 18, -38, ...right, 11, RED_TAR, 27.4);
  const fist = (x, y, s) => p.at(x, y, 0, () => { p.cel('M-12 1 C-13 -9 -6 -12 1 -12 C9 -12 13 -7 12 2 C11 10 5 12 -1 12 C-8 12 -12 8 -12 1 Z', RED_TAR, { sh: 'M4 -13 C8 -4 6 6 -2 13 H14 V-13 Z M-13 6 H14 V14 H-13 Z', hi: 'M-9 -3 C-8 -7 -5 -9 -2 -9 L-6 -3 Z' }); glowing(p, 'M-6 4 L-3 8 M0 3 L2 8 M6 2 L7 7'); }, s);
  fist(...right, 1);
  for (const x of [-12, 13]) p.cel(`M${x - 8} -9 L${x - 10} 0 H${x + 9} L${x + 8} -9 Z`, RED_TAR, { sh: `M${x} -10 H${x + 11} V1 H${x} Z` });
  press(p, m, () => {
    flame(p, -9, -61, 0.72, -0.25); flame(p, 11, -61, 0.75, 0.3); flame(p, 1, -63, 0.95);
    p.cel('M-21 -34 C-24 -52 -14 -66 1 -66 C17 -66 26 -52 22 -34 Z', RED_TAR, { sh: 'M8 -68 C18 -54 18 -42 12 -32 H28 V-68 Z', hi: 'M-17 -48 C-16 -55 -12 -59 -7 -61 L-11 -55 L-13 -46 Z' });
    eyes(p, -11, 4, -51, 1, m, { iris: FIRE_EYES, brow: RED_TAR[0], angry: 1.300, w: 3 });
    fireMouth(p, -3.500, -42.500, 9, m, 4, RED_TAR[0]);
    p.cel('M-23 -34 C-27 -22 -26 -14 -22 -6 H23 C27 -14 28 -22 24 -34 Z', WOOD, { sh: 'M10 -36 C16 -26 14 -14 10 -4 H32 V-36 Z', inside: () => { p.line('M-13 -36 C-15 -24 -15 -14 -13 -4 M0 -36 V-4 M13 -36 C15 -24 15 -14 13 -4', WOOD[1], 1.300); glowing(p, 'M4 -26 L8 -21 L5 -17'); } });
    for (const y of [-31, -13]) p.cel(`M-26 ${y} C-10 ${y + 3} 12 ${y + 3} 27 ${y} L27 ${y + 5} C12 ${y + 8} -10 ${y + 8} -26 ${y + 5} Z`, IRON, { w: 1, sh: `M8 ${y} H30 V${y + 9} H8 Z` });
    p.cel('M-19 -35 C-19 -24 -12 -24 -12 -34 Z M10 -34 C10 -18 18 -18 18 -35 Z', RED_TAR, { w: 1 });
  });
  fist(...left, 1.120);
}
const littleBat = (p, m, x, y, s, turn, up) => p.at(x, y, turn, () => {
  wing(p, 5, -1, up, 1, CRIMSON, EMBER, 0.62); wing(p, -5, -1, up, -1, CRIMSON, EMBER, 0.62);
  p.cel('M-9 1 L-8 -12 L-3 -8 H4 L9 -12 L10 1 C10 7 5 10 0 10 C-5 10 -9 7 -9 1 Z', CRIMSON, { sh: 'M3 -13 H12 V11 H1 Z' });
  if (m.out) p.line('M-6 -2 L-2 1 M-2 -2 L-6 1 M2 -2 L6 1 M6 -2 L2 1', CRIMSON[0], 1.300); else { p.fill('M-6.500 -3 L-1.500 -1 V1.500 H-5.500 Z M7 -3 L1.500 -1 V1.500 H6 Z', EMBER[4]); }
  p.fill('M-3 5 L-1.500 8 L0 5 L1.500 8 L3 5 Z', BONE[3]);
}, s);
function redSwarm(p, m) { // a hundred small ones, and they all obey the biggest
  const [r] = both(m);
  const up = m.arm < 0 ? 13 : m.arm > 0.5 ? -8 : m.sq ? -3 : 7;
  p.at(0, 0, m.lean * 0.7, () => {
    for (const [x, y, s, a] of [[18, -8, 0.6, 0.2], [-13, -10, 0.62, -0.2], [2, -4, 0.55, 0], [22, -21, 0.72, 0.3], [-19, -23, 0.74, -0.3], [4, -17, 0.8, 0.05]]) littleBat(p, m, x - r * 3, y, s, a, x % 2 ? up : -up * 0.6);
    p.at(0, -45, 0, () => {
      wing(p, 16, 0, up, 1, CRIMSON, BAT, 1.2); wing(p, -15, 1, up, -1, CRIMSON, BAT, 1.12);
      p.cel('M-19 12 L-26 19 L-17 20 L-18 28 L-9 23 L-4 31 L2 24 L9 30 L12 22 L21 26 L19 18 L28 16 L21 9 Z', SOOT, { sh: 'M4 8 H30 V32 H2 Z' }); // fur round the neck
      for (const [x, a] of [[-11, -0.3], [12, 0.34]]) p.at(x, -11, a, () => { p.cel('M-8 3 C-10 -10 -6 -22 1 -30 C8 -20 10 -8 8 3 Z', CRIMSON, { sh: 'M2 -32 C7 -18 6 -8 4 4 H12 V-32 Z' }); p.fill('M-4 1 C-5 -8 -2 -16 1 -21 C4 -14 5 -6 4 1 Z', BAT[1]); });
      p.cel('M-22 2 C-23 -12 -13 -20 1 -20 C16 -20 25 -11 23 3 L26 8 L20 10 C16 17 9 20 1 20 C-8 20 -15 17 -18 11 L-25 9 Z', CRIMSON, { sh: 'M9 -22 C18 -8 16 8 6 22 H30 V-22 Z', hi: 'M-17 -6 C-15 -12 -10 -16 -4 -17 L-8 -12 L-12 -10 L-13 -4 Z' });
      eyes(p, -11.500, 5, -2, 1.060, m, { brow: CRIMSON[0], iris: ['#c88a0c', '#fff48a'], angry: 1.400, w: 3 });
      mouth(p, -3, 7.500, 9.500, m, { teeth: 4, tall: 1.050 });
      crown(p, 1, -17, 0.98, 0.06, EMBER);
    });
  });
}
function ironShell(p, m) { // plate upon plate, and a lance on its nose
  const [r, b] = both(m);
  for (const x of [31, 19, 7]) beetleLeg(p, x, -10, 1, IRON, 1.15); beetleLeg(p, -9, -10, -1, IRON, 1.15);
  press(p, m, () => {
    spines(p, [[-2, -46, 12, 4.500, -0.2], [12, -50, 15, 5, 0.1], [26, -45, 14, 5, 0.45], [36, -34, 12, 4.500, 0.85]], IRON);
    p.cel('M-15 -7 C-22 -32 -6 -52 13 -52 C34 -52 47 -34 43 -7 C26 -1 0 -1 -15 -7 Z', BRASS, { sh: 'M22 -54 C36 -36 34 -14 20 2 H50 V-54 Z M-20 -10 C2 -3 26 -4 50 -14 V3 H-20 Z' });
    for (const [x, w] of [[29, 0.86], [17, 0.96], [5, 1]]) p.at(x, -7, 0, () => p.cel('M-19 -1 C-24 -22 -12 -40 6 -45 C1 -30 1 -14 7 1 C-2 3 -12 2 -19 -1 Z', BRASS, { sh: 'M-22 -4 C-12 1 0 -2 10 -4 V5 H-22 Z M2 -46 C-6 -30 -5 -12 0 4 H10 V-46 Z', hi: 'M-15 -16 C-15 -25 -10 -31 -5 -35 L-9 -26 L-11 -15 Z', inside: () => { p.fill(oval(-13, -6, 1.500), IRON[0]); p.fill(oval(-9, -29, 1.500), IRON[0]); p.fill(oval(-13, -17, 1.500), IRON[0]); } }), 1, w); // three plates, one over the other
    p.cel('M16 -24 L26 -28 L36 -24 C36 -15 32 -10 26 -7 C20 -10 16 -15 16 -24 Z', CLOTH, { sh: 'M26 -29 H38 V-5 H26 Z', inside: () => p.fill('M26 -24 L28.500 -18 L26 -12 L23.500 -18 Z', GOLD[3]) });
  });
  const head = [-22 - r * 7 + b * 3, -43 + r * 5]; // held high, so it looks over everybody
  p.cel(`M-16 -10 C-26 -18 ${head[0] - 8} ${head[1] + 14} ${head[0] - 7} ${head[1] + 4} L${head[0] + 11} ${head[1] + 6} C${head[0] + 12} ${head[1] + 14} -4 -24 2 -14 Z`, IRON, { sh: `M-8 -8 C-14 -18 ${head[0] + 2} ${head[1] + 16} ${head[0] + 4} ${head[1]} H8 V-8 Z` });
  beetleHead(p, m, ...head, 1.15, IRON, () => p.at(-6, -9, -r * 0.35 + b * 0.25, () => p.cel('M-5 4 C-14 -4 -25 -17 -27 -33 C-17 -24 -3 -18 9 -6 L8 4 Z', SLATE, { sh: 'M-27 -34 C-18 -16 -8 -6 2 5 H12 V-12 Z', inside: () => p.fill('M-30 -36 H-14 L-20 -20 Z', EMBER[2]) })), { angry: 1.300, w: 3 });
  press(p, m, () => p.at(...head, 0, () => p.cel('M-13 -7 C-10 -18 13 -19 17 -4 L18 6 L12 3 C12 -4 8 -8 2 -9 C-4 -10 -9 -9 -13 -7 Z', BRASS, { sh: 'M6 -18 C14 -10 13 -2 14 8 H22 V-18 Z', hi: 'M-6 -12 C-3 -15 1 -15 4 -14 L0 -11 Z' }), 1.15)); // a helmet, with the visor up
}
function nineEmbers(p, m) { // very old, very white, and every tail is a fire of its own
  const [r, b] = both(m);
  for (let i = 0; i < 9; i++) { const k = [0, 8, 1, 7, 2, 6, 3, 5, 4][i]; p.at(13, -14, -1.02 + k * 0.29 + (k - 4) * (b * 0.03 - r * 0.03) + (k % 2 ? 1 : -1) * m.sq * 0.02, () => {
    p.cel('M-3 0 C-9 -14 -11 -28 -8 -40 C-6 -46 -3 -50 1 -57 C4 -50 9 -46 9 -38 C11 -26 8 -12 4 0 Z', PALE, { sh: 'M1 0 C3 -20 4 -40 1 -58 H14 V0 Z', inside() { p.fill('M-14 -36 L-7 -31 L-4 -37 L0 -30 L4 -37 L8 -31 L14 -36 V-62 H-14 Z', EMBER[2]); p.fill('M-14 -42 L-6 -38 L-3 -43 L1 -36 L4 -43 L8 -38 L14 -43 V-62 H-14 Z', EMBER[3]); p.fill('M-3 -44 C-2 -48 0 -50 1 -54 C3 -50 5 -47 4 -43 L1 -40 Z', EMBER[4]); } });
  }); }
  p.cel('M4 -30 C20 -30 29 -18 27 -4 C26 1 18 1 8 0 H-12 C-15 -12 -10 -26 4 -30 Z', PALE, { sh: 'M12 -32 C22 -20 18 -8 6 2 H32 V-32 Z', inside: () => { p.line('M14 -10 C18 -14 23 -12 24 -7', PALE[1], 1.500); } }); // sits upright, like a queen
  press(p, m, () => {
    p.cel('M-17 -36 C-6 -42 12 -40 14 -28 C15 -18 8 -8 4 -2 H-12 C-18 -12 -22 -26 -17 -36 Z', PALE, { sh: 'M4 -40 C8 -26 4 -10 -4 0 H18 V-40 Z', inside: () => p.fill('M-22 -30 L-14 -22 L-13 -28 L-8 -18 L-5 -26 L-1 -18 L3 -28 L6 -22 L14 -32 V-44 H-22 Z', '#ffffff') });
  });
  foxLeg(p, -1, 0, PALE, -14); foxLeg(p, -11, r * 1.2 - b * 0.3, PALE, -14);
  press(p, m, () => {
    p.cel('M-19 -31 C-10 -25 2 -25 12 -33 L13 -27 C4 -19 -10 -19 -19 -25 Z', CLOTH, { sh: 'M-20 -26 C-8 -21 4 -22 14 -30 V-16 H-20 Z' }); ball(p, -4, -23, 4, GOLD, 1);
    p.at(-5 - r * 5 + b * 3, -48, -r * 0.08, () => { foxHead(p, m, PALE, { look: { iris: ['#c02838', '#ffb060'], angry: 1.100 } }); p.fill('M-3 -16 C-7 -12 -5 -9 -3 -7 C-1 -9 1 -12 -3 -16 Z', CLOTH[2]); if (!m.out) p.line('M-19 1 L-15 3 M14 1 L18 -1', CLOTH[2], 1.800); }, 1.060); // marks of red paint
  });
}
function cinderStag(p, m) { // burnt wood that still walks, with a crown of fire
  const [r, b] = both(m);
  const leg = (x, turn, far) => p.at(x, -35, turn, () => { const c = far ? [CHAR[0], CHAR[1], CHAR[1], CHAR[2], CHAR[3]] : CHAR; p.cel('M-7 -8 C-8 4 -4 10 -4 16 L-5 29 L-7 35 H4 L3 28 L4 16 C7 8 8 0 7 -8 C5 -14 -5 -14 -7 -8 Z', c, { sh: 'M1 -9 C2 8 1 18 0 36 H10 V-9 Z', inside: () => { p.fill('M-9 30 H8 V37 H-9 Z', CHAR[0]); if (!far) glowing(p, 'M-1 2 L2 8 L-1 13 L1 20'); } }); if (!far) p.fill(oval(0, -9, 6.700, 6), c[3]); });
  leg(27, r * 0.15, true); leg(-5, -r * 0.25, true);
  press(p, { ...m, lean: m.lean * 0.7 }, () => {
    p.cel('M32 -58 C38 -62 42 -58 43 -50 C38 -52 36 -50 34 -48 Z', CHAR, {}); flame(p, 41, -56, 0.42, 0.7);
    p.cel('M-20 -58 C-8 -64 20 -63 33 -58 C42 -50 40 -36 33 -32 C22 -28 8 -34 -4 -30 C-16 -26 -24 -34 -24 -44 Z', CHAR, { sh: 'M-24 -40 C-4 -34 14 -42 42 -46 V-24 H-24 Z', hi: 'M-6 -59 C4 -62 16 -61 24 -59 L18 -57 C8 -58 2 -57 -4 -55 Z', inside: () => p.line('M22 -56 L27 -50 M28 -54 L32 -49', CHAR[1], 1.500) });
    glowing(p, 'M4 -58 L8 -50 L3 -45 L9 -39 L6 -34 M20 -48 L24 -43 L20 -38 M-6 -44 L-2 -39 L-6 -35', 2.200);
  });
  leg(20, r * 0.2); leg(-14 - r * 2, r * 0.8 - b * 0.2);
  press(p, { ...m, lean: m.lean * 0.7 }, () => p.at(-r * 7 + b * 5, r * 3, 0, () => {
    p.cel('M-26 -72 C-18 -80 -6 -76 -4 -66 C0 -58 6 -54 8 -48 L2 -47 L3 -38 L-4 -42 L-6 -31 L-12 -39 L-17 -30 L-20 -40 L-27 -36 L-25 -46 L-31 -48 C-28 -56 -30 -64 -26 -72 Z', SMOKE, { sh: 'M-12 -78 C-4 -62 -8 -46 -14 -28 H12 V-78 Z', hi: 'M-24 -62 C-24 -56 -26 -52 -27 -49 L-22 -52 Z', inside: () => p.line('M-18 -58 C-20 -52 -20 -46 -18 -42 M-9 -58 C-8 -52 -8 -48 -10 -43', SMOKE[1], 1.500) }); // his mane
    p.at(-19, -73, -r * 0.35 + b * 0.12 + (m.out ? 0.1 : 0), () => {
      const antler = 'M4 -10 C10 -20 26 -18 28 -36 M16 -20 C14 -28 18 -34 15 -42 M26 -26 C34 -26 37 -32 36 -38 M-6 -11 C-10 -21 -22 -18 -25 -33 M-15 -20 C-12 -28 -14 -33 -11 -41';
      p.line(antler, CHAR[0], 7); p.line(antler, BARK[2], 4.200); p.line(antler, EMBER[3], 1.300);
      for (const [x, y, s, a] of [[28, -32, 0.56, 0.1], [15, -38, 0.5, 0], [37, -35, 0.42, 0.3], [-25, -29, 0.54, -0.15], [-11, -37, 0.46, 0]]) flame(p, x, y, s, a);
      p.cel('M9 -6 C16 -12 24 -11 28 -6 C22 1 14 3 8 2 Z', CHAR, { sh: 'M8 0 C16 0 22 -3 29 -7 V4 H8 Z' }); p.cel('M-12 -7 C-17 -13 -24 -12 -27 -8 C-23 -2 -17 0 -11 0 Z', CHAR, {});
      p.cel('M-15 -4 C-14 -13 11 -14 13 -3 C14 5 9 10 7 16 C5 23 -11 24 -14 17 C-16 11 -17 4 -15 -4 Z', CHAR, { sh: 'M4 -14 C10 -2 4 10 0 24 H16 V-14 Z', inside: () => { p.fill('M-8 -14 H5 L2 2 L-2 9 L-6 2 Z', BONE[3]); p.fill('M0 -14 H5 L2 2 L-2 9 Z', BONE[2]); p.fill('M-18 14 C-10 10 0 11 10 14 V26 H-18 Z', CHAR[1]); } });
      eyes(p, -10, 6.500, 0, 0.92, m, { brow: CHAR[0], iris: FIRE_EYES, white: '#ffe6a8', angry: 1.300, w: 3 });
      p.fill(oval(-8.500, 14.500, 1.500, 2), CHAR[0]); p.fill(oval(1, 14.500, 1.500, 2), CHAR[0]);
      if (m.open || m.out) mouth(p, -4, 17.500, 5, m, { teeth: 0 }); else p.line('M-9 19 C-6 20.500 -1 20.500 2 19', CHAR[0], 1.500);
    });
  }));
}

export const EMBERS = {
  ashCub: { draw: ashCub, scale: 0.86 }, tarling: { draw: tarling, scale: 0.92 }, coalBeetle: { draw: coalBeetle, scale: 0.9 },
  ashNose: { draw: ashNose, scale: 1.9 }, blackBubble: { draw: blackBubble, scale: 2.1 }, furnaceWing: { draw: furnaceWing, scale: 2.05, flies: true }, anvil: { draw: anvil, scale: 1.9 },
  theSmoulder: { draw: theSmoulder, scale: 1.9 }, burningPitch: { draw: burningPitch, scale: 1.8 }, redSwarm: { draw: redSwarm, scale: 1.8, flies: true }, ironShell: { draw: ironShell, scale: 1.85 },
  nineEmbers: { draw: nineEmbers, scale: 1.95 }, cinderStag: { draw: cinderStag, scale: 1.4 },
};
