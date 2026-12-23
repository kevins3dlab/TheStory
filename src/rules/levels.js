// Levels, EXP and the stats that come from them.
import { CLASSES } from '../data/classes.js';

export const MAX_LEVEL = 60;

export const expNeeded = (level) => 25 + level * 25;

export function heroStats(cls, level) {
  const c = CLASSES[cls];
  return { maxHp: c.hp + (level - 1) * c.hpUp, atk: c.atk + (level - 1) * c.atkUp };
}

// Adds EXP and returns how many levels were gained (can be more than one).
export function gainExp(hero, amount) {
  if (hero.level >= MAX_LEVEL) return 0;
  const before = hero.level;
  hero.exp += amount;
  while (hero.level < MAX_LEVEL && hero.exp >= expNeeded(hero.level)) {
    hero.exp -= expNeeded(hero.level);
    hero.level++;
  }
  if (hero.level >= MAX_LEVEL) hero.exp = 0;
  return hero.level - before;
}
