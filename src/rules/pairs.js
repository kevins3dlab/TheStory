// What two parts of one hero do together, as far as it is kept on the hero: the store of Stand Firm, the storm, the shadow and the way out of the smoke.
// rules/combat.js decides when. Nothing of it is saved. For the screen:
// store:   null, or { part: how full from 0 to 1, most: the damage that a full one does, left: seconds until it fades }
// storm:   null, or { turns: how many more turns, left, all: seconds, ... } while the berserker goes on spinning
// twinFor: seconds the shadow is still solid. 0: only a thin one
// ambush:  how many wounds the next hit opens, which is also critical. 0: a normal hit
// echoes:  hits that the shadow still has to repeat
// oathFor: seconds that the Blood Oath still lasts, 0 otherwise. oathFaster: how much faster the attacks are meanwhile
export const noPairs = () => ({ store: null, storm: null, twinFor: 0, ambush: 0, echoes: [], oathFor: 0, oathFaster: 0 });

// kept: the damage a guard kept away. skill: that guard.
export function storeUp(hero, kept, { stores, keeps, back }, maxHp) {
  if (!stores || kept <= 0) return;
  const most = maxHp * stores;
  hero.store = { part: Math.min(1, (hero.store?.part ?? 0) + kept / most), most: most * back, left: keeps };
}

// Gives back the damage of the shock wave. 0: nothing was stored.
export function letOut(hero) {
  const { part = 0, most = 0 } = hero.store ?? {};
  hero.store = null;
  return part * most;
}

export function fadePairs(hero, dt) {
  hero.twinFor = Math.max(0, hero.twinFor - dt);
  hero.oathFor = Math.max(0, hero.oathFor - dt);
  if (hero.store && (hero.store.left -= dt) <= 0) hero.store = null;
}

// The hits that the shadow repeats right now. They leave the list.
export function dueEchoes(hero, dt) {
  if (!hero.echoes.length) return [];
  for (const echo of hero.echoes) echo.in -= dt;
  const due = hero.echoes.filter((echo) => echo.in <= 0);
  hero.echoes = hero.echoes.filter((echo) => echo.in > 0);
  return due;
}
