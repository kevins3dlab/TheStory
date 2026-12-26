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
const STONE = ['#7a2c0c', '#d8641a', '#ff9f2e', '#ffd860', '#fffbe0']; // a stone that glows like a lantern
const IVORY = ['#3a2030', '#a08878', '#d8c4a8', '#fff4dc', '#ffffff'];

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

// ---------- Accessories ----------
function light(ctx, x, y, r) { // a warm light behind a stone
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,200,90,.85)'); g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const cord = (p, d, cols, w) => { p.line(d, cols[0], w + 2.2); p.line(d, cols[3], w); };

function ring(ctx) { // a small lantern sits on it instead of a stone
  const p = pen(ctx, { lw: 1.7 });
  light(ctx, 24, 15, 19);
  p.cel('M10 31 a14 13 0 1 1 28 0 a14 13 0 1 1 -28 0 Z M15 31.500 a9 8.500 0 1 0 18 0 a9 8.500 0 1 0 -18 0 Z', BRASS, { sh: 'M29 16 C35 24 34 38 14 40 L16 47 H42 V16 Z', hi: 'M12 31 C12 25 15 21 18.500 20 L19.500 21.500 C16 23.500 14 27 14 31 Z' });
  p.cel('M15 24 C18 21 30 21 33 24 L30 28 C26 26.500 22 26.500 18 28 Z', BRASS, { w: 1.3, sh: 'M26 20 H35 V30 H26 Z' });
  p.cel('M18 10 H30 L32.500 16 L30 23 H18 L15.500 16 Z', STONE, { w: 1.4, sh: 'M25 9 H34 V25 H19 L26 20 Z', hi: 'M19 11.500 H23 L21 16 L22 20 L19 20 L17.500 16 Z' });
  cord(p, 'M24 10 V23', BRASS, 1.2);
  p.cel('M16 11 C18 6 21 4.500 24 3 C27 4.500 30 6 32 11 Z', BRASS, { w: 1.4, sh: 'M25 2 H34 V13 H24 Z' });
}
function earrings(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  for (const [x, y] of [[14, 0], [34, 5]]) p.at(x, y, 0, () => {
    light(ctx, 0, 27, 14);
    cord(p, 'M-3 11 C-7 3 4 0 4 7 C4 10 1 10 0 14', BRASS, 1.9);
    p.cel('M-5.500 19 C-5 14 -2 13 0 13 C2 13 5 14 5.500 19 Z', BRASS, { w: 1.4, sh: 'M1 12 H7 V21 H0 Z' });
    p.cel('M0 17.500 C5 22 8.500 26 8.500 30 C8.500 35 5 38 0 38 C-5 38 -8.500 35 -8.500 30 C-8.500 26 -5 22 0 17.500 Z', STONE, { sh: 'M3 18 C6 28 4 34 -5 36 V41 H11 V18 Z', hi: 'M-2 23 C-5 26 -6.500 29 -6 32 L-3.500 32 C-4 29 -3 26 -1 24 Z' });
    p.cel('M-3 37 H3 L0 42 Z', BRASS, { w: 1.3 });
  });
}
function mask(ctx) { // for the eyes only, the background shows through it
  const p = pen(ctx, { lw: 1.7 });
  cord(p, 'M5 20 C2 26 3 33 7 40 M43 20 C46 26 45 33 41 40', PURPLE, 2.2); // ribbons
  const shape = 'M3 7 C9 12 16 13 24 11 C32 13 39 12 45 7 C47 14 46 22 43 28 C40 34 34 36 30 33 C27 31 26 28 24 27 C22 28 21 31 18 33 C14 36 8 34 5 28 C2 22 1 14 3 7 Z';
  p.cel(`${shape} M8.500 21 C10 27 17 28 20.500 24 C18 18.500 12 17 8.500 21 Z M39.500 21 C36 17 30 18.500 27.500 24 C31 28 38 27 39.500 21 Z`, IVORY, {
    sh: 'M30 8 C36 20 34 27 24 26 C20 30 14 34 4 26 V38 H48 V8 Z', hi: 'M5.500 11 C9 14 13 15 18 14.500 L17 16.500 C12 17 8 16 5.500 14 Z' });
  p.line('M6.500 23 C10 31 18 31 22.500 23.500 M41.500 23 C38 31 30 31 25.500 23.500', BRASS[2], 1.3);
  p.cel('M24 5 L29 13 L24 21 L19 13 Z', BRASS, { w: 1.4, sh: 'M24 4 H31 V23 H24 Z' });
  p.cel('M24 9 L26.500 13 L24 17 L21.500 13 Z', RED, { w: 1 });
}
function necklace(ctx) { // a sun with a stone on a fine chain
  const p = pen(ctx, { lw: 1.7 }), chain = 'M7 4 C8 15 14 23 24 25 C34 23 40 15 41 4';
  light(ctx, 24, 33, 17);
  p.line(chain, BRASS[0], 4.4); p.line(chain, BRASS[2], 2);
  for (const [x, y] of [[7.300, 7], [9.500, 13], [13.300, 18.500], [18.500, 22.800], [29.500, 22.800], [34.700, 18.500], [38.500, 13], [40.700, 7]]) p.fill(`M${x - 1.7} ${y} a1.700 1.700 0 1 0 3.400 0 a1.700 1.700 0 1 0 -3.400 0 Z`, BRASS[4]);
  p.cel('M24 21 L27.500 25.500 L33.500 25 L33 31 L37 35 L32.500 38.500 L31 44 L24 42.500 L17 44 L15.500 38.500 L11 35 L15 31 L14.500 25 L20.500 25.500 Z', BRASS, { sh: 'M26 20 C32 30 30 39 13 39 V46 H39 V20 Z', hi: 'M16 26.500 L20 27 L16.500 31 Z' });
  p.cel('M24 26.500 C28.500 29 30.500 32 30 35 C29.500 38.500 27 40 24 40 C21 40 18.500 38.500 18 35 C17.500 32 19.500 29 24 26.500 Z', STONE, { w: 1.3, sh: 'M26 26 C28 33 26 37 19 38 V42 H33 V26 Z', hi: 'M22.500 29.500 C20.500 31 19.500 33 20 35 L22 35 C22 33 22.500 31 24 30 Z' });
}
function belt(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  p.cel('M2 17 C16 21 32 21 46 17 L46 32 C32 36 16 36 2 32 Z', WOOD, { sh: 'M1 27 C16 31 32 31 47 27 V38 H1 Z', hi: 'M3 18.500 C8 20 12 20.500 15 20.800 V22.300 C11 22 7 21.500 3 20.200 Z', inside: () => { for (const x of [6, 10, 38, 42]) p.fill(`M${x - 1.2} 26 a1.200 1.400 0 1 0 2.400 0 a1.200 1.400 0 1 0 -2.400 0 Z`, WOOD[0]); } });
  for (const x of [13.5, 34.5]) p.cel(`M${x - 2} 17.500 H${x + 2} V36 H${x - 2} Z`, BRASS, { w: 1.2, sh: `M${x} 16 H${x + 4} V38 H${x} Z` });
  p.cel('M17 13 L24 10 L31 13 L34 26 L31 39 L24 42 L17 39 L14 26 Z', BRASS, { sh: 'M27 9 C31 22 29 34 14 36 V44 H36 V9 Z', hi: 'M18 14.500 L23 12.200 L23 14 L19 16 L17.500 23 L16 25 Z' });
  p.cel('M24 16 L29 26 L24 36 L19 26 Z', RED, { w: 1.4, sh: 'M24 15 L31 26 L24 38 Z', hi: 'M23 20 L21 25.500 L22.500 26 L24 21 Z' });
}
function cape(ctx) {
  const p = pen(ctx, { lw: 1.7 });
  p.cel('M15 9 C10 18 6 30 4 40 L11 38 L16 43 L24 39 L32 43 L37 38 L44 40 C42 30 38 18 33 9 Z', RED, { sh: 'M30 8 C34 20 34 32 28 45 H46 V8 Z M15 14 C15 26 13 34 10 42 L16 45 C19 34 19 24 19 14 Z', hi: 'M13.500 16 C10.500 23 8.500 30 7 36 L9 35.500 C10.500 29 12 22 14.500 17 Z', inside: () => p.line('M24 15 C23.500 24 24 32 24 40 M29.500 16 C32 24 33 32 33.500 41', RED[1], 1.4) });
  p.line('M5.500 37 L11.500 35 L16.500 39.700 L24 36 L31.500 39.700 L36.500 35 L42.500 37', BRASS[3], 1.7);
  p.cel('M12 13 C11 7 16 4 24 6 C32 4 37 7 36 13 C32 18 28 18.500 24 16 C20 18.500 16 18 12 13 Z', IVORY, { sh: 'M28 4 C31 10 25 14 12 13.500 V20 H38 V4 Z', inside: () => p.line('M16 9 L17 12 M20.500 8 L20.500 11 M28 8 L28 11 M32 9 L31 12', IVORY[1], 1.2) });
  p.cel('M24 9.500 a5 5 0 1 0 .01 0 Z', BRASS, { w: 1.4, sh: 'M25 8 H31 V21 H21 Z' });
  p.cel('M24 12 a2.500 2.500 0 1 0 .01 0 Z', STONE, { w: 1 });
}
function charm(ctx) { // a paper lantern on a knot, with a tassel
  const p = pen(ctx, { lw: 1.7 });
  light(ctx, 24, 23, 21);
  cord(p, 'M24 12 C17 8 20 2 24 2 C28 2 31 8 24 12', RED, 1.8);
  cord(p, 'M24 34 V38', RED, 1.8);
  p.cel('M20.500 37.500 H27.500 L29.500 46 L26 44.500 L24 46.500 L22 44.500 L18.500 46 Z', RED, { w: 1.3, sh: 'M24.500 36 H31 V48 H24.500 Z' });
  p.cel('M17 14 H31 C37 18 37 29 31 33 H17 C11 29 11 18 17 14 Z', STONE, { sh: 'M29 13 C32 21 30 29 15 31 V35 H38 V13 Z', hi: 'M17.500 17 C14.500 20 14.500 25 16 28 L18 27.500 C17 24 17 20 19 17 Z', inside: () => p.line('M21 13 C18.500 19 18.500 28 21 34 M27 13 C29.500 19 29.500 28 27 34', STONE[1], 1.3) });
  p.cel('M24 18.500 L25.500 22 L29 23.500 L25.500 25 L24 28.500 L22.500 25 L19 23.500 L22.500 22 Z', RED, { w: 0.6 });
  for (const y of [11, 32]) p.cel(`M16.500 ${y} H31.500 V${y + 3.5} H16.500 Z`, BRASS, { w: 1.3, sh: `M25 ${y - 1} H33 V${y + 5} H25 Z` });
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
  ring: ['#2b3a78', ring],
  earrings: ['#7c3a7e', earrings],
  mask: ['#7a2c34', mask],
  necklace: ['#245a4c', necklace],
  belt: ['#48607c', belt],
  cape: ['#3c4a34', cape],
  charm: ['#46307a', charm],
};

export function paintGear(ctx, type) {
  const [color, draw] = GEAR_ICONS[type];
  ctx.fillStyle = color; ctx.fillRect(0, 0, 48, 48);
  ctx.globalAlpha = 0.22; poly(ctx, [[0, 0], [48, 0], [48, 14], [0, 40]], '#ffffff');
  ctx.globalAlpha = 1;
  ctx.save(); draw(ctx); ctx.restore();
}
