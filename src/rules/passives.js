// Passives: who has which one, the shield of light, and bleeding. rules/combat.js decides when they happen.
import { PASSIVES } from '../data/passives.js';

export const passiveOf = (cls) => Object.keys(PASSIVES).find((id) => PASSIVES[id].cls === cls);
export const hasPassive = (hero, id) => PASSIVES[id].cls === hero.cls && hero.level >= PASSIVES[id].level;
// The numbers of a passive for a hero who has it, otherwise null.
export const passive = (hero, id) => (hasPassive(hero, id) ? PASSIVES[id] : null);

// The passive learned by going from one level to another, or null.
export function learnedPassive(hero, fromLevel) {
  const id = passiveOf(hero.cls);
  return fromLevel < PASSIVES[id].level && hasPassive(hero, id) ? id : null;
}

// ---------- the shield of light ----------

// Adds to the shield up to its limit, and starts its time again. Gives back how much came on top.
export function addShield(hero, amount, maxHp) {
  const { most, time } = PASSIVES.overflow;
  const before = hero.shield?.amount ?? 0;
  const now = Math.min(before + amount, maxHp * most);
  if (now <= 0) return 0;
  hero.shield = { amount: now, left: time };
  return Math.max(0, now - before);
}

export function fadeShield(hero, dt) {
  if (hero.shield && (hero.shield.left -= dt) <= 0) hero.shield = null;
}

// Gives back the part of the damage that the shield takes.
export function holdBack(hero, damage) {
  if (!hero.shield) return 0;
  const held = Math.min(hero.shield.amount, damage);
  hero.shield.amount -= held;
  if (hero.shield.amount <= 0) hero.shield = null;
  return held;
}

// ---------- bleeding ----------

const TICK = 1; // seconds between two losses of HP, so the screen shows one number and not sixty
const NEARLY = 1e-9; // adding up many small steps is never exact

// damage: what the critical hit did. With too many wounds the weakest one goes. The time starts again for all, also if that is the new one.
export function openWound(monster, damage) {
  const { perSecond, time, wounds } = PASSIVES.openWounds;
  if (!monster.wounds.length) Object.assign(monster, { bled: 0, bleedIn: TICK });
  monster.wounds = [...monster.wounds, { perSecond: damage * perSecond }].sort((a, b) => b.perSecond - a.perSecond).slice(0, wounds);
  for (const wound of monster.wounds) wound.left = time;
}

// Gives back the HP lost right now: 0 between two ticks. The last tick has the rest, so nothing gets lost.
export function bleed(monster, dt) {
  if (!monster.wounds.length) return 0;
  for (const wound of monster.wounds) {
    monster.bled += wound.perSecond * Math.min(dt, wound.left);
    wound.left -= dt;
  }
  monster.wounds = monster.wounds.filter((wound) => wound.left > NEARLY);
  monster.bleedIn -= dt;
  if (monster.bleedIn > NEARLY && monster.wounds.length) return 0;
  monster.bleedIn += TICK;
  const lost = monster.bled;
  monster.bled = 0;
  return lost;
}
