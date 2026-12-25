// Poison: it adds up on a monster, works slowly, and jumps on when that monster falls. rules/combat.js decides when.
// monster.poison is null or { stacks, left, doses, due, tickIn }. A dose: { power: damage a second before armor, perSecond: what gets through }.
import { PASSIVES } from '../data/passives.js';
import { getsThrough } from './effects.js';

const TICK = 1; // seconds between two losses of HP, as with bleeding
const NEARLY = 1e-9; // adding up many small steps is never exact

// powers: one number for each new poison. It goes through the shell of a raid boss. Armor and mark count now, and not again later, as with bleeding.
// With too many the weakest go. The time starts again for all of it.
export function addPoison(monster, powers) {
  if (!powers.length) return false;
  const { most, time } = PASSIVES.slowVenom;
  const old = monster.poison ?? { doses: [], due: 0, tickIn: TICK };
  const doses = [...old.doses, ...powers.map((power) => ({ power, perSecond: getsThrough(monster, power, true) }))]
    .sort((a, b) => b.perSecond - a.perSecond).slice(0, most);
  monster.poison = { ...old, doses, stacks: doses.length, left: time };
  return true;
}

const perSecond = (doses) => doses.reduce((sum, dose) => sum + dose.perSecond, 0);

// Gives back the HP lost right now: 0 between two ticks. The last tick has the rest, so nothing gets lost.
export function poisonWorks(monster, dt) {
  const { poison } = monster;
  if (!poison) return 0;
  const pace = monster.frozenFor > 0 || monster.chilledFor > 0 ? PASSIVES.slowVenom.faster : 1;
  poison.due += perSecond(poison.doses) * pace * Math.min(dt, poison.left);
  poison.left -= dt;
  poison.tickIn -= dt;
  const over = poison.left <= NEARLY;
  if (poison.tickIn > NEARLY && !over) return 0;
  const lost = poison.due;
  poison.due = 0;
  poison.tickIn += TICK;
  if (over) monster.poison = null;
  return lost;
}

// What jumps on from a monster that has fallen: the power of its strongest doses.
export const jumping = ({ poison }) => (poison ? poison.doses.slice(0, Math.floor(poison.stacks * PASSIVES.slowVenom.spread)).map((dose) => dose.power) : []);

// All of it goes off at once, as much as it would do in this many seconds. The part that stays keeps its time. Gives back { stacks, amount }.
export function boil(monster, { seconds, stays }) {
  const { poison } = monster;
  const { stacks } = poison;
  const amount = perSecond(poison.doses) * seconds;
  poison.doses = poison.doses.slice(0, Math.floor(stacks * stays));
  poison.stacks = poison.doses.length;
  if (!poison.stacks) monster.poison = null;
  return { stacks, amount };
}
