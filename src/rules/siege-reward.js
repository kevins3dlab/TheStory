// From the game into a siege, and its reward back into the game. No drawing.
// state: a running game. The fight itself is in rules/siege.js and never touches it.
import { CAMPS, RAID_ITEMS, SIEGE_AGAIN, START_ARMY, WARRIORS } from '../data/siege.js';
import { everyone } from './everyone.js';
import { buildingOf, takeGoods } from './kingdom.js';
import { siegeSkillsOf } from './siege-skills.js';
import { campOf, cleanArmy, isCampOpen } from './siege-progress.js';
import { groupSize, newSiege } from './siege.js';
import { isValidLineup } from './team.js';

// ---------- the army ----------

const doesNow = ({ kingdom }, id) => buildingOf(id).levels[kingdom.levels[id] - 1];
export const kindsOpen = (state) => [...doesNow(state, 'barracks').kinds];
export const groupsAllowed = (state) => doesNow(state, 'camp').groups;
export const itemsOpen = ({ kingdom }) => Object.keys(RAID_ITEMS).filter((item) => kingdom.sieges.best[RAID_ITEMS[item].camp] >= 1);

// The army in groups if it can come right now, otherwise null.
function fitting(state, army) {
  const clean = cleanArmy(army, groupsAllowed(state));
  const open = kindsOpen(state);
  return clean && Object.keys(clean).every((kind) => !clean[kind] || open.includes(kind)) ? clean : null;
}
// How many groups of each kind come along: what was chosen if it still fits, otherwise START_ARMY and Militia for the rest.
export function armyChoice(state) {
  const chosen = fitting(state, state.kingdom.sieges.army);
  if (chosen) return chosen;
  const army = { ...Object.fromEntries(Object.keys(WARRIORS).map((kind) => [kind, 0])), ...START_ARMY };
  army.militia += groupsAllowed(state) - Object.values(army).reduce((sum, n) => sum + n, 0);
  return army;
}
// Chooses it. Gives back whether it was allowed.
export function setArmy(state, groups) {
  const army = fitting(state, groups);
  if (army) state.kingdom.sieges.army = army;
  return !!army;
}

// The army for newSiege: how many warriors of each kind, and the levels their strength follows from.
export function armyFor(state) {
  const { hall, barracks, yard } = state.kingdom.levels;
  const warriors = Object.entries(armyChoice(state)).map(([kind, groups]) => [kind, groups * groupSize(kind, barracks)]);
  return { ...Object.fromEntries(warriors), level: hall, barracks, yard };
}

// ---------- the start and the reward ----------

const classesOf = (heroes) => heroes.map((hero) => hero.cls);

// The classes that go to a camp: the four who were chosen for it, or the squad of the stages.
export function siegeSquad(state) {
  const { squad } = state.kingdom.sieges;
  return isValidLineup(squad, classesOf(everyone(state))) ? [...squad] : classesOf(state.heroes);
}
// Chooses them. The squad of the stages stays as it is. Gives back whether it was allowed.
export function setSiegeSquad(state, squad) {
  if (!isValidLineup(squad, classesOf(everyone(state)))) return false;
  state.kingdom.sieges.squad = [...squad];
  return true;
}

// skills: { [cls]: id }, the skill the player chose for each hero. Without one it is the first on the bar that fits. Gives back a siege, or null if the camp is not open.
export function startSiege(state, campId, skills = {}) {
  if (!isCampOpen(state, campId)) return null;
  const all = everyone(state);
  const heroes = siegeSquad(state).map((cls) => {
    const hero = all.find((one) => one.cls === cls);
    const fit = siegeSkillsOf(hero);
    return { cls: hero.cls, level: hero.level, gear: hero.gear, skill: fit.includes(skills[hero.cls]) ? skills[hero.cls] : fit[0] };
  });
  return newSiege({ camp: campOf(campId), heroes, army: armyFor(state), items: itemsOpen(state), seed: Math.floor(state.random() * 2 ** 32) });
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
