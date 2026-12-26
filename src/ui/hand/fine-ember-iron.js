// The four of iron and fire: Coal Beetle, Iron Shell, Furnace Wing and Anvil. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { BONE, CLOTH, EMBER, GOLD, SLATE, WOOD, press } from './beast-kit.js';
import { dot, groove, grooves, pits, rivet, shine } from './fine.js';
import { fang, fineWing } from './fine-parts.js';
import { BRASS, HOT, IRON, SMOKE, beetleLeg, coals, eye, flame, rivets, scratches, worn } from './fine-ember-kit.js';

const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back
const BLACK = '#160e18';

// A horn that is hot at its end. d: its shape, sh: the shaded side, tip: the hot end, rings: grooves around it.
const horn = (p, d, cols, sh, [tx, ty, far], rings, hi) => p.cel(d, cols, { sh, hi, inside() {
  grooves(p, rings, cols[1], cols[4]);
  shine(p, tx, ty, far * 1.900, HOT, 0.95);
  const g = p.ctx.createRadialGradient(tx, ty, 0, tx, ty, far);
  g.addColorStop(0, '#fff6c8'); g.addColorStop(0.35, '#ffb83e'); g.addColorStop(0.75, 'rgba(232,96,36,.75)'); g.addColorStop(1, 'rgba(168,58,38,0)');
  p.fill(dot(tx, ty, far), g);
} });

// The iron head both beetles have, its middle at (0, 0). brow: the plate over the eyes, look: the eyes.
function head(p, m, x, y, s, { behind, look, eyeY = -2, plate = IRON, wide = 0.9 }) {
  p.at(x, y, 0, () => {
    behind();
    p.cel('M-13 1 C-15 -9 -8 -14 1 -14 C11 -14 16 -7 14 3 C12.500 9 8 11.500 3 12 L1 13.500 H-5 L-7 12 C-11 10.500 -13 7 -13 1 Z', IRON, {
      sh: 'M5 -16 C10 -6 8 6 0 14 H18 V-16 Z M-14 7 C-6 10 4 10 15 5 V15 H-14 Z', deep: 'M11 -14 C15 -5 13 6 5 14 H18 V-14 Z', hi: 'M-12 0 C-12.500 -6 -9.500 -10.500 -5 -12 L-7.500 -8 L-9.500 -4 L-10 1 Z',
      inside() { groove(p, [11, -6, 12.500, 0, 10, 6, 0.8], IRON[0], IRON[4]); scratches(p, [[7, -8, 3, 2], [-11, 5, 2.500, 1.500]]); worn(p, [[9, 6, 1.100], [-10, 7, 0.9]]); pits(p, [[8, -3, 0.6], [6, 8, 0.6]], IRON[1], IRON[4]); },
    });
    // The jaw: a flap of iron with a rim. There is fire behind it.
    const o = m.open * 3.500;
    if (m.out) p.line('M-8 7.500 L-5.500 6 L-3 7.500 L-.5 6 L2 7.500', BLACK, 1.500);
    else {
      p.cel(`M-9 4.500 C-5 6 1 6 5 4 L4 ${8 + o} C1 ${10 + o} -5 ${10 + o} -8 ${8.500 + o} Z`, [BLACK, '#7a1c1c', '#7a1c1c', '#8e2418', '#fff'], { w: 0.9, inside() { p.fill(dot(-2.500, 9.500 + o, 6, 4 + o * 0.5), EMBER[2]); p.fill(dot(-2.700, 10 + o, 4, 2.600 + o * 0.5), EMBER[4]); for (const [k, l] of [[-6.300, 2.600], [-2.700, 1.800], [1.500, 2.600]]) p.fill(`M${k - 1.300} 4 H${k + 1.300} L${k + 0.3} ${5 + l + o * 0.4} H${k - 0.3} Z`, BONE[3]); } });
      p.cel(`M-10 ${7 + o} L-7 ${8.300 + o} H2 L6 ${6.500 + o} L5 ${11 + o} L1 ${13.500 + o} H-5 L-9 ${11.500 + o} Z`, IRON, { w: 0.9, sh: `M0 ${6 + o} L-1 ${14 + o} H8 V${5 + o} Z M-11 ${11.500 + o} H8 V${15 + o} H-11 Z`, inside: () => { p.line(`M-9.500 ${8 + o} L-6.700 ${9.200 + o} H2 L5.500 ${7.500 + o}`, IRON[4], 0.6); rivets(p, [[-6.500, 11 + o], [2.300, 11 + o]], BRASS, 0.7); } });
    }
    eye(p, -7.500, eyeY, wide * 0.96, -1, m, look); eye(p, 4.300, eyeY, wide, 1, m, look);
    if (plate) p.cel('M-14 -3.500 C-14.500 -8 -12 -10.500 -8 -9 L-1.500 -4.300 L5 -9.500 C10 -11.500 14 -9 14.500 -4.500 L10.500 -5.500 L5 -4.800 L.5 -1.500 L-1.500 1.500 L-3.500 -1.200 L-7 -4.300 L-11 -4.500 Z', plate, { w: 0.9, sh: 'M-15 -5 L-8 -6 L-1.500 -1.500 L5 -6.500 L15 -6 V3 H-15 Z', inside() { p.line('M-12.500 -7.500 C-11 -9 -9 -8.500 -7 -7 L-1.500 -3 L5 -8 C8 -9.500 11 -9 13 -7', plate[4], 0.6); rivets(p, [[-10.500, -6.600], [9.500, -7.600]], BRASS, 0.8); } });
  }, s);
}

export function coalBeetle(p, m) { // a stove with legs
  const [r, b] = both(m);
  for (const x of [22, 13, 4]) beetleLeg(p, x, -8, 1, IRON, 0.9); beetleLeg(p, -6, -8, -1, IRON, 0.9);
  press(p, m, () => {
    p.at(22, -32, 0.2, () => { // the pipe and its smoke
      const w = m.sq * 0.8;
      p.fill(`M-2.500 -13 C-5.500 -17 ${1 - w} -19 ${-2.500 - w} -24 C${1 - w} -23 ${2 - w} -26 ${1 - w} -29 C${7 - w} -26 ${8 - w} -21 ${5 - w} -18.500 C4 -17 4.500 -15 3 -13 Z`, SMOKE[1]); p.fill(`M-1.600 -13 C-4 -17 ${2.200 - w} -19 ${-0.500 - w} -23 C${2 - w} -22.500 ${3 - w} -25 ${2.300 - w} -27 C${6 - w} -25 ${6.700 - w} -21.500 ${4.200 - w} -19 C3 -17.500 3.500 -15 2.200 -13 Z`, SMOKE[3]);
      p.line(`M-.6 -14 C-1.500 -17 ${3 - w} -19 ${1.700 - w} -21.700`, SMOKE[4], 0.9);
      p.cel('M-3.500 6 V-9 H3.500 V6 Z', IRON, { sh: 'M.5 -10 H5 V7 H.5 Z', hi: 'M-2.800 -8 H-1.700 V4 H-2.800 Z', inside: () => { p.line('M-4 -1 H4', IRON[0], 0.8); p.line('M-4 0 H4', IRON[4], 0.4); worn(p, [[0.500, 3, 1]]); } });
      p.cel('M-5.500 -8 H5.500 V-12 H-5.500 Z', IRON, { w: 1, sh: 'M1 -13 H7 V-7 H1 Z', inside: () => { p.line('M-5.500 -11 H5.500', IRON[4], 0.6); p.fill('M-6 -12.500 H6 V-11.300 H-6 Z', 'rgba(255,140,50,.6)'); } });
    });
    p.cel('M-13 -6 C-18 -25 -5 -37 10 -37 C27 -37 36 -23 33 -6 C20 -2 0 -2 -13 -6 Z', IRON, {
      sh: 'M18 -39 C28 -26 26 -12 14 0 H38 V-39 Z M-16 -9 C0 -4 20 -5 36 -12 V2 H-16 Z', deep: 'M27 -36 C34 -24 32 -10 23 0 H38 V-36 Z M-14 -5.500 C4 -2 20 -3 35 -8 V2 H-14 Z', hi: 'M-12.500 -18 C-12 -27 -6 -33 2 -34.500 L-3 -30.500 L-7.500 -24 L-9 -16 Z',
      inside() { // plates, one bent around the other
        grooves(p, [[-4, -33, -8, -20, -5, -4, 1], [27, -32, 31, -20, 26, -4, 1]], IRON[0], IRON[4]); p.line('M-15 -9.500 C0 -5 20 -6 34 -11', IRON[0], 0.9); p.line('M-15 -8.500 C0 -4 20 -5 34 -10', IRON[4], 0.45);
        rivets(p, [[-1, -31.500], [10.500, -34], [22.500, -31.500], [-2.500, -10], [25, -10.500], [-10, -12], [30.500, -15]], BRASS, 1.100);
        scratches(p, [[-11, -23, 3, -3], [2, -30, 4, -1], [28, -22, 2.500, 3]]); worn(p, [[-9, -9, 1.200], [24.500, -26, 1.300], [29, -8, 1]]); p.fill('M10 -38 L30 -38 L31 -24 C28 -30 24 -33 18 -34 Z', 'rgba(24,14,28,.4)');
      },
    });
    shine(p, 14, -15, 24, HOT, 0.5);
    p.cel('M3.500 -7.500 V-20 C3.500 -29.500 24.500 -29.500 24.500 -20 V-7.500 Z', IRON, { w: 1.100, sh: 'M3 -9.500 H26 V-6 H3 Z M20 -28 H26 V-6 H22 V-20 Z', inside() { // the door
      p.line('M4.500 -9 V-20 C4.500 -28 23 -28.500 23.500 -20', IRON[4], 0.6);
      p.fill('M6.500 -9.500 V-19.500 C6.500 -26 21.500 -26 21.500 -19.500 V-9.500 Z', '#4a1018'); p.fill('M7.500 -9.500 V-19 C8 -24.500 20.500 -24.500 20.500 -19 V-9.500 Z', EMBER[1]);
      p.fill(`M7.500 -9 C6.500 -14 9 -17 ${9.500 + m.sq} -21 C11 -19 11.500 -18 12 -16 C13 -19 14 -21 ${15 - m.sq} -23 C16.500 -20 16.500 -18 17 -17 C18 -18 18 -19 18.500 -20 C21 -16 21 -12 20.500 -9 Z`, EMBER[3]); p.fill('M9.500 -9 C9 -12 10.500 -13 11 -15.500 C12 -14 12.500 -13 13 -12 C14 -14 15 -16 15 -18 C17 -15 19 -13 18 -9 Z', EMBER[4]);
      coals(p, [[8.500, -10, 1.900], [12.500, -9.800, 2.200], [17, -10, 2.100], [20, -9.700, 1.500]]);
      for (const x of [10.200, 14, 17.800]) { p.line(`M${x} -27 V-8`, BLACK, 1.900); p.line(`M${x - 0.35} -25 V-9`, IRON[2], 0.6); }
    } });
    for (const y of [-20.500, -11.500]) p.cel(`M22.500 ${y} H27 V${y + 3} H22.500 Z`, BRASS, { w: 0.8, sh: `M22 ${y + 1.700} H28 V${y + 4} H22 Z` });
    p.line('M3.800 -16.500 H1.200 V-13', BLACK, 2.400); p.line('M3.800 -16.500 H1.200 V-13', BRASS[3], 1.100);
  });
  const hx = -20 - r * 5 + b * 2, hy = -16 + r * 2;
  p.cel(`M-6 -23 L${hx + 6} ${hy - 9} L${hx + 6} ${hy + 9} L-6 -5 Z`, IRON, { w: 1, sh: `M-40 ${hy + 2} H0 V0 H-40 Z`, inside: () => p.line(`M-9 -22 V-5 M-12 -22 V-5`, IRON[0], 0.9) }); // the neck
  head(p, m, hx, hy, 1, {
    look: { rim: BLACK, white: '#fff0c8', iris: ['#c23a14', '#ff8c1e', '#ffe680'], glow: 0.4 },
    behind: () => p.at(-3, -11, -r * 0.5 + b * 0.25, () => horn(p, 'M-5 3 C-12 -4 -20 -12 -21 -25 L-16 -19 L-11 -26 C-9 -15 0 -10 7 -5 L6 3 Z', IRON, 'M-20 -22 C-14 -12 -6 -4 2 4 H10 V-8 L-11 -28 Z', [-16, -25, 10], [[-10, -1, -4, -4, 0, -10, 0.8], [-13.500, -5, -8, -8, -4.500, -13, 0.7], [-16.500, -9.500, -12, -12, -8.500, -16, 0.7]], 'M-18.500 -17 C-16 -10 -11 -4 -7 0 L-5 -1 C-10 -5 -14.500 -11 -16.500 -17 Z')),
  });
}

export function ironShell(p, m) { // plate upon plate, and a lance on its nose
  const [r, b] = both(m);
  const h = [-22 - r * 7 + b * 3, -43 + r * 5]; // held high, so it looks over everybody
  for (const x of [31, 19, 7]) beetleLeg(p, x, -10, 1, IRON, 1.150); beetleLeg(p, -9, -10, -1, IRON, 1.150);
  press(p, m, () => {
    for (const [x, y, l, w, a] of [[-2, -46, 12, 4.500, -0.2], [12, -50, 15, 5, 0.1], [26, -45, 14, 5, 0.45], [36, -34, 12, 4.500, 0.85]]) p.at(x, y, a, () => {
      p.cel(`M${-w} 3 L${-w * 0.7} ${-l * 0.2} L0 ${-l} L${w * 0.7} ${-l * 0.2} L${w} 3 Z`, IRON, { sh: `M.4 4 V${-l - 1} L${w + 1} 4 Z`, deep: `M${w * 0.5} 4 L0 ${-l} L${w + 1} 4 Z`, hi: `M${-w * 0.6} -1 L-.5 ${-l * 0.82} L-1 -1 Z`, inside: () => { p.line(`M-1.500 ${-l * 0.45} l2.500 1 M-1 ${-l * 0.65} l1.600 .6`, IRON[1], 0.6); p.fill(`M${-w} 3 V${-l * 0.1} L0 ${-l * 0.25} L${w} ${-l * 0.1} V3 Z`, 'rgba(138,74,52,.45)'); } });
      p.cel(`M${-w - 1} -1 H${w + 1} V4 H${-w - 1} Z`, BRASS, { w: 0.8, sh: `M0 -2 H${w + 2} V5 H0 Z` });
    });
    p.cel('M-15 -7 C-22 -32 -6 -52 13 -52 C34 -52 47 -34 43 -7 C26 -1 0 -1 -15 -7 Z', BRASS, { sh: 'M22 -54 C36 -36 34 -14 20 2 H50 V-54 Z M-20 -10 C2 -3 26 -4 50 -14 V3 H-20 Z', deep: 'M34 -48 C42 -32 40 -12 30 2 H50 V-48 Z', inside() {
      grooves(p, [[24, -48, 38, -30, 33, -6, 1.300]], BRASS[0], BRASS[4]); rivets(p, [[38, -13], [37.500, -21], [35, -29]], IRON, 1.100); worn(p, [[37, -36, 1.200]]);
      p.line('M-18 -10.500 C2 -4 26 -5 46 -13', BRASS[0], 0.9); p.line('M-18 -9.500 C2 -3 26 -4 46 -12', BRASS[4], 0.5);
    } });
  });
  p.cel(`M-16 -10 C-26 -18 ${h[0] - 8} ${h[1] + 14} ${h[0] - 7} ${h[1] + 4} L${h[0] + 11} ${h[1] + 6} C${h[0] + 12} ${h[1] + 14} -4 -24 2 -14 C3 -8 -8 -4 -16 -10 Z`, IRON, { sh: `M-8 -4 C-14 -18 ${h[0] + 2} ${h[1] + 16} ${h[0] + 4} ${h[1]} H10 V-4 Z`, deep: `M-3 -4 C-9 -18 ${h[0] + 7} ${h[1] + 16} ${h[0] + 8} ${h[1]} H12 V-4 Z`, inside() {
    for (let i = 0; i < 5; i++) { const t = (i + 0.6) / 5, x = h[0] + (-9 - h[0]) * t, y = h[1] + 11 + (-22 - h[1]) * t; groove(p, [x - 11, y + 1 + t * 5, x, y + 4.500 + t * 2, x + 12, y - 3 * t, 0.9], IRON[0], IRON[4]); } // rings, so it can bend
  } }); // it comes out from under the plates
  press(p, m, () => {
    for (const [x, w] of [[29, 0.86], [17, 0.96], [5, 1]]) p.at(x, -7, 0, () => p.cel('M-19 -1 C-24 -22 -12 -40 6 -45 C1 -30 1 -14 7 1 C-2 3 -12 2 -19 -1 Z', BRASS, { // three plates, one over the other
      sh: 'M-22 -4 C-12 1 0 -2 10 -4 V5 H-22 Z M2 -46 C-6 -30 -5 -12 0 4 H10 V-46 Z', deep: 'M4 -46 C-2 -30 -1 -12 4 4 H10 V-46 Z', hi: 'M-18 -14 C-18 -24 -12 -32 -5 -37 L-10 -27 L-13.500 -13 Z',
      inside() {
        p.line('M3 -43 C-3 -29 -3 -13 2.500 1', BRASS[0], 0.8); p.line('M2 -42 C-4.200 -29 -4.200 -13 1.300 1', BRASS[4], 0.5); // a beaten rim
        p.line('M-13 -8 C-15 -18 -11 -26 -6 -31 M-10.500 -8 C-12 -17 -9 -24 -5 -28 M-11 -20 C-8 -22 -7 -20 -8.500 -18.500 M-9.800 -12 C-7 -14 -6 -12 -7.500 -10.500', BRASS[1], 0.7); // engraved
        rivets(p, [[-15.500, -5], [-7, -3.500], [-2, -36]], IRON, 1.100); scratches(p, [[-9, -34, 3, -2.500], [-16, -20, 2, 3]], BRASS); worn(p, [[-4, -7, 1.100]]); pits(p, [[-6, -24, 0.7], [-5, -15, 0.6]], BRASS[1], BRASS[4]);
      },
    }), 1, w);
    p.cel('M16 -24 L26 -28 L36 -24 C36 -15 32 -10 26 -7 C20 -10 16 -15 16 -24 Z', IRON, { sh: 'M26 -29 H38 V-5 H26 Z', inside: () => p.line('M16.500 -23.300 L26 -27 L35.500 -23.300', IRON[4], 0.7) });
    p.cel('M18.500 -22.500 L26 -25.500 L33.500 -22.500 C33.500 -16 30.500 -12 26 -9.700 C21.500 -12 18.500 -16 18.500 -22.500 Z', CLOTH, { w: 0.8, sh: 'M26 -29 H38 V-5 H26 Z', inside() { p.fill('M26 -24.300 L28.800 -18 L26 -11.500 L23.200 -18 Z', GOLD[1]); p.fill('M26 -23 L28 -18 L26 -13 L24 -18 Z', GOLD[3]); p.fill('M26 -23 V-18 L24 -18 Z', GOLD[4]); scratches(p, [[29.500, -21, 2, 3]], CLOTH); } });
    rivets(p, [[18.300, -22.300], [33.700, -22.300], [26, -8.800]], BRASS, 0.8);
  });
  head(p, m, ...h, 1.150, {
    plate: null, eyeY: -1.500, wide: 0.82, look: { shape: 'sharp', rim: BLACK, white: '#ffe9b0', iris: ['#b8321a', '#ff7a1c', '#ffe070'], size: 0.95, lid: [-0.3, -4.200, IRON[1], IRON[3]] },
    behind: () => p.at(-6, -9, -r * 0.35 + b * 0.25, () => horn(p, 'M-5 4 C-14 -4 -25 -17 -27 -33 C-17 -24 -3 -18 9 -6 L8 4 Z', SLATE, 'M-27 -34 C-18 -16 -8 -6 2 5 H12 V-12 Z', [-26, -32, 13], [[-11, 0, -5, -5, -1, -13, 0.9], [-15, -5, -9.500, -9, -6.500, -16.500, 0.8], [-19, -10.500, -14.500, -14, -12, -20.500, 0.7]], 'M-23.500 -23 C-20 -14 -13 -5 -7 0 L-5.500 -1.500 C-12 -7 -18 -15 -21.500 -24 Z')),
  });
  press(p, m, () => p.at(...h, 0, () => { // a helmet, with the visor up
    p.cel('M-13.500 -6.500 C-11 -18 13 -19.500 17 -4 L18 6 L12 4 C12.500 -3 9 -7.500 2 -8.500 C-4 -9.500 -9 -8.500 -13.500 -6.500 Z', BRASS, { sh: 'M6 -19 C13 -10 12.500 -2 14 8 H22 V-19 Z M-14 -7.500 C-6 -11.500 8 -11 13 -2 L12 5 H4 V-5 Z', deep: 'M12 -16 C17 -8 16 0 16.500 8 H22 V-16 Z', hi: 'M-9 -11.500 C-6 -15 -1 -16.300 4 -15.500 L-1 -13.300 Z', inside() {
      p.line('M-12.500 -7.700 C-6 -11 7 -11.500 12.500 -4 L13.500 4', BRASS[0], 0.8); p.line('M-12.500 -8.700 C-6 -12 8 -12.500 13.700 -4.500', BRASS[4], 0.5); rivets(p, [[-7, -10.300], [2, -10.900], [14.700, 1.500]], IRON, 0.8); scratches(p, [[7, -14, 3, 2.500]], BRASS); worn(p, [[14, -7, 1]]);
    } });
    p.cel('M-2 -15.500 C2 -18.500 10 -16.500 15 -10 L17.500 -3 L14.500 -4.500 C11.500 -11.500 5 -14.500 -2 -14 Z', IRON, { w: 0.8, sh: 'M5 -16 C10 -13 14 -8 15 -3 H19 V-18 Z', inside: () => p.line('M0 -15.600 C5 -16.500 11 -13.500 15 -8', IRON[4], 0.5) });
  }, 1.150));
}

export function furnaceWing(p, m) { // a stove that learned to fly
  const up = m.arm < 0 ? 14 : m.arm > 0.5 ? -9 : m.sq ? -4 : 7;
  p.at(0, -36, m.lean, () => {
    const veins = (edge, [wx, wy]) => { // glowing skin: brightest where it leaves the body
      shine(p, 2, 2, 24, '255,240,170', 0.8); p.fill(`M${edge[0].join(' ')} C28 ${2 - up * 0.3} 25 1 ${edge[1].join(' ')} C19 4 15 4 12 11 C9 7 5 6 1 8 L1 5 C5 3 9 3 12 7 C15 1 19 1 21.500 ${5.500 - up * 0.2} C25 -3 28 -2 ${edge[0][0]} ${edge[0][1] - 5} Z`, 'rgba(90,26,28,.55)');
      for (const [x, y, s] of [[14, -4 - up * 0.5, 0.8], [26, -5 - up * 0.8, 0.9], [22, -12 - up, 0.6], [wx - 3, wy + 12, 0.7]]) p.fill(dot(x, y, s), '#fff2b0');
    };
    fineWing(p, 15, -3, up, 1, IRON, EMBER, 1.180, veins); fineWing(p, -14, -2, up, -1, IRON, EMBER, 1.100, veins);
    for (const [x, a] of [[-12, -0.3], [13, 0.32]]) p.at(x, -17, a, () => { // chimneys for ears
      flame(p, 0, -13, 0.5, 0, m);
      p.cel('M-4.500 6 V-11 H4.500 V6 Z', IRON, { sh: 'M.5 -12 H6 V7 H.5 Z', hi: 'M-3.700 -9 H-2.300 V4 H-3.700 Z', inside: () => { p.line('M-5 -3 H5', IRON[0], 0.9); p.line('M-5 -2 H5', IRON[4], 0.4); rivets(p, [[-1.500, -5.500], [2, -5.500]], IRON, 0.7); } });
      p.cel('M-6.500 -10 H6.500 V-15 H-6.500 Z', BRASS, { w: 1, sh: 'M1 -16 H8 V-9 H1 Z', inside() { p.line('M-6 -13.900 H6', BRASS[4], 0.7); p.line('M-6 -11.200 H6', BRASS[1], 0.7); p.fill('M-7 -15.500 H7 V-14.600 H-7 Z', '#fff0a0'); } });
    });
    for (const x of [-8, 9]) p.at(x, 21, 0.1, () => { for (const k of [-3.300, 0, 3.300]) fang(p, k, 2, 5.500, 1.300, 0.18); p.cel('M-5.500 3 C-6.500 -5 5.500 -5 5.500 3 C4 5 -4 5 -5.500 3 Z', IRON, { w: 0.9, sh: 'M1 -5 H8 V6 H-1 Z', inside: () => p.line('M-1.700 1 V4.500 M1.900 1 V4.500', IRON[0], 0.7) }); });
    p.cel('M-24 1 C-25 -15 -14 -23 1 -23 C17 -23 26 -14 25 2 C24 16 14 23 1 23 C-13 23 -23 15 -24 1 Z', IRON, {
      sh: 'M10 -25 C20 -10 18 10 6 25 H30 V-25 Z M-26 11 C-10 19 12 19 28 9 V25 H-26 Z', deep: 'M18 -23 C27 -8 25 12 13 25 H30 V-23 Z', hi: 'M-21.500 -3 C-20.500 -12 -14 -18.500 -6 -20.500 L-11 -16 L-16 -10 L-18.500 -2 Z',
      inside() {
        grooves(p, [[14, -21, 23, -2, 13, 21, 1.200], [-8, -23, 0, -15.500, 12, -23, 0.9]], IRON[0], IRON[4]); shine(p, -5, 11, 22, HOT, 0.5);
        rivets(p, [[-2, -20.300], [10, -18.500], [20.500, -9], [21.500, 4], [16, 15.500], [-20.500, 7], [5, 20], [-10, 18.500]], BRASS, 1.400);
        scratches(p, [[13, -9, 3, 3], [14, 7, 3, -2], [-8, -17, 5, -1]]); worn(p, [[19, -3, 1.400], [13, 1, 1], [9, 17, 1.300], [-17, 13, 1.200]]); p.fill('M-17 -26 L-15 -17 L-11.500 -19 L-9 -14 L-6 -20 V-26 Z M7 -26 L9 -19 L12.500 -14.500 L15 -18 L20 -16 V-26 Z', 'rgba(24,14,28,.34)');
      },
    });
    // Its own face: two windows of an oven, each with a heavy iron shutter, and a grate for a mouth.
    for (const [x, way, s] of [[-12.500, -1, 0.95], [3.500, 1, 1.020]]) p.at(x, -5.500, 0, () => {
      p.cel(dot(0, 0, 7.300), BRASS, { w: 0.9, sh: 'M2 -8 C5 -2 3 4 -3 8 H9 V-8 Z', inside() { for (let i = 0; i < 8; i++) p.at(0, 0, i * 0.785 + 0.3, () => p.fill(dot(0, -6.400, 0.6), BRASS[1])); p.line('M-6.500 -2 C-5.500 -5 -3 -6.800 0 -6.900', BRASS[4], 0.7); } });
      eye(p, 0, 0, 0.92, 1, m, { rim: BLACK, white: '#ffcf5a', iris: ['#c23a14', '#ff7a1c', '#fff0a0'], glow: 0.8, slit: true });
      if (!m.out) p.cel('M-8.500 1.500 C-9 -6 -3 -9.500 3 -9 C7 -8.500 9.500 -6 9.500 -4.500 L3 -3 Z', IRON, { w: 0.9, sh: 'M-9 1 L2 -5 L10 -6 V3 H-9 Z', hi: 'M-6.500 -3.500 C-5 -6.500 -2 -8 1 -8 L-2.500 -5.500 Z', inside: () => { p.line('M-8.500 .3 L3 -4 L9.500 -5.500', IRON[4], 0.5); rivet(p, 3.500, -6.500, 0.9, BRASS); } });
    }, way * s, s);
    const h = m.open ? 4 : 0;
    p.cel(`M-19 4 H9 C10 ${13 + h} 4 ${17 + h} -5 ${17 + h} C-14 ${17 + h} -20 ${13 + h} -19 4 Z`, BRASS, { w: 1.100, sh: `M2 3 C3 ${12 + h} -2 ${16 + h} -8 ${18 + h} H12 V3 Z`, inside() {
      p.line(`M-18 5 H8 M-18 7 C-17.500 ${13 + h} -13 ${16 + h} -6 ${16 + h}`, BRASS[4], 0.6);
      const hole = `M-16.500 6.800 H6.500 C7 ${12 + h} 2 ${14.500 + h} -5 ${14.500 + h} C-12 ${14.500 + h} -17 ${12 + h} -16.500 6.800 Z`;
      p.cel(hole, [BLACK, '#4a1018', '#4a1018', m.out ? '#4a1018' : EMBER[1], '#fff'], { w: 0.7, inside() {
        if (m.out) return coals(p, [[-9, 14, 2], [-4, 14.500, 2.200], [1, 14, 1.900]]);
        p.fill(`M-17 ${15 + h} C-17 9 -13 10 -12.500 6 C-10 10 -8 8 -7 6 C-5 9 -3 9 -2 6 C0 10 4 8 7 ${15 + h} Z`, EMBER[2]); p.fill(`M-14 ${15 + h} C-14 10 -11 12 -10 8.500 C-7 12 -5 9 -4 8 C-2 12 3 10 4 ${15 + h} Z`, EMBER[4]);
        coals(p, [[-11, 13.500 + h, 1.700], [-6.500, 14.200 + h, 2], [-1.500, 13.800 + h, 1.900], [2.500, 12.500 + h, 1.400]]);
      } });
      for (const x of [-12.500, -7.500, -2.500, 2.500]) { p.line(`M${x} 5 V${17 + h}`, BLACK, 2.200); p.line(`M${x - 0.4} 6.500 V${14.500 + h}`, IRON[3], 0.7); }
    } });
    rivets(p, [[-17.300, 5.700], [7.300, 5.700]], IRON, 1);
  });
}

export function anvil(p, m) { // the smith is long gone, the anvil is still hot, and it has learned to walk
  for (const x of [22, 11, 1]) beetleLeg(p, x, -12, 1, SLATE, 1.250); beetleLeg(p, -11, -12, -1, SLATE, 1.250);
  press(p, m, () => {
    shine(p, -2, -64, 34, HOT, 0.45);
    p.at(23, -69, 0.5, () => { // his hammer
      p.cel('M-2 8 V-15 C-1 -16.500 1 -16.500 2 -15 V8 Z', WOOD, { sh: 'M.4 -17 H4 V9 H.4 Z', inside: () => { for (const y of [-13, -10.500, -8]) { p.line(`M-3 ${y} L3 ${y + 1.300}`, CLOTH[0], 2); p.line(`M-3 ${y - 0.2} L3 ${y + 1.100}`, CLOTH[2], 1.100); } p.line('M-.8 -5 V-1', WOOD[1], 0.6); } });
      p.cel('M-10 0 L-8.500 -1.500 H7 L10 0 V8 L7 9 H-8.500 L-10 8 Z', IRON, { sh: 'M-11 5 H11 V10 H-11 Z', hi: 'M-8 -.5 H6 V.8 H-8 Z', inside: () => { p.line('M-6.500 -2 V10 M6 -2 V10', IRON[0], 0.8); p.line('M-5.700 -1 V5 M6.800 0 V5', IRON[4], 0.4); worn(p, [[-1, 5, 1.300]]); scratches(p, [[0, 2, 3, 0.8]]); } });
    });
    p.cel('M-42 -60 C-30 -64 -18 -64 -12 -64 H34 V-38 C27 -37 23 -33 23 -27 L32 -19 V-8 H-19 V-19 L-8 -27 C-8 -33 -12 -37 -19 -40 C-29 -44 -38 -51 -42 -60 Z', SLATE, {
      sh: 'M18 -66 C24 -52 22 -44 14 -38 C12 -28 16 -20 12 -6 H36 V-66 Z M-44 -56 C-32 -42 -18 -40 -8 -30 L-12 -26 L-44 -44 Z M-22 -12 H36 V-6 H-22 Z', deep: 'M27 -66 C30 -52 29 -44 22 -38 C18 -28 24 -20 22 -6 H36 V-66 Z M-34 -51 C-26 -44 -15 -41 -8 -33 L-12 -28 L-40 -46 Z', hi: 'M-17 -17.500 L-6 -26 L-4 -24.500 L-13 -13 H-17 Z',
      inside() {
        p.line('M-20 -13 H33', SLATE[0], 0.9); p.line('M-20 -12 H33', SLATE[4], 0.5); grooves(p, [[-6, -28, 7, -31, 21.500, -28, 1.200], [24, -32, 27, -35, 33, -36, 0.8], [15, -61, 17, -50, 15, -41, 0.9], [-17, -41, -25, -46, -31, -51, 0.8]], SLATE[0], SLATE[4]);
        p.cel('M4 -15.500 C-.5 -17.500 2 -20.500 2.500 -25 C5 -23 5.500 -21.500 6 -20 L7.500 -22 C10 -19 9.500 -16.500 6.500 -15.500 Z', [SLATE[0], SLATE[1], SLATE[1], SLATE[2], SLATE[4]], { w: 0.6 }); // the mark of the smith
        for (const [x, y] of [[19, -45], [24, -52], [21, -57], [28, -46]]) { p.fill(dot(x, y, 2, 1.600), SLATE[1]); p.fill(dot(x + 0.3, y + 0.4, 1.500, 1.100), SLATE[2]); } // dents of many blows
        scratches(p, [[-14, -45, 4, 2], [24, -22, 4, 3], [-15, -10, 5, 0], [26, -41, 3, -1]], SLATE); worn(p, [[29, -14, 1.500], [-13, -15, 1.200], [18, -33, 1.200], [31, -55, 1.300], [-27, -52, 1.100]]); pits(p, [[12, -35, 0.8], [-3, -11, 0.7], [16, -10, 0.8], [28, -26, 0.7]], SLATE[1], SLATE[4]);
        // The top still glows. The heat runs down into the steel.
        shine(p, -20, -64, 17, HOT, 0.75); shine(p, 0, -66, 19, HOT, 0.75); shine(p, 22, -65, 17, HOT, 0.75);
        p.fill('M-46 -66 H36 V-58.500 L31 -59.500 L26 -57.500 L20 -59.500 H12 L7 -58.500 L0 -60 L-8 -58.500 L-16 -59.500 L-22 -58 L-30 -58.500 L-46 -55 Z', EMBER[1]); p.fill('M-46 -66 H36 V-60 L26 -59.500 L18 -61 L6 -60 L-8 -60.500 L-20 -60 C-30 -59.500 -38 -58 -46 -57 Z', EMBER[2]); p.fill('M-38 -66 H33 V-61.500 L20 -62 L5 -61.300 L-10 -61.800 C-20 -61.500 -28 -61 -38 -59.500 Z', EMBER[3]); p.fill('M-30 -66 H29 V-62.800 H-12 C-18 -62.800 -24 -62.500 -30 -61.500 Z', '#fff4c0');
      },
    });
    // Its own face: cold eyes in all that heat, under a brow that was hammered into shape.
    const look = { shape: 'sharp', rim: '#10142c', white: '#eaf6ff', iris: ['#1a5cb0', '#3ea4ec', '#b4f0ff'], cross: '#b4f0ff' };
    eye(p, -10, -49.500, 1.080, -1, m, look); eye(p, 7, -50, 1.150, 1, m, look);
    p.cel('M-19.500 -56.500 L-15 -58.500 L-8 -56 L-1.500 -52 L5 -56.500 L13 -59 L17.500 -56 L15.500 -53 L8 -52 L1.500 -48.500 L-1.500 -44.500 L-4.500 -48 L-10 -51.500 L-18 -53 Z', SLATE, { w: 1, sh: 'M-20 -55 L-9 -54 L-1.500 -49 L6 -54 L18 -56 V-43 H-20 Z', inside() { p.line('M-18.500 -56.300 L-15 -57.600 L-8 -55 L-1.500 -51 L5 -55.500 L13 -58', '#ffcf8a', 0.7); rivets(p, [[-14.500, -55.300], [12.500, -55.800]], IRON, 0.9); p.line('M-6 -53.500 L-5 -50 M3 -53.500 L2.300 -50.500', SLATE[0], 0.7); } });
    if (m.out) p.line('M-7 -36.500 L-4 -39 L-1 -36.500 L2 -39 L5 -36.500', SLATE[0], 1.700);
    else {
      const o = m.open * 5;
      p.cel(`M-9.500 -42 L-6 -40.500 L-2 -41.500 L2 -40.500 L8.500 -42.500 L8 ${-37 + o} L4.500 ${-34.500 + o} L-4 ${-34 + o} L-8 ${-36.500 + o} Z`, [SLATE[0], '#7a1c1c', '#7a1c1c', '#8e2418', '#fff'], { w: 1.200, inside() {
        p.fill(dot(0, -34 + o, 8.500, 5 + o * 0.5), EMBER[2]); p.fill(dot(-0.500, -33.500 + o, 6, 3.500 + o * 0.5), EMBER[4]);
        for (const [x, w, l] of [[-6, 1.900, 3.500], [-1.800, 1.700, 2.300], [2.300, 1.700, 2.500], [6, 1.700, 3.700]]) { p.fill(`M${x - w} -43 H${x + w} L${x + w * 0.7} ${-40 + l + o * 0.3} H${x - w * 0.6} Z`, SLATE[0]); p.fill(`M${x - w * 0.6} -43 H${x + w * 0.6} L${x + w * 0.35} ${-40.700 + l + o * 0.3} H${x - w * 0.3} Z`, SLATE[3]); }
      } });
      p.line('M-9.500 -43.200 L-6 -41.700 L-2 -42.700 L2 -41.700 L8.500 -43.700', SLATE[4], 0.6);
    }
  });
}
