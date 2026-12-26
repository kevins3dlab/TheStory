// From the game into a siege, and its reward back into the game. No drawing.
// state: a running game. The fight itself is in rules/siege.js and never touches it.
import { CAMPS, SIEGE_AGAIN } from '../data/siege.js';
import { takeGoods } from './kingdom.js';
import { siegeSkillsOf } from './siege-skills.js';
import { campOf, isCampOpen } from './siege-progress.js';
import { newSiege } from './siege.js';

// Who comes along to a camp. The strength of the warriors follows from the Lantern Hall.
export const armyFor = ({ kingdom }, campId) => ({ ...campOf(campId).army, level: kingdom.levels.hall });

// skills: { [cls]: id }, the skill the player chose for each hero. Without one it is the first on the bar that fits. Gives back a siege, or null if the camp is not open.
export function startSiege(state, campId, skills = {}) {
  if (!isCampOpen(state, campId)) return null;
  const heroes = state.heroes.map((hero) => {
    const fit = siegeSkillsOf(hero);
    return { cls: hero.cls, level: hero.level, gear: hero.gear, skill: fit.includes(skills[hero.cls]) ? skills[hero.cls] : fit[0] };
  });
  return newSiege({ camp: campOf(campId), heroes, army: armyFor(state, campId), seed: Math.floor(state.random() * 2 ** 32) });
}

// Pays a siege that is over, once. Every new lantern pays in full. If there is no new one, every lantern pays a small part, only so many times an hour.
// Gives back { lanterns, fresh, best, wood, stone, gold, waits, left, opens }, or null if there is nothing to pay any more.
// fresh: how many lanterns are new. waits, left: see takeGoods in rules/kingdom.js. opens: the id of a camp that is open now, or null.
export function paySiege(state, siege) {
  const camp = campOf(siege.camp);
  if (!camp || !siege.over || siege.paid) return null;
  siege.paid = true;
  const { sieges } = state.kingdom;
  const { lanterns } = siege.over;
  const before = sieges.best[camp.id] ?? 0;
  const fresh = Math.max(0, lanterns - before);
  let times = fresh;
  if (!fresh && lanterns && sieges.again < SIEGE_AGAIN.times) {
    times = lanterns * SIEGE_AGAIN.small;
    sieges.again++;
    sieges.wait ||= SIEGE_AGAIN.every;
  }
  if (fresh) sieges.best[camp.id] = lanterns;
  const reward = Object.fromEntries(Object.entries(camp.reward).map(([what, n]) => [what, Math.round(n * times)]));
  state.gold += reward.gold;
  const opens = !before && lanterns ? CAMPS[CAMPS.indexOf(camp) + 1]?.id ?? null : null;
  return { lanterns, fresh, best: before + fresh, ...reward, ...takeGoods(state.kingdom, reward), opens };
}
