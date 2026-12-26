// Small things of the fight, drawn by hand: the chest, ice, stars, sparks and splinters.
import { pen } from './pen.js';

const WOOD = ['#34141e', '#5a2630', '#8a4438', '#bf6c46', '#eca468'];
const IRON = ['#1e2440', '#3a4468', '#5e6c96', '#90a2c8', '#e0ecfa'];
const LAMP = ['#6a3414', '#b4661e', '#f0a030', '#ffd65a', '#fffbd8'];
const ICE = ['#1c5a94', '#3a92d0', '#7cccf4', '#c4eeff', '#ffffff'];

const band = (p, x, top, tall) => p.cel(`M${x} ${top} h7 v${tall} h-7 Z`, IRON, { w: 0.9, sh: `M${x + 4} ${top - 1} h5 v${tall + 2} h-5 Z`, inside: () => p.fill(`M${x + 2.4} ${top + 4} h2.2 v2.2 h-2.2 Z M${x + 2.4} ${top + tall - 6} h2.2 v2.2 h-2.2 Z`, IRON[4]) });

export function paintChestBox(ctx) {
  const p = pen(ctx, { lw: 1.3 });
  p.cel('M-27 -25 H27 L25 0 H-25 Z', WOOD, { sh: 'M10 -27 H30 V2 H7 Z M-30 -6 H30 V2 H-30 Z', hi: 'M-25 -24 H4 V-22 H-25 Z', inside: () => p.line('M-26 -17 H26 M-26 -9 H26 M-8 -25 V-17 M8 -17 V-9 M-6 -9 V0', WOOD[1], 1.2) });
  for (const x of [-23, 16]) band(p, x, -25, 25);
  p.cel('M-6 -21 C-3 -26 3 -26 6 -21 L8 -8 C4 -3 -4 -3 -8 -8 Z', LAMP, { sh: 'M2 -26 H10 V-2 H3 Z', hi: 'M-3 -18 H1.500 L2 -10 C0 -8 -2 -8 -3.500 -10 Z' }); // the lock is a small lantern
  p.cel('M-8 -22 H8 V-18.500 H-8 Z M-8.500 -8.500 H8.500 V-5 H-8.500 Z', IRON, { w: 0.9, sh: 'M2 -24 H10 V-3 H2 Z' });
}
export function paintChestLid(ctx) { // the middle of its lower edge is at (0, 0)
  const p = pen(ctx, { lw: 1.3 });
  p.cel('M-29 0 V-7 C-26 -21 26 -21 29 -7 V0 Z', WOOD, { sh: 'M12 -22 C18 -14 16 -6 10 1 H32 V-22 Z M-30 -3 H30 V2 H-30 Z', hi: 'M-23 -11 C-18 -16 -8 -17 2 -17 L0 -14.500 C-8 -14.500 -16 -13 -21 -9 Z', inside: () => p.line('M-28 -7 C-14 -12 14 -12 28 -7', WOOD[1], 1.2) });
  for (const x of [-23, 16]) p.cel(`M${x} 0 V${-(x < 0 ? 14 : 16)} L${x + 7} ${-(x < 0 ? 16.500 : 13.500)} V0 Z`, IRON, { w: 0.9, sh: `M${x + 4} -20 h5 v22 h-5 Z`, inside: () => p.fill(`M${x + 2.400} -5 h2.200 v2.200 h-2.200 Z`, IRON[4]) });
}

const star = (r, thin = 0.42) => { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5; const far = k % 2 ? r * thin : r; d += `${k ? 'L' : 'M'}${(Math.cos(a) * far).toFixed(2)} ${(Math.sin(a) * far).toFixed(2)} `; } return `${d}Z`; };
const STAR = star(1, 0.48);
export function drawStar(ctx, x, y, r, turn = 0) {
  const p = pen(ctx);
  p.at(x, y, turn, () => { p.line(STAR, LAMP[0], 0.6); p.fill(STAR, LAMP[3]); p.fill('M0 -1 L.24 -.36 L.95 -.31 L0 .1 L-.95 -.31 L-.24 -.36 Z', LAMP[4]); }, r);
}
export function drawSpark(ctx, x, y, r, color, light = '#fffbe6') { // four long points
  const p = pen(ctx);
  const four = 'M0 -1 L.26 -.26 L1 0 L.26 .26 L0 1 L-.26 .26 L-1 0 L-.26 -.26 Z';
  p.at(x, y, 0, () => { p.fill(four, color); p.at(0, 0, 0, () => p.fill(four, light), 0.55); }, r);
}
export function drawSplinter(ctx, long, color) {
  const p = pen(ctx);
  const d = `M${-long} 0 L${-long * 0.1} ${-long * 0.46} L${long} 0 L${long * 0.1} ${long * 0.46} Z`;
  p.line(d, '#1d1a38', 2.2); p.fill(d, color); p.fill(`M${-long} 0 L${-long * 0.1} ${-long * 0.46} L${long} 0 Z`, 'rgba(255,255,255,.45)');
}

// A block of ice around a monster that is w wide to each side and h high. Its middle is clear, its edges are not.
export function drawIceBlock(ctx, w, h, lean) {
  const p = pen(ctx);
  const block = `M${-w} 4 L${-w - 4} ${-h * 0.55} L${-w * 0.5} ${-h} L${w * 0.35} ${-h - 6} L${w + 3} ${-h * 0.7} L${w} 4 Z`;
  p.line(block, ICE[0], 4.4);
  p.fill(block, 'rgba(124,204,244,.32)');
  p.fill(`M${w * 0.35} ${-h - 6} L${w + 3} ${-h * 0.7} L${w} 4 H${w * 0.55} L${w * 0.62} ${-h * 0.62} Z`, 'rgba(58,146,208,.34)');
  p.fill(`M${-w * 0.5} ${-h} L${w * 0.35} ${-h - 6} L${w * 0.62} ${-h * 0.62} L${-w * 0.42} ${-h * 0.74} Z`, 'rgba(255,255,255,.34)');
  p.fill(`M${-w * 0.7} ${-h * 0.2} L${-w * 0.35 + lean} ${-h * 0.62} L${-w * 0.2 + lean} ${-h * 0.62} L${-w * 0.55} ${-h * 0.2} Z M${-w * 0.42} ${-h * 0.2} L${-w * 0.1 + lean} ${-h * 0.56} H${lean} L${-w * 0.34} ${-h * 0.2} Z`, 'rgba(255,255,255,.6)');
  p.line(block, ICE[3], 1.8);
  for (const [x, tall] of [[-w - 3, 15], [-w * 0.45, 10], [w * 0.5, 12], [w + 3, 18]]) p.cel(`M${x - 6} 6 L${x - 2} ${-tall} L${x + 6} 6 Z`, ICE, { w: 0.9, sh: `M${x} ${-tall - 2} L${x + 9} 8 H${x} Z` });
}

// One arc of stone-hard light over a boss that hides.
export function drawShelterArc(ctx, w, h) {
  const p = pen(ctx);
  const arc = (a, b) => `M${-w - a} -4 C${-w - a} ${-h - a} ${w + a} ${-h - a} ${w + a} -4 L${w - b} -4 C${w - b} ${-h + b * 1.3} ${-w + b} ${-h + b * 1.3} ${-w + b} -4 Z`;
  p.fill(arc(5, 7), '#2a3a6a'); p.fill(arc(3, 5), '#7f9ad0'); p.fill(arc(2, 0.5), '#f0f8ff');
}

// The trap of the hunter, open and waiting. Its middle is at (0, 0).
const STEEL = ['#16203c', '#4c5e84', '#8ca2c4', '#d2e0f0', '#ffffff'];
export function drawJaws(ctx) {
  const p = pen(ctx, { lw: 1.1 });
  p.cel('M-26 2 C-18 8 18 8 26 2 L22 -2 C14 3 -14 3 -22 -2 Z', STEEL, { sh: 'M-28 4 C-10 7 10 7 28 4 V10 H-28 Z' });
  for (const s of [-1, 1]) p.at(0, 0, 0, () => p.cel('M5 3 L6 -8 L10 -2 L13 -13 L16 -4 L21 -15 L22 -5 L29 -11 L26 3 C20 6 11 6 5 3 Z', STEEL, { sh: s < 0 ? 'M4 0 C12 3 22 2 30 -4 V8 H4 Z' : 'M8 8 L30 -14 V8 Z', hi: 'M7 -3 L8 0 L7 1 Z M13.500 -9 L14.500 -3 L12.500 -2 Z M20.500 -10 L20.800 -4 L18.500 -3 Z' }), s, 1);
  p.cel('M0 -8 L6 -1 L0 6 L-6 -1 Z', ICE, { w: 1, sh: 'M0 -9 L8 -1 L0 7 Z', hi: 'M-3.500 -1 L0 -5 L.5 -1.500 Z' });
}
