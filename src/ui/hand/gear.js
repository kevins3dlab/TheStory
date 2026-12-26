// The gear icons, on a grid of 48 by 48. The weapons are the ones the heroes really carry.
import { poly } from './brushes.js';
import { axe } from './berserker.js';
import { WEAPONS } from './heroes-lantern.js';
import { crossbow } from './hunter.js';
import { fan } from './chanter.js';
import { fist } from './monk.js';
import { pen } from './pen.js';
import { BLUE, BRASS, BARK, PURPLE, RED, WOOD } from './town-kit.js';
import { crook } from './witch.js';

const ALL = { ...WEAPONS, axe, crossbow, crook, fist, fan };
// name, where its grip is, how far it is turned, and how big
const held = (name, x, y, turn, size) => (ctx) => { ctx.translate(x, y); ctx.scale(size, size); ALL[name](pen(ctx, { lw: 1.6 }), 0, 0, turn); };
const UP = -Math.PI / 4;

function gloves(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  p.cel('M13 31 C9 25 5 23 6 18 C7 14 11 15 14 20 L13 9 C13 5 18 5 18.500 9 C19 5 24.500 5 25 9 C26 6 31 7 31 11 C32 9 36 10 36 14 L36 31 C32 35 17 35 13 31 Z', WOOD, { sh: 'M27 16 C31 22 27 30 12 30 V38 H40 V8 H34 Z', hi: 'M15 9 C15 7 17 7 17 9 L18 18 H16 Z', inside: () => p.line('M19 9 L20 20 M25 9 L25.500 20 M31 12 L31 21', WOOD[1], 1.6) });
  p.cel('M11 31 C18 34 31 34 38 31 L39 41 C31 45 18 45 10 41 Z', BRASS, { sh: 'M28 30 H42 V46 H8 V41 C20 43 30 41 28 30 Z', hi: 'M13 34 C17 35.500 20 36 24 36 V37.500 C20 37.500 16 37 13 35.500 Z' });
  p.cel('M24 34.500 L28 38.500 L24 42.500 L20 38.500 Z', RED, { w: 1.2, sh: 'M24 34 L30 38 L24 44 Z' });
}
function hat(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  p.cel('M3 36 C3 30 14 28 24 28 C34 28 45 30 45 36 C45 42 34 44 24 44 C14 44 3 42 3 36 Z', BLUE, { sh: 'M5 37 C16 42 34 42 46 33 V46 H3 Z' });
  p.cel('M12 35 C13 22 17 9 29 5 C35 3 41 7 40 12 C37 10 33 11 32 14 C33 21 35 28 36 35 C30 39 18 39 12 35 Z', BLUE, { sh: 'M27 8 C25 20 27 32 20 40 H40 V10 Z', hi: 'M16 28 C17 20 20 13 25 10 C22 16 20 22 19 29 Z' });
  p.cel('M12 32 C18 36 30 36 35.500 31 L36.500 36 C30 41 18 41 11.500 37 Z', BRASS, { w: 1.4, sh: 'M26 30 H40 V42 H12 V39 C20 40 27 38 26 30 Z' });
  p.cel('M39 11 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 Z', BRASS, { w: 1.4 });
  p.cel('M23 32.500 L27 36 L23 40 L19 36 Z', PURPLE, { w: 1.2, sh: 'M23 32 L28 36 L23 41 Z' });
}
function shoes(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  const boot = () => {
    p.cel('M10 8 C15 10 21 10 26 8 L26 24 C31 27 40 27 42 33 L42 38 H9 C8 30 11 18 10 8 Z', RED, { sh: 'M19 6 C22 20 18 30 6 32 V42 H46 V26 L27 22 V6 Z', hi: 'M12.500 13 C14 14 15 14 16 14 L15 25 H12.500 Z' });
    p.cel('M8 37 H43 C44 40 43 42 42 42 H9 C7.500 42 7.500 39 8 37 Z', BARK, { w: 1.4 });
    p.cel('M8.500 6 C14 9 22 9 27.500 6 L28 13 C22 16 14 16 8.500 13 Z', BRASS, { w: 1.4, sh: 'M19 5 H30 V17 H9 V14 C16 15 20 12 19 5 Z' });
    p.line('M20 21 L26 19 M21 26 L28 23.500', BRASS[3], 2);
  };
  ctx.save(); ctx.translate(5, -2); boot(); ctx.restore();
  ctx.translate(-4, 3); boot();
}

// The colour behind it, and the drawing.
export const GEAR_ICONS = {
  sword: ['#3c5a96', held('sword', 13, 35, UP, 0.62)],
  staff: ['#8a4a2c', held('staff', 17, 32, UP, 0.43)],
  bow: ['#2f7a4c', held('bow', 22, 26, UP, 0.48)],
  dagger: ['#9a3458', held('dagger', 14, 34, UP, 0.85)],
  axe: ['#5c5670', held('axe', 15, 33, UP, 0.45)],
  branch: ['#4c7a34', held('crook', 17, 31, UP, 0.43)],
  crossbow: ['#2f6a86', held('crossbow', 20, 28, UP, 0.56)],
  fists: ['#1f7d74', held('fist', 23, 24, -0.6, 1.02)],
  fans: ['#a8662a', held('fan', 24, 35, -Math.PI / 2, 0.56)],
  gloves: ['#7a5a2c', gloves],
  hat: ['#5a44a0', hat],
  shoes: ['#2c7a78', shoes],
};

export function paintGear(ctx, type) {
  const [color, draw] = GEAR_ICONS[type];
  ctx.fillStyle = color; ctx.fillRect(0, 0, 48, 48);
  ctx.globalAlpha = 0.22; poly(ctx, [[0, 0], [48, 0], [48, 14], [0, 40]], '#ffffff');
  ctx.globalAlpha = 1;
  ctx.save(); draw(ctx); ctx.restore();
}
