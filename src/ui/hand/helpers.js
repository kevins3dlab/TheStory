// Those who fight along, drawn by hand: Burr the frost badger, the toadlings and Old Croaker. They face right, with their feet at (0, 0).
// Each is a function (p, m), like the monsters in beasts.js. m: sq pressed down, step: the legs apart, up: off the ground, open: the mouth
import { pen } from './pen.js';
import { toad } from './fine-helpers.js';
import { badger } from './fine-helpers-badger.js';

export const HELPER_POSES = {
  idle: { sq: 0, step: 0, up: 0, open: 0 }, idle2: { sq: 1, step: 0, up: 0, open: 0 },
  walk1: { sq: 0, step: 1, up: 1, open: 0 }, walk2: { sq: 1.3, step: -1, up: 0, open: 0 },
  ready: { sq: 2.4, step: 0, up: 0, open: 0 }, strike: { sq: -1, step: 0.8, up: 2, open: 1 },
};
export function helperPoseAt({ time = 0, walking = false, swing = 0 }) {
  const p = 1 - swing;
  if (swing > 0 && p < 0.14) return 'ready';
  if (swing > 0 && p < 0.65) return 'strike';
  if (walking) return time * 7 % 2 < 1 ? 'walk1' : 'walk2';
  return time % 1 < 0.5 ? 'idle' : 'idle2';
}

export const HELPERS = {
  badger: { draw: badger, scale: 0.94 },
  toadling: { draw: (p, m) => toad(p, m, false), scale: 0.78 },
  croaker: { draw: (p, m) => toad(p, m, true), scale: 1.62 },
};
export function paintHelper(ctx, kind, pose) {
  const { draw, scale } = HELPERS[kind];
  ctx.save();
  ctx.scale(scale, scale);
  draw(pen(ctx, { lw: scale > 1.2 ? 1 : 1.25 }), HELPER_POSES[pose]);
  ctx.restore();
}
