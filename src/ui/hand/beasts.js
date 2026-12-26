// The monsters and bosses of the Lantern Road, drawn by hand. They face left, with their feet at (0, 0).
// Each is a function (p, m): p is the pen, m says what the body does in this drawing.
//   sq: pressed down a little (breathing), lean: turn of the body, arm: -1 pulled back to 1 all the way out, open: mouth, out: dazed
import { pen } from './pen.js';
import { drownedBell } from './beast-bell.js';
import { EMBERS } from './beasts-ember.js';
import { MEADOW } from './beasts-meadow.js';
import { mossling, oldStump } from './fine-beasts.js';
import { bramblehog, cinderBat, puddlekin } from './fine-beasts-small.js';
import { bigMoss, grandfatherMoss } from './fine-beasts-moss.js';
import { puddleDuke, theOverflow } from './fine-beasts-water.js';
import { nightFlapper, sootMother } from './fine-beasts-night.js';
import { bristleKing, stoneJaw, thornback } from './fine-beasts-iron.js';

export const BEAST_POSES = {
  idle: { sq: 0, lean: 0, arm: 0, open: 0 },
  idle2: { sq: 1, lean: 0, arm: 0.12, open: 0 },
  ready: { sq: 1.6, lean: 0.1, arm: -1, open: 0 },
  strike: { sq: -1, lean: -0.13, arm: 1, open: 1 },
  dazed: { sq: 1.4, lean: 0.12, arm: 0.1, open: 0, out: true },
};
export function beastPoseAt({ time = 0, swing = 0, dazed = false }) {
  if (dazed) return 'dazed';
  const p = 1 - swing;
  if (swing > 0 && p < 0.14) return 'ready';
  if (swing > 0 && p < 0.6) return 'strike';
  return time % 1 < 0.5 ? 'idle' : 'idle2';
}

// scale: how much bigger it is shown. flies: it beats its wings and bobs up and down.
// states: it also has other looks, each with all poses. hangs: it swings around a point this high up (before the scale).
export const BEASTS = {
  mossling: { draw: mossling, scale: 0.86 }, puddlekin: { draw: puddlekin, scale: 0.92 }, cinderBat: { draw: cinderBat, scale: 0.94, flies: true }, bramblehog: { draw: bramblehog, scale: 0.9 },
  bigMoss: { draw: bigMoss, scale: 1.62 }, puddleDuke: { draw: puddleDuke, scale: 2.2 }, nightFlapper: { draw: nightFlapper, scale: 2.2, flies: true }, thornback: { draw: thornback, scale: 2.05 },
  grandfatherMoss: { draw: grandfatherMoss, scale: 1.85 }, theOverflow: { draw: theOverflow, scale: 2.35 }, sootMother: { draw: sootMother, scale: 2.15, flies: true }, bristleKing: { draw: bristleKing, scale: 1.85 },
  stoneJaw: { draw: stoneJaw, scale: 1.9 }, oldStump: { draw: oldStump, scale: 1.95 },
  ...MEADOW, ...EMBERS,
  drownedBell: { draw: drownedBell, scale: 1.95, states: ['', 'shell', 'open'], hangs: 78 },
};
export function paintBeast(ctx, kind, pose, state = '') {
  const { draw, scale } = BEASTS[kind];
  ctx.save();
  ctx.scale(scale, scale);
  draw(pen(ctx, { lw: scale > 1.2 ? 0.95 : 1.15 }), { ...BEAST_POSES[pose], state });
  ctx.restore();
}
