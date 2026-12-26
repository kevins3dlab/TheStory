// Passives: who has which one, the shield of light, and bleeding. rules/combat.js decides when they happen.
import { PASSIVES } from '../data/passives.js';

// All of them, in the order of data/passives.js. A class can have several.
export const passivesOf = (cls) => Object.keys(PASSIVES).filter((id) => PASSIVES[id].cls === cls);
export const hasPassive = (hero, id) => PASSIVES[id].cls === hero.cls && hero.level >= PASSIVES[id].level;
// The numbers of a passive for a hero who has it, otherwise null.
export const passive = (hero, id) => (hasPassive(hero, id) ? PASSIVES[id] : null);

// The passives learned by going from one level to another.
export const learnedPassives = (hero, fromLevel) => passivesOf(hero.cls).filter((id) => fromLevel < PASSIVES[id].level && hasPassive(hero, id));

// ---------- the shield of light ----------

// Adds to the shield up to its limit, and starts its time again. Gives back how much came on top.
// burst: the damage it does when it is gone. One shield bursts once, with the strongest that was put in.
export function addShield(hero, amount, maxHp, burst = 0) {
  const { most, time } = PASSIVES.overflow;
  const before = hero.shield?.amount ?? 0;
  const now = Math.min(before + amount, maxHp * most);
  if (now <= 0) return 0;
  hero.shield = { amount: now, left: time, burst: Math.max(burst, hero.shield?.burst ?? 0) };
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

// damage: what the critical hit did. share: how strong the wound is, 1 for that of the passive. With too many wounds the weakest one goes. The time starts again for all, also if that is the new one.
export function openWound(monster, damage, share = 1, by) {
  const { perSecond, time, wounds } = PASSIVES.openWounds;
  if (!monster.wounds.length) Object.assign(monster, { bled: 0, bledBy: {}, bleedIn: TICK });
  monster.wounds = [...monster.wounds, { perSecond: damage * perSecond * share, ...(by && { by }) }].sort((a, b) => b.perSecond - a.perSecond).slice(0, wounds);
  for (const wound of monster.wounds) wound.left = time;
}

// A bite on a bleeding monster: its wounds bleed this much more, each of them only once, and their time starts again. Gives back whether there were any.
export function deepen(monster, by) {
  for (const wound of monster.wounds) {
    if (!wound.deeper) Object.assign(wound, { perSecond: wound.perSecond * (1 + by), deeper: true });
    wound.left = PASSIVES.openWounds.time;
  }
  return monster.wounds.length > 0;
}

// How strong a wound has to be to do this part of a hit again over its whole time, for openWound.
export const wholeWound = (part) => part / (PASSIVES.openWounds.perSecond * PASSIVES.openWounds.time);

// Red Harvest, for a boss: true once each time it has lost another tenth of its HP. A tenth that it got back does not count again.
export function lostTenth(monster) {
  const { tenth } = PASSIVES.redHarvest;
  const now = Math.ceil(monster.hp / (monster.maxHp * tenth) - NEARLY);
  const before = monster.tenths ?? Math.round(1 / tenth);
  if (now >= before) return false;
  monster.tenths = now;
  return true;
}

// Gives back the HP lost right now: 0 between two ticks. The last tick has the rest, so nothing gets lost.
// monster.bledBy adds up how much of it comes from the wounds of which class. Whoever takes the tick empties it.
export function bleed(monster, dt) {
  if (!monster.wounds.length) return 0;
  monster.bledBy ??= {};
  for (const wound of monster.wounds) {
    const more = wound.perSecond * Math.min(dt, wound.left);
    monster.bled += more;
    monster.bledBy[wound.by] = (monster.bledBy[wound.by] ?? 0) + more;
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
