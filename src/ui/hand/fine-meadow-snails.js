// The snails of the Sunken Meadow with fine detail: Bog Snail, Slow Hilda and the Moving Hill. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { BARK, BONE, CLOTH, DEEP_MOSS, EMBER, GOLD, LEAF, MOSS, MOUTH, PETAL, STONE, WOOD, leaf, oval } from './beast-kit.js';
import { dot, grooves, pits, shine, tufts } from './fine.js';
import { spread } from './fine-parts.js';
import { eye, flower, mossy, toadstool, wet } from './fine-meadow-parts.js';

const SHELL = ['#38241c', '#6c4c2a', '#a07c3a', '#d8b658', '#fbe8a2'];
const SLUG = ['#4a3440', '#8a6c62', '#c09e80', '#f2dcb0', '#fffce8'];
const HONEY = ['#4e1c1a', '#903c22', '#d06e2e', '#fbac4c', '#ffe8a4'];
const STRAW = ['#4e3216', '#8c6426', '#c4963c', '#f0cc68', '#fff2b4'];
const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// A snail: a head that is one piece with the foot, and shell() on its back. hat(x) and face(x, m) draw on the head. rocky: cracks instead of wet skin.
function snail(p, m, flesh, shell, { hat, face, rocky = false }) {
  const [r, b] = both(m);
  const e = r * 7 + b;
  p.at(0, 0, 0, () => {
    for (const [x, tilt] of [[-32, -4], [-20, -3]]) { // feelers, thick below, with rings
      p.cel(`M${x - e - 2.600} -26 C${x - e - 2} -32 ${x - e + tilt - 1.200} -35 ${x - e + tilt - 1.300} -39 H${x - e + tilt + 1.300} C${x - e + tilt + 1.600} -35 ${x - e + 2.600} -32 ${x - e + 3} -26 Z`, flesh, { w: 0.95, sh: `M${x - e} -25 L${x - e + tilt} -40 H${x - e + 4} V-25 Z`, inside() { let d = ''; for (let k = 0; k < 4; k++) d += `M${x - e + tilt * k * 0.26 - 2} ${-29 - k * 2.500} q1.800 1 3.600 0 `; p.line(d, flesh[1], 0.5); } });
      p.cel(oval(x - e + tilt, -40, 2.700, 2.600), flesh, { w: 0.95, sh: `M${x - e + tilt + 0.6} -44 H${x - e + 4} V-36 H${x - e + tilt - 1} Z`, inside() { p.fill(dot(x - e + tilt - 0.5, -40.300, 1.200), flesh[0]); p.fill(dot(x - e + tilt - 1, -40.900, 0.5), '#ffffff'); } });
    }
    p.cel(`M${-38 - e} 0 C${-41 - e} -4 ${-39 - e} -6 ${-39 - e} -10 C${-44 - e} -24 ${-34 - e} -32 ${-25 - e} -31 C${-14 - e} -31 ${-10 - e} -22 ${-10 - e * 0.5} -12 C4 -11 28 -11 44 0 C20 3 -18 3 ${-38 - e} 0 Z`, flesh, {
      sh: `M${-18 - e} -32 C${-14 - e} -20 -18 -8 -2 -4 L46 -2 V4 H0 C-10 -2 ${-8 - e} -20 ${-8 - e} -32 Z M${-42 - e} -4 C-20 0 20 0 46 -3 V5 H${-42 - e} Z`, deep: `M${-14 - e} -28 C${-13 - e} -20 -16 -12 -4 -9 L40 -5 L-8 -14 V-28 Z`, hi: `M${-37 - e} -20 C${-35.500 - e} -26 ${-31.500 - e} -28.700 ${-27 - e} -29.500 L${-31 - e} -26 L${-34.500 - e} -19 Z`,
      inside() {
        // The rim of the foot, in small folds. Then its skin.
        let d = ''; for (let x = -34 - e; x < 38; x += 4.200) d += `M${x} -3.800 q1.300 1.500 .4 4 `;
        p.line(`M${-39 - e} -4.300 C-20 -2.800 14 -2.800 43 -1.200`, flesh[1], 0.8); p.line(`M${-39 - e} -5.200 C-20 -3.700 14 -3.700 40 -2.200`, flesh[4], 0.5); p.line(d, flesh[1], 0.7);
        if (rocky) { grooves(p, [[-37 - e, -12, -35 - e, -9, -36.500 - e, -6, 0.8], [-15 - e, -15, -17 - e, -11, -14 - e, -7, 0.9], [12, -8, 16, -7, 18, -3, 0.8], [26, -7, 28, -5, 33, -4, 0.7], [-30 - e, -7, -27 - e, -5.500, -28 - e, -3, 0.6]], flesh[0], flesh[4]); pits(p, [[-19 - e, -8, 1], [-12, -7, 1], [22, -6, 1], [35, -3, 0.8], [-33 - e, -8, 0.8]], flesh[1], flesh[4]); }
        else { for (const [x, y, s] of [[-14 - e * 0.8, -13, 1.300], [-17 - e, -9, 1], [-11 - e * 0.6, -8, 1.500], [20, -7, 1.300], [25, -5.500, 1.700], [31, -4.500, 1.200], [36, -3, 0.9], [-37 - e, -9, 0.9]]) { p.fill(oval(x, y + 0.4, s + 0.3, s * 0.75), flesh[1]); p.fill(oval(x, y, s, s * 0.6), flesh[3]); p.fill(oval(x - s * 0.3, y - s * 0.25, s * 0.4, s * 0.2), flesh[4]); } wet(p, [[-36.500 - e, -16, 1], [-31 - e, -5.800, 0.7]]); }
      },
    });
  }, 1 + m.sq * 0.008, 1 - m.sq * 0.015);
  p.at(-r * 3, -4, m.lean * 0.6, () => shell());
  hat?.(-26 - e);
  face(-26 - e);
}
// A small smile with the lips of a snail. teeth: [x, long].
function smile(p, x, y, w, m, cols, teeth = []) {
  if (m.out) return p.line(`M${x - w * 0.6} ${y + 2} C${x - w * 0.3} ${y - 0.5} ${x + w * 0.3} ${y - 0.5} ${x + w * 0.6} ${y + 2}`, cols[0], 1.400);
  const h = m.open ? w * 0.95 : w * 0.3;
  p.cel(`M${x - w} ${y - 0.6} C${x - w * 0.4} ${y + 1.200} ${x + w * 0.4} ${y + 1.200} ${x + w} ${y - 1.200} C${x + w * 0.9} ${y + h * 1.200} ${x - w * 0.9} ${y + h * 1.300} ${x - w} ${y - 0.6} Z`, [cols[0], MOUTH[1], MOUTH[0], MOUTH[1], '#fff'], { w: 0.9, inside() {
    if (m.open) { p.fill(oval(x, y + h * 0.9, w * 0.55, h * 0.34), '#d85a68'); p.fill(oval(x - 0.8, y + h * 0.8, w * 0.25, h * 0.12), '#ff9aa0'); }
    for (const [a, l] of teeth) p.fill(`M${x + a - 1.300} ${y - 1} H${x + a + 1.300} L${x + a + 0.2} ${y + l} Z`, BONE[3]);
  } });
  p.line(`M${x - w - 1.300} ${y - 1.800} q-.9 1.200 .2 2.200 M${x + w + 1.200} ${y - 2.300} q1 1.200 0 2.300`, cols[1], 0.8);
  p.line(`M${x - w * 0.4} ${y + h + 1.900} q${w * 0.4} .9 ${w * 0.8} 0`, cols[2], 0.8);
}

// ---------- Bog Snail ----------
// The line of a snail shell: from a wide outer ring to its middle. at(t): the point at t from 0 to 1, out: how far it goes to the side.
const curl = (t, out = 0) => { const a = -2.500 + t * 11.500, r = 15.500 * (1 - t) + 0.8 + out; return [14 + Math.cos(a) * r * 1.080, -20 + Math.sin(a) * r]; };
const CURL = Array.from({ length: 34 }, (_, i) => curl(i / 33));
const path = (points) => `M${points.map((c) => c.map((v) => v.toFixed(1)).join(' ')).join(' L')}`;
export function bogSnail(p, m) { // a house with moss on the roof
  snail(p, m, SLUG, () => {
    toadstool(p, 27, -32, 0.72, 0.5, CLOTH); toadstool(p, 19, -37, 0.95, 0.12, PETAL);
    p.cel('M-10 -4 C-17 -22 -6 -42 13 -42 C32 -42 41 -25 34 -5 C22 0 2 0 -10 -4 Z', SHELL, {
      sh: 'M20 -44 C32 -30 28 -12 14 2 H42 V-44 Z M-14 -6 C2 -2 20 -3 38 -12 V3 H-14 Z', deep: 'M30 -40 C38 -28 35 -10 24 2 H42 V-40 Z M-14 -4 C4 0 20 -1 38 -7 V3 H-14 Z', hi: 'M-9 -18 C-9 -26 -5 -32 1 -35 L-3 -29 L-5.500 -17 Z',
      inside() {
        // Every year it grew a little: thin ribs across the ring.
        const ribs = [];
        for (let k = 0; k < 17; k++) { const a = -3.700 + k * 0.33, c = Math.cos(a), s = Math.sin(a), q = 1 + (k % 2) * 0.06; ribs.push([14 + c * 17.500 * q, -20 + s * 16, 14 + c * 22 + s * 1.500, -20 + s * 20 - c * 1.500, 14 + c * 27, -20 + s * 25, k % 3 ? 0.5 : 0.9]); }
        grooves(p, ribs, SHELL[1], SHELL[4]);
        p.line(path(CURL.map(([x, y]) => [x + 1, y + 1.500])), SHELL[1], 2.600); p.line(path(CURL), SHELL[0], 1.700); p.line(path(CURL.slice(2, 26).map(([x, y]) => [x - 0.7, y - 1.200])), SHELL[4], 0.7);
        grooves(p, [0.14, 0.2, 0.26, 0.32, 0.38, 0.44, 0.5].map((t) => { const [x1, y1] = curl(t, -1.500), [x2, y2] = curl(t + 0.01, -5.500 + t * 4); return [x1, y1, (x1 + x2) / 2 + 0.6, (y1 + y2) / 2, x2, y2, 0.45]; }), SHELL[1]);
        pits(p, [[-6, -10, 0.9], [2, -5.500, 0.8], [28, -11, 1], [31, -18, 0.8]], SHELL[1], SHELL[4]); wet(p, [[-5, -22, 1]]);
      },
    });
    mossy(p, 'M-10 -27 C-6 -43 26 -49 36 -23 L33.500 -18.500 L31 -23 L28.500 -18 L26 -24 L23 -20.500 L20.500 -27 L17.500 -23.500 L15 -29 L12 -25.500 L9.500 -30.500 L6.500 -26 L4 -30 L1 -24 L-1.500 -28 L-4.500 -22.500 L-7 -26 Z', [...spread(-8, 34, -41, -25, 5.200, 3.700, 0.95, (x) => (x - 13) * -0.012)].filter(([x, y]) => y < -31 || x > 20 || x < 0), 'M14 -46 C24 -42 32 -32 38 -20 L20 -14 L8 -30 Z');
    flower(p, 3, -36.500, 0.7, BONE);
  }, {
    face(x) { // calm, a little sleepy, and it will not go round you
      eye(p, x - 6.500, -19, 4.300, 5, m, { way: 1, rim: SLUG[0], iris: ['#3c6a1c', '#7cb83a', '#d8f490'], lid: SLUG, inner: -0.05, outer: -0.3 });
      eye(p, x + 5.500, -19.200, 4.800, 5.500, m, { way: -1, rim: SLUG[0], iris: ['#3c6a1c', '#7cb83a', '#d8f490'], lid: SLUG, inner: -0.05, outer: -0.3 });
      if (!m.out) p.line(`M${x - 11.500} -25.200 C${x - 9} -26.500 ${x - 6} -25.800 ${x - 3} -23.800 M${x + 11} -26 C${x + 8} -27 ${x + 4} -26.200 ${x + 1} -24`, SLUG[0], 1.700);
      for (const a of [-11, 9.500]) p.fill(oval(x + a, -11.800, 2, 1.200), 'rgba(236,120,110,.45)');
      smile(p, x - 1, -9.500, 5.400, m, SLUG, [[-2.200, 2.300]]);
    },
  });
}

// ---------- Slow Hilda ----------
const waxed = (p, x, y, h, turn) => p.at(x, y, turn, () => { // a candle that has burnt for a while
  shine(p, 0, -h - 6, 13, '255,200,90', 0.5);
  p.cel(`M-3 1 V${-h} C-2 ${-h - 1.500} 2 ${-h - 1.500} 3 ${-h} V1 Z`, BONE, { sh: `M.6 ${-h - 2} H4 V2 H.6 Z`, inside: () => p.fill(`M-4 ${-h - 2} H4 V${-h + 2.500} C3.500 ${-h + 5} 2 ${-h + 5} 1.800 ${-h + 2} C1 ${-h + 1.200} .2 ${-h + 7} -1 ${-h + 6} C-1.500 ${-h + 3} -2.600 ${-h + 3} -4 ${-h + 4} Z`, '#ffffff') });
  p.line(`M0 ${-h - 0.5} V${-h - 3}`, WOOD[0], 0.9);
  p.cel(`M0 ${-h - 1.500} C-4 ${-h - 4} -2.500 ${-h - 7} .8 ${-h - 12.500} C3.500 ${-h - 7} 4 ${-h - 4} 0 ${-h - 1.500} Z`, EMBER, { w: 0.800, hi: `M0 ${-h - 2} C-2 ${-h - 4} -1 ${-h - 6} .4 ${-h - 8} C2 ${-h - 6} 2 ${-h - 4} 0 ${-h - 2} Z` });
});
export function slowHilda(p, m) { // carries her cottage around, and the light is always on
  snail(p, m, SLUG, () => {
    p.at(30, -45, 0.18, () => {
      for (const [x, y, s] of [[1, -20, 2.400], [3, -24.500, 3.100], [0.5, -29, 2.300]]) { p.fill(dot(x, y, s), 'rgba(238,244,240,.75)'); p.fill(dot(x - 0.5, y - 0.6, s * 0.6), '#ffffff'); }
      p.cel('M-4 6 V-12 H5 V6 Z', STONE, { sh: 'M1 -13 H7 V7 H1 Z', inside: () => p.line('M-4 -7.500 H5 M-4 -3 H5 M-1 -12 V-7.500 M2 -7.500 V-3 M-1.500 -3 V2', STONE[0], 0.7) });
      p.cel('M-6 -11 H7 V-15 H-6 Z', STONE, { w: 1, sh: 'M1 -16 H8 V-10 H1 Z', inside: () => p.line('M-5 -14 H0', STONE[4], 0.6) });
    });
    waxed(p, 0, -44, 7, -0.25); waxed(p, 14, -50, 9, 0.02);
    p.cel('M-12 -4 C-19 -24 -7 -47 14 -47 C36 -47 45 -27 38 -5 C24 0 4 0 -12 -4 Z', HONEY, {
      sh: 'M22 -48 C36 -32 32 -12 18 2 H48 V-48 Z M-16 -7 C4 -2 22 -3 44 -14 V3 H-16 Z', deep: 'M33 -36 C39 -24 37 -10 27 2 H48 V-36 Z M-16 -28 H48 V-20 C30 -16 0 -16 -16 -20 Z',
      inside() {
        // Still a shell under the plaster: its ribs, and stones around the foot.
        grooves(p, [[-9, -22, -11, -13, -7, -4, 0.8], [30, -24, 33, -14, 28, -4, 0.9], [35, -24, 38, -15, 33, -6, 0.8], [12, -22, 13, -13, 12, -3, 0.6], [-6, -20, -7, -13, -5, -8, 0.5]], HONEY[1], HONEY[4]);
        for (const [x, y, s] of [[-9, -4.500, 3], [14, -2.500, 3], [20, -2.600, 2.600], [26, -3, 3], [32, -4.500, 2.700]]) { p.fill(oval(x, y, s + 0.5, s * 0.75), STONE[0]); p.fill(oval(x, y - 0.2, s, s * 0.6), STONE[2]); p.fill(oval(x - s * 0.25, y - s * 0.25, s * 0.5, s * 0.2), STONE[4]); }
        pits(p, [[-8, -14, 0.8], [28, -20, 0.9], [15.500, -18, 0.7], [31, -9, 0.8]], HONEY[1], HONEY[4]);
      },
    });
    // The roof: straw in three layers.
    p.cel('M-17 -27 C-12 -45 0 -53 15 -53 C32 -53 42 -42 45 -25 L41 -22.500 L39 -26 L36 -20.500 L33 -25.500 L29.500 -21 L26.500 -26 L23 -21 L20 -26 L17 -21.500 L14 -26.500 L11 -21 L8 -26 L4.500 -21.500 L2 -26.500 L-1.500 -21.500 L-4.500 -26 L-8 -21 L-10.500 -25 L-13.500 -21.500 Z', STRAW, {
      sh: 'M20 -54 C32 -46 36 -36 34 -20 H48 V-54 Z', deep: 'M34 -49 C41 -40 43 -32 42 -20 H48 V-49 Z', hi: 'M-8 -34 C-4 -42 2 -46 8 -48 L4 -42 L-2 -34 Z',
      inside() {
        const rows = [];
        for (let k = -11; k <= 11; k++) { const a = k * 0.13; for (const [f, t] of [[6, 13], [15, 21], [23, 31]]) rows.push([15 + Math.sin(a) * f * 1.500, -54 + Math.cos(a * 0.8) * f, 15 + Math.sin(a) * (f + t) * 0.780 + k * 0.05, -54 + Math.cos(a * 0.8) * (f + t) * 0.5, 15 + Math.sin(a) * t * 1.500, -54 + Math.cos(a * 0.8) * t + (k % 2), k % 2 ? 0.5 : 0.8]); }
        grooves(p, rows, STRAW[1], STRAW[4]);
        for (const y of [0, 9]) { p.line(`M${-12 - y * 0.6} ${-35.500 + y} C${2 - y * 0.2} ${-43.500 + y} ${28 + y * 0.2} ${-43.500 + y} ${43 + y * 0.5} ${-34 + y}`, STRAW[0], 1.500); p.line(`M${-12 - y * 0.6} ${-36.100 + y} C${2 - y * 0.2} ${-44.100 + y} ${28 + y * 0.2} ${-44.100 + y} ${43 + y * 0.5} ${-34.600 + y}`, CLOTH[2], 0.8); } // tied down with red string
      },
    });
    p.cel('M-3 -3 V-15 C-3 -22 9 -22 9 -15 V-3 Z', WOOD, { sh: 'M5 -22 H11 V0 H5 Z', inside() { p.line('M1 -20 V-3 M5 -20 V-3', WOOD[0], 0.8); p.line('M-.800 -17 V-5 M2.700 -18 V-5', WOOD[4], 0.4); p.line('M-3 -14.500 H2 M-3 -7 H2', '#2a2c44', 1.500); p.fill(dot(7, -10, 1.100), GOLD[0]); p.fill(dot(6.800, -10.300, 0.7), GOLD[3]); } });
    p.line('M-4 -3 V-15 C-4 -23.300 10 -23.300 10 -15 V-3', STONE[0], 2.600); p.line('M-4 -3 V-15 C-4 -23.300 10 -23.300 10 -15 V-3', STONE[2], 1.400);
    p.cel('M-5.500 -4 H11 V-1.500 H-5.500 Z', STONE, { w: 0.8 });
    shine(p, 22, -13, 13, '255,220,120', 0.65);
    p.cel(oval(22, -13, 6.500), WOOD, { w: 1.100, sh: 'M22 -20 H30 V-6 H20 Z', inside() { p.fill(dot(22, -13, 5), EMBER[3]); p.fill(dot(21, -14, 3.600), EMBER[4]); p.fill('M17 -18 C19 -17 19.500 -14 18 -10 H15 V-18 Z M27 -18 C25 -17 24.500 -14 26 -10 H29 V-18 Z', CLOTH[3]); } }); // the light behind the curtains
    p.line('M22 -18.500 V-7.500 M16.500 -13 H27.500', WOOD[0], 1.200);
    p.cel('M15 -6.500 H29 L28 -3.500 H16 Z', WOOD, { w: 0.8 }); for (const [x, c] of [[17.500, PETAL], [22, BONE], [26.500, PETAL]]) flower(p, x, -7.500, 0.42, c);
  }, {
    hat(x) { // a red scarf with white dots, tied under her chin
      p.cel(`M${x - 14} -24 C${x - 12} -38 ${x + 12} -40 ${x + 15} -22 C${x + 17} -16 ${x + 15} -11 ${x + 13} -8 C${x + 12} -16 ${x + 10} -22 ${x + 4} -27 C${x - 2} -29 ${x - 9} -28 ${x - 14} -24 Z`, CLOTH, {
        sh: `M${x + 5} -38 C${x + 11} -28 ${x + 11} -18 ${x + 11} -6 H${x + 19} V-38 Z M${x - 15} -24 C${x - 6} -29 ${x + 4} -28 ${x + 12} -14 L${x + 8} -12 L${x - 14} -20 Z`, hi: `M${x - 10} -30 C${x - 7} -33.500 ${x - 3} -35 ${x + 1} -35 L${x - 3} -32.500 L${x - 8} -29 Z`,
        inside() { grooves(p, [[x + 14, -13, x + 12, -23, x + 5, -31, 0.8], [x + 15, -15, x + 14, -23, x + 10, -31, 0.7]], CLOTH[0], CLOTH[4]); for (const [a, y, s] of [[-7, -29.500, 1.300], [-1, -32.500, 1.400], [5.500, -32, 1.300], [9.500, -26, 1.300], [13.500, -21, 1.200], [2.500, -29.300, 0.9], [13.300, -14, 1]]) p.fill(oval(x + a, y, s, s * 0.9), BONE[3]); },
      });
      for (const [a, t] of [[1.900, 1], [2.700, 0.85]]) p.at(x + 12.500, -8, a, () => p.cel('M0 0 C-3.500 -3 -3.500 -8 -1 -10 L1 -8 L3 -9.500 C4 -6 3 -2 0 0 Z', CLOTH, { w: 0.9, sh: 'M.5 0 V-11 H5 V0 Z' }), t);
      p.cel(oval(x + 12.500, -8.500, 2.300, 2), CLOTH, { w: 0.9, sh: `M${x + 12.500} -11 H${x + 16} V-6 H${x + 12} Z` });
    },
    face(x) { // kind eyes behind glasses for close work, and she has seen everything
      for (const [a, rx, ry, way] of [[-6.800, 3.700, 4.100, 1], [6, 4.200, 4.600, -1]]) eye(p, x + a, -18, rx, ry, m, { way, rim: SLUG[0], iris: ['#6e3818', '#b87838', '#ffd894'], lid: SLUG, inner: -1.1, outer: -0.62, size: 0.8 });
      if (!m.out) p.line(`M${x - 11.500} -24.300 C${x - 9} -26 ${x - 6} -26 ${x - 3.500} -25 M${x + 2.500} -25.300 C${x + 5} -26.500 ${x + 8} -26 ${x + 10.500} -23.800`, '#d8c8b8', 1.900);
      for (const [a, s] of [[-6.800, 5.800], [6, 6.400]]) { p.line(dot(x + a, -17.800, s), GOLD[0], 2); p.line(dot(x + a, -17.800, s), GOLD[3], 1); p.line(`M${x + a - s * 0.6} -20.500 L${x + a - s * 0.2} -22.300`, 'rgba(255,255,255,.9)', 0.9); }
      p.line(`M${x - 1} -18.300 Q${x - 0.6} -19.600 ${x - 0.3} -18.300`, GOLD[1], 1.300);
      for (const a of [-11, 10]) p.fill(oval(x + a, -10.500, 2.200, 1.200), 'rgba(236,110,110,.5)');
      p.line(`M${x - 13} -15.500 l-1.500 1 M${x + 12.500} -14 l1 1`, SLUG[1], 0.6);
      smile(p, x - 1, -8.500, 4.800, m, SLUG);
    },
  });
}

// ---------- The Moving Hill ----------
const ROAD = 'M4 -2 C16 -8 38 -10 45 -20 C30 -26 0 -22 -15 -30 C-4 -40 24 -36 40 -40 C30 -50 18 -48 14 -57'; // a road that goes up in a spiral
const STONES = [[7, -3.500], [14, -6.500], [21, -9], [29, -11.500], [36, -14.500], [41, -18.500], [33, -23], [25, -24], [17, -24.300], [9, -24.900], [1, -25.800], [-7, -27.300], [-11, -30.500], [-3, -34.500], [5, -36.300], [13, -37], [21, -37.800], [29, -38.600], [35, -40.700], [27, -45.500], [20, -49]];
export function movingHill(p, m) { // people have built on it, and never noticed
  snail(p, m, STONE, () => {
    p.at(22, -58, 0.06, () => { // the old tower
      p.cel('M-7 8 L-6 -12 H7 L8 8 Z', STONE, { sh: 'M1 -13 H10 V9 H1 Z', deep: 'M5 -13 H10 V9 H5.500 Z', inside() {
        p.line('M-7 -8 H7 M-7 -4 H-3 M4 -4 H8 M-7 0 H-3 M4 0 H8 M-7 4 H8 M-2 -12 V-8 M3 -12 V-8 M-4.500 -8 V-4 M6 -8 V-4 M-5 0 V4 M6 0 V4', STONE[0], 0.6); p.line('M-5.500 -11 H-2.700 M-1.300 -11 H2 M-6 -7 H-5 M-6 -3 H-3.500', STONE[4], 0.5);
        p.fill('M-3 4 V-3 C-3 -7 4 -7 4 -3 V4 Z', STONE[0]); p.fill('M-2 4 V-3 C-2 -6 3 -6 3 -3 V4 Z', EMBER[3]); p.fill('M-1.500 4 V-2.500 C-1.500 -5 1 -5 1.200 -2.500 V4 Z', EMBER[4]);
      } });
      p.cel('M-8 -11 V-17 H-4.500 V-14 H-1.500 V-17 H2.500 V-14 H5.500 V-17 H9 V-11 Z', STONE, { w: 1, sh: 'M2 -18 H10 V-10 H2 Z', inside: () => p.line('M-7 -16 H-5.500 M-7 -12.800 H8 M-.7 -16 H1.500', STONE[4], 0.5) });
      for (const [x, y, a, k] of [[-6.500, 7, 0.5, 0.26], [-7, 4, -0.7, 0.26], [-5, 2.500, 0.6, 0.24], [-6.500, 0, -0.5, 0.24], [-5, -2, 0.7, 0.2]]) leaf(p, x, y, k, a, LEAF); // ivy
      shine(p, 0.5, -1, 10, '255,220,130', 0.45);
    });
    p.at(-3, -53, -0.12, () => {
      p.cel('M-3.500 7 C-1 1 -3 -4 -1.500 -10 H2.500 C2 -4 4 1 5 7 Z', BARK, { sh: 'M1 -11 V8 H6 V-11 Z', inside: () => grooves(p, [[-1, 6, 0, 0, -0.5, -7, 0.6], [2.500, 6, 2, 0, 1.500, -7, 0.5]], BARK[0], BARK[4]) });
      p.cel('M-13 -8 C-18 -16 -10 -23 -5 -21 C-2 -28 9 -27 10 -20 C17 -19 17 -9 10 -7 L7.500 -5.500 L5 -7 L2 -4.500 L-1 -6.500 L-4 -4.800 L-6.500 -7 L-10 -6 Z', LEAF, { sh: 'M4 -27 C10 -18 6 -10 -2 -3 H18 V-27 Z', inside: () => tufts(p, spread(-12, 13, -22, -8, 5, 3.900, 0.92, (x) => x * -0.03), LEAF) });
      for (const [x, y] of [[-8, -12], [2, -18], [7, -12], [-3, -9]]) { p.fill(dot(x, y, 1.500), CLOTH[0]); p.fill(dot(x, y, 1.100), CLOTH[3]); p.fill(dot(x - 0.4, y - 0.4, 0.4), '#ffffff'); }
    });
    p.cel('M-15 -3 C-24 -28 -9 -57 16 -57 C41 -57 54 -30 46 -4 L42 -2.800 L39 -4 L35 -1.500 L31 -3 L27 -0.500 L22 -2.500 L17 0 L12 -2 L7 .2 L2 -2 L-3 -.4 L-8 -2.800 L-12 -1.500 Z', DEEP_MOSS, {
      sh: 'M24 -59 C42 -40 38 -14 22 3 H56 V-59 Z M-20 -8 C4 -1 28 -3 52 -16 V4 H-20 Z', deep: 'M36 -48 C46 -30 42 -12 32 2 H56 V-48 Z', hi: 'M-11 -26 C-9 -38 -2 -46 6 -49 L2 -43 L-3 -40 L-7 -24 Z',
      inside() {
        tufts(p, spread(-14, 46, -54, -2, 10, 8, 0.9, (x) => (15 - x) * 0.008).filter(([x, y]) => x < 26 || y < -28), DEEP_MOSS);
        p.line(ROAD, DEEP_MOSS[0], 7); p.line(ROAD, '#a8844e', 5); p.at(0, -0.5, 0, () => p.line(ROAD, '#e6cc8c', 3.700));
        for (const [i, [x, y]] of STONES.entries()) { const s = 1.300 + (i % 3) * 0.3; p.fill(oval(x, y + 0.4, s + 0.3, s * 0.7), '#8c6c44'); p.fill(oval(x, y, s, s * 0.6), i % 2 ? '#f8e8bc' : '#cdb07a'); }
        p.fill('M36 -48 C46 -30 42 -12 32 2 H56 V-48 Z', 'rgba(16,48,56,.42)');
        for (const [x, y, s, c] of [[-7, -13, 0.6, BONE], [-2.500, -10, 0.45, PETAL], [21, -30, 0.6, PETAL], [16, -31, 0.42, BONE], [30, -30, 0.45, BONE], [0, -46, 0.5, PETAL], [31, -6, 0.5, BONE]]) flower(p, x, y, s, c);
      },
    });
    shine(p, 11, -19, 12, '150,240,200', 0.35);
    for (const [x, y, s, a] of [[2, -13, 0.750, -0.08], [19, -14, 0.750, 0.1], [10, -15, 0.950, 0.02]]) p.at(x, y, a, () => p.cel('M-4.500 4.500 L-4 -8 L-1.500 -12 L2 -11 L4 -7 L4.500 4.500 L0 5.500 Z', STONE, { w: 1.100, sh: 'M.5 -13 H6 V6 H.5 Z', hi: 'M-3 -7.500 L-1.300 -10.300 L-1 -5 L-3 -3 Z', inside() { p.line('M0 -8 a2 2 0 1 0 .01 0 M0 -4 V1 M-2.300 -2 L0 -.500 L2.300 -2', '#a8ffd8', 0.9); p.fill('M-6 3 L-3 1.500 L0 3.500 L3 2 L6 3 V7 H-6 Z', DEEP_MOSS[2]); } }), s); // stones that somebody put there, and they still glow
  }, {
    rocky: true,
    hat(x) {
      mossy(p, `M${x - 15} -24 C${x - 12} -37 ${x + 10} -38 ${x + 15} -25 C${x + 17} -20 ${x + 16} -15 ${x + 13} -11 L${x + 11} -15 L${x + 9.500} -13 L${x + 9} -20 L${x + 6} -24.500 L${x + 3.500} -22.500 L${x + 1} -26.500 L${x - 2.500} -24 L${x - 5.500} -27 L${x - 9} -24 L${x - 11} -26 Z`, spread(x - 11, x + 15, -33.500, -16, 4.900, 3.500, 0.9, (a) => (x - a) * 0.03).filter(([a, y]) => y < -25 || a > x + 9), `M${x + 4} -38 C${x + 10} -30 ${x + 9} -20 ${x + 8} -8 H${x + 19} V-38 Z`, DEEP_MOSS);
      leaf(p, x + 2, -33, 0.500, -0.400, LEAF); leaf(p, x + 4, -33, 0.450, 0.550, LEAF); p.fill(dot(x + 3, -33, 1.300), LEAF[1]);
    },
    face(x) { // very old: heavy lids of rock, and moss for eyebrows
      eye(p, x - 6.500, -18, 4.300, 4.600, m, { way: 1, rim: STONE[0], white: '#e8ecd0', iris: ['#4a5a20', '#94ac40', '#ecffa0'], lid: STONE, inner: 0.05, outer: -0.25, pupil: 'bar' });
      eye(p, x + 5.300, -18.200, 4.700, 5, m, { way: -1, rim: STONE[0], white: '#e8ecd0', iris: ['#4a5a20', '#94ac40', '#ecffa0'], lid: STONE, inner: 0.05, outer: -0.25, pupil: 'bar' });
      if (!m.out) tufts(p, [[x - 11, -22.700, 0.62, 0.35], [x - 7, -22, 0.7, 0.2], [x - 3.300, -20.900, 0.62, 0], [x + 9.500, -23, 0.62, -0.35], [x + 5.300, -22.300, 0.72, -0.2], [x + 1.300, -21, 0.62, 0]], MOSS);
      grooves(p, [[x - 12, -12.500, x - 9, -11, x - 6, -12.500, 0.6], [x + 2, -12.300, x + 5.500, -11, x + 9, -13, 0.6]], STONE[1], STONE[4]);
      smile(p, x - 1, -9, 5.800, m, STONE, [[-3, 2.400], [2.500, 2.600]]);
    },
  });
}
