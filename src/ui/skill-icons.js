// Small skill icons, drawn in code. One drawing per shape in data/skill-visuals.js, on a 24 by 24 grid.
// The background tells whose skill it is, the weapon in it is the one the hero carries, and the rest shows what the skill does.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { SKILL_VISUALS } from '../data/skill-visuals.js';
import { paintGear } from './hand/gear.js';
import { HAND_ICONS, paintUltIcon } from './hand/icons.js';

const TAU = Math.PI * 2;
const INK = '#0d111b';
const STEEL = '#e3ebf5';
const DARK_STEEL = '#93a5ba';
const WOOD = '#a5683c';

// The corner and the frame, one colour for each class.
export const BACK = { fighter: '#c8862f', mage: '#7a55cf', archer: '#3f9a62', rogue: '#c2467a', berserker: '#8c97a8', witch: '#5f8f3a', hunter: '#4a7fb0', monk: '#2a9c90', chanter: '#d8a02a' };
const ownerOf = (id) => SKILLS[id]?.cls ?? Object.keys(CLASSES).find((cls) => CLASSES[cls].strong.id === id);

// Pens. s: filled shape with a dark outline. n: the same without the outline, for details. l: a line with a dark outline. t: a line without it.
// d: dot. at: draws somewhere else, turned and sized. Shapes are SVG paths. A colour of 1 is the skill's colour, 2 its accent.

// The weapons point up, with their middle at (0, 0).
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
const bubble = (p, x, y, r, color) => { p.d(x, y, r, color); p.n(`M${x - r * 0.6} ${y - r * 0.1} Q${x - r * 0.5} ${y - r * 0.7} ${x + r * 0.1} ${y - r * 0.7} Q${x - r * 0.3} ${y - r * 0.4} ${x - r * 0.6} ${y - r * 0.1} Z`, '#ffffff'); };
const heart = (p, x, y, size, color) => p.at(x, y, 0, size, () => {
  p.s('M0 8 Q-9.5 1.5 -8 -4 Q-5 -9 0 -4 Q5 -9 8 -4 Q9.5 1.5 0 8 Z', color); p.n('M-6 -3.5 Q-5 -6 -2.5 -5 Q-5 -3.5 -5 -0.5 Z', '#ffffff');
});
const cross = (p, x, y, size, color) => p.at(x, y, 0, size, () => p.s('M-1.5 -5 H1.5 V-1.5 H5 V1.5 H1.5 V5 H-1.5 V1.5 H-5 V-1.5 H-1.5 Z', color));
const spark = (p, x, y, size, color) => p.at(x, y, 0, size, () => p.s('M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z', color));

export const ICONS = {
  ...HAND_ICONS,
};

const PASSIVE_ICONS = {
  shieldWall: { cls: 'fighter', color: '110,170,240', accent: '155,234,148', draw: (p) => {
    p.s('M12 3 L19 5.2 V12 Q18 18 12 21.5 Q6 18 5 12 V5.2 Z', STEEL); p.n('M12 5 L17.3 6.7 V12 Q16.5 16.6 12 19.3 Z', DARK_STEEL); cross(p, 12, 12, 1, 2);
  } },
  overflow: { cls: 'mage', color: '255,214,120', accent: '190,232,255', draw: (p) => {
    p.o(12, 12, 8.2, 2, 1.6); heart(p, 12, 12.5, 0.72, '#ff8fae'); spark(p, 18, 6, 0.7, 1); spark(p, 5.8, 17, 0.55, 1);
  } },
  bodyguard: { cls: 'fighter', color: '255,190,80', accent: '255,244,206', draw: (p) => { // a big shield before a small friend
    p.d(16.5, 8.5, 2.6, '#f2c9a0'); p.s('M12.5 19 Q13 12 16.5 12 Q20 12 20.5 19 Z', '#6d8fc4');
    p.s('M3.5 6 Q8 5.500 10 4 Q12 5.500 15 6 Q15.500 15.500 9.500 20.500 Q3 15.500 3.500 6 Z', 1); p.n('M5.300 7.500 Q8 7.200 9.700 6 L9.700 18 Q5 14 5.300 7.500 Z', 2);
  } },
  steadyEye: { cls: 'archer', color: '150,226,110', accent: '255,226,120', draw: (p) => { // an eye with an arrow through its light
    p.s('M2.500 11 Q12 1.500 21.500 11 Q12 20.500 2.500 11 Z', '#f6fbe8'); p.d(12, 11, 4.300, 1); p.d(12, 11, 1.700, INK); p.n('M9.600 9.400 Q10.400 7.800 12 7.700 Q11 9 9.600 9.400 Z', '#ffffff');
    for (const x of [6, 12, 18]) p.l(`M${x} ${x === 12 ? 19 : 17.600} V${x === 12 ? 21.500 : 20}`, 2, 1.300);
  } },
  piercing: { cls: 'archer', color: '130,235,120', accent: '235,255,225', draw: (p) => {
    for (const x of [9.5, 15]) p.s(`M${x} 5.5 Q${x + 2.6} 12 ${x} 18.5 Q${x - 2.6} 12 ${x} 5.5 Z`, '#8d6bb8'); arrow(p, 12, 12, Math.PI / 2, 0.9);
  } },
  openWounds: { cls: 'rogue', color: '236,52,84', accent: '255,190,190', draw: (p) => {
    for (const x of [6.5, 11, 15.5]) p.l(`M${x + 2.5} 4 L${x - 1} 13`, 1, 1.6);
    for (const [x, y, size] of [[7, 17, 0.8], [12.5, 18.5, 1], [17, 15.5, 0.7]]) p.at(x, y, 0, size, () => { p.s('M0 -4 Q3.4 0 2.4 2 Q0 4 -2.4 2 Q-3.4 0 0 -4 Z', 1); p.n('M-1.2 0 Q-1.6 1.4 -0.4 2 Q-0.8 1 -1.2 0 Z', 2); });
  } },
  shadowTwin: { cls: 'rogue', color: '150,110,200', accent: '236,228,244', draw: (p) => { // one blade, and its shadow behind it
    for (const [x, y, blade] of [[14.5, 9.5, '#5a4a78'], [9.5, 13, STEEL]]) p.at(x, y, 0.6, 1, () => { p.s('M0 -8 L2.2 -4 V3 H-2.2 V-4 Z', blade); p.l('M-4 4 H4', 1, 1.4); p.l('M0 5 V8.5', 1, 1.8); });
  } },
  offBalance: { cls: 'monk', color: '44,196,168', accent: '255,220,120', draw: (p) => { // rings that tilt more and more
    for (const [y, r, turn, c] of [[17.500, 8, 0.08, 1], [12, 6, -0.14, 1], [7, 4, 0.22, 2]]) p.at(12, y, turn, 1, () => p.l(`M${-r} 0 A${r} ${r * 0.34} 0 1 0 ${r} 0 A${r} ${r * 0.34} 0 1 0 ${-r} 0 Z`, c, 1.700));
  } },
  flowingHands: { cls: 'monk', color: '60,214,184', accent: '255,226,130', draw: (p) => { // three beads of light run around, each bigger than the last
    p.t('M12 3.800 A8.200 8.200 0 1 1 4.900 16.100', INK, 4.600); p.t('M12 3.800 A8.200 8.200 0 1 1 4.900 16.100', 1, 2.400);
    for (const [x, y, r, c] of [[5, 16, 1.800, 1], [19.100, 16.100, 2.500, 1], [12, 4, 3.400, 2]]) p.d(x, y, r, c);
    p.s('M8.500 10.500 Q8.500 8.800 10 8.800 H14 Q16 8.800 16 11 V13.500 Q16 15.800 13.500 15.800 H10.500 Q8.500 15.800 8.500 13.800 Z', '#f2c9a0'); p.t('M10.800 9 V11.600 M13.200 9 V11.600', INK, 0.900);
  } },
  lastNote: { cls: 'chanter', color: '255,198,66', accent: '240,98,120', draw: (p) => { // one great note, and the wave behind it
    for (const r of [5, 8.500]) p.l(`M${13 - r} ${12 - r} Q${10 - r * 1.300} 12 ${13 - r} ${12 + r}`, 2, 1.300);
    p.l('M14.500 16.500 V5', 1, 2); p.s('M14 3.500 L21 6.500 Q21.500 9.500 19.500 12 Q19.500 8.800 14 8 Z', 1); p.s('M8.500 17.500 Q8.500 14.500 12 14.500 Q15.500 14.500 15.500 17 Q15.500 20 12 20 Q8.500 20 8.500 17.500 Z', 1); p.n('M10 16.800 Q10.500 15.600 12 15.500 Q11 16.500 10 16.800 Z', '#ffffff');
  } },
  rhythm: { cls: 'chanter', color: '255,206,74', accent: '255,246,200', draw: (p) => { // a small bell, and the eight beats around it
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; p.d(12 + Math.cos(a) * 8.6, 12 + Math.sin(a) * 8.6, 1.25, i < 5 ? 2 : '#a8563c'); }
    p.s('M12 5.800 Q15.600 6.400 15.400 11 L17 15 H7 L8.600 11 Q8.400 6.400 12 5.800 Z', 1); p.n('M10.300 8.200 Q9.800 10 9.900 12.200 L11 12.200 Q10.800 9.600 11.400 7.600 Z', '#ffffff'); p.d(12, 16.600, 1.300, 2);
  } },
  easyPrey: { cls: 'hunter', color: '140,214,255', accent: '255,190,122', draw: (p) => { // teeth close on a block of ice
    p.s('M7 9.500 L12 7 L17 9.500 V15.500 L12 18 L7 15.500 Z', 1); p.n('M8.200 10.300 L11.400 12 V16 L8.200 14.500 Z', '#ffffff');
    p.s('M3 3 H21 Q21 6 19.500 6.500 L17.500 10.500 L15 6.800 L12 11 L9 6.800 L6.500 10.500 L4.500 6.500 Q3 6 3 3 Z', '#fff6e6'); p.s('M4 21.500 H20 Q20 19 18.500 18.500 L16.500 15 L14 18.300 L12 14.500 L10 18.300 L7.500 15 L5.500 18.500 Q4 19 4 21.500 Z', 2);
  } },
  huntingTogether: { cls: 'hunter', color: '224,156,90', accent: '232,246,255', draw: (p) => { crossbow(p, 9.5, 9, -0.6, 0.72); paw(p, 15.5, 15.5, 0.95, 1); } },
  bloodThirst: { cls: 'berserker', color: '205,34,58', accent: '255,200,190', draw: (p) => {
    p.s('M12 2.5 Q20 11 18.5 16 Q16.5 21 12 21 Q7.5 21 5.5 16 Q4 11 12 2.5 Z', 1); p.n('M8 13 Q7.5 17 10.5 18.8 Q9 16 8 13 Z', 2); axe(p, 12.5, 13.5, 0.4, 0.55);
  } },
  redHarvest: { cls: 'berserker', color: '236,40,66', accent: '255,214,170', draw: (p) => { // a crown of blades bursts out of a drop
    for (let i = 0; i < 7; i++) p.at(12, 15, ((i - 3) / 3) * 1.45, 1, () => { p.s(`M0 ${i % 2 ? -10 : -12.5} Q2.6 -5 0 -3 Q-1.8 -5 0 ${i % 2 ? -10 : -12.5} Z`, i % 2 ? 2 : 1); });
    p.s('M12 9.5 Q16.8 14.5 15.6 17.6 Q14.4 20.5 12 20.5 Q9.6 20.5 8.4 17.6 Q7.200 14.5 12 9.5 Z', '#8c1028'); p.n('M10 15 Q9.300 17.500 11 18.800 Q10.300 17 10 15 Z', 2);
  } },
  badLuck: { cls: 'witch', color: '176,120,220', accent: '196,242,110', draw: (p) => { // a horseshoe upside down, and the luck runs out of it
    p.l('M6.500 17 Q3.500 4 12 4 Q20.500 4 17.500 17', 1, 3.600); for (const [x, y] of [[6.200, 11], [8.500, 6.400], [15.500, 6.400], [17.800, 11]]) p.t(`M${x} ${y} h0.100`, INK, 1.500);
    p.t('M6.500 17 h0.100 M17.500 17 h0.100', INK, 2); for (const [x, y, r] of [[12, 12, 1.900], [10, 17.500, 1.400], [14, 20, 1.700]]) p.d(x, y, r, 2);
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

export function drawUltIcon(canvas, id) {
  paintUltIcon(sheet(canvas, 40), id);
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
    ctx,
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

// The picture of a piece of gear, see hand/gear.js.
export function drawGearIcon(canvas, type) {
  const ctx = sheet(canvas, 40);
  ctx.scale(0.5, 0.5); // from 24 to its own grid of 48
  paintGear(ctx, type);
}
