// Two bosses of the night with fine detail: the Night Flapper and the Soot Mother. Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { BAT, BONE, EMBER, GOLD, NIGHT, SOOT, oval } from './beast-kit.js';
import { dot, groove, grooves, pits, shine } from './fine.js';
import { fang, fineWing, fur, spread } from './fine-parts.js';

const star = (p, x, y, r, color = '#fff2b0') => p.fill(`M${x} ${y - r} L${x + r * 0.26} ${y - r * 0.26} L${x + r} ${y} L${x + r * 0.26} ${y + r * 0.26} L${x} ${y + r} L${x - r * 0.26} ${y + r * 0.26} L${x - r} ${y} L${x - r * 0.26} ${y - r * 0.26} Z`, color);
// Feet with claws that hang down.
const feet = (p, places, cols, s) => { for (const x of places) p.at(x, 18, 0.1, () => { for (const k of [-3.500, 0, 3.500]) fang(p, k, 2, 6, 1.400, 0.18); p.cel('M-6 3 C-7 -5 6 -5 6 3 C4 5.500 -4 5.500 -6 3 Z', cols, { w: 0.9, sh: 'M1 -5 H8 V6 H-1 Z', inside: () => p.line('M-1.700 1 V4.500 M1.900 1 V4.500', cols[0], 0.7) }); }, s); };

export function nightFlapper(p, m) { // the night sky with teeth
  p.at(0, -37, m.lean, () => {
    const up = m.arm < 0 ? 15 : m.arm > 0.5 ? -9 : m.sq ? -4 : 7;
    const skin = ['#1a0c40', '#33207a', '#5a3aa8', '#8a62d0', '#d8c0ff'];
    const sky = () => { // its wings are a piece of the sky
      shine(p, 24, -6 - up * 0.7, 15, '255,170,230', 0.32);
      const at = [[9, -4 - up * 0.5], [16, -11 - up * 0.8], [20, -2 - up * 0.5], [28, -9 - up], [30, 0 - up * 0.5]];
      p.line(`M${at.map((q) => q.join(' ')).join(' L')}`, 'rgba(255,242,176,.5)', 0.5);
      for (const [i, [x, y]] of at.entries()) star(p, x, y, i % 2 ? 2.600 : 1.800, i % 2 ? '#fff2b0' : '#ffffff');
      for (const [x, y] of [[13, 1], [24, 2 - up * 0.3], [25, -14 - up], [6, 2]]) p.fill(dot(x, y, 0.55), '#e8dcff');
    };
    for (const [x, f] of [[13, 1], [-12, -1]]) fineWing(p, x, 0, up, f, NIGHT, skin, 1.12, sky);
    p.cel('M3 14 C10 19 15 27 11 35 C10 33 8.500 32 7.500 32.500 C7 34 6 36 4 37.500 C1 31 -2 24 -3 16 Z', NIGHT, { sh: 'M6 14 C10 22 9 30 5 38 H16 V14 Z', inside: () => { grooves(p, [[2, 18, 5, 25, 5, 33, 0.7], [6, 19, 10, 26, 9.500, 31, 0.6]], NIGHT[1], NIGHT[4]); } });
    feet(p, [-7, 7], NIGHT, 0.74);
    for (const [x, a] of [[-9, -0.26], [10, 0.32]]) p.at(x, -12, a, () => {
      p.cel('M-7.500 3 C-9 -9 -5 -20 .5 -27 C2 -22 3.500 -19 5 -16.500 C7.500 -11 8.500 -4 7.500 3 Z', NIGHT, { sh: 'M1.500 -28 C5 -17 6 -8 4 4 H11 V-28 Z', hi: 'M-6.500 -4 C-6 -12 -3.500 -18 0 -23.500 L.2 -21 C-2.500 -15.500 -4.500 -10 -5 -4 Z' });
      p.cel('M-4 2 C-4.500 -7 -2 -14 .8 -19 C3 -13 4.800 -6 4 2 Z', skin, { w: 0.7, sh: 'M-5 2 C-5 -7 -2 -14 1 -20 C0 -12 -1.500 -5 -1 3 Z', inside: () => p.line('M3.500 -2 L.5 0 M3.300 -6 L.8 -4 M2.500 -10 L.8 -8', skin[1], 0.6) });
    });
    p.cel('M-19 2 C-20 -11 -11 -18 1 -18 C13 -18 21 -10 20 3 L24 6 L19.500 7.300 L21.500 11.500 L17 11 L16.500 16 L12.500 13.500 L10 19 L7 15.500 L4.500 19 L2 15.500 L-1 21 L-3.500 15.500 L-6.500 18.500 L-8 14.500 L-12 18 L-12.500 12.500 L-17.500 13.500 L-16.500 9 L-21 9 L-18 6 L-23 4.500 Z', NIGHT, {
      sh: 'M7 -20 C16 -10 16 6 6 20 H26 V-20 Z M-20 11 C-8 16 8 16 22 8 V22 H-20 Z', deep: 'M15 -18 C21 -6 20 8 12 21 H27 V-18 Z',
      inside() {
        const lie = (x) => (-x - 1) * 0.022;
        fur(p, [...spread(-17, 20, -13, 14, 5.800, 4.400, 0.82, lie)], [NIGHT[0], '#223080', '#36499e', '#5676ce', '#9cbcff']);
        p.fill('M8 -20 C19 -11 19 7 9 22 H27 V-20 Z', 'rgba(12,12,60,.42)');
        shine(p, 0, -18, 15, '255,226,130', 0.5);
        for (const [x, y, s] of [[15, -5, 1.700], [18, 3, 1.100], [13, 6, 0.9], [16.500, 9.500, 1.300]]) star(p, x, y, s, '#e8f0ff');
      },
    });
    // A face as pale as moonlight, in the shape of a heart.
    p.cel('M-2.500 -7 C-7 -13 -18 -11 -18.300 -2 C-18.500 6 -10 12.500 -2.500 14.500 C6 12.500 14 6 13.500 -2 C13 -11 2 -13 -2.500 -7 Z', ['#1a2468', '#3c50a4', '#7e9ae0', '#b4ccfa', '#eef4ff'], { w: 0.9, sh: 'M4 -12 C11 -4 9 7 -2 15 H16 V-12 Z', deep: 'M10 -12 C15 -2 11 9 2 14 H16 V-12 Z', inside() { for (let i = 0; i < 9; i++) p.line(`M${-16.800 + i * 0.5} ${1 + i * 1.200} L${-14.600 + i * 0.6} ${0.6 + i * 1.100} M${12.800 - i * 0.7} ${1 + i * 1.200} L${10.600 - i * 0.7} ${0.6 + i * 1.100}`, '#5c78c8', 0.6); } });
    // Its own face: two moons that never blink, a small beak of a nose, two needles for teeth.
    for (const [x, s] of [[-9.700, 0.96], [5, 1.040]]) p.at(x, -1.500, 0, () => {
      p.fill(dot(0, 0, 6.900), '#0b0e30');
      if (m.out) return p.line('M-3.300 -3.300 L3.300 3.300 M3.300 -3.300 L-3.300 3.300', '#ffe27a', 2);
      p.fill(dot(0, 0, 5.900), '#c98a1c'); p.fill(dot(0, 0.2, 5.300), '#ffd65a'); p.fill('M-4.900 1.800 C-2.500 6.300 2.700 6.300 4.900 1.800 C2.500 3.900 -2.500 3.900 -4.900 1.800 Z', '#fff6c0');
      for (let i = 0; i < 9; i++) p.at(0, 0, i * 0.7, () => p.line('M0 -5 V-3.700', '#c98a1c', 0.5));
      p.fill('M-.8 -3.200 C1.900 -2 1.900 2 -.8 3.200 C.2 1.300 .2 -1.300 -.8 -3.200 Z M-.8 -3.200 C-2.600 -1.500 -2.600 1.500 -.8 3.200 C1 1.500 1 -1.500 -.8 -3.200 Z', '#140c30'); p.fill(dot(-2.300, -2.200, 1.300), '#ffffff'); p.fill(dot(2.200, 2.200, 0.6), '#ffffff');
    }, s);
    p.cel('M-18.500 -7.500 L-15 -10.500 L-10 -10 L-4.500 -6 L-2.500 -2.500 L-.5 -6 L5 -10 L11 -10.800 L15 -7.500 L9.500 -7.500 L4 -5.500 L-.5 -.5 L-2.500 2 L-4.500 -.5 L-8 -5.200 L-13 -7.200 Z', NIGHT, { w: 0.8, sh: 'M-19 -7 L-10 -7.500 L-2.500 -.5 L4 -7 L16 -8 V3 H-19 Z', inside: () => p.line('M-14 -9 L-10.500 -8.300 M11 -9.500 L6.500 -8.500 M-7.500 -7 L-5 -4.500 M2.500 -7 L.3 -4.300', NIGHT[4], 0.5) }); // the brow is one with the nose
    if (m.out) p.line('M-6.500 9 C-5 7.300 -3.500 9.300 -2 7.800 C-.8 7 .5 8.800 1.800 8', '#141a50', 1.300);
    else if (m.open) { p.cel('M-8.500 6.500 C-5 5 0 5 3.500 6.300 C4 10.500 1.500 14.500 -2.500 14.500 C-6.500 14.500 -9 11 -8.500 6.500 Z', ['#0b0e30', '#2a0c40', '#2a0c40', '#2a0c40', '#fff'], { w: 1, inside: () => { p.fill(oval(-2.500, 14.500, 3.300, 2.500), '#c05aa8'); } }); fang(p, -6, 6, 6.500, 1.300, 0); fang(p, 1, 5.800, 6.500, 1.300, 0); fang(p, -4, 5.500, 2, 0.8); fang(p, -1, 5.500, 2, 0.8); }
    else { p.line('M-8.500 7.500 C-6 6 -4.200 6 -2.500 7.300 C-.8 6 1.300 6 3.700 7.300', '#141a50', 1.400); fang(p, -6.200, 6.600, 5, 1.100); fang(p, 1.300, 6.400, 5, 1.100); }
    // The moon it wears.
    shine(p, 0, -24, 21, '255,226,130', 0.45);
    p.cel('M-6 -13 C-17 -17 -18 -31 -6 -35.500 C-11 -29 -9 -21 0 -20 C9 -21 11 -29 6 -35.500 C18 -31 17 -17 6 -13 C2 -11 -2 -11 -6 -13 Z', GOLD, {
      sh: 'M-4 -18.500 C10 -18 13 -27 9 -36 L20 -34 V-10 H-8 Z', deep: 'M2 -15 C11 -17 15 -25 12 -33 L20 -34 V-10 H0 Z', hi: 'M-13.500 -23 C-13.800 -28 -12 -31 -9 -33 C-12 -27.500 -11.500 -22.500 -9 -19 Z',
      inside() { for (const [x, y, s] of [[-9.500, -19, 1.500], [-3, -15.500, 1.800], [4, -16.500, 1.100], [11, -22, 1.600], [-11.500, -26, 0.9], [9.500, -28, 0.9]]) { p.fill(oval(x, y, s, s * 0.8), GOLD[1]); p.fill(oval(x + 0.3, y + 0.4, s * 0.75, s * 0.5), GOLD[2]); } p.line('M-7 -15 C-2 -13 3 -13 7 -15', GOLD[4], 0.6); },
    });
  });
}

// One of her little ones. It is so small that it is only fur and two sparks. sleepy: it has its eyes shut.
const little = (p, x, y, s, flap, sleepy) => p.at(x, y, 0.08, () => {
  const skin = ['#3a1420', '#8c2a24', '#c8502a', '#f28a38', '#ffd890'];
  for (const f of [1, -1]) p.at(f * 9, 0, 0, () => { p.cel(`M0 -3 C8 ${-10 - flap} 18 ${-16 - flap} 30 ${-14 - flap * 1.400} C32 -6 31 2 28 7 C25 3 22 3 19 8 C16 4 12 4 9 8 C6 5 3 5 0 5 Z`, skin, { w: 1.700, sh: `M0 0 C10 ${-5 - flap} 20 ${-10 - flap} 32 ${-8 - flap * 1.400} V-40 H0 Z`, inside: () => p.line(`M30 ${-14 - flap * 1.400} C26 -6 21 0 19 8 M30 ${-14 - flap * 1.400} C20 -8 12 0 9 8 M28 6 C25 2 22 2 19 7 C16 3 12 3 9 7`, skin[0], 1.200) }); p.line(`M0 -2 C8 ${-10 - flap} 18 ${-16 - flap} 30 ${-14 - flap * 1.400}`, BAT[0], 6); p.line(`M0 -2 C8 ${-10 - flap} 18 ${-16 - flap} 30 ${-14 - flap * 1.400}`, BAT[3], 3); }, f, 1);
  for (const [a, k] of [[-9, -0.3], [9, 0.3]]) p.at(a, -9, k, () => p.cel('M-6 3 L-1 -15 L6 3 Z', BAT, { w: 1.700, sh: 'M0 -16 V4 H8 Z' }));
  p.cel('M-16 2 C-17 -10 -9 -15 0 -15 C9 -15 17 -10 16 2 L18 7 L13 8 L11 14 L6 11 L1 16 L-4 11 L-10 14 L-12 8 L-18 7 Z', BAT, { w: 1.900, sh: 'M4 -16 C12 -8 12 6 4 16 H20 V-16 Z', hi: 'M-11 -5 C-9 -9 -6 -11 -2 -12 L-6 -7 Z' });
  for (const e of [-7, 5]) if (sleepy) p.line(`M${e - 3.500} 0 C${e - 2} 3 ${e + 2} 3 ${e + 3.500} 0`, BAT[0], 2.200); else { p.fill(oval(e, 0, 4.300, 5), BAT[0]); p.fill(oval(e, 0.4, 2.900, 3.500), EMBER[3]); p.fill(oval(e - 0.6, 0, 1.200, 1.600), '#ffffff'); }
}, s);

export function sootMother(p, m) { // round, dark, and never without her little ones
  const flap = m.arm < 0 ? 13 : m.arm > 0.5 ? -8 : m.sq ? -3 : 7, o = m.open * 6;
  p.at(0, -31, m.lean, () => {
    const skin = ['#1e0c30', '#3a1a5c', '#5c2f88', '#8450b4', '#c896ea'];
    const ash = (edge) => { for (const [x, y] of edge) shine(p, x, y, 9, '255,120,40', 0.7); for (const [x, y, s] of [[16, -3, 0.8], [27, -8, 0.7], [22, 1, 0.6], [9, 1, 0.6]]) p.fill(dot(x, y - flap * 0.5, s), EMBER[3]); };
    fineWing(p, 17, -4, flap, 1, SOOT, skin, 1.05, ash); fineWing(p, -16, -3, flap, -1, SOOT, skin, 0.98, ash);
    feet(p, [-9, 11], SOOT, 0.8);
    for (const [x, a] of [[-11, -0.35], [13, 0.4]]) p.at(x, -18, a, () => {
      p.cel('M-8.500 5 C-9.500 -8 -4.500 -17 2 -22 C4 -18.500 5 -17 6 -14.500 L5 -13 C8 -8 9 -2 8.500 5 Z', SOOT, { sh: 'M3 -22 C7 -12 6 -4 4 6 H12 V-22 Z', hi: 'M-7 -2 C-6 -9 -3.500 -14 .5 -18 L.5 -16 C-2.500 -12 -4.800 -7 -5.300 -2 Z' });
      p.cel('M-4 3 C-4.500 -5 -1 -11 1.500 -14 C4 -9 5 -3 4.300 3 Z', ['#2a0c20', '#5a1a3c', '#8a2c58', '#b84a78', '#e890a8'], { w: 0.7, sh: 'M-6 3 C-5 -5 -2 -12 2 -15 C1 -8 0 -3 0 4 Z M-6 -1 H6 V5 H-6 Z', inside: () => p.line('M3.500 -2 L.8 0 M3 -6 L1 -4.500', '#5a1a3c', 0.6) });
    });
    p.cel('M-25 2 C-27 -17 -14 -26 1 -26 C17 -26 28 -16 26 3 L31 7 L26 9 L28 15 L22.500 14.500 L22 20 L17 17.500 L15 24 L11 20 L8 24 L5.500 21 L2 28 L-1 21 L-4 23 L-6 20 L-11 25 L-12.500 18.500 L-18 21 L-17.500 15.500 L-24 16 L-22 11 L-28.500 9.500 Z', SOOT, {
      sh: 'M8 -28 C22 -14 20 8 8 28 H34 V-28 Z M-28 13 C-10 19 12 19 32 8 V30 H-28 Z', deep: 'M17 -26 C28 -12 26 10 16 28 H34 V-26 Z',
      inside() {
        fur(p, spread(-24, 27, -20, 24, 6.600, 5, 0.98, (x) => -x * 0.02), ['#17121e', '#2c2436', '#443a50', '#6a5e76', '#9a8ea6']);
        p.fill('M10 -28 C25 -14 24 10 11 30 H34 V-28 Z', 'rgba(14,8,26,.45)');
        for (const [x, y, s] of [[20, 2, 1], [16, -12, 0.8], [23, 9, 0.7], [10, 17, 0.9], [-15, 14, 0.8], [18, 15, 0.6]]) { shine(p, x, y, 5 * s, '255,120,40', 0.9); p.fill(dot(x, y, s), EMBER[4]); } // embers that still glow in the soot
      },
    });
    p.line('M-22.500 -9 C-20 -18 -12 -23.500 -3 -24.300', SOOT[4], 0.9);
    // Her jaw hangs under the mask. It opens when she strikes, and there is fire behind it.
    if (m.open) p.cel('M-17 2 H5 L4 14 C0 18 -11 18 -15 14 Z', ['#17121e', '#4a1018', '#4a1018', '#4a1018', '#fff'], { w: 1, inside: () => shine(p, -5, 9, 13, '255,140,40', 1) });
    p.cel(`M-17.500 ${4 + o} L-14 ${7 + o} L4 ${7 + o} L7 ${3.500 + o} L6 ${9 + o} L1 ${12.500 + o} L-5 ${13.500 + o} L-11 ${12.500 + o} L-16 ${9.500 + o} Z`, BONE, { w: 0.9, sh: `M0 ${2 + o} L-2 ${14 + o} H8 V${2 + o} Z M-18 ${10.500 + o} H8 V${15 + o} H-18 Z`, inside: () => { groove(p, [-6, 9 + o, -5, 11 + o, -5.500, 13.500 + o, 0.6], BONE[0]); pits(p, [[-12, 10 + o, 0.7], [1, 10 + o, 0.7]], BONE[1]); } });
    if (m.open) for (const x of [-12.500, -8, -2.500, 2]) p.cel(`M${x - 1.600} ${8 + o} L${x} ${3.500 + o} L${x + 1.600} ${8 + o} Z`, BONE, { w: 0.6 });
    // Her own face: a mask of old bone, painted with soot. Fire behind it, and black tears.
    p.cel('M-21 -9 C-20 -22 -4 -26 7 -18 C14 -13 13 -3 9 1 L8 6 L5 4 L3 7.500 L-.5 4.500 L-3 8 L-6 4.500 L-9 8 L-11.500 4.500 L-14.500 6.500 L-16.500 3 C-21 1 -22 -4 -21 -9 Z', BONE, {
      sh: 'M2 -24 C8 -12 7 0 1 10 H16 V-24 Z M-22 0 C-12 4 2 4 12 -1 V10 H-22 Z', deep: 'M9 -20 C13 -10 11 0 6 8 H16 V-20 Z',
      inside() {
        p.fill('M-15 -19 C-13 -15 -12.500 -14 -13 -10 C-15 -13 -16 -16 -16.500 -18 Z M-7.500 -23 C-6 -18 -5.800 -15 -6.500 -9 C-8.500 -14 -9 -18 -9.500 -22.500 Z M1 -22.500 C1.500 -18 1 -15 -.5 -11 C-1.500 -15 -1.500 -19 -1 -23 Z', 'rgba(58,40,56,.72)');
        for (const [x, y] of [[-15.500, 0], [2, 0.5]]) p.fill(`M${x - 2} ${y} L${x + 2} ${y} L${x + 0.8} ${y + 8} L${x - 0.3} ${y + 5} L${x - 1.200} ${y + 7} Z`, SOOT[1]); // black tears
        grooves(p, [[9, -16, 6, -14, 6.500, -11, 0.9], [6.500, -11, 3.500, -10.500, 5.500, -7.500, 0.8], [6.500, -12, 9, -10, 11.500, -10, 0.6], [-20.500, -9, -18, -9, -17.500, -11, 0.7]], '#a83a26', '#ffb050');
        pits(p, [[-11, -20, 0.8], [4, -16.500, 0.8], [10, -4, 0.8], [-19, -4, 0.7]], BONE[1]); p.line('M-9 2 L-7.500 0 L-6 2', BONE[0], 1.100);
      },
    });
    p.line('M-19.500 -11 C-18 -18 -11 -21.500 -4.500 -21.300', '#ffffff', 0.8);
    for (const [x, s, a] of [[-14, 0.95, 0.16], [0.5, 1.050, -0.16]]) p.at(x, -5, a, () => {
      p.fill('M-6 -1.500 C-5.500 -7 5.500 -7 6 -1.500 C6.500 3 3.500 6.500 0 6.500 C-3.500 6.500 -6.500 3 -6 -1.500 Z', SOOT[0]);
      if (m.out) return p.line('M-2.800 -2.800 L2.800 2.800 M2.800 -2.800 L-2.800 2.800', '#ffb060', 1.900);
      shine(p, 0, 0.5, 6.500, '255,120,30', 0.95); p.fill(oval(-0.3, 0.4, 3, 3.900), EMBER[2]); p.fill(oval(-0.5, 0.9, 2.100, 2.900), EMBER[3]); p.fill(oval(-0.7, 1.500, 1.200, 1.700), '#fffbe0');
      p.line('M-5.500 3.500 C-3.500 6.300 3.500 6.300 5.500 3.500', BONE[4], 0.6);
    }, s);
    little(p, 21, 11, 0.35, flap * 0.6); little(p, -23, 17, 0.31, flap * 0.5, true); little(p, 24, -9, 0.29, flap * 0.5);
  });
}
