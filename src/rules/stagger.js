// The stagger bar: enough hits knock a boss down for a moment. Numbers: data/stagger.js. rules/combat.js decides when things happen.
// For the screen: monster.stagger is { fill, downFor, downAll }, or null for a small monster. fill: from 0 to 1. downFor: seconds it is
// still down, or 0. downAll: how long that was at the start. All of it is on the monster, so nothing is left when that monster is gone.
import { STAGGER } from '../data/stagger.js';

// downs: how many times it has been knocked down.
export const noStagger = (boss) => ({ stagger: boss ? { fill: 0, downFor: 0, downAll: 0 } : null, downs: 0 });

export const isDown = (monster) => monster.stagger?.downFor > 0;

// Nothing fills the bar while the boss is down.
function fill(monster, amount) {
  const { stagger } = monster;
  if (stagger && !isDown(monster)) stagger.fill = Math.min(1, stagger.fill + amount / STAGGER.grows ** monster.downs);
}

// lost: the HP that the boss really lost.
export const fillByDamage = (monster, lost) => fill(monster, (lost / monster.maxHp) * STAGGER.damage);
// dazed, iced: true or false. cracks: how many new ones. more: what the skill itself adds.
export const fillByHit = (monster, { dazed, iced, cracks, more }) =>
  fill(monster, (dazed ? STAGGER.daze : 0) + (iced ? STAGGER.ice : 0) + cracks * STAGGER.crack + more);
export const fillByRings = (monster, amount) => fill(monster, amount);

// Returns true if the bar was full. Then the boss is down, and the bar starts again.
export function goesDown(monster) {
  const { stagger } = monster;
  if (!stagger || stagger.fill < 1) return false;
  Object.assign(stagger, { fill: 0, downFor: STAGGER.time, downAll: STAGGER.time });
  monster.downs++;
  return true;
}

// Time goes by. Returns true in the moment it gets up.
export function getsUp(monster, dt) {
  if (!isDown(monster)) return false;
  monster.stagger.downFor = Math.max(0, monster.stagger.downFor - dt);
  return !isDown(monster);
}
