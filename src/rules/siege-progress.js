// What is kept of the sieges in the kingdom: { best, again, wait, squad }. No drawing.
// squad: the four heroes the player chose for the camps. Without a choice it is not there, and the squad of the stages goes.
// best: the most lanterns at each camp that has any. again: how many small rewards were paid lately. wait: seconds of play until that starts again.
import { CLASSES, SQUAD } from '../data/classes.js';
import { CAMPS, SIEGE_AGAIN, SIEGE_OPENS } from '../data/siege.js';

export const campOf = (id) => CAMPS.find((camp) => camp.id === id) ?? null;
export const freshSieges = () => ({ best: {}, again: 0, wait: 0 });
// In steps of 10 seconds, or every autosave would look like news. Rounded up, so loading never brings a reward closer.
export const copySieges = ({ best, again, wait, squad }) => ({ best: { ...best }, again, wait: Math.ceil(wait / 10) * 10, ...(squad ? { squad: [...squad] } : {}) });

// Four different heroes. Whether they have all joined is only known in the game, see siegeSquad in siege-reward.js.
const isSquad = (squad) => Array.isArray(squad) && squad.length === SQUAD && new Set(squad).size === SQUAD
  && squad.every((cls) => typeof cls === 'string' && Object.hasOwn(CLASSES, cls));

// state: a running game or a save.
export function isCampOpen({ cleared, kingdom }, id) {
  const at = CAMPS.findIndex((camp) => camp.id === id);
  return at >= 0 && cleared >= SIEGE_OPENS.stage && (at === 0 || kingdom.sieges.best[CAMPS[at - 1].id] >= 1);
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
  return out;
}
