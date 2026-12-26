// The three foxes of the Ember Wood: Ash Cub, Ash Nose and Nine Embers. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { CLOTH, EMBER, GOLD, press } from './beast-kit.js';
import { dot, groove, grooves, pits, shine, stitches } from './fine.js';
import { fur, spread } from './fine-parts.js';
import { ASH, HOT, PALE, TAR, crack, eyePair, flame, hair, tooth } from './fine-ember-kit.js';

const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back
const COAT = ['#1e1a30', '#4a4462', '#756d8c', '#9890aa', '#b2aac0'];
const SNOW = ['#4a3448', '#cdb9c0', '#e2cfcc', '#fff2e4', '#ffffff'];

// It turns at the hip or shoulder, which lies deep inside the body. sock: the colour of the foot.
const leg = (p, x, top, turn, cols, sock, far = false) => p.at(x, top, turn, () => {
  const h = -top;
  p.cel(`M-5 -5 C-4.500 0 -3.300 ${h - 7} -3.500 ${h - 4.500} C-6 ${h - 4} -7 ${h - 1} -6 ${h} H4 C4.600 ${h - 3} 3.800 ${h - 5} 4.300 ${h - 8} L5.500 -5 Z`, far ? [cols[0], cols[1], cols[1], cols[2], cols[3]] : cols, { sh: `M1 -6 C1.500 0 .5 ${h - 6} 0 ${h + 1} H7 V-6 Z`, inside() {
    p.fill(`M-8 ${h - 5} L-3.300 ${h - 7} L-1.500 ${h - 4.800} L.5 ${h - 8} L2 ${h - 5.500} L6 ${h - 8} V${h + 1} H-8 Z`, sock[1]); p.fill(`M-8 ${h - 4} L-3.500 ${h - 5} L-1 ${h - 3} L-1.500 ${h + 1} H-8 Z`, sock[2]);
    p.line(`M-3.800 ${h} V${h - 2} M-1.300 ${h} V${h - 2.200}`, sock[0], 0.8);
    if (!far) p.line(`M-3 ${h - 9} L-2.700 ${h - 7.500}`, cols[4], 0.6);
  } });
});

// A tail that ends in a fire. The hair at its end is singed.
const tail = (p, turn, x, y, s, m) => p.at(x, y, turn, () => {
  flame(p, 24.500, -23, 0.78, 0.02, m);
  p.cel('M-3 5 C-5 -2 0 -5 6 -4 C14 -3.500 18.500 -10 17.500 -18 L13.500 -25.500 L18.500 -23.500 L20 -30 L23.500 -25 L27.500 -31.500 L29 -25 L34.500 -28 C36 -8 20 8 4 8 Z', ASH, {
    sh: 'M-3 5 C14 5 25 -6 26 -30 H40 V10 H-4 Z', deep: 'M4 8 C20 6 31 -6 31 -26 L40 -30 V12 H2 Z',
    inside() {
      hair(p, [[4, 0, 0.8, -1.600], [9, 1, 0.9, -1.800], [14, -3, 0.95, -2.100], [18, -4, 0.95, -2.300], [20, -9, 1, -2.600], [25, -9, 1, -2.700], [22, -14, 1, -2.900], [28, -15, 1, -3]], COAT[1], COAT[4]);
      p.fill('M10 -32 H38 V-15 L33 -19 L30.500 -14 L27.500 -19 L25 -13 L22.500 -18.500 L20 -14 L17 -18 Z', '#2c2438');
      p.line('M17 -18 L20 -14 L22.500 -18.500 L25 -13 L27.500 -19 L30.500 -14 L33.500 -19', EMBER[2], 0.8);
      shine(p, 24, -28, 15, HOT, 0.95); p.line('M21 -20 L20.500 -26 M25 -17 L26.500 -25 M29.500 -19 L31 -25', EMBER[3], 0.7);
    },
    hi: '',
  });
}, s);

// One ear. It grows out of the head and is open to the front. way: -1 for the one in front.
const ear = (p, x, y, turn, way, cols, inner, tip, torn) => p.at(x, y, turn, () => {
  p.cel(`M-8.500 7 C-9.500 -3 -5.500 -14 1 -20.500 ${torn ? 'C2.500 -17 3.500 -15 5 -13.500 L2.500 -10 L7 -9.500' : 'C4 -16 6.500 -11 7.300 -7'} C8.500 -3 9 2 8.500 7 Z`, cols, { sh: 'M2 -22 C6 -12 7 -3 5 8 H12 V-22 Z', hi: 'M-7.300 1 C-7 -7 -4 -13 0 -17.500 L-1 -14 C-4 -9 -5.500 -4 -5.800 1 Z', inside: () => { p.fill('M-8 -11 L-3.500 -13 L-1.500 -10 L1 -13.500 L3 -11 L9 -13 V-23 H-8 Z', tip); if (tip === TAR[1]) p.line('M-6 -11.500 L-3.500 -13 L-1.500 -10 L1 -13.500 L3 -11 L7 -12.500', EMBER[2], 0.6); } });
  p.cel('M-4.500 7 C-5 -2 -2.500 -9 .8 -14 C3.800 -8 5 -1 4.500 7 Z', inner, { w: 0.7, sh: 'M-6 7 C-5.500 -3 -2.500 -10 1 -15 C-.5 -8 -2 0 -1 8 Z' });
  p.fill('M-5.500 8 L-5 0 L-3 3.500 L-2 -2.500 L-.3 2 L1.500 -1 L2 8 Z', cols[4]); p.line('M-3.500 6 L-3.800 3 M-1.500 6 L-1.700 1', cols[2], 0.5);
}, way, 1);

// The head, its middle at (0, 0). look: the eyes. nose: how big. brow: what hangs over the eyes.
function head(p, m, { cols = ASH, coat = COAT, cheeks = PALE, inner = EMBER, tip = TAR[1], look, nose = 1, torn, brow, eyeY = -2.500, marks }) {
  ear(p, -11.500, -15, -0.3, -1, cols, inner, tip); ear(p, 13, -15, 0.42, 1, cols, inner, tip, torn);
  p.cel('M-18.500 -1 C-20 -12 -11 -18.500 1 -18.500 C13 -18.500 21 -11 20 -1 L27 3 L21.500 5 L25 10 L18.500 9.500 L18.500 14 L13 12.500 C9 15.500 4 16 -2 16 C-8 16 -11 15 -14 12.500 L-18.500 14.500 L-18 10 L-24 11 L-20.500 6 L-26.500 3.500 Z', cols, {
    sh: 'M9 -20 C16 -10 16 4 8 18 H28 V-20 Z', deep: 'M17 -16 C22 -6 20 8 14 18 H30 V-16 Z', hi: 'M-16.500 -7 C-14 -13 -8.500 -16 -3 -16.700 L-6 -13.500 L-11 -11 L-13.500 -6 Z',
    inside() {
      const lie = (x) => -x * 0.075;
      hair(p, [...spread(-14, 18, -15, -8, 5.200, 3.600, 0.72, lie), [15, -3, 0.75, -1], [18, -1, 0.75, -1.100]], coat[1], coat[4]);
      p.fill('M12 -20 C20 -10 20 4 13 18 H30 V-20 Z', 'rgba(30,20,60,.26)');
      p.fill('M-29 3 L-20 1.500 L-17 4 L-13 2.500 C-8 2 -6.500 -2 -4.500 -9 L-2.500 -13 L-.5 -9 C1 -2 3 2 9 3 L14 5 L18 1.500 L30 2 V20 H-29 Z', cheeks[1]);
      p.fill('M-29 4 L-20 2.700 L-17 5 L-13 3.500 C-7 3 -5.500 -2 -4 -8 L-2.500 -11 L-1.200 -8 C0 -2 2 3 9 4 L14 6 L18 2.700 L30 3 V20 H-29 Z', cheeks[3]);
      p.fill('M11 5 L14 7 L18 3.500 L30 4 V20 H3 C9 16 11 11 11 5 Z', cheeks[2]);
      p.line('M-20.500 5 L-23 6 M-17.500 8 L-20.500 9.500 M-14.500 10.500 L-16 12.500', cheeks[2], 0.8); p.line('M19 5.500 L23 5 M17 8.500 L21.500 9 M14 10.500 L16 12.500', cheeks[1], 0.7);
      p.fill(dot(-2.500, 13.500, 9, 4), cheeks[2]); marks?.();
    },
  });
  eyePair(p, -11, 6.500, eyeY, 0.94, m, look);
  brow?.();
  // The snout stands out a little, so it has a light side and a shadow under it.
  if (m.open) p.cel('M-8.500 8 C-7 9.500 .5 9.500 3 8 C3.500 12.500 1 16 -2.700 16 C-6.500 16 -9 12.500 -8.500 8 Z', ['#2a0c24', '#5a1a34', '#5a1a34', '#5a1a34', '#fff'], { w: 0.9, inside: () => p.fill(dot(-2.500, 15.500, 3.800, 3), '#ff7a80') });
  p.fill('M-9.500 5 C-9.500 1 -6 -1 -3 -1 C.5 -1 4 1 4 5 C5 9 1.500 11 -2.800 9.200 C-7 11 -10.500 9 -9.500 5 Z', cheeks[3]); p.fill('M.5 0 C4 1 5 5 4 8 C2.500 10.300 -.5 10.200 -2.800 9.200 C.5 8 2 4 .5 0 Z', cheeks[2]);
  if (m.out) p.line('M-7.500 10 C-6 8.300 -4.500 8.300 -2.800 9.500 C-1 8.300 .5 8.300 2 10', TAR[0], 1.300);
  else { p.line('M-9 7.800 C-7.500 10.500 -4.500 10.200 -2.800 8.200 C-1 10.200 2 10.500 3.700 7.500 M-2.800 5 V8.200', TAR[0], 1.200); tooth(p, -6.300, 9.600, m.open ? 4 : 2.300, 1.100); tooth(p, 1, 9.600, m.open ? 4 : 2.300, 1.100); }
  pits(p, [[-7.500, 5.500, 0.45], [-6.500, 7.300, 0.45], [1.500, 5.700, 0.45], [2.300, 7.200, 0.45]], cheeks[1]);
  const n = nose, ny = 4.200 - n * 0.8;
  p.cel(`M${-3 - 4 * n} ${ny - 0.7 * n} C${-3 - 3 * n} ${ny - 3 * n} ${-3 + 3 * n} ${ny - 3 * n} ${-3 + 4 * n} ${ny - 0.7 * n} C${-3 + 3.500 * n} ${ny + 1.300 * n} ${-3 + 1.500 * n} ${ny + 2.300 * n} -3 ${ny + 2.300 * n} C${-3 - 1.500 * n} ${ny + 2.300 * n} ${-3 - 3.500 * n} ${ny + 1.300 * n} ${-3 - 4 * n} ${ny - 0.7 * n} Z`, [TAR[0], TAR[0], TAR[1], TAR[2], TAR[4]], { w: 0.9, sh: `M-3 ${ny + 0.3 * n} H8 V${ny + 4 * n} H-14 V${ny + 0.8 * n} Z`, inside() {
    p.fill(dot(-3 - 1.700 * n, ny + 0.7 * n, 0.8 * n, 0.6 * n), TAR[0]); p.fill(dot(-3 + 1.500 * n, ny + 0.7 * n, 0.8 * n, 0.6 * n), TAR[0]); p.fill(dot(-3 - 1.200 * n, ny - 1.300 * n, 1.300 * n, 0.55 * n), TAR[4]);
    if (n > 1.300) pits(p, [[-2, ny - 1, 0.4], [0, ny - 1.700, 0.4], [-0.3, ny - 0.2, 0.4], [-5.500, ny, 0.4]], TAR[1]);
  } });
}
const browTuft = (p, cols) => { for (const [x, way] of [[-11, -1], [6.500, 1]]) p.at(x, -9.500, 0, () => p.cel('M-4.500 2.800 L-3 .2 L.5 -1.200 L2 -2.600 L3 -1.400 L6 -2.300 L3.500 .4 L-1 1.300 Z', cols, { w: 0.6, sh: 'M-7 4 L0 .3 L9 -2.500 V5 H-7 Z' }), way * 0.95, 0.95); };

export function ashCub(p, m) { // a small fox that slept in the fire
  const [r, b] = both(m);
  tail(p, -b * 0.2 + r * 0.15 + m.sq * 0.04, 15, -13, 0.86, m);
  leg(p, 17, -10, r * 0.3, ASH, TAR, true); leg(p, -3, -10, -r * 0.2, ASH, TAR, true); leg(p, 10, -10, r * 0.4, ASH, TAR); leg(p, -11 - r * 8, -12, r * 1.250 - b * 0.3, ASH, TAR);
  press(p, m, () => p.cel('M-14 -19 C-4 -25 14 -25 21 -17 C25 -11 22.500 -6 18 -4.500 L15.500 -6.500 L13 -3.500 L10 -6 L6 -4 L3 -6.300 L-1 -4.500 L-4 -6.500 L-8 -3.500 L-11 -6 L-14 -5 C-19 -7 -20 -14 -14 -19 Z', ASH, {
    sh: 'M-20 -9 C0 -7 12 -11 26 -17 V0 H-20 Z', deep: 'M-20 -6 C0 -5 14 -7 26 -13 V0 H-20 Z',
    inside() {
      hair(p, spread(-2, 22, -21, -8, 5.400, 4, 0.8, () => -0.9), COAT[1], COAT[4]); p.fill('M-20 -8 C0 -6 12 -9 26 -16 V0 H-20 Z', 'rgba(30,20,60,.3)');
      crack(p, [[8, -22], [10.500, -18], [8.500, -15], [11.500, -11], [10.500, -8]], 1.900); crack(p, [[15, -21], [17, -17], [15.500, -14], [18, -10]], 1.700);
    },
  }));
  press(p, m, () => p.at(-12 - r * 2 + b * 2, -25, -r * 0.06, () => head(p, m, { look: { shape: 'round', white: '#fff4dc', slit: true, size: 0.98, lid: [-2.800, -5, ASH[2], ASH[4]] }, brow: () => browTuft(p, TAR) })));
}

export function ashNose(p, m) { // smells you long before you see it, and is there before you turn around
  const [r, b] = both(m);
  const f = r * 6; // the scarf flies behind
  tail(p, 0.45 - b * 0.2 + r * 0.25 + m.sq * 0.04, 21, -17, 1.050, m);
  leg(p, 25, -14, r * 0.5, ASH, TAR, true); leg(p, -3, -14, -r * 0.4, ASH, TAR, true); leg(p, 16, -14, r * 0.6, ASH, TAR); leg(p, -13 - r * 7, -14, r * 0.95 - b * 0.4, ASH, TAR);
  press(p, m, () => {
    p.cel('M-16 -28 C-6 -33 18 -34 29 -23 C34 -16 31 -9 25 -7.500 L22 -10 L18.500 -6 L15 -9.500 L10 -7.500 L6 -10 L1 -8 L-3 -10 L-8 -6.500 L-11 -9.500 L-15 -7.500 C-22 -10 -24 -22 -16 -28 Z', ASH, {
      sh: 'M-22 -15 C0 -11 18 -15 36 -23 V0 H-22 Z', deep: 'M-22 -10 C0 -8 18 -10 36 -18 V0 H-22 Z',
      inside() {
        hair(p, spread(2, 31, -30, -11, 6, 4.600, 0.95, () => -0.95), COAT[1], COAT[4]); p.fill('M-22 -13 C0 -10 18 -13 36 -21 V0 H-22 Z', 'rgba(30,20,60,.3)');
        groove(p, [16, -11, 13, -22, 24, -24, 1.200], ASH[1], ASH[4]); crack(p, [[4, -29], [8, -23], [5, -19], [9, -14], [7.500, -10]], 2.100); crack(p, [[23, -25], [25, -21], [22.500, -17], [25.500, -12]], 1.900); crack(p, [[14, -30], [15.500, -26], [13.500, -23]], 1.500);
      },
    });
    p.cel(`M0 -30 C12 -40 22 ${-38 - f} 34 ${-46 - f} L33 ${-42 - f} L36.500 ${-42.500 - f} L33.500 ${-38.500 - f} L41 ${-37 - f} C30 ${-28 - f * 0.5} 16 -26 4 -22 Z`, CLOTH, { sh: `M4 -23 C18 -30 28 ${-34 - f} 42 ${-38 - f} V-18 H4 Z`, inside() {
      grooves(p, [[5, -30, 18, -35 - f * 0.4, 31, -42 - f, 1], [6, -26, 18, -29 - f * 0.4, 33, -37.500 - f, 0.9], [12, -34, 18, -36 - f * 0.5, 26, -40 - f * 0.9, 0.6]], CLOTH[0], CLOTH[4]);
      p.line(`M27 ${-42 - f * 0.85} L30.500 ${-34 - f * 0.8} M29.500 ${-43.500 - f * 0.9} L33 ${-35.300 - f * 0.9}`, GOLD[3], 0.8);
    } });
  });
  press(p, m, () => {
    p.cel('M-26 -26 C-18 -18 -2 -18 8 -29 L11 -21 C2 -10 -18 -9 -27 -18 Z', CLOTH, { sh: 'M-28 -19 C-16 -13 0 -14 10 -24 V-6 H-28 Z', inside() {
      grooves(p, [[-25, -21, -10, -14, 6, -23, 0.9], [-20, -17, -9, -11.500, 3, -17, 0.8], [2, -25, 4, -22, 9, -21, 0.7]], CLOTH[0], CLOTH[4]); stitches(p, -9, -16.500, -4, -12.500, 4, CLOTH[0], 1.800); stitches(p, -4.500, -16.800, -8.500, -12.300, 4, CLOTH[0], 1.800);
    } });
    p.at(-13 - r * 4 + b * 3, -37, -r * 0.08, () => head(p, m, {
      nose: 1.650, torn: true, eyeY: -4, look: { shape: 'sharp', white: '#ffe9b0', slit: true, size: 0.92, lid: [0.2, -4.600, ASH[1], ASH[3]] },
      brow() {
        for (const [x, way] of [[-11, -1], [6.500, 1]]) p.at(x, -8.500, 0, () => p.cel('M-7.500 6 L-6 1.500 L-1 -1 L1 -3 L4 -2.500 L7 -5 L7.500 -2.500 L10.500 -3 L6 .5 L0 2.700 Z', TAR, { w: 0.7, sh: 'M-8 6 L0 1 L10 -2.500 V7 H-8 Z' }), way, 1);
        for (const d of ['M9 -15.500 L13.500 -4.500', 'M12.500 -15 L16 -7']) { p.line(d, ASH[0], 2.200); p.line(d, '#f0a49c', 1.200); } // an old fight
      },
    }), 1.080);
  });
}

export function nineEmbers(p, m) { // very old, very white, and every tail is a fire of its own
  const [r, b] = both(m);
  shine(p, 22, -36, 42, HOT, 0.4);
  for (let i = 0; i < 9; i++) { const k = [0, 8, 1, 7, 2, 6, 3, 5, 4][i]; p.at(13, -14, -1.020 + k * 0.29 + (k - 4) * (b * 0.03 - r * 0.03) + (k % 2 ? 1 : -1) * m.sq * 0.02, () => {
    p.cel('M-3 0 C-9 -14 -11 -28 -8 -40 C-7 -45 -4.500 -47 -4.500 -51 C-2.500 -50 -1.500 -49 -1 -47.500 C-.5 -51 0 -54 1.500 -58 C3.500 -53 4 -50 4.500 -47 C5.500 -48 6 -49 6.500 -50 C7.500 -46 9 -43 9 -38 C11 -26 8 -12 4 0 Z', PALE, { sh: 'M1 0 C3 -20 4 -32 3 -44 H14 V0 Z', inside() {
      grooves(p, [[-2, -6, -6, -18, -5, -30, 0.8], [1, -6, 0, -18, 0.5, -30, 0.7], [4, -8, 7, -18, 6, -29, 0.7]], PALE[1], '#ffffff');
      p.fill('M-14 -32 L-8 -30 L-5.500 -26 L-3.500 -32 L0 -25.500 L3 -32 L6 -27 L8.500 -31 L14 -33 V-62 H-14 Z', EMBER[1]); p.fill('M-14 -34 L-8 -32 L-5.500 -28 L-3.500 -34 L0 -27.500 L3 -34 L6 -29 L8.500 -33 L14 -35 V-62 H-14 Z', EMBER[2]);
      p.fill('M-7 -36 C-7 -42 -4 -45 -3.700 -48 C-2 -45 -1.500 -43 -1 -41 C.5 -45 .5 -50 1.500 -54 C3 -48 3.500 -45 4 -42 C5 -43 5.500 -45 6.200 -46 C8 -41 8 -36 6 -33 L3 -37 L0 -31 L-3.500 -37 L-5.500 -32 Z', EMBER[3]); p.fill('M-3.500 -40 C-2.500 -42 -2 -43 -1.500 -38 C1 -41 1 -45 1.700 -48 C3 -43 4.500 -40 3.500 -37 L.3 -33.500 L-2.500 -37 Z', EMBER[4]);
    } });
  }); }
  p.cel('M4 -30 C20 -30 29 -18 27 -4 C26 1 18 1 8 0 H-6 C-9 -12 -10 -26 4 -30 Z', PALE, { sh: 'M14 -32 C24 -20 20 -8 6 2 H32 V-32 Z', deep: 'M22 -26 C28 -14 24 -4 12 2 H32 V-26 Z', inside() { // sits upright, like a queen
    hair(p, spread(8, 26, -26, -6, 6, 5, 0.85, () => -0.5), SNOW[1], SNOW[4]); groove(p, [9, -4, 10, -17, 23, -14, 1.300], PALE[1], '#ffffff'); p.line('M4 -.5 V-3 M7 -.5 V-3.200', PALE[0], 0.8);
  } });
  leg(p, -1, -16, 0, PALE, CLOTH); leg(p, -11, -16, r * 1.200 - b * 0.3, PALE, CLOTH);
  press(p, m, () => {
    p.cel('M-17 -36 C-6 -42 12 -40 14 -28 C15 -20 10 -13 6 -8 L3.500 -11 L1 -5.500 L-2.500 -10 L-6 -4.500 L-8.500 -10 L-12 -6.500 L-13.500 -11 L-17 -11 C-20 -20 -21 -29 -17 -36 Z', PALE, { sh: 'M4 -40 C8 -26 4 -10 -4 0 H18 V-40 Z', inside: () => fur(p, spread(-16, 11, -26, -13, 5.600, 4.600, 0.95, (x) => -x * 0.02 - 0.05), SNOW) });
    p.cel('M-19 -31 C-10 -25 2 -25 12 -33 L13 -27 C4 -19 -10 -19 -19 -25 Z', CLOTH, { sh: 'M-20 -27 C-8 -21 4 -22 14 -30 V-16 H-20 Z', inside() { p.line('M-19 -29.300 C-10 -23.300 2 -23.300 12.500 -31.300 M-19 -26.500 C-10 -20.500 3 -20.500 13 -28.500', GOLD[3], 0.8); for (const [x, y] of [[-14.500, -26], [-10, -24.300], [2.500, -24.800], [7, -27.200]]) p.fill(dot(x, y, 0.9), GOLD[4]); } });
    p.cel(dot(-4, -22.500, 4.300), GOLD, { w: 1, sh: 'M-5 -17 C0 -19 1 -24 -1 -28 H3 V-16 Z', inside() { p.line('M-9 -23.500 H1', GOLD[0], 0.9); p.line('M-9 -22.500 H1', GOLD[4], 0.5); p.fill(dot(-4, -20.800, 0.9), GOLD[0]); p.line('M-4 -20.500 V-18', GOLD[0], 0.9); p.fill(dot(-5.700, -24.800, 0.9), '#ffffff'); } }); // a bell
    p.at(-5 - r * 5 + b * 3, -48, -r * 0.08, () => head(p, m, {
      cols: PALE, coat: SNOW, cheeks: SNOW, inner: ['#5a1a1c', '#a83a26', '#e06a4a', '#f29a78', '#ffd0b0'], tip: CLOTH[2], look: { shape: 'fox', rim: '#3a0e28', white: '#fff8ec', slit: true, size: 0.95, iris: ['#a01c30', '#ee4a3c', '#ffc070'], lid: [1.200, -3, '#f0dcd4', '#ffffff'], cross: '#ffb060' },
      marks() { // red paint, laid on with a fine brush
        p.fill('M-2.500 -17.500 C-7 -13 -5.500 -9.500 -2.500 -7 C.5 -9.500 2 -13 -2.500 -17.500 Z', CLOTH[2]); p.fill('M-2.500 -15.500 C-4.800 -12.500 -4 -10.500 -2.500 -9 C-1 -10.500 -.2 -12.500 -2.500 -15.500 Z', EMBER[3]);
        for (const [x, w] of [[-20, 1], [15, -1]]) p.fill(`M${x} 4 q${3 * w} .8 ${5 * w} -.6 q${-2 * w} 2.400 ${-5 * w} .6 Z M${x + 0.7 * w} 7 q${2.500 * w} .8 ${4.500 * w} -.6 q${-2 * w} 2.200 ${-4.500 * w} .6 Z`, CLOTH[2]);
      },
      brow() { for (const [x, w] of [[-11, -1], [6.500, 1]]) p.at(x, -2.500, 0, () => { p.fill('M-7.500 3.500 C-4 -4.500 3 -7.500 11 -8 C9 -6 8.500 -5.500 7.500 -4.500 C2 -5.500 -4 -2.500 -7.500 3.500 Z', CLOTH[1]); p.fill('M-3 -8.500 C0 -10.500 3 -11 6 -10.500 C3 -9.500 1 -8.500 -1 -7 Z', CLOTH[2]); }, w * 0.95, 0.95); },
    }), 1.060);
  });
}
