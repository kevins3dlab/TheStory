// The smallest drawings that work, for the skills of level 16 until their real ones are there (step 14, part 2). Then this file goes away.
const NAMES = ['shieldThrow', 'iceLantern', 'netArrow', 'fanOfKnives', 'leap', 'smallAndGreen', 'netSnare'];

const dot = ({ ctx, color }, y, r) => { ctx.fillStyle = `rgb(${color})`; ctx.beginPath(); ctx.arc(0, y, r, 0, Math.PI * 2); ctx.fill(); };
const shape = { shot: (d) => dot(d, 0, 7), hit: (d) => dot(d, -28, 6 + d.t * 18), cast: (d) => dot(d, -40, 4 + d.t * 8) };

export const STAND_IN_SHAPES = Object.fromEntries(NAMES.map((name) => [name, shape]));
export const STAND_IN_ICONS = Object.fromEntries(NAMES.map((name) => [name, (p) => { p.d(12, 12, 7, 1); p.d(12, 12, 3, 2); }]));
