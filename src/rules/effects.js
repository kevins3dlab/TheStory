// Armor, cracks in it, and the mark of the archer. rules/combat.js decides when they happen.
import { CRACKS, MARK } from '../data/effects.js';
import { MONSTERS } from '../data/monsters.js';

// How a monster starts a fight.
export const noEffects = () => ({ cracks: 0, cracksFor: 0, markedFor: 0 });

const fullArmor = (monster) => MONSTERS[monster.kind].armor ?? 0;
// The part of every hit that the armor takes away right now.
export const armorOf = (monster) => Math.max(0, fullArmor(monster) - monster.cracks * CRACKS.each);

// What is left of a hit. The armor also holds back a part of the extra damage of the mark.
export const getsThrough = (monster, damage) => damage * (1 + (monster.markedFor > 0 ? MARK.more : 0)) * (1 - armorOf(monster));

// Returns false if there is no armor to crack. One more crack than possible still starts the time again.
export function crack(monster, count) {
  if (!count || !fullArmor(monster)) return false;
  monster.cracks = Math.min(CRACKS.most, monster.cracks + count);
  monster.cracksFor = CRACKS.time;
  return true;
}

export function mark(monster) {
  monster.markedFor = MARK.time;
}

export function fadeEffects(monster, dt) {
  monster.markedFor = Math.max(0, monster.markedFor - dt);
  monster.cracksFor = Math.max(0, monster.cracksFor - dt);
  if (!monster.cracksFor) monster.cracks = 0;
}
