// What is kept of the sieges in the kingdom: { best, again, wait, squad, army }. No drawing.
// squad: the four heroes the player chose for the camps. Without a choice it is not there, and the squad of the stages goes.
// army: how many groups of each kind of warrior the player chose. Without a choice it is not there, see armyChoice in siege-reward.js.
// best: the most lanterns at each camp that has any. again: how many small rewards were paid lately. wait: seconds of play until that starts again.
import { CLASSES, SQUAD } from '../data/classes.js';
import { BUILDINGS } from '../data/kingdom.js';
import { CAMPS, SIEGE_AGAIN, SIEGE_OPENS, WARRIORS } from '../data/siege.js';

export const campOf = (id) => CAMPS.find((camp) => camp.id === id) ?? null;
export const freshSieges = () => ({ best: {}, again: 0, wait: 0 });
// In steps of 10 seconds, or every autosave would look like news. Rounded up, so loading never brings a reward closer.
export const copySieges = ({ best, again, wait, squad, army }) => ({ best: { ...best }, again, wait: Math.ceil(wait / 10) * 10, ...(squad ? { squad: [...squad] } : {}), ...(army ? { army: { ...army } } : {}) });

// Four different heroes. Whether they have all joined is only known in the game, see siegeSquad in siege-reward.js.
const isSquad = (squad) => Array.isArray(squad) && squad.length === SQUAD && new Set(squad).size === SQUAD
  && squad.every((cls) => typeof cls === 'string' && Object.hasOwn(CLASSES, cls));

// An army in groups, or null if it cannot be one: only known kinds, whole numbers, somebody comes, and no more groups than most. A kind that is not named stays at home.
const MOST_GROUPS = Math.max(...BUILDINGS.find(({ id }) => id === 'camp').levels.map(({ groups }) => groups));
export function cleanArmy(army, most = MOST_GROUPS) {
  if (typeof army !== 'object' || army === null || Array.isArray(army) || !Object.keys(army).every((kind) => Object.hasOwn(WARRIORS, kind))) return null;
  const out = Object.fromEntries(Object.keys(WARRIORS).map((kind) => [kind, Object.hasOwn(army, kind) ? army[kind] : 0]));
  const all = Object.values(out);
  const groups = all.reduce((sum, n) => sum + n, 0);
  return all.every((n) => Number.isInteger(n) && n >= 0) && groups >= 1 && groups <= most ? out : null;
}

export const HOME = 'home'; // instead of the id of a camp: the player's own kingdom, only to test it. Never in best

// state: a running game or a save.
export const raidsOpen = ({ cleared }) => cleared >= SIEGE_OPENS.stage;
export function isCampOpen(state, id) {
  const at = CAMPS.findIndex((camp) => camp.id === id);
  return at >= 0 && raidsOpen(state) && (at === 0 || state.kingdom.sieges.best[CAMPS[at - 1].id] >= 1);
}

// One moment of play.
export function runSieges(sieges, dt) {
  sieges.wait = Math.max(0, sieges.wait - dt);
  if (!sieges.wait) sieges.again = 0;
}

// From a save, which may hold anything. whole: see save.js.
export function cleanSieges(saved, whole) {
  const out = freshSieges();
  for (const { id } of CAMPS) {
    const best = saved?.best && Object.hasOwn(saved.best, id) ? whole(saved.best[id], 0, 3, 0) : 0;
    if (!best) break; // the ones after it cannot have been open
    out.best[id] = best;
  }
  out.wait = whole(saved?.wait, 0, SIEGE_AGAIN.every, 0);
  out.again = out.wait ? whole(saved?.again, 0, SIEGE_AGAIN.times, 0) : 0;
  if (isSquad(saved?.squad)) out.squad = [...saved.squad];
  const army = cleanArmy(saved?.army);
  if (army) out.army = army;
  return out;
}
