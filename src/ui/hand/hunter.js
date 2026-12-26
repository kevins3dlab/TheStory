// The hunter, drawn by hand: weathered and patient, with a grey beard, snow goggles and a crossbow nearly as long as the body.
// simple: a cap of red fur and a wooden crossbow. lantern: a hood like the coat of Burr, with ice growing out of it.
import { face } from './body.js';
import { grooves, pits, rivet, stitches, tufts } from './fine.js';
import { edge, gem, NIGHT, oval, strips, TRIM } from './bits.js';

const SLATE = ['#141c34', '#2a3c5c', '#41587e', '#6485aa', '#a8c6de'];
const RUST = ['#3e1810', '#74301c', '#a8502c', '#dc8248', '#ffbe80'];
const BEARD = ['#3a3c50', '#74788e', '#a4aaba', '#d6dce4', '#ffffff'];
const SKIN = ['#74342a', '#bc7454', '#dc9e74', '#f8c89a', '#ffe4c0'];
const HIDE = ['#2c1820', '#54302e', '#7e4c36', '#ac7444', '#dca86a'];
const WOOD = ['#33191a', '#64362a', '#8e5636', '#be8248', '#e8b878'];
const IRON = ['#22263a', '#4c5670', '#7c8aa4', '#b9c9da', '#f4faff'];
const ICE = ['#123a78', '#2a78c8', '#58b8f2', '#b4ecff', '#ffffff'];
const COAT = ['#0e1428', '#1c2844', '#2e4066', '#48608e', '#8aa4cc'];
const PELT = ['#23202e', '#4a4658', '#767286', '#a8a4b4', '#dcdae4']; // the grey of a badger
const WHITE = ['#4a4a5e', '#9a9cb0', '#ccd0dc', '#f6f8fc', '#ffffff'];
const BLACK = ['#0c0c18', '#1a1a2a', '#2a2a40', '#40405c', '#74748e'];

const crystal = (p, x, y, l, w, turn) => p.at(x, y, turn, () => p.cel(`M${-w} 2 L${-w * 0.9} ${-l * 0.6} L0 ${-l} L${w} ${-l * 0.5} L${w} 2 Z`, ICE, { w: 1, sh: `M${w * 0.15} ${-l - 1} L${w + 1} ${-l * 0.5} V3 H${w * 0.15} Z`, hi: `M${-w * 0.7} 0 V${-l * 0.55} L${-w * 0.2} ${-l * 0.75} V0 Z` }));

// ---------- The crossbows: the far hand holds them at (0, 0), they point to the right. pull: 1 when a bolt lies on the string ----------
export const bolt = (p, x, y, turn) => p.at(x, y, turn, () => {
  p.cel('M-14 -1.200 H12 V1.200 H-14 Z', WOOD, { w: 0.9 });
  p.cel('M10 -4 L22 0 L10 4 L12.500 0 Z', IRON, { w: 1, sh: 'M9 0 H23 L10 5 Z' });
  p.cel('M-12 0 L-17 -4 H-10 L-6 0 L-10 4 H-17 Z', RUST, { w: 0.9, sh: 'M-18 0 H-5 V5 H-18 Z' });
});
export const iceBolt = (p, x, y, turn) => p.at(x, y, turn, () => {
  p.cel('M-14 -1.300 H12 V1.300 H-14 Z', TRIM, { w: 0.9 });
  p.cel('M9 -5.500 L16 -3.500 L28 0 L16 3.500 L9 5.500 L12 0 Z', ICE, { w: 1, sh: 'M8 0 H29 L10 7 Z', hi: 'M12 -3.500 L20 -1.600 L13 -1 Z' });
  p.cel('M-12 0 L-18 -5 H-10 L-5 0 L-10 5 H-18 Z', ICE, { w: 0.9, sh: 'M-19 0 H-4 V6 H-19 Z' });
});
const woodBow = (p, x, y, a, pull = 0) => p.at(x, y, a, () => {
  const s = pull ? -9 : 7;
  p.cel('M-29 -1.500 C-31 4 -28 9 -24 9.500 L-20 6 C-17 3.500 -13 3 -8 3 L12 2.800 L16 0 L12 -3 L-14 -3.200 Z', WOOD, { sh: 'M-32 3 C-22 3 -8 .5 18 .3 V12 H-32 Z', hi: 'M-26 -.8 L-14 -2.200 L-2 -2 L-14 -1 Z', detail() { grooves(p, [[-25, 1, -14, 0.2, -4, 0.8, 0.6], [-22, 4, -14, 1.6, -6, 2, 0.5]], WOOD[1], WOOD[4]); stitches(p, -20, 0, -12, 0, 1, WOOD[0], 0.5); } });
  for (const m of [-1, 1]) p.at(0, 0, 0, () => p.cel('M9 1.500 C18 4 18 11 11 17 L7 20.500 L6 17 C10 13.500 12 9 6 4 Z', IRON, { sh: m > 0 ? 'M6 9 L18 8 L12 22 H4 Z' : 'M5 0 L11 5 L9 12 L4 19 V0 Z', hi: 'M12 5 C14.500 8 13.500 11 11 14 C12.500 10 12.500 8 11 5.500 Z', detail() { grooves(p, [[10, 5, 14, 9, 9, 16, 0.6]], IRON[1], IRON[4]); } }), 1, m);
  p.line(`M7.500 -19 L${s} 0 L7.500 19`, '#fff8e6', 1.300);
  if (pull) bolt(p, 5, -1.500, 0);
  p.cel('M4 -4.500 H11 V4.500 H4 Z', TRIM, { sh: 'M3 .5 H12 V6 H3 Z', hi: 'M5 -3.500 H9 V-2 H5 Z' });
  p.cel('M-16 2.500 L-14 8 L-11 8 L-12 2.500 Z', IRON, { w: 0.9 });
});
const frostBow = (p, x, y, a, pull = 0) => p.at(x, y, a, () => { // the Winter Jaw: dark steel, and teeth of ice along the bow
  const s = pull ? -11 : 9;
  p.cel('M-34 -4 L-31 3 L-34 11 L-26 9.500 L-21 6 C-17 4 -13 4 -8 4 L16 3.600 L21 0 L16 -4 L-12 -4.500 L-20 -7 Z', NIGHT, { sh: 'M-36 3 C-22 3.500 -8 .5 22 .3 V14 H-36 Z', hi: 'M-31 -3 L-20 -5.500 L-12 -3.200 L-20 -3.500 Z', detail() { grooves(p, [[-27, 5, -22, 3.5, -16, 3, 0.5], [-10, -3, 0, -3.4, 10, -3, 0.5]], NIGHT[1], NIGHT[4]); rivet(p, -26, 1.500, 0.9, TRIM); rivet(p, 0, 1, 0.8, TRIM); } });
  p.line('M-31.500 -2.500 L-20 -5.200 L-12 -2.800 L2 -2.600', TRIM[3], 1.200); p.line('M-22 1 H-4', ICE[2], 1.800); p.line('M-20 1 H-6', ICE[4], 0.700);
  for (const m of [-1, 1]) p.at(0, 0, 0, () => {
    for (const [tx, ty, t, l] of [[17, 7, 0.85, 11], [18, 14, 1.25, 12], [14, 20, 1.75, 10]]) p.at(tx, ty, t, () => p.cel(`M-3 2 L0 ${-l} L3 2 Z`, ICE, { w: 1, sh: `M.3 ${-l - 1} L4 3 H.3 Z` }));
    p.cel('M10 1 C23 3 25 12 18 20 L10 28 L11 22 L5 22 C13 17 14 9 6 5 Z', NIGHT, { sh: m > 0 ? 'M8 11 L24 8 L16 28 H4 Z' : 'M5 0 L13 6 L12 14 L4 24 V0 Z', hi: 'M15 5 C19 9 18.500 14 14 19 C16 13 16.500 10 13 5.500 Z', detail() { grooves(p, [[13, 5, 18, 9, 15, 17, 0.6]], NIGHT[1], NIGHT[4]); rivet(p, 12, 4.500, 0.8, TRIM); } });
    p.line('M20 6.500 C22 11 20 15 16 19.500', TRIM[3], 1.200);
  }, 1, m * 0.87);
  p.line(`M9 -20 L${s} 0 L9 20`, ICE[0], 2.600); p.line(`M9 -20 L${s} 0 L9 20`, ICE[3], 1.200);
  if (pull) iceBolt(p, 7, -2, 0);
  p.cel('M3 -6 L13 -5 L16 0 L13 5 L3 6 Z', TRIM, { sh: 'M2 .5 H17 V7 H2 Z', hi: 'M5 -4.700 L11 -4 L10 -2.500 H5 Z' }); gem(p, 9, 0, 3.600, 3.600, ICE, 0.9);
});

// ---------- The body ----------
const glove = strips(HIDE, 4.2);
const cuffFur = (cols, over) => (p, x, y, t, L) => { glove(p, x, y, t, L); p.at(x, y, t, () => p.cel('M-3 -5 L-.5 -3.500 L2 -5.500 L2.500 -2 L4.500 0 L2.500 2 L2 5.500 L-.5 3.500 L-3 5 Z', cols, { w: 1, sh: 'M-4 .5 H6 V7 H-4 Z' })); over?.(p, x, y, t, L); };
function coatTails(p, w, cols, hem, trim) {
  p.cel(`M-7 -32 L9 -32 L8 -4 L3 1 L-1 -4 L-6 ${3 - w * 0.2} L-13 -2 L${-(18 + w * 0.5)} ${1 - w * 0.6} L${-(26 + w)} ${-(6 + w * 1.1)} C-20 -13 -15 -24 -7 -32 Z`, cols, {
    sh: `M-1 -33 L-6 -4 L${-(14 + w * 0.6)} ${2 - w * 0.4} L10 6 V-33 Z`, hi: `M-13 -24 C-16 -19 -19 -13 ${-(23 + w * 0.8)} ${-(8 + w)} C-18 -12 -15 -18 -13 -24 Z`,
    inside: () => p.fill(`M-30 ${-(4 + w)} L-17 -6 L-12 -8 L-6 -3 L-1 -10 L3 -5 L10 -10 V8 H-34 Z`, hem), detail() { grooves(p, [[-6, -28, -12, -15, -16, -8, 1], [-3, -28, -5, -15, -6, -6, 0.9], [-10, -25, -17, -15, -23, -9, 0.8]], cols[1], cols[4]); } });
  if (trim) p.line(`M${-(25 + w)} ${-(6.500 + w)} L-17 -6 L-12 -8 L-6 -3 L-1 -10 L3 -5 L8 -9`, trim, 1.200);
}
function coat(p, cols, trim) {
  p.cel('M-8 -19 L13 -19 L18 -5 L11 -3 L7 -5 L4.500 -13 L1 -3.500 L-6 -2 L-14 -5 C-11 -10 -9 -14 -8 -19 Z', cols, { sh: 'M-16 -20 H-3 C-4 -13 -6 -8 -8 0 H-17 Z M8 -16 L10 -1 H20 L14 -18 Z', inside: () => p.line('M-5 -14 L-7 -5', cols[1], 1.100), detail() { grooves(p, [[-6, -17, -8, -11, -11, -5.5, 0.8], [-2, -16, -2, -10, -3.5, -4, 0.7], [11, -17, 13, -11, 15, -5, 0.8]], cols[1], cols[4]); stitches(p, 1.500, -14, -0.800, -5, 4, cols[4], 1.300); } });
  if (trim) edge(p, 'M-13 -5.600 L-6 -3 L.6 -4.400 L4.500 -14.500 L7.600 -5.800 L11 -4 L16.800 -5.600', 1);
  p.cel('M-8 -33 L13 -33 C15.500 -27 14.500 -20 12.500 -15 L-8.500 -15 C-11 -21 -11 -28 -8 -33 Z', cols, { sh: 'M-12 -34 H-2 C-5 -27 -5 -20 -3 -14 H-12 Z M-12 -36 H17 V-27 C9 -24 -2 -24 -12 -27 Z', detail() { p.line('M8 -23 L9 -20', cols[1], 0.8); stitches(p, 10, -27, 11, -20.500, 4, cols[4], 1.300); } });
  p.line('M-8 -29 L11 -17', HIDE[0], 4.600); p.line('M-8 -29 L11 -17', HIDE[3], 2.600);
  p.cel('M-9 -19.500 C-2 -17.500 7 -17.500 13.200 -19.500 L13.400 -14.500 C6 -12.500 -2 -12.500 -9.300 -14.500 Z', HIDE, { sh: 'M-10 -16.500 C0 -14 7 -14 14 -16.500 V-10 H-10 Z', detail() { stitches(p, -8.500, -18.300, 3, -17.300, 5, HIDE[4], 1.400); stitches(p, 10, -17.500, 13.500, -18.300, 2, HIDE[4], 1.400); } });
  p.cel('M4 -20 h5.500 v6 h-5.500 Z', TRIM, { sh: 'M3 -17 h8 v4 h-8 Z' });
  p.at(-4, -13, 0.12, () => { p.cel('M-4 -3.500 H4 V4 C2 6 -2 6 -4 4 Z', HIDE, { w: 1, sh: 'M.5 -4 H5 V7 H0 Z', detail() { stitches(p, -3, 2.300, 3, 2.300, 3, HIDE[4], 1.100); } }); p.cel('M-4.700 -4.500 H4.700 V-1 L0 1 L-4.700 -1 Z', RUST, { w: 0.9 }); }); // a pouch
}
const collar = (p, cols) => p.cel('M-13 -33 L-17.500 -29.500 L-13 -28 L-15.500 -23 L-9.500 -25 L-8 -19.500 L-3 -23.500 L1 -18.500 L4.500 -23.500 L9.500 -19.500 L11 -25 L17 -23 L15.500 -28 L20 -29.500 L16 -33 C8 -36 -6 -36 -13 -33 Z', cols, {
  sh: 'M-18 -36 H22 V-28.500 C10 -25 -4 -25 -18 -29 Z', hi: 'M-12.500 -25.500 L-9 -26 L-8 -22.500 Z M-1.500 -24 L2 -24 L1 -20.500 Z M11.500 -26 L14.500 -26 L14.500 -24 Z', inside: () => p.line('M-5 -26 L-6 -22 M7 -26 L8 -22 M13 -28 L15 -25', cols[1], 1), detail() { tufts(p, [[-11, -30, 0.85, 0.3], [-4, -31, 0.85, 0.1], [4, -31, 0.85], [12, -30.500, 0.85, -0.2], [-7, -27, 0.8, 0.2], [1, -27, 0.8], [8, -27, 0.8, -0.1]], cols); } });
const pad = (p, x, y, cols, trim) => p.at(x, y, 0, () => { p.cel('M-7 5 C-9 -5 3 -8 6 -1 L3 6 C0 3.500 -4 3.500 -7 5 Z', cols, { sh: 'M-9 0 L7 -.5 V8 H-9 Z', hi: 'M-4 -3 C-2 -5.500 2 -5 3.500 -3.500 L0 -2.500 Z', detail() { if (trim) { rivet(p, -4, 1, 0.8, TRIM); rivet(p, 2.500, 1, 0.8, TRIM); } else stitches(p, -5.500, 2.500, 3.500, 2.500, 4, cols[4], 1.300); } }); if (trim) p.line('M-6.600 4.600 C-3.600 3 0 3 2.800 5.200', trim, 1.200); });

// ---------- The head ----------
function visage(p, mood, sharp) {
  face(p, { eye: ['#182038', '#1c5288', '#3c9ce0', '#c0eeff'], brow: '#6a6e84', mood, skin: SKIN, strong: 1, sharp, blush: null, shadow: 'M-16 -76 H30 V-54 C22 -57 2 -57 -7 -53 L-10 -40 H-16 Z ' });
  if (mood !== 'out') p.line('M25.500 -55 L26.500 -49.500 M25 -40 L23.500 -37.500', SKIN[1], 1.400); // an old scar
  p.cel('M-14.500 -51 C-13 -45 -10.500 -41 -6 -38.500 C-1 -36 4 -36.500 8 -38 C11 -39 14 -39 17 -38 C20 -37 22 -38.500 24.500 -41.500 L29 -50 C31 -41 28 -34 23.500 -31 L24 -25.500 L18.500 -28 L14.500 -21 L10 -26.500 L4 -22.500 L2 -28 L-5 -26.500 L-5.500 -31.500 L-11.500 -32 L-10.500 -37 C-13.500 -41 -15 -46 -14.500 -51 Z', BEARD, {
    sh: 'M-16 -52 L-10 -40 L-8 -33 C0 -29 14 -28 24 -34 L30 -46 V-18 H-16 Z', hi: 'M-4 -36 C0 -34.500 4 -35 7 -36.300 L4 -33.500 L-1 -34 Z', inside: () => p.line('M0 -32 L1 -28 M9 -32 L9.500 -28 M17 -32 L16.500 -28 M-7 -36 L-6 -33 M23 -37 L21.500 -33', BEARD[1], 1), detail() { grooves(p, [[-11, -44, -9, -36, -8, -30, 0.9], [-3, -35, -3, -31, -1, -26.5, 0.8], [5, -34, 5, -29, 4, -24, 0.8], [12, -31, 13, -27, 14, -23, 0.8], [19, -34, 20.5, -31, 21.5, -27.5, 0.8], [27.5, -46, 28, -39, 24, -33, 0.8]], BEARD[1], BEARD[4]); } });
  if (mood === 'shout') p.cel('M8 -38.500 C11 -37.500 14 -37.500 17 -38.500 C17 -34 15 -31.800 12.500 -31.800 C10 -32 8 -34 8 -38.500 Z', ['#5e1a28', '#7a2030', '#7a2030', '#7a2030', '#ffffff'], { w: 0.8, hi: 'M8.500 -39 H16.500 L16 -37 L9 -36.800 Z', inside: () => p.fill('M8 -34 H18 V-30 H8 Z', '#ff7a78') });
  else p.line(mood === 'out' ? 'M10 -33.500 C11.500 -35.200 13.500 -35.200 15 -33.500' : 'M9.500 -34.800 C11.500 -33.800 14 -34 15.500 -35.200', '#5e2430', 1.400);
  p.cel('M12.500 -41.300 C9 -44 3 -42.500 .5 -37.500 C4 -36.300 9 -36.300 12.500 -38.300 C15.500 -36.300 20 -36.500 23 -38 C21 -42.500 16 -43.500 12.500 -41.300 Z', BEARD, { w: 0.9, sh: 'M0 -38.300 C4 -37.500 9 -37.800 12.500 -39.500 C16 -37.800 20 -38 24 -39 V-35 H0 Z', detail() { grooves(p, [[10, -41, 6, -41, 2.5, -38, 0.5], [15, -41, 19, -41, 22, -38.8, 0.5]], BEARD[1], BEARD[4]); } });
}
const goggle = (p, x, y, r, frame, glass, k = 0.9) => p.at(x, y, 0, () => {
  p.cel(oval(0, 0, r), frame, { sh: `M${-r} 1 H${r} V${r + 1} H${-r} Z`, hi: `M${-r * 0.7} ${-r * 0.4} C${-r * 0.4} ${-r * 0.85} ${r * 0.3} ${-r * 0.9} ${r * 0.5} ${-r * 0.8} L${-r * 0.3} ${-r * 0.4} Z` });
  p.cel(oval(0, 0, r * 0.66), glass, { w: 0.9, sh: `M${-r} ${-r} H${r} V${-r * 0.1} H${-r} Z`, hi: `M${-r * 0.4} ${r * 0.1} L${r * 0.1} ${-r * 0.5} L${r * 0.35} ${-r * 0.4} L${-r * 0.2} ${r * 0.35} Z` });
}, k, 1);
function furCap(p, w) {
  p.cel(`M-13 -60 C-22 -56 -25 -46 -23 -36 L${-(28 + w * 0.4)} ${-(30 + w * 0.5)} L-22 -30 L${-(23 + w * 0.3)} ${-(23 + w * 0.4)} L-16 -27 L-12 -22 L-9.500 -30 C-13 -38 -12 -48 -7 -56 Z`, RUST, { sh: `M-14 -58 C-18 -46 -17 -36 -20 -24 L-8 -20 L-6 -56 Z`, hi: 'M-19 -52 C-21 -47 -21.500 -42 -21 -38 L-19 -40 C-19 -45 -18.500 -48 -17 -52 Z', inside: () => p.line('M-17 -44 L-18 -37 M-13 -40 L-14 -32', RUST[1], 1.100), detail() { tufts(p, [[-15, -54, 1, 0.2], [-19, -46, 1, 0.3], [-13, -42, 0.9, 0.2], [-19, -36, 0.9, 0.3], [-14, -31, 0.9, 0.2]], RUST); } }); // the ear flap
  p.cel('M-15 -62 C-17 -78 -6 -87 9 -87 C24 -87 34 -78 32 -62 Z', SLATE, { sh: 'M-18 -62 C-18 -74 -12 -80 -6 -84 C-8 -76 -8 -68 -8 -58 H-18 Z M24 -86 C28 -78 28 -70 27 -60 H38 V-86 Z', hi: 'M-3 -80 C1 -83.500 6 -84.500 10 -84 L8 -80.500 C4 -81 0 -79 -3 -76.500 Z', inside: () => p.line('M9 -88 C10 -80 10 -74 9 -66', SLATE[1], 1.300), detail() { grooves(p, [[-11, -64, -11, -76, -2, -83, 0.9], [27, -64, 27, -74, 20, -83, 0.9]], SLATE[1], SLATE[4]); stitches(p, 7, -85, 7, -70, 5, SLATE[4], 1.700); stitches(p, 11.500, -85, 11.500, -70, 5, SLATE[4], 1.700); } });
  p.cel(oval(9, -88, 5, 4.500), RUST, { sh: 'M10 -94 H16 V-82 H6 Z' });
  p.cel('M-18 -53 L-22.500 -57 L-18.500 -60 L-22 -66 L-15 -66 L-13.500 -72 L-7 -69 L-2 -74 L3 -69.500 L9.500 -74 L14 -69.500 L21 -73 L23.500 -68 L31 -69.500 L31 -64 L37 -62 L33.500 -57.500 L36 -52 L30 -51.500 L26.500 -55.500 L20 -53 L15 -56.500 L8 -53.500 L3 -57 L-3 -53 L-8 -55 L-12 -49 Z', RUST, {
    sh: 'M-24 -58 C-4 -63 20 -63 38 -57 V-46 H-24 Z', hi: 'M-14 -66.500 L-7 -66 L-1 -70.500 L2 -66.500 L-6 -63.500 L-15 -63.500 Z', inside: () => p.line('M-14 -62 L-16 -57 M-6 -64 L-8 -59 M27 -63 L29 -58 M10 -58 V-56', RUST[1], 1.100), detail() { tufts(p, [[-14, -64, 0.95, 0.3], [-5, -67, 0.95, 0.1], [5, -68, 0.95], [15, -68, 0.95], [25, -66, 0.95, -0.2], [-10, -58, 0.9, 0.2], [30, -60, 0.9, -0.2]], RUST); } });
  p.line('M-19 -66 C-8 -71 24 -72 34 -65', HIDE[0], 3.600);
  goggle(p, 3, -67, 7, TRIM, ICE, 1); goggle(p, 19.5, -67, 7, TRIM, ICE); p.line('M10.500 -67.500 H12.500', TRIM[0], 3);
}
function badgerHood(p, w) { // striped like Burr, with the same ice on it
  p.cel(`M-13 -62 C-23 -58 -27 -46 -25 -34 L${-(31 + w * 0.4)} ${-(27 + w * 0.5)} L-24 -27 L${-(25 + w * 0.3)} ${-(19 + w * 0.4)} L-17 -24 L-12 -18 L-9 -29 C-13 -38 -12 -48 -7 -57 Z`, PELT, { sh: 'M-14 -58 C-18 -46 -17 -36 -20 -20 L-8 -16 L-6 -56 Z', hi: 'M-20 -52 C-23 -46 -23.500 -41 -23 -36 L-20.500 -39 C-20.500 -44 -20 -48 -18 -52 Z', inside: () => p.line('M-18 -44 L-19 -36 M-14 -39 L-15 -30', PELT[1], 1.200), detail() { tufts(p, [[-15, -55, 1, 0.2], [-20, -46, 1, 0.3], [-14, -43, 0.9, 0.2], [-22, -36, 1, 0.3], [-15, -33, 0.9, 0.2], [-19, -26, 0.8, 0.3]], PELT); } });
  crystal(p, -9, -82, 19, 4.6, -0.55); crystal(p, 27, -82, 17, 4.4, 0.5); crystal(p, 1, -87, 27, 5.4, -0.18); crystal(p, 17, -87, 23, 5, 0.2);
  for (const [x, t] of [[-14, -0.55], [32, 0.55]]) p.at(x, -78, t, () => { p.cel('M-7 4 C-9 -6 -4 -12 0 -12 C4 -12 9 -6 7 4 Z', BLACK, { sh: 'M1 -13 H10 V5 H1 Z' }); p.cel('M-3.500 3 C-4.500 -3 -2 -7 0 -7 C2 -7 4.500 -3 3.500 3 Z', WHITE, { w: 0.8, sh: 'M-5 -8 H6 V-3 H-5 Z' }); });
  p.cel('M-19 -52 C-24 -76 -9 -90 9 -90 C27 -90 41 -76 36.500 -52 L31 -50 L27 -56 C18 -62 0 -62 -7 -55 L-12 -47 Z', WHITE, {
    sh: 'M-24 -50 C-22 -68 -16 -76 -9 -80 C-12 -68 -11 -56 -12 -44 L-22 -46 Z M27 -86 C32 -76 32 -64 30 -52 L40 -48 V-86 Z M-22 -56 C0 -67 20 -67 40 -56 V-46 H-22 Z',
    inside() { for (const d of ['M4 -92 C-8 -84 -14 -72 -13 -50 L-4 -56 C-4 -70 -1 -82 5 -92 Z', 'M13 -92 C25 -84 32 -72 31 -48 L22 -57 C22 -70 18 -82 12 -92 Z']) p.fill(d, BLACK[2]); p.fill('M-1 -86 C-7 -78 -10 -70 -10 -60 L-7 -60 C-7 -70 -4 -79 1 -87 Z M19 -86 C25 -79 28 -70 28 -62 L26 -62 C25 -71 21 -80 16 -87 Z', BLACK[4]); }, detail() { tufts(p, [[6, -84, 0.8], [12, -80, 0.8], [7, -75, 0.8], [-15, -68, 0.9, 0.3], [-17, -58, 0.8, 0.3], [33, -72, 0.8, -0.3], [35, -62, 0.8, -0.3]], WHITE); } });
  p.line('M-19 -61 C-8 -69 24 -70 36.500 -60', HIDE[0], 5); p.line('M-19 -61 C-8 -69 24 -70 36.500 -60', HIDE[2], 2.800);
  goggle(p, 2, -65, 8.4, TRIM, ICE, 1); goggle(p, 20.5, -65, 8.4, TRIM, ICE); p.line('M10.500 -65.500 H12.700', TRIM[0], 3.600);
}

// ---------- Poses: the far hand carries the bow, the near hand is at the trigger ----------
const poses = {
  idle: { far: [[19, -20], [23, -19], 0], near: [[-10, -15], [3, -16]], pull: 1 }, idle2: { far: [[19, -19], [23, -18], 0.02], near: [[-10, -14], [3, -15]], pull: 1 },
  walk1: { far: [[19, -20], [22, -19], 0.03], near: [[-10, -15], [2, -16]], pull: 1 }, walk2: { far: [[19, -20], [23, -20], 0], near: [[-10, -15], [3, -17]], pull: 1 }, walk3: { far: [[19, -20], [22, -19], -0.03], near: [[-10, -15], [2, -16]], pull: 1 }, walk4: { far: [[19, -20], [23, -20], 0], near: [[-10, -15], [3, -17]], pull: 1 },
  ready: { far: [[19, -20], [24, -20], 0], near: [[-10, -16], [4, -18]], pull: 1 },
  strike: { far: [[18, -20], [22, -23], -0.16], near: [[-13, -18], [1, -19]] }, hold: { far: [[19, -20], [24, -20], 0.06], near: [[-6, -12], [9, -17]] }, // kicked back, then the string is pulled home
  cast: { far: [[19, -18], [24, -19], 0.12], near: [[-18, -32], [-22, -39]], pull: 1 }, fallen: { far: [[17, -14], [24, -16], -0.3], near: [[-15, -14], [-17, -5]] },
};
const stance = {
  ready: { body: [1, 1], lean: 0.04, head: [0, 1, 0.02], mood: 'calm' },
  strike: { body: [-6, 2], lean: -0.16, head: [0, 1, 0.08], back: [[-15, -7], [-15, 0], 0], front: [[9, -9], [9, 0], -0.1], wind: 5 },
  hold: { body: [-3, 2], lean: 0.04, head: [0, 1, 0.06], back: [[-12, -7], [-13, 0], 0], front: [[8, -9], [8, 0], 0], wind: 2, mood: 'shut' },
};
const shared = { farOver: true, poses, stance };
export const simple = {
  ...shared, trousers: HIDE, boot: HIDE, top: RUST,
  far: { sleeve: SLATE, hand: HIDE, cuff: cuffFur(RUST), weapon: woodBow }, near: { sleeve: SLATE, hand: HIDE, cuff: cuffFur(RUST), shoulder: (p, x, y) => pad(p, x, y, SLATE) },
  back: (p, w) => coatTails(p, w, SLATE, RUST[2]),
  torso(p) { coat(p, SLATE); collar(p, RUST); },
  head(p, w, mood) { visage(p, mood, 0); furCap(p, w); },
};
const plate = (p, x, y, t, L) => p.at(x, y, t, () => { p.cel(`M2 -5 L${L - 1} -4.800 L${L + 0.5} 0 L${L - 1} 4.800 L2 5 L4 0 Z`, NIGHT, { sh: `M1 .5 H${L + 2} V7 H1 Z`, detail() { rivet(p, 5, -2, 0.7, TRIM); p.line(`M5 1.500 H${L - 2}`, NIGHT[4], 0.5); } }); p.line(`M${L - 1.500} -4.300 L${L} 0 L${L - 1.500} 4.300`, TRIM[3], 1.100); });
export const lantern = {
  ...shared, trousers: NIGHT, boot: NIGHT, top: WHITE,
  far: { sleeve: COAT, hand: NIGHT, cuff: cuffFur(WHITE, plate), weapon: frostBow },
  near: { sleeve: COAT, hand: NIGHT, cuff: cuffFur(WHITE, plate), shoulder(p, x, y) { crystal(p, x - 7, y - 1, 13, 3.4, -1.05); crystal(p, x - 3, y - 4, 15, 3.8, -0.55); pad(p, x, y, NIGHT, TRIM[3]); } },
  back: (p, w) => coatTails(p, w * 1.2, COAT, WHITE[2], TRIM[3]),
  torso(p) { coat(p, COAT, true); collar(p, WHITE); gem(p, 4, -22, 3.600, 4.200, ICE, 1); },
  head(p, w, mood) { visage(p, mood, 1); badgerHood(p, w); },
};
export { frostBow as crossbow };
