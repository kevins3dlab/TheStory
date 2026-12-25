// The tricks of the bosses. No drawing. Numbers: TRICKS in data/bosses.js. rules/combat.js runs the fight, does the hits and brings the small ones.
// Everything about a trick is kept on the monster, so nothing of it is left when that monster is gone.
// For the screen: slamming ({ left, all } or null), hiding (seconds left, or 0), raging (true or false), heat (steps).
import { TRICKS } from '../data/bosses.js';
import { MONSTERS } from '../data/monsters.js';
import { onIce } from './effects.js';
import { isDown } from './stagger.js';
import { stopWind, wind } from './windup.js';

const TICK = 1; // seconds between two heals, so the screen shows one number and not sixty

const trickOf = (monster) => MONSTERS[monster.kind].trick;

// How a monster starts a fight. trickIn: seconds until the next slam, group, hiding or step. groups: how many have come. mended: all HP it has got back.
export function noTricks(kind) {
  const { first, every } = TRICKS[MONSTERS[kind].trick] ?? {};
  return { slamming: null, hiding: 0, raging: false, heat: 0, trickIn: first ?? every ?? 0, groups: 0, mended: 0, mendIn: TICK };
}

// How many times as fast it attacks.
export const temperOf = (monster) => (monster.raging ? 1 + TRICKS.rage.faster : 1) * (1 + monster.heat * TRICKS.heat.each);

const canMend = (m) => !m.wounds.length && !m.poison && !onIce(m) && !(m.stunFor > 0) && m.cracks < TRICKS.mend.cracks;

function mends(monster, dt) {
  if (!canMend(monster)) return [];
  monster.mendIn -= dt;
  if (monster.mendIn > 0) return [];
  monster.mendIn += TICK;
  const { perSecond, most } = TRICKS.mend;
  const amount = Math.min(monster.maxHp * perSecond * TICK, monster.maxHp - monster.hp, monster.maxHp * most - monster.mended);
  if (amount <= 0) return [];
  monster.hp += amount;
  monster.mended += amount;
  return [{ type: 'mend', amount: Math.round(amount) }];
}

function comesOut(monster, broken) {
  Object.assign(monster, { hiding: 0, trickIn: TRICKS.hide.every });
  return { type: 'hideout', broken };
}

// What goes on also while it is dazed or far away. Gives back events without monster and x.
// While it is down only its call for help at a part of its HP still works, or a strong squad would never meet the small ones.
export function trickGoesOn(monster, dt) {
  const trick = trickOf(monster);
  if (isDown(monster) && trick !== 'calls') return [];
  if (trick === 'mend') return mends(monster, dt);
  if (trick === 'hide' && monster.hiding > 0) {
    monster.hiding = Math.max(0, monster.hiding - dt);
    return monster.hiding ? [] : [comesOut(monster, false)];
  }
  if (trick === 'rage' && !monster.raging && monster.hp <= monster.maxHp * TRICKS.rage.below) {
    monster.raging = true;
    return [{ type: 'rage' }];
  }
  if (trick === 'calls') {
    const { at, count } = TRICKS.calls;
    let come = 0;
    while (monster.groups < at.length && monster.hp <= monster.maxHp * at[monster.groups]) {
      monster.groups++;
      come += count;
    }
    return come ? [{ type: 'calls', count: come, pays: true }] : [];
  }
  return [];
}

// One moment of a boss that is close to the squad and not dazed. called: how many of the small ones it called still stand.
// Gives back { busy, event }. busy: it does nothing else now. event: like above, or null.
const NOTHING = { busy: false, event: null };
export function trickActs(monster, dt, called) {
  const trick = trickOf(monster);
  if (trick === 'slam') {
    const what = wind(monster, 'slamming', 'trickIn', TRICKS.slam, dt);
    const event = { start: { type: 'windup', time: TRICKS.slam.time }, hit: { type: 'slam' } }[what] ?? null;
    return { busy: !!what, event };
  }
  if (trick === 'hide' && monster.hiding > 0) return { busy: true, event: null };
  if (trick !== 'hide' && trick !== 'heat' && trick !== 'swarm') return NOTHING;

  monster.trickIn -= dt;
  if (monster.trickIn > 0) return NOTHING;
  if (trick === 'hide') {
    Object.assign(monster, { hiding: TRICKS.hide.time, cracks: 0, cracksFor: 0 });
    return { busy: true, event: { type: 'hide' } };
  }
  monster.trickIn = TRICKS[trick].every;
  if (trick === 'heat') {
    if (monster.heat >= TRICKS.heat.most) return NOTHING;
    monster.heat++;
    return { busy: false, event: { type: 'heat', count: monster.heat } };
  }
  const { count, most, times } = TRICKS.swarm;
  const come = Math.min(count, most - called);
  if (come <= 0 || monster.groups >= times) return NOTHING;
  monster.groups++;
  return { busy: false, event: { type: 'calls', count: come, pays: false } };
}

export const stopSlam = (monster) => stopWind(monster, 'slamming', 'trickIn', TRICKS.slam);

function coolsDown(monster) {
  if (!monster.heat) return null;
  Object.assign(monster, { heat: 0, trickIn: TRICKS.heat.every });
  return { type: 'cooled' };
}

// After a hit has left its cracks, ice and hex behind. Gives back an event or null.
// cold: ice or a hex took hold in this hit.
export function trickBreaks(monster, cold) {
  if (monster.hiding > 0 && monster.cracks >= TRICKS.hide.cracks) return comesOut(monster, true);
  return cold ? coolsDown(monster) : null;
}

// The boss is knocked down: its shell opens and all heat is gone. Gives back an event or null. The rest of the tricks just waits, see rules/combat.js.
export const trickFalls = (monster) => (monster.hiding > 0 ? comesOut(monster, true) : coolsDown(monster));
