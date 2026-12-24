// Levels, EXP and the stats that come from them.
import { CLASSES, LUCK } from '../data/classes.js';
import { EXP_CURVE, MAX_LEVEL } from '../data/levels.js';
import { LAST_GROWTH, MONSTERS, STAGE_GROWTH } from '../data/monsters.js';
import { gearBonus } from './gear.js';

export { MAX_LEVEL };

// The first levels come quickly. Level 30 takes days of play, see tasks/step2c-pace-and-skills.md.
export const expNeeded = (level) =>
  Math.round(EXP_CURVE.more * (EXP_CURVE.first + EXP_CURVE.each * level) * (1 + (Math.min(level, EXP_CURVE.steepTo) / EXP_CURVE.bend) ** EXP_CURVE.power));

// What one monster gives a hero who is standing, before rounding.
export const monsterExp = (kind, stage) =>
  MONSTERS[kind].exp * (1 + (stage - 1) * STAGE_GROWTH.reward) * LAST_GROWTH.exp ** Math.max(0, stage - LAST_GROWTH.from);

// The only place where hero numbers are worked out: level first, then gear.
// block: the part of each hit that the shoes take away. For the rest see LUCK in data/classes.js.
export function heroStats({ cls, level, gear }) {
  const c = CLASSES[cls];
  const more = gearBonus(gear);
  return {
    maxHp: Math.round((c.hp + (level - 1) * c.hpUp) * (1 + more.hp)),
    atk: (c.atk + (level - 1) * c.atkUp) * (1 + more.atk),
    attackEvery: c.attackEvery / (1 + more.speed),
    block: more.block,
    ...LUCK, ...c.luck,
  };
}

// What missing HP does to a hero in a fight, right now. power: times the damage. drain: part of the damage that comes back as HP.
// anger: from 0 to 1, for the screen. 0 for everybody without rage.
export function rageOf(hero) {
  const { maxHp, rage, drain, drainRage } = heroStats(hero);
  const missing = Math.min(1, Math.max(0, 1 - hero.hp / maxHp));
  return { anger: rage ? missing : 0, power: 1 + rage * missing, drain: drain + drainRage * missing };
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
