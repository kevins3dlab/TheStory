// Line-up and skill slots. A "hero" here only needs cls, level and equipped.
import { CLASSES, SQUAD, STARTING_LINEUP } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { emptyChest } from './chest.js';
import { noGear } from './gear.js';
import { freshKingdom } from './kingdom.js';
import { freshRaids } from './raid.js';

export const SLOTS = 4;

export const skillsOf = (cls) => Object.keys(SKILLS).filter((id) => SKILLS[id].cls === cls);

export const canUse = (hero, id) =>
  Object.hasOwn(SKILLS, id) && SKILLS[id].cls === hero.cls && hero.level >= SKILLS[id].level;

// Valid means a full squad of different heroes who have all joined. joined: their classes.
export const isValidLineup = (lineup, joined, size = SQUAD) =>
  Array.isArray(lineup) && lineup.length === size && new Set(lineup).size === size &&
  lineup.every((cls) => joined.includes(cls));

// A line-up from when the squad had one place less gets the hero with the highest level from the bench.
// Whoever fights close up goes in front of the first one who shoots, a shooter goes to the end. The others keep their order.
// heroes: everybody who has joined, by class. lineup has to be a good one.
export function growLineup(lineup, heroes) {
  const bench = Object.keys(CLASSES).filter((cls) => heroes[cls] && !lineup.includes(cls));
  const best = bench.reduce((a, b) => (heroes[b].level > heroes[a].level ? b : a));
  const firstShooter = lineup.findIndex((cls) => CLASSES[cls].shot);
  const place = CLASSES[best].shot || firstShooter < 0 ? lineup.length : firstShooter;
  return [...lineup.slice(0, place), best, ...lineup.slice(place)];
}

// Puts a class in a place. If it already has one, whoever stood there swaps with it. If not, they go to the bench.
export function placeInLineup(lineup, place, cls) {
  const from = lineup.indexOf(cls);
  if (!Object.hasOwn(CLASSES, cls) || !(place in lineup)) return lineup;
  const next = [...lineup];
  if (from >= 0) next[from] = next[place];
  next[place] = cls;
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

// On Manual the whole squad waits for a tap. On Auto only the skills kept on Manual on the hero's page do.
export const goesByItself = (game, hero, id) => game.auto && !hero.manual.includes(id);

// Strong hits were skills on the bar up to save version 7, and a few skills are learned later than they once were.
// Each place that held one of those gets the next unlocked skill that is not on the bar yet.
// equipped: the bar as it was saved. With nothing left to put there, the place stays free.
export function replaceLostSkills(hero, equipped) {
  const lost = (id) => id === CLASSES[hero.cls].strong.id || (skillsOf(hero.cls).includes(id) && !canUse(hero, id));
  for (let slot = 0; slot < SLOTS; slot++) {
    if (!lost(equipped[slot]) || hero.equipped[slot]) continue;
    hero.equipped[slot] = skillsOf(hero.cls).find((id) => canUse(hero, id) && !hero.equipped.includes(id)) ?? null;
  }
}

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

// Everything worth remembering between visits. heroes: only those who have joined.
export const freshProgress = () => ({
  stage: 1, fight: 0, gold: 0, dust: 0, oil: 0, repeat: false, bag: [], nextItem: 1,
  filter: { upTo: 'off', keep: true }, // which finds are dismantled at once, see rules/gear.js
  rewarded: 0, // the furthest stage whose first clear is paid, see rules/stage-rewards.js
  cleared: 0, best: {}, began: 0, // highest stage cleared, best time per stage, and the clock when this fight began
  auto: true, // the squad button: Auto, or Manual when false
  chest: emptyChest(),
  kingdom: freshKingdom(),
  raids: freshRaids(), // when the next full reward is ready, best times and wins
  lineup: [...STARTING_LINEUP],
  heroes: Object.fromEntries(STARTING_LINEUP.map((cls) => [cls, freshHero(cls)])),
});
