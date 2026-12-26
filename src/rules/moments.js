// The second passives that keep a count on the hero: the Steady Eye of the archer and the Flowing Hands of the monk. rules/combat.js decides when.
// Nothing of it is saved. For the screen:
// eye:   null, or { on: the id of the monster, steps: how far it is open, 0 to 5 }
// flow:  null, or { last: the skill used last, steps: the light around the fists, 0 to 3 }
// spree: how many times in a row Lights Out was ready again at once
// preyIn: seconds until Burr can leap at easy prey again
import { PASSIVES } from '../data/passives.js';

export const noMoments = () => ({ eye: null, flow: null, spree: 0, preyIn: 0 });

// ---------- Steady Eye ----------

// How many times as hard an arrow hits this monster, and the eye opens one step more. A new monster starts again.
export function lookAt(hero, id) {
  if (hero.fallen) return 1; // an arrow that was still in the air
  const { each, steps } = PASSIVES.steadyEye;
  if (hero.eye?.on !== id) hero.eye = { on: id, steps: 0 };
  const more = 1 + hero.eye.steps * each;
  hero.eye.steps = Math.min(steps, hero.eye.steps + 1);
  return more;
}

// Whether the next arrow on this monster is the careful shot, with all that the eye has gathered. The eye closes with it.
export function takesCare(hero, id) {
  if (hero.eye?.on !== id || hero.eye.steps < PASSIVES.steadyEye.steps) return false;
  hero.eye.steps = 0;
  return true;
}

// ---------- Flowing Hands ----------

// A skill is used. The same one twice in a row starts again.
export function flowsOn(hero, id) {
  const { steps } = PASSIVES.flowingHands;
  const { flow } = hero;
  hero.flow = { last: id, steps: flow && flow.last !== id ? Math.min(steps, flow.steps + 1) : 0 };
}
export const flowOf = (hero) => 1 + (hero.flow?.steps ?? 0) * PASSIVES.flowingHands.each;
