// The Drowned Bell: old bronze from a sunken tower, and the cold thing that lives in it. Drawn like the other beasts (see beasts.js).
// m.state: '' as always, 'shell' with plates of stone over the bronze, 'open' broken open, with the cold light coming out.
import { link, oval, press } from './beast-kit.js';

const BRONZE = ['#2e1c26', '#6c4a34', '#a67c3c', '#dcb250', '#fff0a8'];
const GREEN = ['#1c4a48', '#2c766c', '#48a48c', '#7ed0a8', '#c8f4cc'];
const DEEP = ['#08182e', '#0f3450', '#1a5e7a', '#2f98aa', '#9cf4e8'];
const PLATE = ['#232a44', '#46527a', '#6f7fa4', '#a3b4cc', '#e8f4f8'];
const SHELL = ['#5a3a50', '#a8807e', '#d8b4a0', '#fbe8d0', '#ffffff'];
const COLD = '#6ff6ea';

const BODY = 'M-13 -66 C-9 -73 9 -73 13 -66 C18 -57 19 -46 21 -35 C23 -25 28 -20 34 -15 C36 -12 35 -9 32 -8 L27 -11 L23 -5 L17 -9 L11 -3 L5 -8 L-1 -2 L-7 -8 L-13 -3 L-18 -9 L-24 -5 L-28 -11 L-33 -8 C-36 -9 -36 -12 -34 -15 C-28 -20 -23 -25 -21 -35 C-19 -46 -18 -57 -13 -66 Z';

function hand(p, x, y, s, turn) { // of water, its fingers end in claws of ice. It points to the left
  p.at(x, y, turn, () => {
    for (const [a, long, by] of [[0.5, 14, 0], [0.08, 17, 0], [-0.36, 15, 0], [-1.25, 9, 2]]) p.at(by, 0, a, () => {
      const d = `M-3 -3.600 C${-long * 0.6} -5.600 ${-long} -3 ${-4 - long} 3.600 C${-long} 1.600 ${-long * 0.6} 2.600 -3 3.600 Z`;
      p.cel(d, DEEP, { w: 0.9, sh: `M0 1 L${-6 - long} 1 V6 H0 Z`, inside: () => p.fill(`M${-long * 0.72} -8 L${-long * 0.62} 6 H${-8 - long} V-8 Z`, '#d8fffa') });
    });
    p.cel('M9 -5 C4 -8 -4 -8 -7 -4 C-9 0 -7 5 -3 6 C2 7 6 6 9 5 Z', DEEP, { sh: 'M-8 2 C-2 4 4 2 10 -1 V8 H-8 Z', hi: oval(-2, -4, 2.800, 1.400) });
  }, s);
}

export function drownedBell(p, m) {
  const out = Math.max(0, m.arm), back = Math.max(0, -m.arm);
  // ---------- the water it stands in, and its arms ----------
  p.cel('M-28 -14 C-33 -6 -40 -2 -46 1 C-38 3 -34 0 -30 1 C-27 4 -22 4 -18 1 C-13 5 -7 5 -2 1 C3 5 9 5 14 1 C18 4 24 4 28 1 C33 0 38 3 46 1 C39 -2 33 -6 28 -14 Z', DEEP, {
    sh: 'M4 -14 C12 -8 10 0 6 6 H48 V-14 Z', deep: 'M-30 -15 H30 L27 -8 C10 -4 -10 -4 -27 -8 Z',
    inside: () => { p.line('M-34 -2 C-26 -4 -24 0 -18 -2 M-12 0 C-6 -4 -2 0 4 -2 M12 -1 C18 -4 22 0 30 -2', DEEP[4], 1.100); p.fill(oval(-21, -7, 1.800), COLD); p.fill(oval(17, -6, 1.400), COLD); },
  });
  const far = [41 - out * 3, -17 - back * 13 + m.sq];
  link(p, 23, -16, ...far, 8, DEEP, 27); p.at(...far, 0, () => hand(p, 0, 0, 1, -0.35 + back * 0.7), -0.78, 0.78);

  const near = [-40 - out * 11, -15 - back * 21 - out * 9 + m.sq]; // both arms come out from under the rim
  link(p, -21, -10, ...near, 10, DEEP, 37); hand(p, ...near, 0.95, -0.35 + back * 1.1 + out * 0.25);

  press(p, m, () => {
    // ---------- the crown, and a chain that broke ----------
    p.cel('M-9 -68 C-13 -84 13 -84 9 -68 L4 -69 C6 -78 -6 -78 -4 -69 Z', BRONZE, { sh: 'M1 -84 H14 V-66 H4 L5 -76 Z' });
    for (const [x, y, a] of [[8, -80, 0.5], [13, -76, 1.2]]) p.at(x, y, a, () => { p.line('M-3 0 a3 4.200 0 1 0 6 0 a3 4.200 0 1 0 -6 0 Z', PLATE[0], 3.200); p.line('M-3 0 a3 4.200 0 1 0 6 0 a3 4.200 0 1 0 -6 0 Z', PLATE[2], 1.600); });
    // ---------- the bronze ----------
    p.cel(BODY, BRONZE, {
      sh: 'M5 -76 C13 -56 9 -34 16 -22 C20 -15 22 -10 20 0 H40 V-76 Z', deep: 'M12 -74 C18 -54 17 -36 25 -23 C29 -17 31 -12 30 0 H42 V-76 Z', hi: 'M-13 -60 C-11 -66 -8 -68 -5 -69 C-9 -58 -11 -46 -14 -34 C-16 -28 -19 -23 -23 -20 C-18 -32 -17 -48 -13 -60 Z',
      inside() {
        for (const [x, y, w, h] of [[-3, -72, 5, 14], [9, -71, 5, 22], [17, -42, 4, 16], [-19, -40, 3, 14]]) p.fill(`M${x - w} ${y} H${x + w} C${x + w * 0.6} ${y + h * 0.4} ${x + w * 0.7} ${y + h * 0.7} ${x} ${y + h} C${x - w * 0.6} ${y + h * 0.7} ${x - w * 0.3} ${y + h * 0.4} ${x - w} ${y} Z`, x > 6 ? GREEN[1] : GREEN[2]);
        for (const [y, w] of [[-60, 18], [-57, 19]]) p.line(`M${-w} ${y} Q0 ${y + 6} ${w} ${y}`, BRONZE[1], 1.300);
        p.line('M-36 -17 Q0 -6 36 -17', BRONZE[0], 2.600); p.line('M-36 -18 Q0 -7.500 36 -18', BRONZE[4], 1);
        p.line('M24 -30 q-4 3 -8 1 M23 -26 q-4 3 -7 1', BRONZE[0], 1);
      },
    });
    // ---------- the hole it tore, and what looks out ----------
    p.cel('M-22 -36 L-16 -41 L-17 -50 L-10 -47 L-5 -54 L0 -47 L7 -51 L7 -43 L14 -39 L9 -33 L11 -25 L4 -26 L-1 -20 L-6 -25 L-13 -21 L-14 -29 Z', ['#241420', DEEP[0], DEEP[0], '#0c2440', DEEP[1]], { w: 1.200, sh: 'M-24 -34 C-10 -28 4 -30 14 -40 V-18 H-24 Z' });
    for (const [x, s, way] of [[-11.5, 0.94, 1], [1.5, 1.060, -1]]) p.at(x, -37, 0, () => {
      if (m.out) return p.line('M-4 -4 L4 4 M4 -4 L-4 4', COLD, 2.400);
      const lid = way > 0 ? 'M-5.500 -5 L5 -1.500 C5 6 -5.500 7 -5.500 -5 Z' : 'M5.500 -5 L-5 -1.500 C-5 6 5.500 7 5.500 -5 Z';
      p.line(lid, '#1f8f9c', 2.200); p.fill(lid, COLD); p.fill(`M-4 1 H4 C3 4.500 -3 4.500 -4 1 Z`, '#ffffff');
      p.fill(oval(-0.8, 0.8, 1.300, 2.800), DEEP[0]);
    }, s);
    p.line('M-16.500 -45 L-7 -41 M8 -45 L-3 -41', BRONZE[0], 2.600);
    if (m.open && !m.out) p.cel('M-13 -28 L-9 -26 L-5 -29 L-1 -26 L4 -29 C3 -22 -9 -20 -13 -28 Z', [DEEP[0], COLD, COLD, COLD, '#fff'], { w: 0.8 }); else p.line(m.out ? 'M-9 -25 q4 -3 8 0' : 'M-11 -28 L-8 -26 L-5 -28 L-2 -26 L2 -28.500', COLD, 1.500);
    // ---------- what grew on it down there ----------
    p.cel('M10 -70 C17 -74 22 -66 21 -58 C26 -52 21 -46 24 -38 C18 -42 19 -48 17 -53 C18 -60 15 -66 10 -70 Z', ['#143c34', '#1f6448', '#349058', '#6cc060', '#c4ec84'], { w: 0.9, sh: 'M16 -72 C22 -62 18 -52 26 -38 H30 V-72 Z' });
    p.cel('M-14 -67 C-20 -66 -23 -60 -21 -55 C-25 -50 -23 -45 -25 -41 C-19 -44 -20 -50 -18 -54 C-19 -60 -17 -63 -14 -67 Z', ['#143c34', '#1f6448', '#349058', '#6cc060', '#c4ec84'], { w: 0.9 });
    for (const [x, y, s] of [[22, -14, 1], [27, -13, 0.8], [-27, -15, 0.95], [5, -68, 0.85]]) p.at(x, y, 0, () => { p.cel('M-4 2 L-2 -3.500 H2 L4 2 Z', SHELL, { w: 0.8, sh: 'M.5 -4 H5 V3 H1 Z' }); p.fill(oval(0, -3.200, 1.500, 0.8), DEEP[0]); }, s);

    if (m.state === 'shell') { // thick plates over everything but the eyes
      const plate = (d, sh, hi) => p.cel(d, PLATE, { sh, hi, w: 1.200 });
      plate('M-14 -63 L-8 -76 L8 -76 L16 -63 L9 -53 L0 -57 L-10 -52 Z', 'M3 -78 L6 -64 L2 -55 L18 -50 V-78 Z', 'M-11 -64 L-6 -73 L1 -73 L-3 -64 Z');
      plate('M13 -62 L22 -57 L27 -40 L25 -27 L13 -26 L13 -38 L10 -48 Z', 'M17 -63 L19 -44 L15 -25 H30 V-63 Z');
      plate('M-14 -61 L-22 -54 L-26 -38 L-24 -27 L-18 -25 L-18 -38 L-13 -49 Z', 'M-24 -34 L-15 -36 V-22 H-26 Z', 'M-15 -57 L-20 -52 L-23 -40 L-19 -44 Z');
      plate('M-26 -25 L-13 -21 L-3 -19 L-4 -4 L-20 -1 L-39 -8 Z', 'M-36 -8 L-12 -10 L-4 -18 V2 H-38 Z', 'M-24 -22 L-14 -19 L-19 -15 L-28 -16 Z');
      plate('M-1 -19 L13 -24 L27 -26 L39 -8 L20 -1 L-1 -4 Z', 'M12 -25 L16 -12 L4 -2 L22 2 L42 -6 V-28 Z', 'M2 -17 L11 -20 L12 -16 L3 -13 Z');
      for (const [x, y, a, l] of [[0, -74, 0, 11], [21, -52, 0.8, 10], [-21, -49, -0.8, 10], [28, -20, 1.100, 10], [-29, -17, -1.100, 10]]) p.at(x, y, a, () => p.cel(`M-4 2 L0 ${-l} L4 2 Z`, SHELL, { w: 0.9, sh: `M.6 3 V${-l - 1} L6 3 Z` }));
    }
    if (m.state === 'open') { // a wide crack from the crown to the rim
      const crack = 'M3 -71 L11 -63 L8 -55 L18 -46 L15 -37 L22 -27 L17 -17 L23 -8 L16 -5 L11 -15 L16 -26 L10 -36 L13 -45 L4 -54 L6 -62 L-1 -71 Z';
      p.line(crack, BRONZE[0], 3.400); p.line(crack, '#1f9cab', 1.600); p.fill(crack, COLD); p.fill('M4 -67 L8.500 -62 L6 -54.500 L15.500 -45.500 L12.500 -36.500 L19 -26.500 L14 -16 L18 -8 L13 -16 L17.500 -26 L11.500 -36.500 L14 -45 L5 -54 L7 -62 Z', '#ffffff');
      p.line('M10 -61 L15 -64 M5 -54 L0 -56 M12 -28 L7 -20 M21 -25 L27 -23 M11 -15 L4 -12', BRONZE[0], 1.500);
    }
  });
}
