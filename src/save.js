// Loading and saving. Anything odd in a save is replaced with a safe value.
import { MAX_STAGE } from './data/monsters.js';
import { MAX_LEVEL, expNeeded } from './rules/levels.js';
import { SLOTS, canUse, freshHero, freshProgress, isValidLineup } from './rules/team.js';

export const SAVE_KEY = 'lantern-squad-v2';

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v, min, max, fallback) =>
  Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback;

export function sanitise(raw) {
  const out = freshProgress();
  if (!isObject(raw)) return out;
  out.stage = whole(raw.stage, 1, MAX_STAGE, 1);
  out.fight = whole(raw.fight, 0, 9, 0);
  out.gold = whole(raw.gold, 0, Number.MAX_SAFE_INTEGER, 0);
  out.repeat = raw.repeat === true;
  if (isValidLineup(raw.lineup)) out.lineup = [...raw.lineup];
  for (const cls of Object.keys(out.heroes)) {
    const saved = isObject(raw.heroes) && Object.hasOwn(raw.heroes, cls) ? raw.heroes[cls] : null;
    if (isObject(saved)) out.heroes[cls] = cleanHero(cls, saved);
  }
  return out;
}

function cleanHero(cls, saved) {
  const hero = freshHero(cls);
  hero.level = whole(saved.level, 1, MAX_LEVEL, 1);
  hero.exp = hero.level >= MAX_LEVEL ? 0 : whole(saved.exp, 0, expNeeded(hero.level) - 1, 0);
  if (Array.isArray(saved.equipped)) {
    hero.equipped = Array(SLOTS).fill(null);
    for (let slot = 0; slot < SLOTS; slot++) {
      const id = saved.equipped[slot];
      if (typeof id === 'string' && canUse(hero, id) && !hero.equipped.includes(id)) hero.equipped[slot] = id;
    }
  }
  return hero;
}

// getStorage is a function because just touching localStorage can throw when it is blocked.
export function load(getStorage) {
  try {
    return sanitise(JSON.parse(getStorage().getItem(SAVE_KEY)));
  } catch {
    return freshProgress();
  }
}

export function store(getStorage, progress) {
  try {
    getStorage().setItem(SAVE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
