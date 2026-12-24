// Small skill icons, drawn in code. One drawing per shape in data/skill-visuals.js, on a 24 by 24 grid.
import { SKILL_VISUALS } from '../data/skill-visuals.js';

const TAU = Math.PI * 2;

// l: line through points. f: filled shape. o: ring. d: dot. A colour of 1 is the skill's colour, 2 its accent.
export const ICONS = {
  chop: (p) => { p.f([[4, 6], [12, 2], [20, 9], [20, 19], [15, 11], [9, 7]], 1); p.l([[5, 20], [13, 12]], 2, 2.5); },
  shield: (p) => { p.f([[12, 3], [19, 5], [18, 14], [12, 21], [6, 14], [5, 5]], 1); p.l([[12, 7], [12, 16]], 2, 2); p.l([[8, 10], [16, 10]], 2, 2); },
  bulwark: (p) => { p.f([[12, 2], [20.5, 7], [20.5, 17], [12, 22], [3.5, 17], [3.5, 7]], 1); p.l([[12, 7], [16.5, 9.5], [16.5, 14.5], [12, 17], [7.5, 14.5], [7.5, 9.5], [12, 7]], 2, 2); },
  sweep: (p) => { p.f([[2, 11], [7, 17], [15, 18], [22, 9], [20, 18], [13, 22], [5, 19]], 1); p.l([[5, 8], [12, 11], [19, 5]], 2, 1.8); },
  wind: (p) => { p.l([[4, 19], [16, 17], [18, 13], [8, 12], [6, 8], [15, 6], [19, 3]], 1, 2.6); p.l([[18, 18], [18, 22]], 2, 2); p.l([[16, 20], [20, 20]], 2, 2); },
  quake: (p) => { p.l([[2, 13], [8, 15], [11, 12], [15, 16], [22, 13]], 1, 2.5); p.l([[11, 13], [9, 21]], 1, 2); p.l([[15, 16], [17, 22]], 1, 2); p.f([[5, 8], [8, 4], [10, 8]], 2); p.f([[14, 7], [18, 3], [19, 8]], 2); },
  ember: (p) => { p.f([[12, 2], [18, 10], [18, 17], [12, 22], [6, 17], [6, 11], [9, 12]], 1); p.f([[12, 11], [15, 16], [12, 20], [9, 16]], 2); },
  glow: (p) => { p.o(12, 12, 8, 1, 2); p.l([[12, 7], [12, 17]], 2, 3.2); p.l([[7, 12], [17, 12]], 2, 3.2); },
  sparks: (p) => { p.f([[13, 2], [5, 13], [11, 13], [9, 22], [19, 10], [13, 10]], 1); p.d(4, 6, 1.5, 2); p.d(20, 18, 1.5, 2); },
  lanterns: (p) => { p.f([[8, 6], [16, 6], [18, 12], [16, 18], [8, 18], [6, 12]], 1); p.l([[9, 4], [15, 4]], 2, 2); p.d(12, 12, 2.6, 2); p.l([[12, 19], [12, 22]], 1, 1.8); },
  frost: (p) => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2; p.l([[12 - Math.cos(a) * 9, 12 - Math.sin(a) * 9], [12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9]], i ? 1 : 2, 2.2); } p.o(12, 12, 4, 2, 1.5); },
  star: (p) => { p.f(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 3 : 7; const a = (i * Math.PI) / 5 - Math.PI / 2; return [14 + Math.cos(a) * r, 15 + Math.sin(a) * r]; }), 2); p.l([[3, 3], [8, 9]], 1, 2.5); p.l([[9, 2], [12, 6]], 1, 2); p.l([[2, 9], [6, 13]], 1, 2); },
  twin: (p) => { for (const y of [8, 16]) { p.l([[3, y], [16, y]], 1, 2.2); p.f([[21, y], [15, y - 3.5], [15, y + 3.5]], 2); } },
  lance: (p) => { p.l([[2, 22], [17, 7]], 1, 2.6); p.f([[22, 2], [19, 11], [13, 5]], 2); p.l([[7, 10], [14, 17]], 1, 1.5); },
  rain: (p) => { for (const [x, y] of [[6, 13], [12, 20], [18, 13]]) { p.l([[x, y - 10], [x, y]], 1, 2); p.f([[x, y + 3], [x - 3, y - 2], [x + 3, y - 2]], 2); } },
  pin: (p) => { p.l([[4, 5], [20, 19]], 2, 2); p.l([[20, 5], [4, 19]], 2, 2); p.l([[12, 2], [12, 15]], 1, 3); p.f([[12, 22], [8, 14], [16, 14]], 1); },
  fireflies: (p) => { for (const [x, y] of [[5, 7], [12, 4], [18, 9], [8, 15], [16, 18]]) { p.d(x, y, 3, 1); p.d(x, y, 1.4, 2); } },
  cuts: (p) => { p.f([[3, 5], [13, 8], [21, 18], [10, 13]], 1); p.f([[4, 20], [10, 11], [21, 4], [14, 14]], 2); },
  mark: (p) => { p.o(12, 12, 7, 1, 2.4); p.l([[12, 1.5], [12, 6]], 1, 2.4); p.l([[12, 18], [12, 22.5]], 1, 2.4); p.l([[1.5, 12], [6, 12]], 1, 2.4); p.l([[18, 12], [22.5, 12]], 1, 2.4); p.f([[12, 7.5], [13.5, 10.5], [16.5, 12], [13.5, 13.5], [12, 16.5], [10.5, 13.5], [7.5, 12], [10.5, 10.5]], 2); },
  smoke: (p) => { p.d(8, 15, 5, 1); p.d(16, 15.5, 4.6, 1); p.d(12, 10, 5, 1); p.d(6, 20, 3, 1); p.d(18, 20, 3, 1); p.l([[9, 11], [11, 8.5], [14, 9.5]], 2, 1.8); p.l([[14, 17], [16, 14.5], [19, 15.5]], 2, 1.8); p.d(18, 4, 1.8, 2); },
  spin: (p) => { p.l([[20.5, 9], [17, 4.5], [12, 3], [7, 4.5], [4, 8.5]], 1, 2.8); p.l([[3.5, 15], [7, 19.5], [12, 21], [17, 19.5], [20, 15.5]], 1, 2.8); p.f([[1, 7], [8, 8], [3.5, 13]], 2); p.f([[23, 17], [16, 16], [20.5, 11]], 2); p.d(12, 12, 2.4, 2); },
  flurry: (p) => { p.l([[3, 6], [15, 3]], 2, 2); p.l([[4, 13], [20, 6]], 1, 2.6); p.l([[3, 19], [21, 11]], 2, 2); p.l([[8, 21.5], [21, 17]], 1, 2.6); p.l([[17, 2.5], [21, 2]], 1, 2); },
  dark: (p) => { p.d(12, 12, 9.5, 1); p.o(12, 12, 9.5, 2, 1.2); p.f([[21.5, 1.5], [13.8, 13.8], [2.5, 22.5], [10.2, 10.2]], 2); },
  moon: (p) => { p.f(Array.from({ length: 21 }, (_, i) => (i <= 10 ? [11 + Math.cos(-2 + i * 0.4) * 9, 12 + Math.sin(-2 + i * 0.4) * 9] : [6 + Math.cos(2.1 - (i - 10) * 0.42) * 8, 12 + Math.sin(2.1 - (i - 10) * 0.42) * 8])), 1); p.d(5, 6, 1.5, 2); p.d(4, 16, 1.2, 2); },
};

export function drawSkillIcon(canvas, id) {
  const { shape, color, accent } = SKILL_VISUALS[id];
  drawIcon(canvas, ICONS[shape], color, accent);
}

// Draws it now, and again after a graphics reset. draw is a function that takes the canvas.
export function keepDrawn(canvas, draw) {
  draw(canvas);
  canvas.addEventListener('contextrestored', () => draw(canvas));
}

export function drawIcon(canvas, picture, color, accent, size = 24) {
  const dots = Math.min(3, window.devicePixelRatio || 1) * 1.5;
  canvas.width = canvas.height = Math.round(size * dots);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 24, canvas.width / 24);
  ctx.fillStyle = '#131c27';
  ctx.fillRect(0, 0, 24, 24);
  ctx.fillStyle = `rgba(${color},.2)`;
  ctx.fillRect(0, 0, 24, 24);
  ctx.lineCap = ctx.lineJoin = 'round';
  const rgb = (c) => `rgb(${c === 1 ? color : accent})`;
  const trace = (points) => { ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); };
  picture({
    l(points, c, width) { trace(points); ctx.strokeStyle = rgb(c); ctx.lineWidth = width; ctx.stroke(); },
    f(points, c) { trace(points); ctx.closePath(); ctx.fillStyle = rgb(c); ctx.fill(); },
    o(x, y, r, c, width) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = rgb(c); ctx.lineWidth = width; ctx.stroke(); },
    d(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = rgb(c); ctx.fill(); },
  });
}
