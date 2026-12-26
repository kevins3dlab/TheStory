// The toads of the witch with fine detail: the toadlings and Old Croaker. They face right, with their feet at (0, 0). m: see HELPER_POSES in helpers.js.
import { MOSS, oval, press } from './beast-kit.js';
import { dot, grooves, shine, tufts } from './fine.js';
import { flower } from './fine-meadow-parts.js';

const YOUNG = ['#17361a', '#36682a', '#5a9636', '#8fc848', '#dcf694'];
const OLD = ['#0e2a28', '#1d4a44', '#30705f', '#4f987c', '#a8dcb0'];
const BELLY = ['#5a5030', '#a89662', '#d4c48e', '#f6ecc2', '#fffce6'];
const VENOM = ['#1e440c', '#4a9a14', '#8edc28', '#d4fb5e', '#ffffff'];
const BONE = ['#4e4034', '#a48e6e', '#dac89c', '#fff4d4', '#ffffff'];
const MAW = ['#34102a', '#5e1832', '#5e1832', '#8a2442', '#ff8a8a'];
const GOLDEN = ['#3a2008', '#b8640e', '#f0a01c', '#ffd640', '#fff6b0'];

// One mushroom that glows a little: a stem with a ring, gills, and a cap with spots.
const cap = (p, x, y, s, turn) => p.at(x, y, turn, () => {
  shine(p, 0, -9, 15, '200,255,90', 0.4);
  p.cel('M-3 3 C-2 0 -2.200 -3 -1.800 -6 H2 C2.200 -3 2.200 0 3.400 3 Z', BONE, { w: 1, sh: 'M.4 -8 H4 V4 H0 Z', inside: () => p.line('M-1 -3 V2 M1.200 -3 V2', BONE[1], 0.5) });
  p.cel('M-8 -6.500 C-3 -8 4 -8 8.500 -6.500 C5 -3.300 -4 -3.300 -8 -6.500 Z', BONE, { w: 0.8, sh: 'M-9 -7.500 H10 V-5.500 H-9 Z', inside: () => p.line('M-5.500 -7 L-3.500 -4 M-3 -7 L-2 -4 M-.5 -7 V-3 M2 -7 L1.500 -4 M4.500 -7 L3.500 -4 M6.500 -7 L5 -4', BONE[1], 0.5) });
  p.cel('M-8.500 -6 C-8.500 -16 8.500 -16.500 9 -6 C4.500 -7.700 -4.500 -7.700 -8.500 -6 Z', VENOM, { sh: 'M3 -17 C7 -11 5 -9 0 -7 L11 -4 V-17 Z', deep: 'M7 -15 C9 -11 8 -9 5 -7 H11 V-15 Z', hi: 'M-6.500 -9 C-6 -12 -3.500 -14 -1 -14.200 L-3.500 -11.500 L-4.500 -8.800 Z', inside() {
    for (const [a, b, r] of [[4.200, -9.300, 1.700], [0.500, -11.300, 1.200], [-2.200, -8.600, 1], [6.800, -7.700, 0.8], [2.200, -13.600, 0.8]]) { p.fill(oval(a + 0.2, b + 0.4, r, r * 0.85), VENOM[1]); p.fill(oval(a, b, r, r * 0.8), '#fbffe8'); }
  } });
}, s);

const wart = (p, x, y, r, cols) => { p.fill(oval(x + 0.3, y + 0.5, r * 1.15, r), cols[1]); p.fill(oval(x, y, r, r * 0.88), cols[2]); p.fill(oval(x - r * 0.15, y - r * 0.2, r * 0.72, r * 0.6), cols[3]); p.fill(dot(x - r * 0.3, y - r * 0.4, r * 0.28), cols[4]); };
// Long toes with round tips. The foot stands on the ground at x.
function toes(p, x, y, cols, n = 3, gap = 4.200, s = 1) {
  for (let i = n - 1; i >= 0; i--) p.at(x + i * gap, y, 0, () => p.cel('M-5 -3 C-1 -4 2 -3.700 3 -3 C5 -3.200 5.600 0 3.500 0 H-5 Z', cols, { w: 0.9, sh: 'M-6 -1.200 H7 V1 H-6 Z', inside: () => p.fill(oval(2.700, -2.200, 0.9, 0.5), cols[4]) }), s);
}

export function toad(p, m, old) {
  const cols = old ? OLD : YOUNG, s = m.step * 3, out = m.open ? 4 : 0; // out: the front legs give way to the wide open mouth
  const far = [cols[0], cols[0], cols[1], cols[2], cols[3]];
  p.cel(`M${13 - s} -1 C${13 - s} -6 ${12 - s} -9 ${12 - s} -12 L${23 - s} -12 C${23 - s} -7 ${22 - s} -4 ${22 - s} -1 Z`, far, { sh: `M${18 - s} -13 H${25 - s} V1 H${17 - s} Z` });
  toes(p, 18 - s, 0, far, 3, 3.600, 0.9); // the far front leg
  press(p, { ...m, lean: 0 }, () => p.at(0, -m.up, 0, () => {
    if (old) { cap(p, -19, -32, 1.1, -0.45); cap(p, 0, -39, 0.75, 0.28); cap(p, -9, -39, 1.35, -0.1); } else { cap(p, -12, -30, 0.95, -0.25); cap(p, -3, -32, 0.62, 0.2); }
    // The body and the head are one lump, with two humps for the eyes.
    p.cel('M-25 -5 C-30 -17 -26 -31 -12 -35 C-6 -36.500 -2 -36 1 -35 C2 -42 12 -43 14 -36.500 C17 -41.500 26 -40 26 -32.500 C30 -28 31 -19 28 -12 C27 -6 25 -2 20 -1 L-17 -1 C-21 -1 -24 -2 -25 -5 Z', cols, {
      sh: 'M-32 -16 C-20 -8 6 -4 32 -14 V2 H-32 Z', deep: 'M-32 -9 C-20 -3 6 -1 32 -7 V2 H-32 Z', hi: 'M-22 -21 C-21 -28 -15 -32 -8 -33 L-10 -30 C-15 -28.500 -18.500 -25 -20 -19 Z',
      inside() {
        // Darker patches on the back, with a lit rim, and warts in and around them.
        for (const d of ['M-18 -28 C-13 -32 -7 -31 -7 -27 C-6 -23 -12 -22 -15 -23 C-19 -22 -21 -25 -18 -28 Z', 'M-25 -18 C-21 -21 -17 -19 -18 -15 C-19 -12 -24 -12 -27 -14 Z', 'M-9 -18 C-5 -20 -2 -18 -3 -14 C-5 -11 -10 -12 -11 -14 Z', 'M-3 -31 C0 -32 2 -30 1 -27 C-1 -25 -4 -27 -3 -31 Z']) { p.fill(d, cols[2]); p.line(d, cols[1], 0.5); }
        p.fill('M4 -14 C12 -12 22 -13 31 -20 V2 H2 C-2 -4 -1 -10 4 -14 Z', BELLY[3]); p.fill('M2 -6 C12 -3 22 -4 31 -9 V2 H0 Z', BELLY[2]); p.fill('M4 -14.500 C12 -12.500 22 -13.500 31 -20.500 V-18 C22 -10.800 12 -9.800 1 -11 Z', 'rgba(120,96,60,.35)');
        grooves(p, [[3, -8, 14, -5.500, 28, -11, 0.7], [2, -4.500, 13, -2, 26, -6, 0.7]], BELLY[1], BELLY[4]);
        for (const [x, y, r] of [[7, -10, 0.8], [20, -9.500, 0.8], [25, -13, 0.7], [14, -8, 0.6], [23, -6.500, 0.6]]) p.fill(oval(x, y, r, r * 0.7), BELLY[1]);
        for (const [x, y, r] of [[-15.500, -26.500, 1.900], [-10.500, -27, 1.300], [-23.800, -11.500, 1.500], [-12.500, -14.500, 1.400], [-4, -22.500, 1.200], [-12, -19.500, 1.100], [-1.500, -29, 1], [-19.500, -21, 0.9], [-22.500, -25, 1], [-1.800, -13, 0.8]]) wart(p, x, y, r, cols);
        p.fill('M20 -38 C28 -32 29 -22 24 -13 L33 -14 V-38 Z', old ? 'rgba(12,44,48,.32)' : 'rgba(24,70,34,.26)'); // the side away from the light
        p.fill(oval(18.500, -26, 0.9, 0.6), cols[0]); p.fill(oval(23, -26.500, 0.8, 0.6), cols[0]); // the nose
        p.line('M-24.500 -20 C-24 -28 -18 -33 -11 -34 M-5 -35 C-3 -35.300 -1 -35.200 .3 -34.800', '#ffffff', 0.8); // wet
        if (old) grooves(p, [[2, -26, 5, -24.500, 9, -25.500, 0.6], [16, -24, 19, -23, 23, -24.500, 0.6], [-3, -24, -4, -20, -2, -16, 0.7]], cols[1], cols[4]);
      },
    });
    if (old) p.cel('M-27.500 -20 C-27 -31 -17 -37 -6 -36.500 L0 -35.800 L-1.500 -32 L-4 -33.500 L-5 -28.500 L-8 -31.500 L-9.500 -25 L-13 -29 L-15.500 -22 L-19 -26.500 L-21.500 -18.500 L-23.500 -23 Z', MOSS, { w: 0.9, sh: 'M-29 -22 C-20 -28 -10 -31 2 -32 V-16 H-29 Z', inside: () => tufts(p, [[-6, -35, 0.7], [-12, -34, 0.75, 0.1], [-18, -31, 0.75, 0.3], [-3, -33.500, 0.65], [-9, -31.500, 0.75], [-14.500, -29, 0.8, 0.1], [-21, -26.500, 0.8, 0.2], [-24.500, -23.500, 0.7, 0.3]], MOSS) });
    if (old) { flower(p, -21, -26.500, 0.62, ['#5a3a7a', '#8a6ab0', '#c4a4e4', '#f2e6ff']); }
    for (const [x, y, k] of [[7.500, -34.500, 1], [20, -33.500, 0.920]]) p.at(x, y, 0, () => { // golden eyes
      const top = old ? 0 : -1.700;
      p.cel(oval(0, 0, 5.600, 5.400), GOLDEN, { w: 1, sh: 'M-7 1.500 H7 V7 H-7 Z', inside() {
        p.line('M-4.300 .5 L-2.700 1 M-3.300 3 L-1.800 2.500 M0 4.600 V3.500 M4.700 .8 L3.800 1.300 M3.500 3.400 L2.500 2.700', GOLDEN[1], 0.6);
        p.fill('M-3.500 3 C-1.500 4.600 1.500 4.600 4 3 C2.500 5.300 -2 5.300 -3.500 3 Z', GOLDEN[4]);
        p.fill(oval(1, 0.6, 3.700, old ? 2.400 : 2.900), GOLDEN[1]); p.fill(oval(1, 0.6, 3.300, old ? 2.100 : 2.600), '#1c1018');
      } });
      p.fill(dot(-0.8, old ? 0 : -0.7, 1.150), '#ffffff'); p.fill(dot(2.800, 1.700, 0.55), '#ffffff');
      p.cel(`M-6.600 ${top} C-6.600 -8 6.600 -8 6.600 ${top} C4 ${top - 2} -3 ${top - 2.800} -6.600 ${top} Z`, cols, { w: 1, sh: `M-7 ${top - 1.500} C-3 ${top - 4.500} 4 ${top - 3.700} 7 ${top - 1.500} V2 H-7 Z`, hi: 'M-4 -4.500 C-2.500 -6.200 .5 -6.500 2 -5.700 L-1 -4.800 Z', inside: () => { if (old) p.line('M-5 -3 C-2 -5.200 3 -5 5.300 -3', cols[1], 0.6); } });
      p.line('M-5.200 3.500 C-3 6.800 3 6.800 5.300 3.500', cols[4], 0.6);
    }, k);
    if (old) { p.line('M9 -27.500 L14 -23.500 M13.500 -28 L9.500 -23', OLD[1], 2.600); p.line('M9 -27.500 L14 -23.500 M13.500 -28 L9.500 -23', '#c4e4c0', 1.300); } // an old scar
  }));
  // The strong back leg, folded, with the long foot under it.
  toes(p, -8, -Math.max(0, m.up - 1), cols, 3, 3.800);
  p.at(0, -Math.max(0, m.up - 1), 0, () => p.cel('M-26 0 C-28 -12 -19 -19 -11 -15 C-4 -12 -4 -6 -7 -3.500 C-5 -4 -3.500 -3 -3.500 0 Z', cols, { sh: 'M-29 -5 C-20 -3 -12 -4 -6 -8 L3 -4 V2 H-29 Z', deep: 'M-29 -2.500 C-18 -1 -10 -1.500 -3 -3 V2 H-29 Z', hi: 'M-23 -9 C-22 -13 -18 -15.500 -13 -14.500 L-17 -12 C-19.500 -11 -20.500 -10 -21 -7.500 Z', inside() {
    for (const d of ['M-21 -9 C-17 -13 -14 -12 -14 -9.500 C-15 -6.500 -20 -5.500 -21 -9 Z', 'M-11 -13.500 C-8 -13 -6.500 -10.500 -7.500 -9 C-10 -8 -12.500 -11 -11 -13.500 Z']) { p.fill(d, cols[2]); p.line(d, cols[1], 0.45); }
    grooves(p, [[-23, -3, -14, -1, -7, -4, 0.9]], cols[0], cols[3]); for (const [x, y, r] of [[-12.800, -9, 1.200], [-10.500, -6.200, 0.8], [-23.300, -6, 1], [-17.500, -5.300, 0.7]]) wart(p, x, y, r, cols);
  } }));
  // The front leg: a shoulder, an elbow and a hand.
  const x = 4 + s - out;
  toes(p, x + 6, 0, cols, 3, 4);
  p.cel(`M${x} -1 C${x + 1.500} -4 ${x - 1} -6 ${x} -9 C${x} -15 ${x + 10} -15 ${x + 9.700} -8 C${x + 9.500} -5 ${x + 8} -4 ${x + 9} -1 C${x + 6} .3 ${x + 3} .3 ${x} -1 Z`, cols, { sh: `M${x + 6} -15 H${x + 13} V1 H${x + 5} C${x + 6} -4 ${x + 7} -9 ${x + 6} -15 Z M${x - 2} -2 H${x + 12} V2 H${x - 2} Z`, hi: `M${x + 1.300} -8 C${x + 1.500} -11 ${x + 3} -12.500 ${x + 5} -12.700 L${x + 3} -10 L${x + 2.800} -7 Z`, inside() { p.line(`M${x + 1} -4.500 C${x + 3} -3.500 ${x + 6} -3.500 ${x + 8.500} -5`, cols[1], 0.7); wart(p, x + 5.500, -8.500, 1, cols); wart(p, x + 4, -5.800, 0.7, cols); } });
  // The mouth comes last, so nothing covers it.
  press(p, { ...m, lean: 0 }, () => p.at(0, -m.up, 0, () => {
    if (m.open) {
      p.cel('M-2 -21 C8 -18 20 -20 30 -25 C31 -14 25 -7.500 14 -7.500 C5 -7.500 -1 -13 -2 -21 Z', MAW, { sh: 'M-3 -22 C8 -18 20 -20 31 -26 V-22 C20 -15 8 -14 -1 -17 Z', inside() {
        p.fill('M5 -8 C9 -15 20 -15.500 25 -10 L18 -5 H8 Z', '#c8445a'); p.fill('M6 -8 C10 -14 19 -14.300 23.500 -9.500 L18 -5 H9 Z', '#ff7a88'); p.line('M14.500 -12.500 C15 -11 15 -9.500 14.700 -8', '#c8445a', 0.8); p.fill(oval(11, -11.500, 1.700, 0.8), '#ffd0cc');
        if (old) for (const [a, b, l] of [[3, -19.500, 6], [25, -22, 4.500]]) { p.fill(`M${a - 2.700} ${b - 2} L${a + 2.700} ${b - 2} L${a} ${b + l + 1} Z`, MAW[0]); p.fill(`M${a - 2.100} ${b - 2} L${a + 2.100} ${b - 2} L${a} ${b + l} Z`, '#fff8ea'); }
      } });
      p.line('M-1 -21.800 C8 -19 20 -21 29.300 -25.700', cols[4], 0.7);
    } else {
      p.line('M-1 -18 C5 -14.500 20 -15.500 29 -22.500', cols[0], 1.900); p.line('M-1 -18 C-2.500 -19 -3 -20.500 -2.500 -22', cols[0], 1.700);
      p.line('M1 -15.800 C7 -13.300 19 -14 27.500 -20', cols[4], 0.6);
      if (old) for (const d of ['M4 -16.500 L8 -15.700 L6 -10.500 Z', 'M21 -17.800 L25 -20 L24.300 -15.500 L22.700 -14.800 Z']) p.cel(d, BONE, { w: 0.6 }); // the second one is broken off
    }
  }));
}
