// The Drowned Bell: old bronze from a sunken tower, and the cold thing that lives in it. Drawn like the other beasts (see beasts.js).
// m.state: '' as always, 'shell' with plates of stone over the bronze, 'open' broken open, with the cold light coming out.
import { oval, press } from './beast-kit.js';
import { dot, groove, grooves, pits, rivet, shine } from './fine.js';
import { jointed } from './fine-meadow-parts.js';
import { BRONZE, COLD, DEEP, barnacle, chain, crackOpen, hand, ICY, kelp, mussel, patina, rope, seaStar, stonePlates } from './fine-bell-parts.js';

const BODY = 'M-13 -66 C-9 -73 9 -73 13 -66 C18 -57 19 -46 21 -35 C23 -25 28 -20 34 -15 C36 -12 35 -9 32 -8 L27 -11 L23 -5 L17 -9 L11 -3 L5 -8 L-1 -2 L-7 -8 L-13 -3 L-18 -9 L-24 -5 L-28 -11 L-33 -8 C-36 -9 -36 -12 -34 -15 C-28 -20 -23 -25 -21 -35 C-19 -46 -18 -57 -13 -66 Z';
const HOLE = 'M-22 -36 L-16 -41 L-17 -50 L-10 -47 L-5 -54 L0 -47 L7 -51 L7 -43 L14 -39 L9 -33 L11 -25 L4 -26 L-1 -20 L-6 -25 L-13 -21 L-14 -29 Z';
// A band that runs around the bronze: a dark groove, the raised metal, and light on its upper edge.
const band = (p, x, y, sag, w) => {
  p.line(`M${-x} ${y + w * 0.7} Q0 ${y + sag + w * 0.7} ${x} ${y + w * 0.7}`, BRONZE[0], w); p.line(`M${-x} ${y} Q0 ${y + sag} ${x} ${y}`, BRONZE[2], w); p.line(`M${-x} ${y - w * 0.25} Q0 ${y + sag - w * 0.25} ${x * 0.3} ${y + sag * 0.45 - w * 0.25}`, BRONZE[4], w * 0.4);
};

function water(p) { // what it stands in
  p.cel('M-28 -14 C-33 -6 -40 -2 -46 1 C-38 3 -34 0 -30 1 C-27 4 -22 4 -18 1 C-13 5 -7 5 -2 1 C3 5 9 5 14 1 C18 4 24 4 28 1 C33 0 38 3 46 1 C39 -2 33 -6 28 -14 Z', DEEP, {
    sh: 'M4 -14 C12 -8 10 0 6 6 H48 V-14 Z', deep: 'M-30 -15 H30 L28 -7 C10 -2 -10 -2 -28 -7 Z',
    inside() {
      shine(p, -6, -4, 24, '111,246,234', 0.4);
      grooves(p, [[-40, 0, -32, -5, -27, -9, 0.9], [38, 0, 32, -4, 28, -9, 0.9], [-22, 1, -20, -3, -22, -7, 0.7], [20, 1, 21, -3, 20, -6, 0.7]], DEEP[1], DEEP[4]);
      p.line('M-36 -.5 C-31 -3 -28 -1 -24 -1.500 M-14 1 C-10 -2 -6 0 -3 -1 M6 1 C10 -2 14 1 18 -1.500 M27 -1 C31 -3 34 -1 38 -.500', DEEP[4], 0.9);
      p.line('M-30 -4.500 C-27 -6 -24 -4 -21 -5 M-10 -2.800 C-7 -4 -5 -2.500 -2 -3.200 M23 -4.500 C26 -6 28 -4.500 31 -5', ICY[2], 0.6);
      for (const [x, y, r] of [[-21, -8, 1.500], [17, -5.500, 1.200], [2, -3.500, 0.8], [-33, -2.500, 0.8], [30, -7, 0.9]]) { p.line(dot(x, y, r), DEEP[4], 0.5); p.fill(dot(x - r * 0.3, y - r * 0.4, r * 0.35), '#ffffff'); }
    },
  });
}

function bronze(p) {
  p.cel(BODY, BRONZE, {
    sh: 'M5 -76 C13 -56 9 -34 16 -22 C20 -15 22 -10 20 0 H40 V-76 Z', deep: 'M12 -74 C18 -54 17 -36 25 -23 C29 -17 31 -12 30 0 H42 V-76 Z', hi: 'M-13 -60 C-11 -66 -8 -68 -5 -69 C-8 -58 -11 -46 -14 -34 C-16 -28 -20 -22 -25 -18.500 C-18 -30 -17 -48 -13 -60 Z',
    inside() {
      p.fill('M-40 -13 Q0 -2 40 -13 V2 H-40 Z', 'rgba(74,40,44,.3)'); // the rim turns away below
      // Green rust runs down from under the bands, the way the water ran.
      patina(p, 'M-9 -74 L-1 -74 C1 -68 -1 -64 -2 -60 C-3 -58 -4 -60 -5 -63 C-7 -60 -8 -64 -8 -67 Z', [[-5, -69, 0.9], [-3, -65, 0.7]]);
      patina(p, 'M10 -58 C13 -56 17 -57 20 -58 L22 -40 C20 -37 19 -41 18 -45 C17 -38 15 -34 14 -39 C14 -46 12 -48 11 -52 Z', [[15, -53, 1], [18, -49, 0.8], [15, -44, 0.7]]);
      patina(p, 'M-24 -28 C-20 -25 -18 -27 -16 -24 C-16 -19 -18 -14 -20 -18 C-22 -14 -25 -17 -28 -19 Z', [[-21, -23, 0.9], [-24, -20, 0.7]]);
      patina(p, 'M8 -21 C13 -19 18 -23 23 -25 L31 -18 C29 -13 26 -13 24 -16 C22 -11 19 -10 18 -15 C15 -11 13 -12 12 -16 C10 -15 8 -18 8 -21 Z', [[14, -18, 0.8], [21, -19, 1], [26, -18, 0.8]]);
      patina(p, 'M-13 -13 C-9 -11 -5 -12 -1 -11 C-1 -7 -4 -4 -5 -8 C-7 -5 -9 -8 -10 -10 Z', [[-7, -10.500, 0.7]]);
      // The band above: little lanterns, one next to the other, worn down by the sea.
      for (const [x, y] of [[-12.500, -58.500], [-7, -57.300], [-1, -56.700], [5, -57], [11, -58.200]]) { p.fill(`M${x - 1.900} ${y} L${x} ${y - 2.200} L${x + 1.900} ${y} L${x} ${y + 2.200} Z`, BRONZE[1]); p.line(`M${x - 1.800} ${y - 0.300} L${x} ${y - 2.400} L${x + 1.200} ${y - 1}`, x < 4 ? BRONZE[4] : BRONZE[3], 0.6); p.fill(dot(x, y, 0.6), BRONZE[3]); }
      band(p, 19, -63.500, 6, 1.700); band(p, 20, -56, 6, 1.700);
      // The band below: waves.
      for (const x of [-26, -19.500, -13, -6.500, 0, 6.500, 13, 19.500, 26]) { const y = -13.600 - x * x * 0.0076; p.line(`M${x - 3} ${y + 1.300} C${x - 1.500} ${y + 1.200} ${x - 1.500} ${y - 1.600} ${x + 0.5} ${y - 1.500} C${x + 2} ${y - 1.300} ${x + 1.600} ${y + 0.6} ${x + 0.3} ${y + 0.2}`, BRONZE[1], 0.9); if (x < 12) p.line(`M${x - 2.200} ${y - 0.2} C${x - 1.400} ${y - 1.800} ${x - 0.6} ${y - 2.300} ${x + 0.6} ${y - 2.200}`, BRONZE[4], 0.45); }
      band(p, 34, -22.500, 11.500, 1.500); band(p, 38, -17.500, 12, 2);
      // Dents, scratches, a crack in the rim.
      grooves(p, [[-16, -8, -14, -6, -13, -3, 0.8], [24, -31, 20, -28, 16, -29, 0.9], [24, -28, 21, -26, 18, -26, 0.7], [5, -7, 6, -10, 9, -11, 0.8], [10, -68, 12, -65, 12, -62, 0.7], [-26, -11, -24, -9, -24, -6, 0.7]], BRONZE[0], BRONZE[4]);
      pits(p, [[-12, -52, 0.8], [12, -33, 0.8], [-17.500, -33, 0.7], [3, -67, 0.8], [15, -62, 0.7], [-29, -13, 0.8], [1, -6, 0.7], [27, -13, 0.7], [-10, -66, 0.6]], BRONZE[1], BRONZE[4]);
      // Wet: the sky on the left, and the cold water from below on the right.
      p.line('M-12.500 -63.500 C-15.500 -56 -16.500 -48 -17.700 -41', '#fffbe0', 1.500); p.line('M-18.700 -36 C-19.500 -31 -21 -28 -23.500 -24.500', '#fffbe0', 1.100); p.line('M-8 -69.500 C-5 -71 -1 -71.200 2 -70.800', '#fffbe0', 0.9);
      p.line('M17.500 -52 C19 -44 19.500 -34 23.500 -26 C26 -22 29 -18.500 32.500 -15.500', 'rgba(111,246,234,.6)', 0.9);
    },
  });
}

function face(p, m) { // what looks out of the hole
  p.at(0.7, 1, 0, () => p.line(HOLE, BRONZE[4], 1.600)); // the torn edge catches the light
  p.cel(HOLE, ['#241420', DEEP[0], DEEP[0], '#0a1c38', DEEP[1]], { w: 1.150, sh: 'M-24 -34 C-10 -28 4 -30 14 -40 V-18 H-24 Z', inside() {
    if (!m.out) { shine(p, -11.500, -36, 11, '47,152,170', 0.55); shine(p, 1.500, -36, 12, '47,152,170', 0.55); }
    p.line('M-14 -44 C-11 -47 -9 -45 -6 -50 M4 -47 C1 -45 -1 -47 -4 -45 M8 -39 C10 -37 9 -34 6 -30 M-16 -36 C-17 -33 -14 -31 -12 -27', DEEP[2], 0.7); // it is water, too
  } });
  for (const [d, sh] of [['M13.500 -39.300 L9 -33 L13.500 -31.500 L20.500 -34.500 Z', 'M9 -33 L21 -35 L14 -29 Z'], ['M7 -51 L7 -43 L10.500 -44 L14 -49.500 Z', 'M8 -43 L10 -48 L15 -50 L11 -42 Z'], ['M-1 -20 L4 -26 L6 -22 L2.500 -14.800 Z', 'M1 -19 L6.500 -23 L2 -13 Z']]) p.cel(d, BRONZE, { w: 0.8, sh }); // bent outwards
  for (const [x, s, way] of [[-11.5, 0.98, 1], [1.5, 1.1, -1]]) p.at(x, -37, 0, () => {
    if (m.out) { p.line('M-4 -3.500 L4 4 M4 -3.500 L-4 4', DEEP[2], 4); return p.line('M-4 -3.500 L4 4 M4 -3.500 L-4 4', COLD, 1.900); }
    p.at(0, 0, 0, () => {
      const lid = 'M-6.400 -6 L5.200 -1.800 C5.600 6.600 -6 8 -6.400 -6 Z';
      shine(p, 0, 1, 9, '111,246,234', 0.4); p.line(lid, '#06303f', 2.600);
      p.cel(lid, ['#1a8794', '#1a8794', '#2bc4c4', COLD, '#ffffff'], { w: 0.5, sh: 'M-7 -7 L6 -2.500 V.3 L-7 -3.500 Z', inside() {
        p.fill('M-5 2.500 C-2 1 2 1 5 2 C4 7 -4 7 -5 2.500 Z', '#d8fffa'); p.line('M-4.500 .5 L-2.600 1 M4 .2 L2.400 1 M-3.200 4.200 L-1.800 3 M2.800 3.800 L1.600 2.900', '#1a8794', 0.6);
        const g = -0.8 * way; p.fill(oval(g, 0.9, 2.200, 3.700), 'rgba(26,135,148,.55)'); p.fill(`M${g} -3.200 C${g + 2} -.5 ${g + 1.700} 2.700 ${g} 4.600 C${g - 1.700} 2.700 ${g - 2} -.5 ${g} -3.200 Z`, DEEP[0]);
        p.fill(dot(g - 1.900 * way, -0.9, 1.100), '#ffffff'); p.fill(dot(g + 1.700 * way, 2.600, 0.6), '#ffffff');
      } });
      p.cel('M-10.500 -10.500 L-5 -8.900 L-2 -9 L6.600 -3.900 L5.600 -1.300 L-6.600 -5.600 Z', BRONZE, { w: 0.9, sh: 'M-10 -8.500 L-3 -6 L7 -2.500 V1 H-9 Z', hi: 'M-7.500 -8.900 L-2.500 -8.200 L2 -5.600 L1 -5.500 Z', inside: () => groove(p, [-7, -7, -1, -5.800, 4, -3, 0.6], BRONZE[1]) }); // brows of torn metal
    }, way, 1);
  }, s);
  if (m.out) return p.line('M-12 -26 q2.500 -3 5 0 q2.500 3 5 0 q2 -2.500 4 -.5', COLD, 1.600);
  if (!m.open) p.line('M-13.300 -32 C-14 -29.500 -13 -28.500 -13.400 -26', COLD, 0.8); // a tear of cold light
  const jaw = m.open ? 'M-14 -29.500 C-9 -27.500 -1 -27.500 5.500 -30.500 C6 -24 0 -20.800 -4 -20.800 C-9 -20.800 -14 -23.500 -14 -29.500 Z' : 'M-13 -29 C-9 -27.300 -1 -27.300 4.500 -29.800 C4 -26 0 -24 -4 -24 C-8 -24 -12 -25.500 -13 -29 Z';
  p.cel(jaw, ['#06303f', '#1a8794', '#1a8794', '#2bc4c4', '#fff'], { w: 0.9, inside() {
    if (m.open) shine(p, -4, -22, 8, '216,255,250', 0.95);
    const teeth = m.open ? [[-11.500, 4.400], [-8, 2.900], [-4.500, 4], [-1, 2.900], [2.800, 4.600]] : [[-10.500, 3], [-7, 2.500], [-3.700, 3.300], [-0.4, 2.500], [2.600, 2.900]];
    for (const [x, l] of teeth) { p.fill(`M${x - 2} -31 H${x + 2} L${x + 0.2} ${-27.900 + l} Z`, '#06303f'); p.fill(`M${x - 1.500} -31 H${x + 1.500} L${x + 0.1} ${-28.700 + l} Z`, '#f0fffd'); }
    if (m.open) for (const x of [-7.500, -3, 0.5]) p.fill(`M${x - 1.200} -20 H${x + 1.200} L${x} -23.500 Z`, '#f0fffd');
  } });
}

export function drownedBell(p, m) {
  const out = Math.max(0, m.arm), back = Math.max(0, -m.arm);
  const flow = (l, low) => { p.line(`M0 ${-low * 1.600} C${l * 0.3} ${-low * 2.600} ${l * 0.6} ${-low * 0.6} ${l} ${-low * 1.500}`, DEEP[4], 0.8); p.line(`M1 ${low * 1.200} C${l * 0.4} ${low * 0.2} ${l * 0.7} ${low * 1.800} ${l} ${low * 0.8}`, DEEP[1], 0.7); p.line(dot(l * 0.55, low * 0.4, 0.9), ICY[2], 0.5); };
  p.ctx.save(); p.ctx.clip(new Path2D('M-99 -199 H99 V-1 H-99 Z')); // their elbows are under the water
  const far = [41 - out * 3, -17 - back * 13 + m.sq];
  jointed(p, 23, -16, ...far, 9, DEEP, 27, flow);
  const near = [-40 - out * 11, -15 - back * 21 - out * 9 + m.sq]; // both arms come out from under the rim
  jointed(p, -21, -10, ...near, 11, DEEP, 37, flow); p.ctx.restore(); water(p);
  p.at(...far, 0, () => hand(p, 0, 0, 1, -0.35 + back * 0.7), -0.78, 0.78); hand(p, ...near, 0.95, -0.35 + back * 1.1 + out * 0.25);
  press(p, m, () => {
    // ---------- the crown, a chain that broke, and the rope that could not hold it ----------
    p.cel('M-9 -68 C-13 -84 13 -84 9 -68 L4 -69 C6 -78 -6 -78 -4 -69 Z', BRONZE, { sh: 'M1 -84 H14 V-66 H4 L5 -76 Z', hi: 'M-9 -72 C-9 -77 -6 -79.500 -2 -79.800 L-2.500 -78 C-5.500 -77.500 -7.500 -75 -7.700 -71 Z', inside() { grooves(p, [[-10, -73, -8, -73.500, -5, -72.500, 0.7], [-7, -78.500, -5.500, -77, -4.500, -75, 0.6], [7, -78.500, 5.500, -77, 4.500, -75, 0.7]], BRONZE[0], BRONZE[4]); patina(p, 'M1 -82 L8 -80 C9 -77 6 -76 5 -77 C3 -75 1 -77 1 -82 Z', [[4, -78.500, 0.6]]); } });
    chain(p);
    kelp(p, 'M10 -70 C17 -74 22 -66 21 -58 C26 -52 21 -46 24 -38 C18 -42 19 -48 17 -53 C18 -60 15 -66 10 -70 Z', [[11, -70, 19, -68, 19, -57], [19, -57, 20.500, -49, 22.500, -41]], 1);
    kelp(p, 'M-14 -67 C-20 -66 -23 -60 -21 -55 C-25 -50 -23 -45 -25 -41 C-19 -44 -20 -50 -18 -54 C-19 -60 -17 -63 -14 -67 Z', [[-14.500, -66.500, -20, -63, -19.500, -55], [-19.500, -55, -21.500, -49, -23.500, -43]], -1);
    bronze(p);
    face(p, m);
    rope(p, [-12.500, -67.500, -6, -63.500, 6, -63.500, 12.500, -67.500], 3); rope(p, [-11, -70, -5, -66.500, 5, -66.500, 11, -70], 2.800);
    // ---------- what grew on it down there ----------
    if (m.state !== 'open') { rope(p, [11, -67, 14, -61, 10.500, -57, 14, -50], 2.600, true); }
    rivet(p, 11.300, -67.300, 2.300, ['#38221c', '', '#8a6238', '#c49a58', '#f2dca0']); // the knot
    if (m.state !== 'shell') {
      seaStar(p, 19, -25.500, 1, 0.3);
      for (const [x, y, s, a] of [[-31, -14.500, 0.75, -0.3], [-26.500, -14, 1.050, 0], [27, -12.500, 1, 0.15], [31.500, -12.500, 0.7, 0.35], [-4.500, -70.500, 0.75, -0.1]]) barnacle(p, x, y, s, a);
      mussel(p, 9.500, -10, 0.9, -0.5); mussel(p, 12.500, -9.500, 0.8, 0.3);
    } else stonePlates(p);
    if (m.state === 'open') crackOpen(p);
    if (m.state !== 'shell') for (const [x, y, r] of [[-24, -6.500, 0.9], [-1, -1.500, 1.100], [11, -2, 0.9], [22.500, -4, 0.9]]) { p.fill(`M${x} ${y - r * 1.500} C${x + r * 1.500} ${y + r * 0.5} ${x + r} ${y + r * 1.700} ${x} ${y + r * 1.700} C${x - r} ${y + r * 1.700} ${x - r * 1.500} ${y + r * 0.5} ${x} ${y - r * 1.500} Z`, ICY[2]); p.fill(dot(x - r * 0.3, y + r * 0.6, r * 0.35), '#ffffff'); } // it still drips
  });
}
