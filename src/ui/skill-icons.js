// Small skill icons, drawn in code. One drawing per shape in data/skill-visuals.js, on a 24 by 24 grid.
// The background tells whose skill it is, the weapon in it is the one the hero carries, and the rest shows what the skill does.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { SKILL_VISUALS } from '../data/skill-visuals.js';

const TAU = Math.PI * 2;
const INK = '#0d111b';
const STEEL = '#e3ebf5';
const DARK_STEEL = '#93a5ba';
const GOLD = '#f0b545';
const WOOD = '#a5683c';
const GRIP = '#6b4028';

// The corner and the frame, one colour for each class.
const BACK = { fighter: '#c8862f', mage: '#7a55cf', archer: '#3f9a62', rogue: '#c2467a', berserker: '#8c97a8', witch: '#5f8f3a', hunter: '#4a7fb0' };
const ownerOf = (id) => SKILLS[id]?.cls ?? Object.keys(CLASSES).find((cls) => CLASSES[cls].strong.id === id);

// Pens. s: filled shape with a dark outline. n: the same without the outline, for details. l: a line with a dark outline. t: a line without it.
// d: dot. at: draws somewhere else, turned and sized. Shapes are SVG paths. A colour of 1 is the skill's colour, 2 its accent.

// The weapons point up, with their middle at (0, 0).
const sword = (p, x, y, turn, size = 1) => p.at(x, y, turn, size, () => {
  p.s('M-2.3 4 V-7 L0 -11 L2.3 -7 V4 Z', STEEL); p.n('M0 -10.5 L2 -7 V4 H0 Z', DARK_STEEL);
  p.l('M0 6 V9.5', GRIP, 2); p.s('M-5 3.5 H5 V6 H-5 Z', GOLD);
});
const dagger = (p, x, y, turn, size = 1) => p.at(x, y, turn, size, () => {
  p.s('M-2.5 3 V-3 Q-1.5 -8 2 -10.5 Q4 -3 2.5 3 Z', STEEL); p.n('M-2.3 2.8 V-2.5 L0 -5 V2.8 Z', DARK_STEEL);
  p.l('M0 5 V8.5', '#4a3550', 2); p.s('M-4 2.5 H4 V4.8 H-4 Z', '#f0628f');
});
const axe = (p, x, y, turn, size = 1) => p.at(x, y, turn, size, () => {
  p.l('M0 -9.5 V11', WOOD, 2);
  p.s('M1 -8.5 Q5 -8.5 8 -11 Q12 -4 8.5 3 Q5.5 -0.5 1 -1 Z', STEEL); p.n('M8 -10 Q11 -4 8.3 2 Q9 -4 6.5 -9 Z', '#ffffff');
  p.s('M-1 -7.5 L-5.5 -4.8 L-1 -2 Z', DARK_STEEL);
});
const arrow = (p, x, y, turn, size = 1, head = STEEL, feathers = 1) => p.at(x, y, turn, size, () => {
  p.l('M0 -6 V9', '#e6cf9f', 1.5);
  p.s('M0 -11.5 L4 -3.8 L0 -5.5 L-4 -3.8 Z', head);
  p.s('M0 5 L3.3 7.5 V11.5 L0 9.5 L-3.3 11.5 V7.5 Z', feathers);
});
const crossbow = (p, x, y, turn, size = 1) => p.at(x, y, turn, size, () => { // points up
  p.l('M-9.5 -1 Q-8 -7.5 0 -7.5 Q8 -7.5 9.5 -1', STEEL, 2.2); p.t('M-9.5 -1 L0 3 L9.5 -1', '#ffffff', 1);
  p.l('M0 -6 V10', WOOD, 3); p.s('M0 -12.5 L2.8 -7 H-2.8 Z', '#ffffff'); p.l('M0 -7 V2', '#e6cf9f', 1.2);
});
const paw = (p, x, y, size, color) => p.at(x, y, 0, size, () => { p.s('M0 -1 Q5 0 5 4.5 Q4 7.5 0 6.3 Q-4 7.5 -5 4.5 Q-5 0 0 -1 Z', color); for (const [a, b] of [[-6, -1.5], [-2.3, -5], [2.3, -5], [6, -1.5]]) p.d(a, b, 1.7, color); });
// The head of Burr, from the front.
const badger = (p, x, y, size) => p.at(x, y, 0, size, () => {
  p.s('M-8.5 -5 Q-10 -9.5 -6.5 -9.5 Q-4.5 -9.5 -4 -7.5 Q0 -9 4 -7.5 Q4.5 -9.5 6.5 -9.5 Q10 -9.5 8.5 -5 Q9.5 1 5 5 L2.5 9.5 H-2.5 L-5 5 Q-9.5 1 -8.5 -5 Z', '#f1ece2');
  p.n('M-3 -7.5 Q-8 -5.5 -8 -0.5 Q-7 3.5 -4.5 4.5 Q-2 0 -2 -7.5 Z M3 -7.5 Q8 -5.5 8 -0.5 Q7 3.5 4.5 4.5 Q2 0 2 -7.5 Z', '#2c2f42');
  p.n('M-7 -2.5 L-2.8 -0.8 L-4 1 Q-6.5 0.5 -7 -2.5 Z M7 -2.5 L2.8 -0.8 L4 1 Q6.5 0.5 7 -2.5 Z', '#7fd4ff'); p.d(0, 7.8, 1.5, INK);
});
const bubble = (p, x, y, r, color) => { p.d(x, y, r, color); p.n(`M${x - r * 0.6} ${y - r * 0.1} Q${x - r * 0.5} ${y - r * 0.7} ${x + r * 0.1} ${y - r * 0.7} Q${x - r * 0.3} ${y - r * 0.4} ${x - r * 0.6} ${y - r * 0.1} Z`, '#ffffff'); };
// The head of a toad, from the front.
const toad = (p, x, y, size, color) => p.at(x, y, 0, size, () => {
  p.s('M-9 2 Q-9 -3 -6 -4 Q-6 -8.500 -3.500 -8.500 Q-1 -8.500 -1 -5 H1 Q1 -8.500 3.500 -8.500 Q6 -8.500 6 -4 Q9 -3 9 2 Q8 7 0 7 Q-8 7 -9 2 Z', color);
  p.n('M-7.500 3 Q0 5.500 7.500 3 Q6 6.200 0 6.200 Q-6 6.200 -7.500 3 Z', '#e6dca4'); p.t('M-7.500 2 Q0 4.500 7.500 2', INK, 1.2);
  p.d(-3.5, -5, 1.7, '#ffd34a'); p.d(3.5, -5, 1.7, '#ffd34a'); p.t('M-6 -7 L-1.500 -5.500 M6 -7 L1.500 -5.500', INK, 1.4);
});
const heart = (p, x, y, size, color) => p.at(x, y, 0, size, () => {
  p.s('M0 8 Q-9.5 1.5 -8 -4 Q-5 -9 0 -4 Q5 -9 8 -4 Q9.5 1.5 0 8 Z', color); p.n('M-6 -3.5 Q-5 -6 -2.5 -5 Q-5 -3.5 -5 -0.5 Z', '#ffffff');
});
const cross = (p, x, y, size, color) => p.at(x, y, 0, size, () => p.s('M-1.5 -5 H1.5 V-1.5 H5 V1.5 H1.5 V5 H-1.5 V1.5 H-5 V-1.5 H-1.5 Z', color));
const spark = (p, x, y, size, color) => p.at(x, y, 0, size, () => p.s('M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z', color));

export const ICONS = {
  // Fighter
  chop: (p) => { p.s('M2 13 Q2 3 12 1.5 Q21 1.5 22.5 11 Q17 5.5 11.5 6.5 Q5.5 7.5 2 13 Z', 1); p.n('M5 7.5 Q9 3 14 3.2 Q8 4.5 5 7.5 Z', 2); sword(p, 13, 14.5, 2.3, 0.85); },
  shield: (p) => {
    for (const y of [8, 12.5, 17]) p.l(`M1.5 ${y} H5`, 2, 1.3);
    p.s('M11 3 L17.5 5 V12 Q16.5 18 11 21.5 Q5.5 18 4.5 12 V5 Z', 1); p.n('M11 5.3 L15.5 6.7 V12 Q14.8 16.2 11 18.8 Z', '#3f78c4'); p.n('M11 8 L13.5 12 L11 16.5 L8.5 12 Z', GOLD);
    spark(p, 19.5, 6, 0.85, '#ffe38a'); spark(p, 20.5, 15, 0.6, '#ffe38a');
  },
  bulwark: (p) => {
    p.l('M2.5 20 V13 Q3 2.5 12 2.5 Q21 2.5 21.5 13 V20', 1, 2.2);
    p.s('M6.5 20.5 V12.5 Q7 7 12 7 Q17 7 17.5 12.5 V20.5 H14 V16.5 H10 V20.5 Z', STEEL); p.n('M12 8 Q16.3 8.3 16.5 12.5 V19.5 H15 V15.5 H12 Z', DARK_STEEL);
    p.n('M8.5 12.5 H15.5 V14.5 H8.5 Z', INK); p.s('M11 5.5 H13 V12 H11 Z', GOLD);
  },
  sweep: (p) => { sword(p, 12, 8, 1.35, 0.95); p.s('M1.5 10 Q3 21.5 12 21.5 Q21 21.5 22.5 10 Q18.5 16.5 12 16.5 Q5.5 16.5 1.5 10 Z', 1); p.n('M5 15.8 Q9 19.5 15 19 Q8.5 21 5 15.8 Z', 2); },
  wind: (p) => { heart(p, 12, 11, 1.05, 1); cross(p, 12, 10.5, 0.75, '#ffffff'); p.l('M1.5 17 Q7 20.5 12 18 Q18 15 21 18 Q22.5 20.5 19.5 21', 2, 1.5); p.l('M5 21.5 Q9 22.8 13 21', 2, 1.3); },
  quake: (p) => {
    sword(p, 12, 9, Math.PI, 0.85); p.s('M1 16.5 L8 15.5 L12 17.5 L16 15.5 L23 16.5 V22.8 H1 Z', 2); p.t('M12 17.5 L10 20 L11.5 22.5 M10 20 L5.5 19 L3 20.5 M12 17.5 L15.5 19.8 L20.5 19.3', 1, 1.5);
    p.s('M3 12 L5 8.5 L7.5 11 L6 13.5 Z', 2); p.s('M17.5 11 L20 8 L21.5 12 L19 13.5 Z', 2);
  },
  // Mage
  ember: (p) => { p.s('M1.5 2 Q9 2.5 13 6 Q12.5 3.5 14.5 1.5 Q16 6 19.5 8.5 Q23.5 13 21 18.5 Q18 23 12 22 Q5.5 20 6 13.5 Q6.5 11 8 9.5 Q4 7 1.5 2 Z', 1); p.n('M11 9 Q13 12.5 16 12 Q19.5 15 17.5 18 Q15 21 11.5 19.5 Q8 17 9.5 13.5 Q11 12 11 9 Z', 2); p.n('M13.5 14.5 Q16.5 16 14.5 18.5 Q12 18.5 12 16.5 Z', '#ffffff'); },
  glow: (p) => { for (let i = 0; i < 8; i++) p.at(12, 12, (i * TAU) / 8, 1, () => p.l('M0 -8.5 V-10.5', 1, 1.5)); p.s('M12 5 Q19 5 19 12 Q19 19 12 19 Q5 19 5 12 Q5 5 12 5 Z', 1); cross(p, 12, 12, 1, 2); },
  sparks: (p) => { p.l('M12 1.8 L15 4 L19 4.5 L19.5 8.5 L22.2 12 L19.5 15.5 L19 19.5 L15 20 L12 22.2 L9 20 L5 19.5 L4.5 15.5 L1.8 12 L4.5 8.5 L5 4.5 L9 4 Z', 1, 1.5); p.s('M13.5 4.5 L7 13 H11 L9.5 19.5 L17 10.5 H12.5 Z', 2); },
  lanterns: (p) => {
    const lantern = (x, y, size) => p.at(x, y, 0, size, () => { p.l('M0 -7 V-9 M0 7 V9.5', GOLD, 1.3); p.s('M-3 -6 H3 Q6 0 3 6 H-3 Q-6 0 -3 -6 Z', 1); p.n('M-1.3 -5 H1.3 Q2.8 0 1.3 5 H-1.3 Q-2.8 0 -1.3 -5 Z', 2); p.t('M-3 -6 H3 M-3 6 H3', INK, 1); });
    lantern(5, 9, 0.7); lantern(19, 9, 0.7); lantern(12, 11, 1); cross(p, 18.5, 19, 0.65, '#9ff0a0');
  },
  frost: (p) => { for (let i = 0; i < 6; i++) p.at(10.5, 13.5, (i * TAU) / 6, 1, () => p.l('M0 0 V-8.8 M-2.5 -7.5 L0 -5 L2.5 -7.5', i % 2 ? 1 : 2, 1.5)); p.l('M17.5 2 H22 L17.5 7 H22', '#ffffff', 1.5); },
  star: (p) => { p.s('M1.5 1.5 L14 9 L9.5 14.5 Z', 1); p.n('M3.5 3.5 L12.5 10 L10.5 12.5 Z', 2); p.at(15, 15, 0.2, 1.45, () => { p.s('M0 -5.5 L1.6 -1.9 L5.4 -1.6 L2.5 0.9 L3.4 4.6 L0 2.6 L-3.4 4.6 L-2.5 0.9 L-5.4 -1.6 L-1.6 -1.9 Z', 2); p.n('M0 -4 L1 -1 L0 1.5 L-1 -1 Z', '#ffffff'); }); },
  // Archer
  twin: (p) => { arrow(p, 9, 9, 0.8, 0.85); arrow(p, 15, 15, 0.8, 0.85); },
  lance: (p) => { p.l('M7 2.5 L4.5 12 L7 21.5', '#cfd8dc', 1); p.l('M7 2.5 Q17.5 4 17 12 Q17.5 20 7 21.5', WOOD, 2.2); arrow(p, 12, 12, Math.PI / 2, 0.95, 1, '#6fd08a'); },
  rain: (p) => { p.t('M2 21 Q12 17.5 22 21', 1, 1.5); arrow(p, 5, 9, Math.PI, 0.68); arrow(p, 19, 9, Math.PI, 0.68); arrow(p, 12, 12, Math.PI, 0.85); },
  pin: (p) => {
    p.s('M3.5 21.5 Q2.5 11 12 11 Q21.5 11 20.5 21.5 Z', '#7d5aa0'); p.n('M7.5 16.5 L10.5 17.5 L8 18.8 Z M16.5 16.5 L13.5 17.5 L16 18.8 Z', '#ffe38a');
    arrow(p, 12, 7, Math.PI, 0.7, 1); p.l('M3.5 14.5 L20.5 20.5 M20.5 14.5 L3.5 20.5', 2, 1.2);
  },
  fireflies: (p) => { for (const [a, r] of [[0.1, 17], [0.45, 19.5], [0.8, 20.5], [1.15, 19.5], [1.48, 17]]) p.at(3, 21.5, a, 1, () => { p.t(`M0 -5 V${-r + 3}`, 1, 1.1); p.s(`M0 ${-r - 2.5} L2.4 ${-r + 2} L0 ${-r + 1} L-2.4 ${-r + 2} Z`, 1); p.n(`M0 ${-r - 1.5} L0.9 ${-r + 0.8} H-0.9 Z`, 2); }); },
  moon: (p) => { p.s('M15 1.8 Q5 3 4.5 12 Q5 21 15 22.2 Q10.5 18 10.5 12 Q10.5 6 15 1.8 Z', 1); p.n('M11.5 4 Q6.5 6.5 6.3 12 Q6.5 6.5 11.5 4 Z', 2); arrow(p, 13, 12, Math.PI / 2, 0.85, 2); p.n('M19 4 L19.7 5.3 L21 6 L19.7 6.7 L19 8 L18.3 6.7 L17 6 L18.3 5.3 Z', 2); },
  // Rogue
  cuts: (p) => { p.t('M2 9 Q3 3 9 2 M15 22 Q21 21 22 15', 1, 1.5); dagger(p, 9.5, 12.5, 0.75, 1); dagger(p, 14.5, 12.5, -0.75, 1); },
  mark: (p) => { p.o(10, 14, 7, 1, 2); p.l('M10 4.5 V8 M10 20 V23 M0.8 14 H4', 1, 1.7); p.n('M10 11 L13 14 L10 17 L7 14 Z', 2); dagger(p, 16, 8, -2.36, 0.85); },
  smoke: (p) => {
    p.at(12, 10, 0, 0.92, () => { // the fox mask
      p.s('M-7 0 L-8.5 -10 L-3.5 -5.5 H3.5 L8.5 -10 L7 0 Q5 5 0 8 Q-5 5 -7 0 Z', '#f7ecd8'); p.n('M-6.8 -3 L-7.3 -7.5 L-4.5 -5 Z M6.8 -3 L7.3 -7.5 L4.5 -5 Z', '#f0628f'); p.t('M-5 -0.5 Q-3.5 -2 -2 0.5 M5 -0.5 Q3.5 -2 2 0.5', INK, 1.2);
    });
    p.s('M2 22 Q0.5 17 4.5 16 Q6 12.5 9.5 15 Q12.5 12.5 15 15.5 Q18.5 12.5 20 16.5 Q23.5 17.5 22 22 Z', 1); p.t('M5 19 Q6 17 8 18 M13.5 19 Q15 17 17 18.5', 2, 1.1);
  },
  spin: (p) => { p.l('M4 14.5 Q3 5 12 3.5 M20 9.5 Q21 19 12 20.5', 1, 2.2); dagger(p, 16.5, 7, 1.95, 0.8); dagger(p, 7.5, 17, 5.1, 0.8); },
  flurry: (p) => { for (const [y, long] of [[4, 11], [8.5, 8], [13, 6], [17.5, 8], [21.5, 11]]) p.l(`M1.8 ${y} H${long}`, y % 2 ? 2 : 1, 1.5); dagger(p, 15, 7.5, 1.35, 0.8); dagger(p, 15.5, 16.5, 1.8, 0.8); },
  dark: (p) => { p.s('M12 2 Q22 2 22 12 Q22 22 12 22 Q2 22 2 12 Q2 2 12 2 Z', 1); p.n('M13 4 Q20 6 20 12 Q20 18 13 20 Q7 17 7 12 Q7 7 13 4 Z', '#2a1550'); dagger(p, 13, 11.5, Math.PI, 1.15); },
  // Hunter
  bolt: (p) => { p.s('M1.5 17.5 L5 21.5 L15.5 11 L18 13.5 L22.5 1.5 L10.5 6 L13 8.5 Z', 1); p.n('M4.8 19.5 L14.5 9.8 L17.300 12 L21 3 L15.500 8.700 L4 18.500 Z', '#7f97b4'); p.l('M3 8 L6.5 9.5 M8.500 2.500 L9 5 M21 18 L18.500 16.500', 2, 1.5); },
  trap: (p) => { p.l('M2 19 Q12 23.500 22 19', DARK_STEEL, 2.4); p.s('M2 18.500 Q1.500 7 6.500 5.500 L8.500 10 L10 6.500 L11 13 L12 9 L13 13 L14 6.500 L15.500 10 L17.500 5.500 Q22.500 7 22 18.500 L18.500 18.500 Q18.500 14 17 12.500 L14.500 18.500 H9.500 L7 12.500 Q5.500 14 5.500 18.500 Z', STEEL); p.d(12, 18, 2.6, 1); p.l('M12 1 V5 M10.200 2 L13.800 4 M13.800 2 L10.200 4', 1, 1.2); },
  powder: (p) => { p.s('M9.500 8 H15 V10 Q20.500 12.500 19.500 17.500 Q17.500 22.500 12 22.500 Q6.500 22.500 4.800 17.500 Q4 12.500 9.500 10 Z', '#7d4c32'); p.n('M5.500 15 Q12 17.500 19 15 L18.800 18 Q12 20.500 5.500 18 Z', 1); p.l('M12.500 7 Q13 3.500 16.500 4', '#e6cf9f', 1.5); spark(p, 18.500, 4.500, 1, 2); p.n('M8 12.500 Q6.300 14 6.800 16 L8.300 14.300 Z', '#ffffff'); },
  sic: (p) => { badger(p, 12, 12.5, 1.05); p.l('M1.500 4 L4 6 M12 0.800 V2.300 M22.500 4 L20 6', 2, 1.4); },
  barbs: (p) => { for (const [x, y] of [[8, 16], [12, 12], [16, 8]]) p.at(x, y, 0.785, 0.95, () => { p.l('M0 -4 V9', '#c79a6a', 1.7); p.s('M0 -11 L4.500 -1.500 L1.500 -3.500 L0 -2 L-1.500 -3.500 L-4.500 -1.500 Z', 1); p.n('M0 -9.500 L3 -3.500 L0 -4.500 Z', 2); }); },
  winter: (p) => { p.s('M1.500 21.500 L4 11 L7 16 L11.500 1.500 L15.500 14 L19 7.500 L22.500 21.500 Z', 1); p.n('M4 13 L5 20.500 H2.800 Z M11.500 4 L12.500 20.500 H8 Z M19 10 L19.700 20.500 H16.500 Z', 2); p.t('M1.500 22 H22.500', '#ffffff', 1.4); },
  // Berserker
  cleave: (p) => { p.t('M2.5 13 Q3.5 4.5 10 2', 1, 1.8); axe(p, 10.5, 12.5, 0.4, 0.92); p.s('M2 21.5 L4.5 17 L7 21.5 Z M17.5 21.5 L19.5 18 L22 21.5 Z', 2); },
  swing: (p) => { for (const [y, x] of [[0, 2], [4, 3], [8, 5.5]]) p.l(`M${x} ${9.5 + y} Q${9 + y * 0.3} ${12 + y} ${14 + y * 0.4} ${7 + y * 1.3}`, y === 4 ? 2 : 1, 1.9); axe(p, 12.5, 9.5, 1.05, 0.82); },
  feast: (p) => { heart(p, 9.5, 14, 1, 1); cross(p, 8, 14, 0.62, 2); axe(p, 14, 11, 0.45, 0.8); p.s('M4 2 Q7 5.5 5.5 7.3 Q4 8.5 2.5 7.3 Q1 5.5 4 2 Z', 1); },
  roar: (p) => {
    p.l('M3.5 6 Q0.5 12 3.5 18 M20.5 6 Q23.5 12 20.5 18', 2, 1.7);
    p.s('M6 6 Q12 2.5 18 6 Q20 13 17 19 Q12 22.5 7 19 Q4 13 6 6 Z', 1); p.n('M7.5 7.5 Q12 5.5 16.5 7.5 Q18 13 15.5 17.5 Q12 19.8 8.5 17.5 Q6 13 7.5 7.5 Z', '#5a1626');
    p.n('M8 7.3 L10.3 12 L11.5 6.6 Z M16 7.3 L13.7 12 L12.5 6.6 Z M9 17.7 L10.5 14 L11.7 18.6 Z M15 17.7 L13.5 14 L12.3 18.6 Z', '#ffffff');
  },
  reckless: (p) => { p.s('M12 23 L8.5 19.5 L2 21 L5 15.5 L1.5 11 L7.5 11 L9.5 6 L13 10.5 L19 8.5 L17.5 14 L22.5 17.5 L16.5 18.5 Z', 1); p.n('M11.5 20 L8 17 L8.5 13.5 L12.5 13 L15.5 15.5 Z', 2); axe(p, 13.5, 9.5, 2.5, 0.82); p.s('M20.5 1.5 Q23 5 21.8 6.5 Q20.5 7.7 19.2 6.5 Q18 5 20.5 1.5 Z', '#ff5a66'); },
  storm: (p) => { p.l('M2 10.5 Q12 15 22 10', 1, 2.6); p.l('M5 15 Q12 18.5 18.5 14.5', 2, 1.9); p.l('M8 19 Q12 21 15.5 18.5', 1, 2.2); p.d(12, 22, 1.1, 2); axe(p, 11, 7, 1.4, 0.78); },
  // Witch
  thorn: (p) => { p.s('M2 22 Q9 18 11 12 Q15 5 22.5 1.5 Q20 10 14 14.5 Q9 19 2 22 Z', 1); p.n('M12.5 12.5 Q16 6.500 22 2 Q19.500 9.500 14 13.500 Z', '#8d4aa6'); p.s('M8 14 L4 11.500 L10 11 Z', 1); p.s('M13.500 16.500 L14.500 21 L10 18.500 Z', 1); },
  toads: (p) => { p.t('M1.500 21.500 Q12 18 22.500 21.500', 2, 1.5); toad(p, 8, 8, 0.7, 1); toad(p, 14.5, 14.5, 0.85, 1); },
  brew: (p) => { p.s('M9 2.500 H15 V8.500 Q21.500 11 21 16.500 Q19.500 22 12 22 Q4.500 22 3 16.500 Q2.500 11 9 8.500 Z', '#dff3e2'); p.n('M4 14.500 Q8 12.500 12 14.500 Q16 16.500 20 14 Q20.500 21 12 21 Q3.500 21 4 14.500 Z', 1); p.s('M8 1.500 H16 V4.500 H8 Z', WOOD); bubble(p, 9, 17.5, 1.7, 2); bubble(p, 15, 18.5, 1.2, 2); bubble(p, 19.5, 5, 1.6, 1); },
  hex: (p) => { p.s('M1.500 9 Q12 -1.500 22.500 9 Q12 18.500 1.500 9 Z', 1); p.n('M4 9 Q12 1.500 20 9 Q12 16 4 9 Z', '#f8e8ff'); p.d(12, 8.700, 3.600, '#7a2f9c'); p.n('M11.200 5.500 H12.800 V12 H11.200 Z', INK); p.l('M6 17 V21 M12 18.500 V22.500 M18 17 V21', 2, 1.7); },
  boil: (p) => { p.s('M2 23 Q1 17.500 6 18 Q8 15 12 17.500 Q16 15 18 18 Q23 17.500 22 23 Z', 1); bubble(p, 8, 11.5, 3.6, 1); bubble(p, 16.5, 8.5, 4.4, 1); bubble(p, 9.5, 4, 1.9, 2); p.l('M16.500 1 V2.500 M23 4 L21.800 5 M10 1 L10.300 1.300', 2, 1.3); },
  croak: (p) => { for (const y of [19, 22]) p.t(`M${y - 18} ${y} Q12 ${y + 2.5} ${42 - y} ${y}`, 2, 1.4); toad(p, 12, 11.500, 1.2, 1); p.n('M6 13 L7.200 16.800 L8.800 14 Z M18 13 L16.800 16.800 L15.200 14 Z', '#ffffff'); },
};

const PASSIVE_ICONS = {
  shieldWall: { cls: 'fighter', color: '110,170,240', accent: '155,234,148', draw: (p) => {
    p.s('M12 3 L19 5.2 V12 Q18 18 12 21.5 Q6 18 5 12 V5.2 Z', STEEL); p.n('M12 5 L17.3 6.7 V12 Q16.5 16.6 12 19.3 Z', DARK_STEEL); cross(p, 12, 12, 1, 2);
  } },
  overflow: { cls: 'mage', color: '255,214,120', accent: '190,232,255', draw: (p) => {
    p.o(12, 12, 8.2, 2, 1.6); heart(p, 12, 12.5, 0.72, '#ff8fae'); spark(p, 18, 6, 0.7, 1); spark(p, 5.8, 17, 0.55, 1);
  } },
  piercing: { cls: 'archer', color: '130,235,120', accent: '235,255,225', draw: (p) => {
    for (const x of [9.5, 15]) p.s(`M${x} 5.5 Q${x + 2.6} 12 ${x} 18.5 Q${x - 2.6} 12 ${x} 5.5 Z`, '#8d6bb8'); arrow(p, 12, 12, Math.PI / 2, 0.9);
  } },
  openWounds: { cls: 'rogue', color: '236,52,84', accent: '255,190,190', draw: (p) => {
    for (const x of [6.5, 11, 15.5]) p.l(`M${x + 2.5} 4 L${x - 1} 13`, 1, 1.6);
    for (const [x, y, size] of [[7, 17, 0.8], [12.5, 18.5, 1], [17, 15.5, 0.7]]) p.at(x, y, 0, size, () => { p.s('M0 -4 Q3.4 0 2.4 2 Q0 4 -2.4 2 Q-3.4 0 0 -4 Z', 1); p.n('M-1.2 0 Q-1.6 1.4 -0.4 2 Q-0.8 1 -1.2 0 Z', 2); });
  } },
  huntingTogether: { cls: 'hunter', color: '224,156,90', accent: '232,246,255', draw: (p) => { crossbow(p, 9.5, 9, -0.6, 0.72); paw(p, 15.5, 15.5, 0.95, 1); } },
  bloodThirst: { cls: 'berserker', color: '205,34,58', accent: '255,200,190', draw: (p) => {
    p.s('M12 2.5 Q20 11 18.5 16 Q16.5 21 12 21 Q7.5 21 5.5 16 Q4 11 12 2.5 Z', 1); p.n('M8 13 Q7.5 17 10.5 18.8 Q9 16 8 13 Z', 2); axe(p, 12.5, 13.5, 0.4, 0.55);
  } },
  slowVenom: { cls: 'witch', color: '150,225,60', accent: '248,255,190', draw: (p) => {
    p.s('M12 2.5 Q19 10.500 17.8 15 Q16 19.500 12 19.500 Q8 19.500 6.200 15 Q5 10.500 12 2.5 Z', 1); p.n('M9.500 11 L11 12.200 L9.500 13.400 L8.300 12.200 Z M14.500 11 L15.700 12.200 L14.500 13.400 L13 12.200 Z M9.800 16 Q12 14.500 14.200 16 L13.600 17 Q12 16 10.400 17 Z', INK);
    bubble(p, 19, 17.500, 1.900, 2); bubble(p, 5, 6, 1.500, 2);
  } },
};

export function drawSkillIcon(canvas, id) {
  const { shape, color, accent } = SKILL_VISUALS[id];
  paintIcon(canvas, ICONS[shape], color, accent, BACK[ownerOf(id)]);
}

// Passives are round, so nobody takes them for a skill that can be tapped.
export function drawPassiveIcon(canvas, id) {
  const { cls, color, accent, draw } = PASSIVE_ICONS[id];
  paintIcon(canvas, draw, color, accent, BACK[cls], true);
}

function paintIcon(canvas, picture, color, accent, back, badge = false) {
  const ctx = sheet(canvas, 40); // a button is up to 56 wide, so this is never stretched
  if (badge) { ctx.save(); ctx.beginPath(); ctx.arc(12, 12, 11.6, 0, TAU); ctx.clip(); }
  const light = ctx.createRadialGradient(12, 10, 1, 12, 12, 17);
  light.addColorStop(0, `rgba(${color},.42)`);
  light.addColorStop(1, `rgba(${color},.06)`);
  for (const [paint, alpha] of [[INK, 1], [back, 0.34], [light, 1]]) { ctx.globalAlpha = alpha; ctx.fillStyle = paint; ctx.fillRect(0, 0, 24, 24); }

  const paint = (c) => (c === 1 ? `rgb(${color})` : c === 2 ? `rgb(${accent})` : c);
  const fill = (d, c) => { ctx.fillStyle = paint(c); ctx.fill(new Path2D(d)); };
  const line = (d, c, width) => { ctx.strokeStyle = paint(c); ctx.lineWidth = width; ctx.stroke(new Path2D(d)); };
  const round = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
  picture({
    s(d, c) { line(d, INK, 2.2); fill(d, c); },
    n: fill,
    l(d, c, width) { line(d, INK, width + 1.8); line(d, c, width); },
    t: line,
    o(x, y, r, c, width) { for (const [color2, wide] of [[INK, width + 1.8], [c, width]]) { round(x, y, r); ctx.strokeStyle = paint(color2); ctx.lineWidth = wide; ctx.stroke(); } },
    d(x, y, r, c) { round(x, y, r + 0.9); ctx.fillStyle = INK; ctx.fill(); round(x, y, r); ctx.fillStyle = paint(c); ctx.fill(); },
    at(x, y, turn, size, draw) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); },
  });
  ctx.strokeStyle = back;
  ctx.lineWidth = 1.6;
  if (badge) { ctx.restore(); round(12, 12, 11.2); ctx.strokeStyle = back; ctx.lineWidth = 1.6; ctx.stroke(); } else ctx.strokeRect(0.4, 0.4, 23.2, 23.2);
}

// Draws it now, and again after a graphics reset. draw is a function that takes the canvas.
export function keepDrawn(canvas, draw) {
  draw(canvas);
  canvas.addEventListener('contextrestored', () => draw(canvas));
}

function sheet(canvas, size) {
  const dots = Math.min(3, window.devicePixelRatio || 1) * 1.5;
  canvas.width = canvas.height = Math.round(size * dots);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 24, canvas.width / 24);
  ctx.lineCap = ctx.lineJoin = 'round';
  return ctx;
}

// The pens for gear icons, see gear-icons.js.
// l: line through points. f: filled shape. o: ring. d: dot. A colour of 1 is the main colour, 2 the accent.
export function drawIcon(canvas, picture, color, accent, size = 24) {
  const ctx = sheet(canvas, size);
  ctx.fillStyle = '#131c27';
  ctx.fillRect(0, 0, 24, 24);
  ctx.fillStyle = `rgba(${color},.2)`;
  ctx.fillRect(0, 0, 24, 24);
  const rgb = (c) => `rgb(${c === 1 ? color : accent})`;
  const trace = (points) => { ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); };
  picture({
    l(points, c, width) { trace(points); ctx.strokeStyle = rgb(c); ctx.lineWidth = width; ctx.stroke(); },
    f(points, c) { trace(points); ctx.closePath(); ctx.fillStyle = rgb(c); ctx.fill(); },
    o(x, y, r, c, width) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = rgb(c); ctx.lineWidth = width; ctx.stroke(); },
    d(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = rgb(c); ctx.fill(); },
  });
}
