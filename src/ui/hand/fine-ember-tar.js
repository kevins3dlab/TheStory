// The three of tar and slime: Tarling, Black Bubble and Burning Pitch. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { EMBER, WOOD, link, press } from './beast-kit.js';
import { dot, grooves, pits, shine } from './fine.js';
import { HOT, IRON, TAR, coals, crack, eye, flame, rivets, scratches, worn } from './fine-ember-kit.js';

const GREEN_TAR = ['#0e2426', '#1c4640', '#2f7058', '#58a274', '#b4e4a4'];
const RED_TAR = ['#2a0a1c', '#561a30', '#8c2e40', '#c45054', '#ffa488'];
const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// Wet light on something round, and a bubble that is about to burst.
const wet = (p, d, w, cols) => { p.line(d, cols[4], w); p.line(d, '#ffffff', w * 0.4); };
const bubble = (p, x, y, r, cols) => p.cel(dot(x, y, r), cols, { w: 0.9, sh: `M${x - r} ${y + r * 0.3} C${x} ${y + r} ${x + r} ${y + r * 0.3} ${x + r * 0.4} ${y - r} H${x + r * 1.500} V${y + r * 1.500} H${x - r} Z`, inside() {
  p.line(`M${x + r * 0.1} ${y + r * 0.72} C${x + r * 0.5} ${y + r * 0.6} ${x + r * 0.7} ${y + r * 0.2} ${x + r * 0.7} ${y - r * 0.1}`, cols[3], r * 0.16);
  p.fill(dot(x - r * 0.38, y - r * 0.42, r * 0.3, r * 0.22), '#ffffff'); p.fill(dot(x - r * 0.62, y + r * 0.05, r * 0.11), cols[4]);
} });
// A drop that runs down from (x, y).
const drip = (p, x, y, l, w, cols) => p.cel(`M${x - w * 1.700} ${y} C${x - w * 0.8} ${y + 0.5} ${x - w * 0.8} ${y + l * 0.4} ${x - w} ${y + l * 0.7} C${x - w * 1.200} ${y + l * 1.080} ${x + w * 1.200} ${y + l * 1.080} ${x + w} ${y + l * 0.7} C${x + w * 0.8} ${y + l * 0.4} ${x + w * 0.8} ${y + 0.5} ${x + w * 1.700} ${y} Z`, cols, { w: 0.9, sh: `M${x + w * 0.2} ${y} V${y + l * 1.200} H${x + w * 2} V${y} Z`, inside: () => p.line(`M${x - w * 0.5} ${y + l * 0.3} V${y + l * 0.68}`, cols[4], w * 0.32) });

// A mouth full of fire. The teeth are the same tar as the rest, and strings of it still hang between them. teeth: [x from -1 to 1, how long, width]
function hotMouth(p, x, y, w, m, cols, teeth, low = []) {
  if (m.out) return p.line(`M${x - w * 0.8} ${y + 4} C${x - w * 0.5} ${y + 1} ${x - w * 0.3} ${y + 5} ${x} ${y + 3} C${x + w * 0.3} ${y + 1} ${x + w * 0.5} ${y + 5} ${x + w * 0.8} ${y + 2.500}`, cols[0], 1.700);
  const h = w * (m.open ? 1.150 : 0.62);
  p.cel(`M${x - w} ${y - 1} C${x - w * 0.5} ${y + 1.500} ${x + w * 0.4} ${y + 1.500} ${x + w} ${y - 1.500} C${x + w * 1.050} ${y + h * 0.7} ${x + w * 0.5} ${y + h} ${x} ${y + h} C${x - w * 0.6} ${y + h} ${x - w * 1.050} ${y + h * 0.7} ${x - w} ${y - 1} Z`, [cols[0], '#7a1c1c', '#7a1c1c', '#8e2418', '#fff'], { w: 1.200, inside() {
    p.fill(dot(x, y + h, w * 0.95, h * 0.72), EMBER[2]); p.fill(dot(x - w * 0.05, y + h * 1.050, w * 0.72, h * 0.56), EMBER[3]); p.fill(dot(x - w * 0.1, y + h * 1.100, w * 0.45, h * 0.4), '#fff6c8');
    for (const [u, l, k] of teeth) { const tx = x + u * w, t = k * w; p.fill(`M${tx - t} ${y - 2} C${tx - t * 0.7} ${y + h * l * 0.4} ${tx - t * 0.4} ${y + h * l * 0.8} ${tx} ${y + h * l} C${tx + t * 0.3} ${y + h * l * 0.8} ${tx + t * 0.7} ${y + h * l * 0.4} ${tx + t} ${y - 2} Z`, cols[0]); p.line(`M${tx - t * 0.45} ${y + 0.8} L${tx - t * 0.12} ${y + h * l * 0.7}`, cols[2], 0.7); }
    if (m.open) for (const [u, l, k] of low) { const tx = x + u * w, t = k * w; p.fill(`M${tx - t} ${y + h * 1.100} L${tx} ${y + h * (1 - l)} L${tx + t} ${y + h * 1.100} Z`, cols[0]); }
  } });
  p.line(`M${x - w * 0.9} ${y - 2} C${x - w * 0.5} ${y - 0.2} ${x + w * 0.3} ${y - 0.2} ${x + w * 0.8} ${y - 2}`, cols[4], 0.5);
}
// A brow of thick tar that hangs over the eye. way: -1 for the eye in front.
const brow = (p, x, y, s, way, cols, tilt = 0) => p.at(x, y, tilt * way, () => p.cel('M-8 4.500 C-8.500 1.500 -5 -.5 -1 -1.500 C3 -3 6 -5 9.500 -4 C11 -2.500 9 .5 5 .5 C1 1 -1 2.500 -3.500 4.500 C-5 6.500 -7.500 6.500 -8 4.500 Z', cols, { w: 0.8, sh: 'M-9 4 C-3 3 2 -1.500 11 -2 V7 H-9 Z', inside: () => p.line('M-5.500 1.600 C-2 -.8 3 -1.500 7 -3.300', cols[4], 0.6) }), s * way, s);

export function tarling(p, m) { // hot tar that has learned to be angry
  const [r, b] = both(m);
  p.cel('M-29 0 C-33 -4 -27 -7 -23 -6 H22 C28 -8 33 -3 28 0 C10 3 -10 3 -29 0 Z', TAR, { sh: 'M-32 -1.500 C-10 .5 12 .5 32 -2 V4 H-32 Z', inside: () => { shine(p, 0, -3, 24, HOT, 0.3); wet(p, 'M-27 -4 C-25 -5 -22 -5 -18 -4.700', 1.200, TAR); p.line('M20 -4.500 C23 -5 26 -4.500 28 -3', TAR[4], 0.7); } });
  bubble(p, 27, -4.500, 3, TAR); bubble(p, 31, -1.800, 1.700, TAR);
  const hand = [-25 - r * 13, -11 - b * 13 - r * 4];
  link(p, -12, -13, ...hand, 6, TAR, 26.4);
  press(p, m, () => {
    p.cel('M-23 -3 C-27 -18 -23 -28 -17 -32 C-20 -38 -19 -43 -15 -46 C-13 -41 -10 -38 -6 -36 C-2 -38 4 -38 8 -36 C11 -39 13 -42 14 -47 C20 -43 21 -37 18 -31 C25 -26 27 -14 24 -3 C21 -1.500 18 -.5 15 -2.500 C12 .5 8 .5 5 -1.500 C1 1 -4 1 -8 -1 C-12 1 -19 0 -23 -3 Z', TAR, {
      sh: 'M8 -48 C20 -34 18 -12 8 2 H28 V-48 Z M-26 -6 C-8 -1 12 -2 28 -8 V3 H-26 Z', deep: 'M17 -46 C22 -32 23 -14 16 2 H30 V-46 Z',
      inside() {
        shine(p, 2, 1, 20, HOT, 0.32);
        // It has begun to go hard on the outside: plates with fire between them.
        p.fill('M8 -36 L13 -31 L11 -26 L17 -23 L16 -17 L21 -13 L19 -6 L27 -4 V-48 H8 Z', 'rgba(20,14,36,.3)');
        crack(p, [[6, -37.500], [8.500, -33.500], [6.500, -30.500], [12, -26.500], [11.500, -21], [16, -17], [14, -11], [17, -6]], 2.300, TAR[0], 0.55);
        crack(p, [[24, -24], [19.500, -21.500], [16, -17]], 1.700, TAR[0], 0.3); crack(p, [[-13, -37], [-10.500, -34.500], [-12, -32]], 1.400, TAR[0], 0.3);
        grooves(p, [[15, -40, 17.500, -36, 15, -32, 0.8], [20, -28, 21, -26, 23, -26, 0.6], [19, -11, 22, -10, 24, -12, 0.6]], TAR[0], TAR[4]);
        pits(p, [[9, -30, 0.7], [20, -17, 0.8], [13, -29, 0.6], [22, -8, 0.7], [10, -10, 0.7]], TAR[0], TAR[4]);
      },
    });
    wet(p, 'M-20.500 -17 C-20.500 -23 -18.500 -27 -15.500 -29.300', 2, TAR); wet(p, 'M-16.500 -41.500 C-16 -39 -15 -37.500 -13.500 -36', 1.300, TAR); p.line('M14.500 -43 C16.500 -40 16.500 -37 15.500 -34.500', TAR[4], 0.8); p.fill(dot(-20.300, -13.300, 0.9), TAR[4]);
    // Its own face: one eye bigger than the other, both like holes into an oven.
    const look = { rim: '#1a0712', iris: ['#c23a14', '#ff8c1e', '#ffe680'], white: '#ffcf5a', slit: true, glow: 0.5 };
    eye(p, -13, -21, 1.050, -1, m, look); eye(p, 1.500, -21.500, 0.86, 1, m, look);
    if (!m.out) { brow(p, -13, -26, 0.95, -1, TAR, 0.1); brow(p, 1.500, -26, 0.85, 1, TAR, -0.08); }
    hotMouth(p, -6.500, -12, 9.500, m, TAR, [[-0.72, 0.55, 0.16], [-0.3, 0.95, 0.07], [0.12, 0.45, 0.17], [0.62, 0.62, 0.15]], [[-0.4, 0.4, 0.14], [0.35, 0.34, 0.14]]);
    drip(p, -21, -10, 7, 1.500, TAR);
  });
  // The hand is a drop too, with three blunt fingers.
  p.at(...hand, r * 0.15 - b * 0.3, () => {
    p.cel('M-6.500 1.500 C-7.500 -4 -4 -7.300 .5 -7 C5.500 -6.800 7.500 -2.500 6.500 2 C5.800 5 4 6.300 2.800 4.800 C2 7.500 -.8 7.800 -1.500 5.300 C-3.300 7.200 -6 5.500 -6.500 1.500 Z', TAR, { w: 1, sh: 'M2 -8 C5 -2 3 4 -1 8 H8 V-8 Z', inside: () => { shine(p, 0, 7, 7, HOT, 0.35); p.line('M-1.500 5.300 C-2 3.800 -1.900 2.800 -1.300 1.800 M2.800 4.800 C2.300 3.500 2.400 2.300 3 1.500', TAR[0], 0.8); } });
    wet(p, 'M-4.300 -1.800 C-4 -3.600 -2.700 -4.800 -1 -5.100', 1.400, TAR);
  });
}

export function blackBubble(p, m) { // something that somebody cooked, and it did not want to be eaten
  const [r, b] = both(m);
  shine(p, 0, -9, 21, HOT, 0.7);
  coals(p, [[-11, -2, 2.600], [-5, -1.800, 2.300], [11, -2, 2.600], [5.500, -1.700, 2.100]]);
  flame(p, -7, -1, 0.36, -0.1, m); flame(p, 0, -1, 0.44, 0, m); flame(p, 7, -1, 0.38, 0.12, m);
  for (const x of [-19, 19]) p.cel(`M${x - 6} -12 L${x - 4} -4 C${x - 6} -3 ${x - 6} 0 ${x - 5} 0 H${x + 5} C${x + 6} 0 ${x + 6} -3 ${x + 4} -4 L${x + 6} -12 Z`, IRON, { sh: `M${x} -13 H${x + 7} V1 H${x} Z`, inside: () => { p.line(`M${x - 5} -3.500 H${x + 5}`, IRON[1], 0.8); p.line(`M${x - 3.500} -8 L${x - 2.500} -4.800`, IRON[4], 0.7); } });
  const hand = [-31 - r * 8, -31 - b * 9 + r * 4];
  link(p, -14, -34, ...hand, 7, GREEN_TAR, 26.2);
  press(p, m, () => {
    shine(p, 0, -52, 36, '170,240,120', 0.16);
    p.cel('M-22 -26 C-26 -44 -18 -60 0 -60 C19 -60 26 -44 22 -26 Z', GREEN_TAR, {
      sh: 'M8 -62 C18 -48 18 -36 10 -24 H28 V-62 Z M-25 -31 C-10 -27 10 -27 25 -32 V-24 H-25 Z', deep: 'M16 -60 C24 -46 23 -34 17 -24 H28 V-60 Z',
      inside() {
        // Thick folds that slide down slowly, and small things that swim in it.
        grooves(p, [[13, -55, 19, -47, 17, -37, 1.200], [10, -57, 14, -50, 12, -44, 0.8], [20, -44, 21, -38, 19, -32, 0.9], [-20, -36, -17, -34, -17, -30, 0.8], [12, -38, 14, -34, 11, -30, 0.8]], GREEN_TAR[1], GREEN_TAR[4]);
        for (const [x, y, s] of [[15.500, -34, 1.300], [18, -50, 1], [9, -53.500, 0.9], [-18, -40, 0.9], [13, -47, 0.7]]) { p.fill(dot(x, y, s), GREEN_TAR[1]); p.fill(dot(x - s * 0.3, y - s * 0.3, s * 0.4), GREEN_TAR[4]); }
        p.at(-14, -52, 0.5, () => { p.fill('M0 -3 C2 -1 2 2 0 4 C-2 2 -2 -1 0 -3 Z', GREEN_TAR[2]); p.line('M0 -2 V4', GREEN_TAR[1], 0.5); });
      },
    });
    wet(p, 'M-19 -41 C-18.500 -48 -15 -53 -10 -55.500', 2.200, GREEN_TAR); p.fill(dot(-19.200, -37, 1), GREEN_TAR[4]);
    for (const [x, y, s] of [[13, -54, 6], [18.500, -44, 4], [5, -62, 4.500], [-9, -59, 3.500], [8, -69.500 - m.sq, 1.600], [15, -63.500, 1.900]]) bubble(p, x, y, s, GREEN_TAR);
    // Its own face: sour, sleepy and cross. The eyes swim at different heights.
    const look = { rim: '#0a1c1e', white: '#f4f8c8', iris: ['#4c7a10', '#a4d62a', '#f0ff9a'], size: 0.9, cross: '#e8ff7a' };
    eye(p, -11.500, -45, 1.080, -1, m, { ...look, lid: [-0.4, -3, GREEN_TAR[2], GREEN_TAR[4]] }); eye(p, 4.500, -46.500, 0.98, 1, m, { ...look, lid: [0.4, -2.400, GREEN_TAR[2], GREEN_TAR[4]] });
    if (!m.out) { brow(p, -11.500, -51, 1, -1, GREEN_TAR, 0.05); brow(p, 4.500, -52, 0.95, 1, GREEN_TAR, 0.02); }
    hotMouth(p, -3.500, -36.500, 8.500, m, GREEN_TAR, [[-0.65, 0.6, 0.17], [-0.1, 0.42, 0.16], [0.28, 0.95, 0.07], [0.62, 0.6, 0.16]], [[0, 0.36, 0.16]]);
    // The pot it sits in: cast iron, black from many fires.
    p.cel('M-28 -27 C-32 -8 -20 -4 0 -4 C20 -4 32 -8 28 -27 Z', IRON, {
      sh: 'M10 -29 C16 -18 12 -8 0 -2 H34 V-29 Z M-32 -12 C-14 -6 14 -6 34 -14 V0 H-32 Z', deep: 'M21 -29 C25 -18 20 -8 9 -2 H34 V-29 Z M-28 -8 C-12 -4 12 -4 28 -9 V0 H-28 Z', hi: 'M-26.500 -20 C-26.500 -14 -24 -11 -20.500 -9 L-22 -20 Z',
      inside() {
        p.fill('M-30 -9 C-20 -11 -14 -7 -8 -9 C-2 -11 4 -7 10 -9 C16 -11 22 -8 30 -12 V0 H-30 Z', 'rgba(20,12,24,.42)'); shine(p, 0, -2, 17, HOT, 0.55);
        p.line('M-29 -17.500 C-14 -13.500 14 -13.500 29 -17.500', IRON[1], 1); p.line('M-29 -16.500 C-14 -12.500 14 -12.500 29 -16.500', IRON[4], 0.5);
        crack(p, [[1, -23], [-3, -18], [2, -14.500], [-2, -10], [0, -6]], 2.100, IRON[0], 0.5);
        scratches(p, [[-17, -20, 6, 1], [-14, -11, 4, 0.6], [17, -20.500, 5, -0.8]]); worn(p, [[-13, -18.500, 1.500], [22, -13, 1.300]]);
      },
    });
    for (const [x, w] of [[-27, 1], [27, -1]]) { const d = `M${x} -21 C${x - 6 * w} -21 ${x - 6 * w} -12 ${x - 0.5 * w} -13`; p.line(d, IRON[0], 3.600); p.line(d, w > 0 ? IRON[3] : IRON[2], 1.700); }
    p.cel('M-31 -30 C-20 -26 20 -26 31 -30 L31 -24 C20 -20 -20 -20 -31 -24 Z', IRON, { w: 1.100, sh: 'M-32 -26 C-10 -22 10 -22 32 -27 V-18 H-32 Z M16 -31 H33 V-18 H14 Z', inside() { p.line('M-30.500 -28.700 C-20 -24.800 18 -24.800 30.500 -28.700', IRON[4], 0.8); rivets(p, [[-27, -25.300], [-19, -23.500], [21, -23.800], [28, -25.500]], IRON, 1); worn(p, [[5, -22.500, 1]]); } });
    for (const [x, y, l, w] of [[-14.500, -27, 9, 2], [11.500, -27, 14, 2.700], [18, -26.500, 6, 1.400]]) drip(p, x, y, l, w, GREEN_TAR); // it boils over
  });
  p.at(...hand, -0.15 + b * 0.5 - r * 1.050, () => { // the spoon it was stirred with
    p.cel('M-2 12 C-2.500 2 -1.800 -10 -2 -20 H2 C2.200 -10 1.700 2 2.200 12 C1 14 -1 14 -2 12 Z', WOOD, { sh: 'M.4 -21 H4 V14 H.4 Z', inside: () => { grooves(p, [[-0.800, -18, -1.200, -12, -0.600, -7, 0.4], [0.600, 5, 0.300, 8, 0.800, 12, 0.4]], WOOD[1], WOOD[4]); } });
    p.cel('M-7 -26 C-7 -36 7 -36 7 -26 C7 -20 3 -17 0 -17 C-3 -17 -7 -20 -7 -26 Z', WOOD, { sh: 'M2 -36 H9 V-15 H1 Z', hi: 'M-5.800 -27 C-5.500 -31 -3 -33 -.5 -33 L-3 -30.500 Z', inside() { p.fill(dot(-0.300, -27, 4.700, 5.600), WOOD[1]); p.fill(dot(-0.100, -26.300, 4, 4.700), '#3a2420'); p.fill('M-4.500 -26 C-2 -28 2 -25 4.500 -27 C4.500 -21 2 -21 0 -21 C-3 -21 -4.500 -23 -4.500 -26 Z', GREEN_TAR[3]); p.line('M-3 -25.500 C-1.500 -26.300 .5 -25.300 2 -25.700', GREEN_TAR[4], 0.7); p.line('M5.700 -29 C6.200 -27 6 -24 5 -22', WOOD[4], 0.5); } });
    drip(p, 2.500, -20, 5, 1.100, GREEN_TAR);
    p.cel('M-6 .5 C-7 -4 -3.500 -6.500 .5 -6.300 C5 -6 6.800 -2.500 6 1 C5.800 3 4.500 3.600 3.500 3 C3.800 5.500 1.500 6.300 .3 5 C-1 6.700 -3.300 5.800 -3.300 4 C-5 4.500 -6 3 -6 .5 Z', GREEN_TAR, { w: 1, sh: 'M2 -7 C5 -2 3 3 -1 7 H8 V-7 Z', inside: () => p.line('M-5 .5 C-2 -.8 2 -.8 5 .8 M-3.500 3.500 C-1 2.500 2 2.500 3.800 3.300', GREEN_TAR[1], 0.8) });
    wet(p, 'M-4 -2 C-3.700 -3.500 -2.500 -4.500 -1 -4.700', 1.300, GREEN_TAR);
  }, 1.050);
}

export function burningPitch(p, m) { // came out of a barrel, and still wears it
  const [r, b] = both(m);
  const left = [-35 - r * 7, -17 - b * 34 + r * 5], right = [35 - r * 3, -17 - b * 34];
  link(p, -16, -38, ...left, 11, RED_TAR, 37); link(p, 18, -38, ...right, 11, RED_TAR, 27.4);
  const fist = (x, y, s, near) => p.at(x, y, 0, () => {
    p.cel('M-12 1 C-13 -9 -6 -12 1 -12 C9 -12 13 -7 12 2 C11.500 8 9.500 10.500 6.500 9.500 C5 12.500 1.500 12.800 -.5 10.800 C-2.500 13 -6 12.500 -7 9.800 C-10 10 -12 7 -12 1 Z', RED_TAR, {
      sh: 'M4 -13 C8 -4 6 6 -2 13 H14 V-13 Z M-13 6 H14 V14 H-13 Z', deep: 'M9 -12 C12 -4 11 6 5 13 H15 V-12 Z',
      inside() { shine(p, 0, 9, 13, HOT, 0.5); p.fill('M-13 -1 C-8 -4 -4 0 0 -2 C4 -4 8 0 13 -3 V14 H-13 Z', 'rgba(42,10,28,.3)'); for (const [x1, y1] of [[-6.500, 2], [-0.300, 1], [6, 1.500]]) crack(p, [[x1 - 0.800, y1], [x1 + 0.800, y1 + 3.500], [x1 - 0.500, y1 + 6], [x1 + 0.300, y1 + 9]], 1.900, RED_TAR[0], 0); pits(p, [[-3, -5, 0.7], [5, -6, 0.8], [8, -2, 0.7]], RED_TAR[1], RED_TAR[4]); },
    });
    if (near) wet(p, 'M-9.200 -3 C-8.500 -7 -5.500 -9.300 -2 -9.700', 2, RED_TAR); else p.line('M-8 -5 C-7 -8 -4.500 -9.500 -2 -9.700', RED_TAR[4], 1.100);
  }, s);
  fist(...right, 1);
  for (const x of [-12, 13]) p.cel(`M${x - 8} -10 C${x - 8} -6 ${x - 9} -4 ${x - 11} -2 C${x - 12} 0 ${x - 9} 0 ${x - 8} 0 H${x + 8} C${x + 11} 0 ${x + 9} -3 ${x + 8} -10 Z`, RED_TAR, { sh: `M${x} -11 H${x + 12} V1 H${x} Z`, inside: () => { p.line(`M${x - 6.500} 0 V-2.500 M${x - 2.500} 0 V-2.800`, RED_TAR[0], 0.9); p.line(`M${x - 8.500} -3 C${x - 7} -4 ${x - 6} -6 ${x - 6} -7`, RED_TAR[4], 0.8); } });
  press(p, m, () => {
    flame(p, -9, -61, 0.72, -0.25, m); flame(p, 11, -61, 0.75, 0.3, m); flame(p, 1, -63, 0.95, 0, m);
    p.cel('M-21 -34 C-24 -52 -14 -66 1 -66 C17 -66 26 -52 22 -34 Z', RED_TAR, {
      sh: 'M8 -68 C18 -54 18 -42 12 -32 H28 V-68 Z M-24 -39 C-8 -35 10 -35 26 -40 V-32 H-24 Z', deep: 'M16 -66 C25 -52 24 -40 19 -32 H28 V-66 Z',
      inside() {
        shine(p, 1, -66, 22, HOT, 0.6);
        p.fill('M-14 -66 L-11 -60 L-6 -62.500 L-3 -57 L2 -62 L6 -58 L10 -62 L15 -56 L18 -60 V-70 H-14 Z', 'rgba(42,10,28,.62)'); // burnt on top
        p.line('M-13 -63 L-11 -60 L-6 -62.500 L-3 -57 L2 -62 L6 -58 L10 -62 L15 -56 L18 -59', EMBER[3], 0.7);
        crack(p, [[14, -56], [17, -51], [14.500, -47], [18.500, -42], [17, -37]], 2.200, RED_TAR[0], 0.4); crack(p, [[-19, -47], [-17, -44], [-18.500, -41], [-16.500, -37]], 1.600, RED_TAR[0], 0.3);
        grooves(p, [[20, -51, 21, -45, 20, -39, 0.8], [11, -44, 13, -41, 12, -38, 0.7]], RED_TAR[0], RED_TAR[4]); pits(p, [[12, -51, 0.7], [20, -55, 0.7], [-10, -37, 0.6], [9, -37, 0.7]], RED_TAR[1], RED_TAR[4]);
      },
    });
    wet(p, 'M-18.500 -50 C-17.500 -55 -14.500 -58.500 -11.500 -60.300', 1.700, RED_TAR);
    // Its own face: a heavy brow in one piece, and small hot eyes that glow from under it.
    const look = { shape: 'sharp', rim: '#1e0610', white: '#ffd86a', iris: ['#b02812', '#ff7a1c', '#ffe070'], size: 0.86, glow: 0.7 };
    eyePairLow(p, m, look);
    p.cel('M-22 -57 C-19 -60 -13 -59 -8.500 -55.500 L-3.500 -52.500 L1.500 -55.500 C6 -59.500 13 -61 16 -57.500 C15 -54.500 10 -54.500 6 -52.500 L0 -48.500 L-3.500 -47.500 L-7.500 -48.800 L-13 -52.500 C-17 -53.500 -21 -53.500 -22 -57 Z', RED_TAR, { w: 0.9, sh: 'M-23 -55.500 C-14 -56 -8 -52 -3.500 -50 C2 -52 8 -57 17 -57 V-46 H-23 Z', inside: () => { p.line('M-19 -57.500 C-14 -58 -8 -54 -3.500 -51 C2 -54 8 -58.500 13.500 -58.200', RED_TAR[4], 0.7); p.line('M-5.500 -51 L-5 -48.500 M-1.500 -51 L-2 -48.500', RED_TAR[0], 0.7); } });
    hotMouth(p, -3.500, -43, 9.500, m, RED_TAR, [[-0.78, 0.6, 0.14], [-0.38, 0.45, 0.14], [0.02, 0.5, 0.15], [0.42, 0.42, 0.14], [0.8, 0.6, 0.13]], [[-0.55, 0.4, 0.13], [0.55, 0.4, 0.13]]);
    // The barrel: staves with a grain, two hoops, and the side is burnt through.
    p.cel('M-23 -34 C-27 -22 -26 -14 -22 -6 H23 C27 -14 28 -22 24 -34 Z', WOOD, { sh: 'M10 -36 C16 -26 14 -14 10 -4 H32 V-36 Z', deep: 'M19 -36 C24 -26 23 -14 18 -4 H32 V-36 Z', inside() {
      grooves(p, [[-13, -36, -16, -20, -13, -4, 1], [-0.500, -36, -1.500, -20, -0.500, -4, 1], [13, -36, 16, -20, 13, -4, 1], [-19, -30, -20.500, -24, -19.500, -17, 0.5], [-17, -24, -17.500, -19, -16.500, -14, 0.4], [-9, -28, -10, -23, -8, -17, 0.5], [-5, -25, -4.500, -20, -5.500, -15, 0.5], [19, -26, 20.500, -21, 19, -15, 0.5]], WOOD[1], WOOD[4]);
      p.fill(dot(-7, -21.500, 1.300, 2), WOOD[1]); p.line('M-9.300 -21.500 C-9 -25 -5 -25 -4.700 -21.500 C-5 -18 -9 -18 -9.300 -21.500', WOOD[2], 0.6);
      p.fill('M2 -27 L7 -28 L12 -24.500 L11.500 -17 L6 -14.500 L2 -18 Z', 'rgba(40,18,20,.6)'); crack(p, [[4, -27], [8.500, -23], [4.500, -20], [8, -15.500]], 3.200, '#2a0c14', 0.6);
    } });
    for (const y of [-31, -13]) p.cel(`M-26 ${y} C-10 ${y + 3} 12 ${y + 3} 27 ${y} L27 ${y + 5} C12 ${y + 8} -10 ${y + 8} -26 ${y + 5} Z`, IRON, { w: 1, sh: `M-27 ${y + 3} C-10 ${y + 6} 12 ${y + 6} 28 ${y + 3} V${y + 9} H-27 Z M12 ${y} H30 V${y + 9} H10 Z`, inside() { p.line(`M-26 ${y + 1} C-10 ${y + 4} 12 ${y + 4} 27 ${y + 1}`, IRON[4], 0.6); rivets(p, [[-21, y + 3.700], [-4, y + 4.700], [20, y + 3.900]], IRON, 1); worn(p, [[-13, y + 5, 1.200], [9, y + 5, 1.100]]); } });
    drip(p, -15.500, -35, 9, 2.200, RED_TAR); drip(p, 14, -35, 15, 2.600, RED_TAR); drip(p, -8, -35, 5, 1.300, RED_TAR);
  });
  fist(...left, 1.120, true);
}
const eyePairLow = (p, m, look) => { eye(p, -11.500, -50, 0.92, -1, m, look); eye(p, 4.500, -50.500, 0.98, 1, m, look); };
