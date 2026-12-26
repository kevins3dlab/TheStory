// The warriors of the kingdom: which drawing is shown when. How they look: fine-warriors.js.
import { figure } from './body.js';
import { militia, shieldbearer, slinger, wallbreaker } from './fine-warriors.js';

export const WARRIOR_LOOKS = { militia, slinger, shieldbearer, wallbreaker };
export const WARRIOR_POSES = ['idle', 'idle2', 'walk1', 'walk2', 'walk3', 'walk4', 'ready', 'strike', 'hold'];
const WALK = ['walk1', 'walk2', 'walk3', 'walk4'];
export function warriorPoseAt({ time = 0, walking = false, swing = 0 }) {
  const p = 1 - swing;
  if (swing > 0 && p < 0.72) return p < 0.12 ? 'ready' : p < 0.44 ? 'strike' : 'hold';
  return walking ? WALK[Math.floor(time * 8) % 4] : time % 1.2 < 0.6 ? 'idle' : 'idle2';
}
export const paintWarrior = (ctx, kind, pose) => figure(ctx, WARRIOR_LOOKS[kind], pose, { lw: 1.4 });
