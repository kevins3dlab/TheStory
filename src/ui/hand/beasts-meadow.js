// The monsters and bosses of the Sunken Meadow, drawn by hand. How a drawing works: see beasts.js.
import { reach, limb } from './pen.js';
import { BARK, BONE, CLOTH, DEEP_MOSS, EMBER, GOLD, LEAF, MOSS, MOUTH, NIGHT, PETAL, SLATE, STONE, WATER, WOOD, ball, candle, cap, eyes, leaf, link, mouth, oval, press, spines } from './beast-kit.js';

// ---------- Colours: line, deep, shade, base, light ----------
const CRAB = ['#4a1424', '#8c2c30', '#cc5238', '#f58c50', '#ffd59c'];
const BLUE_CRAB = ['#0e1e4a', '#1e4488', '#3674c0', '#66b0ec', '#d2f2ff'];
const FEATHER = ['#1a2a46', '#345274', '#5a86a8', '#98c6da', '#eafafa'];
const ROSE = ['#4e1240', '#902c6a', '#d05694', '#ff9cc0', '#ffe2ec'];
const ASHEN = ['#20222e', '#444a5a', '#707a88', '#a9b4bc', '#e6eeee'];
const STORM = ['#141040', '#2a287c', '#464ac0', '#7a8cf6', '#d4e0ff'];
const DOWN = ['#3a4866', '#8a9cba', '#c2d2e2', '#f6f8f4', '#ffffff'];
const BEAK = ['#5a2a14', '#a8561c', '#e08c2a', '#ffc24e', '#fff0a8'];
const SHELL = ['#38241c', '#6c4c2a', '#a07c3a', '#d8b658', '#fbe8a2'];
const SLUG = ['#4a3440', '#8a6c62', '#c09e80', '#f2dcb0', '#fffce8'];
const HONEY = ['#4e1c1a', '#903c22', '#d06e2e', '#fbac4c', '#ffe8a4'];
const DEEP = ['#050a2a', '#0c1a52', '#183080', '#2e54b4', '#78a6f4'];
const RAIN = ['#1e2e4a', '#40597c', '#6a8cae', '#a2c6dc', '#eefaff'];
const CLOUD = ['#2a3252', '#5a6a90', '#8ea2c2', '#cad8e8', '#ffffff'];
const COAT = ['#1a1638', '#30285c', '#4a3e86', '#6c5eb0', '#a89ce4'];
const SWAMP = ['#122a2a', '#26504a', '#427c5c', '#7cb26a', '#d0e89c'];
const BELLY = ['#5a4a34', '#a08c5a', '#d0c082', '#f6eab4', '#fffee4'];
const STRAW = ['#4e3216', '#8c6426', '#c4963c', '#f0cc68', '#fff2b4'];
const SPARK = ['#7a4a10', '#e0a020', '#ffd83c', '#fff27a', '#ffffff'];

const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// ---------- Parts of crabs ----------
const crabLeg = (p, x, flip, cols, s = 1) => p.at(x, -9 * s, 0, () => p.cel('M-2 -4 C5 -10 13 -9 15 -3 L17 9 L11 1 C8 -3 4 -1 0 4 Z', cols, { w: 1, sh: 'M-2 2 C5 -5 11 -4 13 1 L17 10 H0 Z' }), flip * s, s);
// A claw. The wrist is at (0, 0) and it reaches to the left. open: from 0 to 1.
const pincer = (p, x, y, s, turn, cols, open = 0.4, band, flip = 1) => p.at(x, y, turn, () => {
  p.at(-9, 2, -open * 0.55, () => p.cel('M3 -5 C-6 1 -14 1 -23 -4 C-22 7 -9 13 3 7 Z', cols, { sh: 'M-24 2 C-14 6 -4 5 5 0 V14 H-24 Z', inside: () => p.fill('M-19 -4 L-16 3 L-13 -2 L-9 4 L-6 -3 Z', BONE[3]) }));
  p.cel('M5 -2 C5 -11 -6 -17 -17 -16 C-29 -15 -37 -8 -36 3 C-31 -3 -25 -5 -18 -2 C-15 4 -12 9 -4 9 C2 8 5 4 5 -2 Z', cols, { sh: 'M-37 4 C-30 -8 -18 -8 -10 -2 C-4 2 2 0 7 -6 V11 H-38 Z', hi: 'M-28 -9 C-24 -13 -18 -14 -12 -13 L-15 -10 C-20 -10 -24 -9 -28 -6 Z', inside: () => { p.fill(oval(-5, -9, 1.500), cols[1]); p.fill(oval(-9.500, -6, 1), cols[1]); p.line('M0 -7 L2 -4', cols[1], 1.100); } });
  band?.();
}, s * flip, s);
const reed = (p, x, y, h, turn, s = 1) => p.at(x, y, turn, () => { p.line(`M0 0 V${-h}`, LEAF[0], 3); p.line(`M0 0 V${-h}`, LEAF[3], 1.500); p.cel(`M-2.200 ${-h + 2} V${-h - 6} C-2 ${-h - 9} 2 ${-h - 9} 2.200 ${-h - 6} V${-h + 2} Z`, WOOD, { w: 0.900, sh: `M.5 ${-h - 9} H3 V${-h + 3} H.5 Z` }); }, s);

// ---------- The three small ones ----------
function mudCrab(p, m) { // a garden on its back, and one claw that is far too big
  const [r, b] = both(m);
  for (const x of [9, 15]) crabLeg(p, x, 1, CRAB, x > 10 ? 0.92 : 1);
  for (const x of [-9, -14]) crabLeg(p, x, -1, CRAB, x < -10 ? 0.92 : 1);
  link(p, 15, -13, 25, -13, 4, CRAB, 5.1); pincer(p, 25, -14 - b * 3, 0.48, 0.55, CRAB, 0.5, null, -1);
  const hand = [-21 - r * 10 - b * 6, -13 - b * 10 - r * 2];
  link(p, -13, -12, ...hand, 5, CRAB, 9.3);
  press(p, m, () => {
    reed(p, 17, -29, 12, 0.35, 0.9); reed(p, 13, -31, 14, 0.12, 0.9);
    p.cel('M-23 -10 C-25 -25 -14 -33 2 -33 C18 -33 27 -24 25 -10 C18 -2 -16 -2 -23 -10 Z', CRAB, { sh: 'M8 -35 C18 -24 18 -12 8 -1 H28 V-35 Z M-25 -9 C-8 -4 10 -5 27 -12 V0 H-25 Z', hi: 'M-18 -20 C-15 -26 -9 -29 -4 -30 L-8 -26 L-13 -24 L-15 -18 Z', inside: () => { p.fill(oval(17, -15, 2), CRAB[1]); p.fill(oval(20, -20, 1.300), CRAB[1]); p.fill(oval(13, -10, 1.300), CRAB[1]); } });
    p.cel('M-13 -31 C-4 -38 16 -37 24 -23 C21 -21 19 -22 17 -25 C15 -20 11 -21 9 -26 C6 -23 3 -24 2 -28 C-3 -26 -9 -27 -13 -31 Z', MOSS, { sh: 'M4 -29 C12 -32 20 -29 26 -22 L16 -18 Z', hi: 'M-8 -32 C-3 -35 3 -35 8 -34 L3 -32 L-3 -31 Z' });
    for (let k = 0; k < 5; k++) p.at(13, -33, k * 1.257, () => p.fill('M0 0 q-2.600 -3 0 -5 q2.600 2 0 5', PETAL[3])); p.fill(oval(13, -33, 1.500), GOLD[3]);
    for (const [x, s] of [[-13.500, 6.800], [0.500, 7.400]]) ball(p, x, -28.500, s, CRAB);
    eyes(p, -14, 0, -29, 0.95, m, { brow: CRAB[0], iris: ['#2a8a5a', '#a4f090'] });
    mouth(p, -7, -15, 8, m, { teeth: 2 });
  });
  pincer(p, ...hand, 0.86, 0.12 + b * 0.55 - r * 0.12, CRAB, m.out ? 0 : r ? 0.1 : 0.7 + b * 0.5);
}

const longLeg = (p, x, top, w = 2.4, cols = BEAK) => {
  const d = `M${x} ${top} L${x + 4} ${top * 0.5} L${x} -1 M${x - 7} 0 L${x} -1.500 L${x + 5} 0`;
  p.line(d, cols[0], w + 2.4); p.line(d, cols[2], w); p.line(`M${x - 0.500} ${top} L${x + 3.500} ${top * 0.5} L${x - 0.500} -2`, cols[3], w * 0.45);
  ball(p, x + 4, top * 0.5, w * 0.95, cols, 0.9);
};
const heronHead = (p, m, { cols, face = DOWN, crest, look = {}, long = 1 }) => {
  if (crest) p.cel('M2 -10 C12 -19 24 -18 32 -11 C24 -12 20 -9 25 -4 C18 -7 12 -6 9 -1 Z', crest, { sh: 'M10 -8 C18 -12 24 -12 34 -10 L22 0 H8 Z' });
  p.at(-7, 3, m.open ? -0.35 : 0, () => p.cel(`M0 -3 L${-23 * long} 1.500 L1 5 Z`, BEAK, { w: 1, sh: `M${-24 * long} 1 L2 2 V7 H${-24 * long} Z` }));
  p.cel(`M-6 -6 C${-14 * long} -5 ${-24 * long} 0 ${-32 * long} 3.500 C${-22 * long} 4 -13 4 -6 4 Z`, BEAK, { w: 1, sh: `M${-33 * long} 4 L-5 0 V6 H-20 Z`, inside: () => p.line('M-13 -1.500 L-10 -2', BEAK[0], 1) });
  p.cel('M-10 2 C-12 -8 -4 -13 3 -12 C11 -11 14 -3 11 4 C7 10 -8 10 -10 2 Z', face, { sh: 'M5 -13 C9 -5 7 3 0 9 H15 V-13 Z', inside: () => p.fill('M-12 -7 C-4 -9 4 -7 15 0 V-14 H-12 Z', cols[3]) });
  eyes(p, -5.500, 4.500, -1, 0.86, m, { brow: cols[0], iris: ['#c23a2a', '#ffb060'], ...look });
};
// A neck of two bones that never stretch, and what sits at its end.
// The body is drawn over the lower end, and a little colour without a line joins the two, so neck and body are one piece.
function neckTo(p, from, bend, to, l, w, cols, turn, body, head) {
  const [elbow, end] = reach(from, bend, to, l, l);
  const { d, back } = limb(from, elbow, end, w);
  p.cel(d, cols, { sh: back });
  body();
  p.line(`M${from[0]} ${from[1]} L${from[0] + (elbow[0] - from[0]) * 0.3} ${from[1] + (elbow[1] - from[1]) * 0.3}`, cols[3], w[0] * 1.6);
  p.at(...end, turn, head);
}
const plumage = (p, turn, cols, x = -7, y = -44) => p.at(x, y, turn, () => p.cel('M-3 -2 C8 -8 22 0 37 17 L28 14.500 L31 21 L21 16.500 L21 23 L12 17 C2 17 -6 8 -3 -2 Z', cols, { sh: 'M-3 6 C10 6 22 10 38 18 V25 H4 Z', hi: 'M3 -2 C10 -3 17 2 22 6 L15 4 C10 1 6 1 2 2 Z', inside: () => p.line('M6 7 C14 8 22 12 28 15 M4 12 C10 12 16 14 21 17', cols[1], 1.200) }));
function marshHeron(p, m) { // far too thin, far too patient
  const [r, b] = both(m);
  longLeg(p, 9, -28); longLeg(p, -1, -28);
  press(p, { ...m, lean: m.lean * 0.5 }, () => {
    neckTo(p, [-10, -39], [-26, -48], [-15 - r * 23 + b * 9, -59 + r * 13], 13.5, [5.5, 4, 4], DOWN, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      p.cel('M-17 -36 C-18 -48 -3 -52 10 -46 C21 -41 29 -33 37 -23 C26 -26 12 -22 1 -24 C-10 -25 -16 -29 -17 -36 Z', FEATHER, { sh: 'M-18 -32 C-4 -26 14 -28 38 -24 V-18 H-18 Z', inside: () => p.fill('M-20 -38 C-10 -34 -6 -28 -4 -20 H-22 Z', DOWN[3]) });
    }, () => heronHead(p, m, { cols: FEATHER, crest: NIGHT, long: 0.86 }));
    plumage(p, -r * 0.9 - b * 0.2 + m.sq * 0.03, FEATHER);
  });
}

// A snail: shell and more on the back, and a head that is one piece with the body.
function snail(p, m, flesh, shell, look = {}, hat) {
  const [r, b] = both(m);
  const e = r * 7 + b;
  p.at(0, 0, 0, () => {
    for (const x of [-32, -20]) { const d = `M${x - e} -26 C${x - e} -33 ${x - e - 2} -36 ${x - e - 4} -39`; p.line(d, flesh[0], 4.4); p.line(d, flesh[3], 2.2); ball(p, x - e - 4, -40, 2.500, flesh, 1); }
    p.cel(`M${-38 - e} 0 C${-41 - e} -4 ${-39 - e} -6 ${-39 - e} -10 C${-44 - e} -24 ${-34 - e} -32 ${-25 - e} -31 C${-14 - e} -31 ${-10 - e} -22 ${-10 - e * 0.5} -12 C4 -11 28 -11 44 0 C20 3 -18 3 ${-38 - e} 0 Z`, flesh, { sh: `M${-18 - e} -32 C${-14 - e} -20 -18 -8 -2 -4 L46 -2 V4 H0 C-10 -2 ${-8 - e} -20 ${-8 - e} -32 Z M${-42 - e} -4 C-20 0 20 0 46 -3 V5 H${-42 - e} Z`, hi: `M${-36 - e} -22 C${-34 - e} -27 ${-30 - e} -29 ${-26 - e} -29 L${-30 - e} -26 L${-33 - e} -20 Z`, inside: () => { p.fill(oval(24, -5, 1.800, 1.300), flesh[1]); p.fill(oval(31, -3, 1.300, 1), flesh[1]); p.fill(oval(-14, -5, 1.600, 1.200), flesh[1]); } });
  }, 1 + m.sq * 0.008, 1 - m.sq * 0.015);
  p.at(-r * 3, -4, m.lean * 0.6, () => shell());
  hat?.(-26 - e);
  eyes(p, -32.500 - e, -20 - e, -19, 0.92, m, { iris: ['#4a8a1e', '#c8f070'], brow: flesh[0], angry: 0.7, ...look });
  mouth(p, -27 - e, -9.500, 7, m, { teeth: 2 });
}
const swirl = 'M12 -20 C8 -24 13 -31 20 -27 C28 -21 22 -10 11 -11 C-2 -13 -4 -34 12 -39';
function bogSnail(p, m) { // a house with moss on the roof
  snail(p, m, SLUG, () => {
    cap(p, 27, -32, 0.72, 0.5, CLOTH); cap(p, 19, -37, 0.95, 0.12, PETAL);
    p.cel('M-10 -4 C-17 -22 -6 -42 13 -42 C32 -42 41 -25 34 -5 C22 0 2 0 -10 -4 Z', SHELL, { sh: 'M20 -44 C32 -30 28 -12 14 2 H42 V-44 Z M-14 -6 C2 -2 20 -3 38 -12 V3 H-14 Z', hi: 'M-7 -20 C-6 -29 -1 -34 5 -36 L1 -31 L-2 -27 L-3 -18 Z', inside: () => { p.line(swirl, SHELL[0], 2.600); p.line('M12 -19 C6 -24 12 -32 20 -28', SHELL[4], 1); } });
    p.cel('M-10 -27 C-6 -43 26 -49 36 -23 C33 -21 31 -23 29 -27 C27 -21 23 -21 20 -29 C17 -24 13 -25 11 -31 C8 -26 5 -26 3 -30 C0 -24 -5 -23 -10 -27 Z', MOSS, { sh: 'M14 -44 C24 -40 30 -32 37 -22 L24 -18 L12 -29 Z', hi: 'M-3 -32 C1 -38 7 -40 13 -40 L8 -37 L2 -33 Z' });
  });
}

// ---------- The ten bosses ----------
function pinch(p, m) { // lives under a boat that somebody turned over
  const [r, b] = both(m);
  for (const x of [13, 22, 30]) crabLeg(p, x, 1, CRAB, 1.05);
  for (const x of [-10, -18]) crabLeg(p, x, -1, CRAB, 1.05);
  const hand = [-29 - r * 9 - b * 5, -14 - b * 8 - r];
  link(p, -18, -13, ...hand, 7, CRAB, 10.2);
  press(p, m, () => {
    p.cel('M-24 -9 C-28 -24 -18 -32 0 -32 H28 C38 -28 38 -14 32 -8 C20 -2 -16 -2 -24 -9 Z', CRAB, { sh: 'M8 -34 C14 -22 12 -10 4 -1 H42 V-34 Z M-28 -8 C-10 -3 14 -4 40 -10 V0 H-28 Z', hi: 'M-21 -14 C-21 -20 -19 -23 -16 -25 L-17 -12 Z', inside: () => { for (const [x, y, s] of [[22, -13, 2], [28, -16, 1.400], [16, -9, 1.300]]) p.fill(oval(x, y, s), CRAB[1]); } });
    reed(p, 24, -46, 13, 0.25); reed(p, 29, -45, 9, 0.5);
    p.cel('M-33 -27 C-33 -44 -20 -53 -4 -53 L30 -51 C38 -51 44 -54 50 -58 C50 -44 48 -33 44 -23 C20 -28 -10 -30 -33 -27 Z', WOOD, { sh: 'M-34 -32 C-10 -37 20 -36 52 -32 V-20 H-34 Z', hi: 'M-27 -39 C-24 -46 -17 -49 -9 -50 L-12 -47 C-18 -46 -22 -42 -24 -37 Z', inside: () => {
      p.line('M-32 -36 C-10 -42 24 -42 49 -40 M-26 -45 C-6 -49 24 -48 50 -49', WOOD[1], 1.300); p.line('M-8 -46 V-39 M14 -40 V-33 M34 -47 V-41', WOOD[1], 1.100);
      p.cel('M4 -47 L18 -45 L16 -36 L2 -38 Z', BARK, { w: 1, sh: 'M10 -48 H20 V-34 H8 Z' }); for (const [x, y] of [[6, -44.500], [15.500, -43], [5, -40], [14, -38.500]]) p.fill(oval(x, y, 0.900), SLATE[3]);
    } });
    p.cel('M-35 -25 C-34 -30 -10 -32 45 -26 L46 -21 C20 -26 -10 -27 -34 -22 Z', WOOD, { w: 1, sh: 'M-36 -24 L46 -23 V-18 H-36 Z' }); // the edge of the boat
    p.cel('M-8 -53 C-2 -57 14 -57 22 -51 C19 -47 17 -47 15 -50 C12 -45 8 -46 6 -50 C3 -47 -4 -48 -8 -53 Z', MOSS, { sh: 'M6 -55 L24 -52 L14 -44 Z' });
    eyes(p, -17, -3, -18.500, 0.98, m, { brow: CRAB[0], iris: ['#2a7a8a', '#90f0e0'], angry: 1.200 });
    mouth(p, -10, -9.500, 7.500, m, { teeth: 3 });
  });
  pincer(p, 38, -13 - b * 3, 0.7, 0.45, CRAB, 0.5, null, -1);
  pincer(p, ...hand, 1.02, 0.1 + b * 0.65 - r * 0.1, CRAB, m.out ? 0 : r ? 0.1 : 0.7 + b * 0.5);
}
function ladyLongleg(p, m) { // very fine, very vain, very fast
  const [r, b] = both(m);
  longLeg(p, 9, -40, 2.6, ROSE); longLeg(p, -2, -40, 2.6, ROSE);
  press(p, { ...m, lean: m.lean * 0.5 }, () => p.at(0, -12, 0, () => {
    for (const a of [1.75, 1.35, 0.95, 0.55, 0.15]) p.at(16, -36, a - b * 0.12 + r * 0.1, () => { // a tail like a fan
      p.cel('M-3 0 C-9 -14 -9 -30 0 -39 C9 -30 9 -14 3 0 Z', ROSE, { sh: 'M0 0 V-40 H10 V0 Z', inside: () => p.line('M0 0 V-24', ROSE[1], 1) });
      p.fill(oval(0, -30, 4.600, 5.600), GOLD[3]); p.fill(oval(0, -29.500, 3, 3.800), '#2a2a7c'); p.fill(oval(-0.800, -30.500, 1.200, 1.500), '#9ce8ff');
    });
    neckTo(p, [-10, -39], [-28, -50], [-15 - r * 23 + b * 9, -62 + r * 15], 15, [5.5, 4, 4], ROSE, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      p.cel('M-17 -36 C-18 -49 -3 -53 9 -47 C20 -42 26 -34 28 -27 C20 -23 12 -22 1 -23 C-10 -24 -16 -28 -17 -36 Z', ROSE, { sh: 'M-18 -32 C-4 -26 14 -27 30 -32 V-18 H-18 Z', hi: 'M-6 -46 C-1 -49 5 -47 9 -45 L3 -45 L-3 -43 Z' });
    }, () => {
      p.at(3, -10, 0.12, () => { // the hat stands behind the head
        for (const [a, c] of [[0.95, PETAL], [0.5, BONE]]) p.at(9, -5, a, () => p.cel('M-2 1 C-8 -9 -5 -20 3 -25 C6 -16 6 -7 3 1 Z', c, { sh: 'M1 1 C3 -8 3 -16 3 -26 H9 V2 Z', inside: () => p.line('M0 0 C-1 -8 0 -14 2 -19', c[1], 0.900) }));
      });
      heronHead(p, m, { cols: ROSE, long: 0.84, look: { iris: ['#7a2ab0', '#e0a0ff'], angry: 0.5 } });
      p.cel('M-16 -9 C-8 -15 14 -15 21 -7 C12 -9 -4 -9 -16 -9 Z', COAT, { sh: 'M-16 -9 L22 -9 V-6 H-16 Z' });
      p.cel('M-8 -11 C-8 -22 12 -23 14 -10 C8 -12 0 -12 -8 -11 Z', COAT, { sh: 'M5 -23 H16 V-9 H4 Z', inside: () => p.fill('M-10 -14.500 C0 -17 8 -16 16 -13 V-9.500 C8 -13 0 -13 -10 -11 Z', GOLD[3]) });
      if (!m.out) p.line('M-11 -5 L-14 -7 M-10.500 -2.500 L-14 -3 M10 -5 L13 -7 M10 -2.500 L13.500 -3', ROSE[0], 1.300); // eyelashes
    });
    for (let i = 0; i < 5; i++) ball(p, -17 + i * 3.400, -41.500 + Math.abs(i - 2) * -1.100 + 3, 2.300, BONE, 0.9); // pearls
    plumage(p, -r * 0.9 - b * 0.25 + m.sq * 0.03, ROSE, -5, -45);
  }));
}
function slowHilda(p, m) { // carries her cottage around, and the light is always on
  snail(p, m, SLUG, () => {
    p.at(30, -45, 0.18, () => { p.cel('M-4 6 V-12 H5 V6 Z', STONE, { sh: 'M1 -13 H7 V7 H1 Z' }); p.cel('M-6 -11 H7 V-15 H-6 Z', STONE, { w: 1 }); p.fill('M0 -17 C-6 -21 4 -24 0 -29 C8 -26 4 -21 3 -17 Z', '#eef4f0'); });
    candle(p, 0, -44, 7, -0.25); candle(p, 14, -50, 9, 0.02);
    p.cel('M-12 -4 C-19 -24 -7 -47 14 -47 C36 -47 45 -27 38 -5 C24 0 4 0 -12 -4 Z', HONEY, { sh: 'M22 -48 C36 -32 32 -12 18 2 H48 V-48 Z M-16 -7 C4 -2 22 -3 44 -14 V3 H-16 Z', hi: 'M-9 -20 C-8 -31 -2 -37 5 -40 L0 -34 L-4 -28 L-5 -18 Z', inside: () => p.line('M34 -34 C38 -20 34 -10 28 -5', HONEY[1], 1.800) });
    p.cel('M-17 -27 C-12 -45 0 -53 15 -53 C32 -53 42 -42 45 -25 L39 -28 L35 -22 L29 -28 L23 -22 L17 -28 L11 -22 L5 -28 L-1 -22 L-7 -28 L-12 -22 Z', STRAW, { sh: 'M20 -54 C32 -46 36 -36 34 -20 H48 V-54 Z M-18 -26 L46 -30 V-20 H-18 Z', hi: 'M-8 -34 C-4 -42 2 -46 8 -48 L4 -42 L-2 -34 Z', inside: () => p.line('M4 -47 L0 -33 M15 -50 V-34 M26 -47 L30 -33', STRAW[1], 1.200) }); // a roof of straw
    p.cel('M-3 -3 V-15 C-3 -22 9 -22 9 -15 V-3 Z', WOOD, { sh: 'M4 -22 H11 V0 H4 Z', inside: () => p.fill(oval(6, -10, 1.200), GOLD[3]) }); // door and window
    p.cel(oval(22, -13, 6.500), WOOD, { w: 1.200 }); p.fill(oval(22, -13, 4.800), EMBER[4]); p.line('M22 -18 V-8 M17 -13 H27', WOOD[0], 1.300);
  }, { iris: ['#8a4a1e', '#ffd080'], angry: 0.2 }, (x) => { // her scarf, and glasses for close work
    p.cel(`M${x - 14} -24 C${x - 12} -38 ${x + 12} -40 ${x + 15} -22 C${x + 17} -16 ${x + 15} -11 ${x + 13} -8 C${x + 12} -16 ${x + 10} -22 ${x + 4} -27 C${x - 2} -29 ${x - 9} -28 ${x - 14} -24 Z`, CLOTH, { sh: `M${x + 5} -38 C${x + 11} -28 ${x + 11} -18 ${x + 11} -6 H${x + 19} V-38 Z`, inside: () => { for (const [a, y] of [[-6, -31], [1, -33.500], [8, -28], [12.500, -19]]) p.fill(oval(x + a, y, 1.500), BONE[3]); } });
    if (!m.out) p.line(`M${x - 0.500} -18 a6 6 0 1 0 -12 0 a6 6 0 1 0 12 0 M${x + 12.500} -18 a6.500 6.500 0 1 0 -13 0 a6.500 6.500 0 1 0 13 0`, GOLD[1], 1.300);
  });
}
function deepPuddle(p, m) { // nobody has ever seen the bottom
  const [r, b] = both(m);
  p.cel('M-37 0 C-42 -5 -34 -8 -29 -7 H28 C36 -9 41 -3 35 0 C13 4 -13 4 -37 0 Z', DEEP, { sh: 'M-40 -1 H40 V5 H-40 Z', hi: 'M-31 -5 H-19 V-3.800 H-31 Z' });
  press(p, m, () => {
    const lx = -36 - r * 8 + b * 6, ly = -50 + r * 8 - b * 6; // a light, to make you come closer
    const d = `M4 -47 C2 -66 ${lx + 8} -72 ${lx} ${ly - 5}`;
    p.line(d, DEEP[0], 4.4); p.line(d, DEEP[3], 2); p.fill(oval(lx, ly, 11), 'rgba(150,255,220,.2)'); p.fill(oval(lx, ly, 8), 'rgba(150,255,220,.3)');
    ball(p, lx, ly, 5.200, ['#0c4a52', '#2aa08c', '#7cf0c4', '#d8ffe4', '#ffffff'], 1);
    p.cel('M22 -30 C32 -40 40 -38 43 -34 C38 -32 38 -28 42 -24 C36 -24 34 -20 36 -15 C28 -14 22 -18 20 -22 Z', DEEP, { sh: 'M20 -22 L44 -28 V-12 H20 Z', inside: () => p.line('M24 -28 L36 -33 M24 -24 L35 -20', DEEP[1], 1.300) }); // a fin
    p.cel('M-29 -3 C-35 -24 -26 -50 2 -51 C28 -51 34 -26 29 -3 C18 1 -18 1 -29 -3 Z', DEEP, { sh: 'M10 -53 C24 -36 22 -12 8 2 H38 V-53 Z M-34 -8 C-10 -1 14 -2 34 -10 V4 H-34 Z', deep: 'M20 -46 C30 -28 26 -10 16 2 H38 V-46 Z', hi: 'M-24 -28 C-23 -37 -18 -42 -13 -44 L-17 -36 L-20 -26 Z', inside: () => { for (const [x, y, s] of [[15, -34, 1.700], [21, -34, 1.500], [18, -17, 1.300], [23, -17.500, 1.200], [10, -43, 1.200], [14.500, -43.500, 1.100]]) p.fill(oval(x, y, s, s * 1.200), '#8cf4dc'); } }); // who is down there?
    eyes(p, -18, -2, -31, 1.05, m, { white: '#c8fff0', dark: '#040820', iris: ['#1a9a8a', '#d0fff0'], brow: DEEP[0], w: 3 });
    const h = m.open ? 7 : 0;
    if (m.out) mouth(p, -9, -16, 12, m); else p.cel(`M-29 -18 C-20 -21 0 -21 11 -19 C12 ${-8 + h * 0.3} 4 ${-5 + h * 0.6} -9 ${-5 + h * 0.6} C-22 ${-5 + h * 0.6} -29 ${-9 + h * 0.3} -29 -18 Z`, ['#040820', MOUTH[1], MOUTH[1], '#3a1444', '#fff'], { w: 1.100, inside() {
      for (const [x, l] of [[-25, 10], [-18, 7], [-11, 11], [-4, 7], [3, 10], [8.500, 6]]) p.cel(`M${x - 2.400} ${1 + h * 0.6} L${x - 0.600} ${-8 - l * 0.75} L${x + 2.400} ${1 + h * 0.6} Z`, BONE, { w: 0.700, sh: `M${x} -20 H${x + 4} V8 H${x} Z` });
      for (const x of [-22, -14.500, -7.500, -0.500, 6]) p.fill(`M${x - 2} -21 H${x + 2} L${x} ${m.open ? -11 : -15} Z`, BONE[3]);
    } });
  });
}
function twoClawTom(p, m) { // an old fighter, and both of them are the big one
  const [r, b] = both(m);
  for (const x of [11, 19, 26]) crabLeg(p, x, 1, BLUE_CRAB, 1.05);
  for (const x of [-10, -18]) crabLeg(p, x, -1, BLUE_CRAB, 1.05);
  const left = [-31 - r * 9, -17 - b * 19 + r * 2], right = [31 - r * 5, -18 - b * 19];
  link(p, -18, -14, ...left, 8, BLUE_CRAB, 12.9); link(p, 20, -14, ...right, 8, BLUE_CRAB, 12.9);
  const band = () => p.cel('M-5 -17 L2 -14 L4 10 L-5 11 Z', SLATE, { w: 1, sh: 'M-2 0 H6 V13 H-6 Z', inside: () => { p.fill(oval(-0.500, -8, 1.300), GOLD[3]); p.fill(oval(-0.500, 3, 1.300), GOLD[3]); } });
  pincer(p, ...right, 1.02, 0.35 - b * 0.5 + r * 0.1, BLUE_CRAB, m.out ? 0 : 0.5 + b * 0.6, band, -1);
  press(p, m, () => {
    spines(p, [[-15, -34, 9, 4, -0.5], [-4, -39, 13, 4.500, -0.15], [9, -39, 15, 4.500, 0.200], [20, -33, 12, 4.500, 0.600]], BONE);
    p.cel('M-28 -11 C-31 -30 -18 -41 2 -41 C22 -41 34 -30 31 -11 C22 -2 -19 -2 -28 -11 Z', BLUE_CRAB, { sh: 'M10 -43 C24 -28 22 -12 8 0 H36 V-43 Z M-32 -10 C-10 -4 14 -5 36 -14 V1 H-32 Z', hi: 'M-23 -22 C-20 -31 -13 -36 -6 -37 L-10 -33 L-16 -29 L-19 -20 Z', inside: () => { p.line('M12 -36 C18 -32 22 -26 23 -20 M14 -27 L20 -24', BLUE_CRAB[1], 1.400); p.line('M10 -14 L18 -8 M16 -15 L12 -7', BLUE_CRAB[4], 1.200); } });
    for (const [x, y, s] of [[20, -30, 3.400], [25, -23, 2.600], [14, -34, 2.400]]) { p.cel(`M${x - s} ${y + s * 0.700} L${x - s * 0.500} ${y - s * 0.800} H${x + s * 0.500} L${x + s} ${y + s * 0.700} Z`, BONE, { w: 0.900 }); p.fill(oval(x, y - s * 0.600, s * 0.350, s * 0.250), BONE[0]); } // barnacles
    for (const [x, s] of [[-15.500, 7.600], [0.500, 8.200]]) ball(p, x, -30, s, BLUE_CRAB);
    eyes(p, -16, 0, -30, 1.05, m, { brow: BLUE_CRAB[0], iris: ['#c22a2a', '#ffb060'], angry: 1.300, w: 3 });
    p.line('M-14 -39 C-6 -34 8 -34 24 -20', SLATE[0], 2.600); p.cel('M-6 -34 C-2 -38 6 -38 8 -33 C8 -27 5 -23 1 -22 C-4 -23 -7 -28 -6 -34 Z', SLATE, { sh: 'M2 -38 H10 V-20 H0 Z' }); // lost an eye once, and never talks about it
    mouth(p, -8, -15, 11, m, { teeth: 4, tall: 0.85 });
  });
  pincer(p, ...left, 1.08, 0.12 + b * 0.8 - r * 0.15, BLUE_CRAB, m.out ? 0 : r ? 0.1 : 0.6 + b * 0.6, band);
}
function greyFisher(p, m) { // has stood in the same place for a hundred years
  const [r, b] = both(m);
  longLeg(p, 13, -24, 3); longLeg(p, -2, -24, 3);
  p.at(20, -28, -r * 0.62 + b * 0.1, () => { // the rod is behind him, and the line falls in front of the beak
    p.line('M4 8 C-8 -16 -36 -40 -78 -46', WOOD[0], 4.4); p.line('M4 8 C-8 -16 -36 -40 -78 -46', WOOD[3], 2);
  });
  const turn = -r * 0.62 + b * 0.1, tip = [20 - 78 * Math.cos(turn) + 46 * Math.sin(turn), -28 - 78 * Math.sin(turn) - 46 * Math.cos(turn)];
  const drop = Math.min(-7, tip[1] + 34);
  p.line(`M${tip[0]} ${tip[1]} V${drop - 8}`, '#eef6f0', 1.1);
  p.cel(`M${tip[0]} ${drop - 9} L${tip[0] + 5} ${drop - 4} V${drop + 3} L${tip[0]} ${drop + 7} L${tip[0] - 5} ${drop + 3} V${drop - 4} Z`, GOLD, { w: 1.100, inside: () => p.fill(oval(tip[0], drop - 0.500, 3, 3.800), '#e4ffd0') });
  press(p, { ...m, lean: m.lean * 0.5 }, () => {
    neckTo(p, [-11, -36], [-26, -40], [-19 - r * 15, -51 + r * 11], 11, [7, 6, 6], ASHEN, -r * 0.12 + b * 0.08 + (m.out ? -0.2 : 0), () => {
      p.cel('M-20 -30 C-22 -46 -8 -56 8 -53 C26 -49 36 -34 40 -16 C30 -20 14 -17 2 -18 C-11 -19 -18 -23 -20 -30 Z', ASHEN, { sh: 'M-22 -28 C-4 -20 16 -22 42 -20 V-10 H-22 Z', inside: () => p.fill('M-24 -34 C-12 -30 -8 -24 -7 -14 H-26 Z', DOWN[3]) });
    }, () => {
      heronHead(p, m, { cols: ASHEN, long: 1, look: { iris: ['#b08a1a', '#fff08a'], angry: 1.200 } });
      p.cel('M-19 -7 C-8 -15 -2 -21 3 -28 C8 -21 16 -13 25 -5 C12 -10 -6 -11 -19 -7 Z', STRAW, { sh: 'M4 -29 C8 -20 12 -14 14 -6 H28 V-29 Z', hi: 'M-9 -11.500 C-4 -15 0 -19 2 -23 L1 -15 L-3 -12 Z', inside: () => p.line('M3 -27 L-8 -9 M3 -27 L1 -9 M4 -27 L12 -8 M-13 -11 C-4 -15 8 -15 19 -10', STRAW[1], 1) }); // a hat against the rain
    });
    p.cel('M-15 -44 C-6 -56 14 -58 24 -49 C36 -38 44 -24 46 -10 L38 -15 L34 -8 L28 -15 L22 -8 L17 -16 L10 -10 L7 -18 L0 -14 C-1 -26 -8 -36 -15 -44 Z', STRAW, { sh: 'M12 -58 C28 -44 32 -26 30 -6 H50 V-58 Z M-2 -22 L48 -20 V-6 H-2 Z', inside: () => p.line('M0 -48 C6 -38 8 -28 8 -18 M10 -51 C18 -40 21 -28 22 -14 M20 -49 C28 -38 32 -26 34 -14 M-6 -46 C12 -40 28 -36 40 -30', STRAW[1], 1.300) }); // a cape of reeds
    p.at(23, -28, 0.4 - r * 0.5 + b * 0.2, () => p.cel('M-10 -5 C-3 -10 8 -8 10 0 C6 7 -3 8 -8 5 L-13 6 L-11 2 L-15 0 L-11 -2 Z', ASHEN, { sh: 'M-14 2 H12 V9 H-14 Z' })); // the wing that holds the rod
  });
}
function rainBaron(p, m) { // it only rains where he stands, and he likes it that way
  const [r, b] = both(m);
  for (const [x, y] of [[-34, -30], [-31, -14], [33, -34], [38, -18], [30, -8], [-39, -44]]) p.cel(`M${x} ${y - 6} C${x - 3} ${y - 1} ${x - 3} ${y + 3} ${x} ${y + 3} C${x + 3} ${y + 3} ${x + 3} ${y - 1} ${x} ${y - 6} Z`, WATER, { w: 0.800 });
  p.cel('M-29 0 C-33 -4 -26 -7 -22 -6 H24 C31 -8 35 -3 29 0 C10 3 -12 3 -29 0 Z', RAIN, { sh: 'M-32 -1 H34 V4 H-32 Z' });
  const hand = [-29 - r * 4, -21 - b * 10 - r * 2];
  link(p, -14, -24, ...hand, 7, COAT, 9.7); link(p, 18, -24, 29, -15, 7, COAT, 7.3); ball(p, 29, -14, 4.500, RAIN);
  press(p, m, () => {
    p.cel('M-19 -5 C-24 -26 -18 -50 1 -50 C21 -50 27 -26 23 -5 C14 -1 -10 -1 -19 -5 Z', RAIN, { sh: 'M8 -52 C18 -36 16 -14 6 0 H30 V-52 Z', hi: 'M-16 -38 C-15 -43 -12 -46 -8 -47 L-12 -36 Z' });
    p.cel('M-19 -27 C-23 -18 -24 -9 -25 -1 L-14 -3 L-6 -1 L-5 -26 Z M-1 -25 L3 -1 L13 -3 L29 -1 C29 -12 27 -21 23 -29 Z', COAT, { sh: 'M14 -30 C20 -20 19 -8 16 2 H32 V-30 Z M-26 -5 H30 V2 H-26 Z', inside: () => { for (const y of [-19, -12]) { p.fill(oval(-9, y, 1.500), GOLD[3]); p.fill(oval(5, y, 1.500), GOLD[3]); } } });
    p.cel('M-21 -25 C-10 -30 12 -30 25 -27 L20 -20 L8 -23 L-3 -15 L-13 -21 Z', COAT, { sh: 'M4 -30 H27 V-16 H2 Z', hi: 'M-17 -25 L-8 -27 L-11 -23 Z' }); // his collar
    p.cel('M-3 -24 C-8 -22 -9 -16 -6 -12 L-3 -15 L0 -12 C4 -16 2 -22 -3 -24 Z', DOWN, { sh: 'M-2 -25 H5 V-10 H-2 Z' }); ball(p, -3, -23, 2.500, WATER, 0.900);
    eyes(p, -13, 3, -39, 0.98, m, { iris: ['#2a5ac0', '#a0e0ff'], brow: RAIN[0], angry: 1.200, w: 2.800 });
    if (m.open || m.out) mouth(p, -5, -31.500, 7, m, { teeth: 2, tall: 0.8 }); else p.line('M-10 -30 C-7 -32 -2 -32 1 -30', RAIN[0], 1.800);
    p.cel('M-30 -47 C-39 -49 -38 -59 -29 -59 C-29 -70 -15 -73 -9 -66 C-3 -77 15 -76 17 -65 C26 -69 36 -63 33 -55 C40 -51 36 -45 29 -46 C22 -43 16 -48 10 -47 C2 -44 -6 -48 -12 -46 C-18 -43 -24 -44 -30 -47 Z', CLOUD, { sh: 'M-36 -48 C-24 -52 -16 -50 -8 -54 C2 -51 10 -54 18 -54 C24 -58 30 -60 36 -60 V-40 H-36 Z', deep: 'M-34 -46 C-20 -48 0 -48 34 -50 V-40 H-36 Z', hi: 'M-24 -60 C-22 -66 -16 -67 -13 -65 L-17 -61 Z M-2 -66 C2 -71 9 -71 12 -67 L4 -64 Z' }); // a cloud as a wig
    p.cel('M4 -66 L-3 -60 H1 L-2 -53 L8 -62 H4 L8 -66 Z', SPARK, { w: 1 });
  });
  p.at(...hand, -0.1 + b * 0.5 - r * 1.2, () => { // his umbrella
    p.cel('M-1.400 12 V-10 H1.400 V12 Z', WOOD, {}); p.line('M0 11 C0 19 9 19 9 12', WOOD[0], 4); p.line('M0 11 C0 19 9 19 9 12', WOOD[3], 1.800);
    p.cel('M-6 -7 C-7 -18 -3 -30 0 -38 C3 -30 7 -18 6 -7 L3 -9 L0 -6 L-3 -9 Z', CLOTH, { sh: 'M1 -40 H9 V-4 H1 Z', hi: 'M-4 -12 C-4 -18 -3 -23 -1.500 -28 L-2 -12 Z', inside: () => p.line('M0 -36 V-8 M-5 -17 L5 -20', CLOTH[1], 1) });
    p.cel('M-1.300 -36 L0 -45 L1.300 -36 Z', SLATE, { w: 1 }); ball(p, 0, 0, 5, RAIN);
  }, 1.05);
}
function movingHill(p, m) { // people have built on it, and never noticed
  snail(p, m, STONE, () => {
    p.at(22, -58, 0.06, () => { // the old tower
      p.cel('M-7 8 L-6 -12 H7 L8 8 Z', STONE, { sh: 'M1 -13 H10 V9 H1 Z', inside: () => { p.fill('M-2 3 V-3 C-2 -6 3 -6 3 -3 V3 Z', EMBER[4]); p.line('M-6 -7 H-2 M3 -8 H7 M4 0 H8', STONE[1], 1); } });
      p.cel('M-8 -11 V-17 H-4.500 V-14 H-1.500 V-17 H2.500 V-14 H5.500 V-17 H9 V-11 Z', STONE, { w: 1, sh: 'M2 -18 H10 V-10 H2 Z' });
    });
    p.at(-3, -53, -0.12, () => { p.cel('M-2.500 6 C-1 0 -3 -4 -1 -9 H2 C2 -4 4 0 3.500 6 Z', BARK, {}); p.cel('M-13 -8 C-18 -16 -10 -23 -5 -21 C-2 -28 9 -27 10 -20 C17 -19 17 -9 10 -7 C4 -4 -6 -4 -13 -8 Z', LEAF, { sh: 'M4 -26 C10 -18 6 -10 -2 -5 H18 V-26 Z', hi: 'M-10 -14 C-10 -18 -6 -19 -4 -18 L-7 -13 Z' }); });
    p.cel('M-15 -3 C-24 -28 -9 -57 16 -57 C41 -57 54 -30 46 -4 C28 1 4 1 -15 -3 Z', DEEP_MOSS, { sh: 'M24 -59 C42 -40 38 -14 22 3 H56 V-59 Z M-20 -8 C4 -1 28 -3 52 -16 V4 H-20 Z', deep: 'M36 -48 C46 -30 42 -12 32 2 H56 V-48 Z', hi: 'M-11 -26 C-9 -38 -2 -46 6 -49 L2 -43 L-3 -40 L-7 -24 Z', inside: () => {
      const path = 'M4 -2 C16 -8 38 -10 45 -20 C30 -26 0 -22 -15 -30 C-4 -40 24 -36 40 -40 C30 -50 18 -48 14 -57'; // a road that goes up in a spiral
      p.line(path, DEEP_MOSS[1], 6.4); p.line(path, '#e6cc8c', 4);
      for (const [x, y] of [[-6, -13], [18, -29], [30, -14], [-3, -46]]) { p.fill(oval(x, y, 1.500), '#fff4d8'); p.fill(oval(x + 4, y + 2, 1.300), PETAL[3]); }
    } });
    for (const [x, y, s] of [[2, -14, 0.700], [10, -16, 0.850], [19, -15, 0.700]]) p.at(x, y, 0.05, () => p.cel('M-4 4 L-3.500 -9 L1 -11 L4 -8 L4 4 Z', STONE, { w: 1.100, sh: 'M.5 -12 H6 V5 H.5 Z' }), s);
  }, { iris: ['#5a6a2a', '#e0f090'], angry: 0.9 }, (x) => {
    p.cel(`M${x - 15} -24 C${x - 12} -37 ${x + 10} -38 ${x + 15} -25 C${x + 17} -20 ${x + 16} -15 ${x + 13} -12 C${x + 12} -18 ${x + 9} -20 ${x + 7} -25 L${x + 3} -22 L${x} -27 L${x - 5} -24 L${x - 8} -28 Z`, DEEP_MOSS, { sh: `M${x + 4} -38 C${x + 10} -30 ${x + 11} -20 ${x + 10} -10 H${x + 19} V-38 Z`, hi: `M${x - 10} -29 C${x - 7} -33 ${x - 3} -34 ${x} -34 L${x - 5} -30 Z` });
    leaf(p, x + 2, -33, 0.450, -0.300, LEAF); leaf(p, x + 4, -33, 0.400, 0.500, LEAF);
  });
}
const stormWing = (p, x, y, turn, flip) => p.at(x, y, turn, () => { // long feathers that end like lightning
  p.cel('M-3 7 C4 -6 18 -16 30 -34 L33 -22 L42 -31 L41 -17 L51 -22 L46 -9 L56 -10 L47 1 L55 4 L42 9 C28 16 8 17 -3 7 Z', STORM, { sh: 'M-3 6 C14 6 34 2 57 -9 V8 L30 18 H-3 Z', deep: 'M0 10 C16 12 34 8 56 2 V20 H0 Z', hi: 'M8 -3 C16 -10 22 -17 28 -26 L28 -20 C24 -12 18 -6 11 0 Z', inside: () => p.line('M14 4 L41 -16 M18 7 L46 -8 M20 10 L46 2', STORM[1], 1.500) });
  p.line('M32 -24 L31 -17 L36 -18 L30 -8 M47 -9 L41 -6 L44 -3 L35 2', SPARK[2], 1.800);
}, flip, 1);
function stormHeron(p, m) { // stands on its own thunder
  const [r, b] = both(m);
  const lift = 0.05 + b * 0.4 - r * 0.45 + m.sq * 0.03;
  stormWing(p, 9, -44, -lift, 1); stormWing(p, -5, -44, lift, -1);
  longLeg(p, 7, -30, 2.6); longLeg(p, -3, -30, 2.6);
  p.cel('M15 -34 C24 -30 32 -22 34 -12 L27 -17 L26 -9 L19 -16 L15 -10 L10 -24 Z', STORM, { sh: 'M14 -24 L36 -18 V-6 H12 Z' });
  press(p, { ...m, lean: m.lean * 0.6 }, () => {
    neckTo(p, [-3, -46], [-22, -54], [-9 - r * 20 + b * 6, -66 + r * 13], 13.5, [7, 5, 5], DOWN, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      p.cel('M-14 -34 C-17 -49 -4 -56 7 -53 C19 -50 23 -38 18 -29 C12 -21 -10 -21 -14 -34 Z', STORM, { sh: 'M6 -55 C16 -44 14 -30 4 -22 H26 V-55 Z', inside: () => { p.fill('M-18 -44 C-6 -42 2 -32 0 -20 H-18 Z', DOWN[3]); p.fill('M-12 -32 L-8 -28 L-9 -34 L-4 -27 L-5 -34 L0 -28 V-22 H-14 Z', DOWN[2]); } });
    }, () => {
      p.cel('M0 -9 L9 -25 L10 -16 L22 -25 L17 -13 L31 -13 L18 -5 L24 0 L8 1 Z', SPARK, { sh: 'M4 -6 L32 -14 V2 H6 Z', hi: 'M4 -10 L8 -18 L8 -10 Z' }); // a crest of lightning
      heronHead(p, m, { cols: STORM, long: 0.92, look: { iris: ['#c88a10', '#fff6a0'], angry: 1.400, w: 2.800 } });
    });
  });
  p.cel('M-38 0 C-47 -3 -44 -13 -35 -12 C-33 -21 -19 -22 -16 -14 C-10 -22 6 -22 9 -13 C15 -21 29 -19 30 -11 C41 -14 47 -3 37 0 C14 4 -15 4 -38 0 Z', CLOUD, { sh: 'M-46 -4 C-30 -8 -20 -5 -10 -8 C2 -4 14 -9 26 -6 C34 -9 40 -8 46 -8 V5 H-46 Z', deep: 'M-44 -1 C-20 -4 20 -3 46 -4 V5 H-44 Z', hi: 'M-31 -13 C-28 -17 -23 -17 -20 -14 L-26 -11 Z M-8 -14 C-4 -18 2 -17 5 -14 L-2 -11 Z' });
  p.cel(`M-22 -9 L-29 -1 H-24 L-28 4 L-15 -4 H-20 L-15 -10 Z M20 -10 L14 -3 H18 L15 2 L27 -5 H22 L27 -11 Z`, SPARK, { w: 1 });
}
function bogmaw(p, m) { // a catfish as big as a barn, and most of it is mouth
  const [r, b] = both(m);
  p.cel('M20 -20 C30 -22 36 -30 40 -42 C46 -46 53 -46 58 -43 C53 -36 53 -30 58 -24 C52 -25 48 -22 47 -17 C42 -8 32 -3 20 -2 Z', SWAMP, { sh: 'M20 -10 C36 -12 46 -20 60 -26 V0 H20 Z', hi: 'M42 -40 L50 -43 L45 -34 Z', inside: () => p.line('M44 -36 L52 -41 M44 -29 L53 -31 M42 -23 L50 -23', SWAMP[1], 1.300) });
  press(p, { ...m, lean: m.lean * 0.6 }, () => {
    reed(p, 10, -49, 12, 0.05); reed(p, 16, -47, 15, 0.22); reed(p, 21, -44, 8, 0.45);
    p.at(29, -40, 0.3, () => { // a lantern post that it once swallowed around
      p.cel('M-1.800 8 V-14 H1.800 V8 Z', WOOD, {}); p.cel('M-5 -13 H5 L4 -23 H-4 Z', GOLD, { sh: 'M1 -24 H7 V-12 H1 Z', inside: () => p.fill('M-2.500 -21 H2 V-15 H-3 Z', '#f0ffc0') }); p.cel('M-6.500 -22 L0 -28 L6.500 -22 Z', WOOD, { w: 1 });
    });
    p.cel('M-40 -8 C-44 -30 -30 -49 0 -51 C28 -52 45 -32 42 -8 C36 2 -34 2 -40 -8 Z', SWAMP, { sh: 'M12 -53 C32 -38 32 -14 16 3 H48 V-53 Z', deep: 'M28 -46 C42 -28 38 -8 28 3 H48 V-46 Z', hi: 'M-33 -32 C-28 -40 -20 -45 -10 -47 L-16 -42 L-24 -38 L-28 -30 Z', inside: () => { p.fill('M-44 -9 C-10 -3 18 -4 46 -12 V6 H-44 Z', BELLY[2]); for (const [x, y, s] of [[22, -38, 3.200], [30, -28, 2.600], [25, -20, 2], [14, -44, 2], [34, -18, 1.600]]) p.fill(oval(x, y, s, s * 0.800), SWAMP[1]); p.line('M21 -30 C25 -24 24 -17 20 -12 M26 -29 C31 -23 30 -16 26 -11', SWAMP[0], 1.500); } });
    p.cel('M-14 -49 C-4 -56 20 -54 33 -40 C30 -36 27 -37 25 -40 C22 -33 17 -35 15 -42 C11 -38 7 -39 5 -44 C1 -40 -8 -42 -14 -49 Z', MOSS, { sh: 'M6 -47 C16 -48 26 -44 34 -38 L18 -32 Z', hi: 'M-7 -49 C-1 -52 6 -52 12 -50 L4 -48 Z' });
    const h = m.open ? 6 : m.arm < 0 ? -3 : 0; // the mouth, wide enough for a cart
    p.cel(`M-43 -21 C-26 -29 0 -29 14 -22 C18 ${-8 + h * 0.4} 6 ${-2 + h * 0.4} -14 ${-2 + h * 0.4} C-34 ${-2 + h * 0.4} -45 ${-8 + h * 0.4} -43 -21 Z`, BELLY, { sh: 'M-46 -9 C-20 -4 6 -6 20 -14 V6 H-46 Z' });
    if (m.out) p.line('M-38 -12 C-26 -18 -4 -18 9 -13', MOUTH[0], 2.400); else p.cel(`M-39 -20 C-24 -26 -2 -26 10 -21 C11 ${-11 + h * 0.8} 2 ${-7 + h * 0.8} -14 ${-7 + h * 0.8} C-30 ${-7 + h * 0.8} -40 ${-10 + h * 0.8} -39 -20 Z`, [MOUTH[0], MOUTH[1], MOUTH[1], MOUTH[0], '#fff'], { w: 1.200, inside() {
      p.fill(oval(-14, -5 + h * 0.6, 16, 6), '#d8506c'); p.fill(oval(-17, -7 + h * 0.6, 8, 2), '#ff98a0');
      for (const [x, l] of [[-35, 8], [-28, 6], [-20, 8], [-11, 6], [-3, 8], [5, 6]]) p.fill(`M${x - 3} -27 H${x + 3} L${x} ${-21 + l} Z`, BONE[3]);
      for (const x of [-32, -24, 0, 7]) p.fill(`M${x - 2.600} ${-3 + h * 0.8} H${x + 2.600} L${x} ${-12 + h * 0.6} Z`, BONE[3]);
    } });
    p.line('M-42 -21 C-26 -28.500 0 -28.500 13 -22', BELLY[0], 4.600); p.line('M-42 -21.500 C-26 -29 0 -29 13 -22.500', BELLY[3], 2.200); // the lip
    for (const [x, s] of [[-27, 0.95], [-8, 1.05]]) p.cel(oval(x, -36, 8.500 * s, 9 * s), SWAMP, { sh: `M${x + 3} -48 H${x + 12} V-24 H${x} Z` });
    eyes(p, -28, -8, -36, 1.05, m, { iris: ['#c8860e', '#fff07a'], brow: SWAMP[0], w: 3, angry: 1.200 });
    const w = r * 6 - b * 3, whisker = `M-37 -23 C-48 -30 ${-54 - w} -20 ${-52 - w} -10 C${-52 - w} -4 ${-57 - w} -4 ${-60 - w} -7 M11 -24 C20 -29 26 -20 24 -12 C23 -7 27 -5 31 -8`;
    p.line(whisker, SWAMP[0], 4.200); p.line(whisker, SWAMP[4], 1.900);
  });
  p.at(27 - r * 3, -11, -0.25 + r * 0.45 - b * 0.2, () => p.cel('M8 -7 C-4 -10 -15 -5 -21 4 L-15 4 L-17 9 L-10 7 L-9 12 L-2 8 C4 8 8 4 9 0 Z', SWAMP, { sh: 'M-20 6 C-10 0 0 0 10 -2 V13 H-20 Z', inside: () => p.line('M3 -3 C-5 -4 -11 0 -15 4 M4 1 C-2 1 -6 4 -9 8', SWAMP[1], 1.200) }));
  p.cel('M-46 1 C-50 -3 -42 -6 -35 -4 C-26 -7 -14 -3 -4 -4 C10 -7 20 -3 30 -5 C40 -7 52 -4 47 1 C20 5 -20 5 -46 1 Z', BARK, { sh: 'M-50 0 H50 V6 H-50 Z' }); // it lies in its own mud
}

export const MEADOW = {
  mudCrab: { draw: mudCrab, scale: 0.86 }, marshHeron: { draw: marshHeron, scale: 0.88 }, bogSnail: { draw: bogSnail, scale: 0.94 },
  pinch: { draw: pinch, scale: 1.95 }, ladyLongleg: { draw: ladyLongleg, scale: 1.65 }, slowHilda: { draw: slowHilda, scale: 2 }, deepPuddle: { draw: deepPuddle, scale: 2.3 },
  twoClawTom: { draw: twoClawTom, scale: 2.1 }, greyFisher: { draw: greyFisher, scale: 1.95 }, rainBaron: { draw: rainBaron, scale: 2.2 }, movingHill: { draw: movingHill, scale: 1.95 },
  stormHeron: { draw: stormHeron, scale: 1.85 }, bogmaw: { draw: bogmaw, scale: 2.25 },
};
