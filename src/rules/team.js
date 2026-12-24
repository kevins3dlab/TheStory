// Line-up and skill slots. A "hero" here only needs cls, level and equipped.
import { CLASSES, STARTING_LINEUP } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { emptyChest } from './chest.js';
import { noGear } from './gear.js';

export const SLOTS = 4;

export const skillsOf = (cls) => Object.keys(SKILLS).filter((id) => SKILLS[id].cls === cls);

export const canUse = (hero, id) =>
  Object.hasOwn(SKILLS, id) && SKILLS[id].cls === hero.cls && hero.level >= SKILLS[id].level;

// Valid means three different, known classes.
export const isValidLineup = (lineup) =>
  Array.isArray(lineup) && lineup.length === 3 && new Set(lineup).size === 3 &&
  lineup.every((cls) => typeof cls === 'string' && Object.hasOwn(CLASSES, cls));

// Puts a class in a place. Whoever stood there swaps with it.
export function placeInLineup(lineup, place, cls) {
  const from = lineup.indexOf(cls);
  if (from < 0 || !(place in lineup)) return lineup;
  const next = [...lineup];
  [next[place], next[from]] = [next[from], next[place]];
  return next;
}

// Equips into the first free slot. Returns false if it is not allowed.
export function equip(hero, id) {
  const slot = hero.equipped.indexOf(null);
  if (slot < 0 || !canUse(hero, id) || hero.equipped.includes(id)) return false;
  hero.equipped[slot] = id;
  return true;
}

export function unequip(hero, slot) {
  const id = hero.equipped[slot];
  if (!id) return false;
  hero.equipped[slot] = null;
  if (hero.wanted) hero.wanted = hero.wanted.filter((one) => one !== id); // a tap does not wait for its return
  return true;
}

// Auto or Manual belongs to the skill, not to its slot, so taking it off and putting it back changes nothing.
export function setManual(hero, id, manual) {
  if (!canUse(hero, id)) return false;
  hero.manual = skillsOf(hero.cls).filter((one) => (one === id ? manual : hero.manual.includes(one)));
  return true;
}

// On Manual the whole squad waits for a tap. On Auto only the skills kept on Manual in Characters do.
export const goesByItself = (game, hero, id) => game.auto && !hero.manual.includes(id);

// Skills unlocked by going from one level to another. New ones fill free slots.
export function unlockSkills(hero, fromLevel) {
  const fresh = skillsOf(hero.cls).filter((id) => SKILLS[id].level > fromLevel && SKILLS[id].level <= hero.level);
  fresh.forEach((id) => equip(hero, id));
  return fresh;
}

export function freshHero(cls) {
  const hero = { cls, level: 1, exp: 0, equipped: Array(SLOTS).fill(null), manual: [], gear: noGear() };
  unlockSkills(hero, 0);
  return hero;
}

// Everything worth remembering between visits.
export const freshProgress = () => ({
  stage: 1, fight: 0, gold: 0, repeat: false, bag: [], nextItem: 1,
  cleared: 0, best: {}, began: 0, // highest stage cleared, best time per stage, and the clock when this fight began
  auto: true, // the squad button: Auto, or Manual when false
  chest: emptyChest(),
  lineup: [...STARTING_LINEUP],
  heroes: Object.fromEntries(Object.keys(CLASSES).map((cls) => [cls, freshHero(cls)])),
});
