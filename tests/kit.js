// What heroes wear in tests: which type goes where, and what a squad usually has on when it comes to a stage.
import { GEAR, GEAR_SLOTS } from '../src/data/gear.js';
import { canWear, tierAt } from '../src/rules/gear.js';
import { familyOf, withLines } from '../src/rules/gear-lines.js';

export const MAIN = ['weapon', 'gloves', 'hat', 'shoes'];
export const EXTRA = Object.keys(GEAR_SLOTS).filter((slot) => !MAIN.includes(slot));
export const typeFor = (slot, cls) => Object.keys(GEAR).find((type) => GEAR[type].slot === (GEAR_SLOTS[slot].like ?? slot) && canWear(cls, { type }));

// On the way to this stage: how many lanterns are lit on the main gear, how many accessories there are, and their rank. Their tier is one behind.
// The monsters get their HP for a squad like that, see KINDLE_PAY in data/monsters.js.
const usual = (stage) => (stage > 20 ? { lit: 4, count: 8, rank: 'epic' } : stage > 10 ? { lit: 3, count: 8, rank: 'rare' } : stage > 5 ? { lit: 2, count: 3, rank: 'rare' } : { lit: 0, count: 0 });

// Puts the usual lanterns and accessories on a hero who has main gear on. nextId gives a new number every time.
export function finish(cls, gear, stage, nextId) {
  const { lit, count, rank } = usual(stage);
  for (const slot of MAIN) if (gear[slot] && lit) gear[slot] = { ...gear[slot], lit };
  for (const slot of EXTRA.slice(0, count)) gear[slot] = withLines({ id: nextId(), type: typeFor(slot, cls), tier: Math.max(1, tierAt(stage) - 1), rank }, familyOf(cls) ?? undefined);
  return gear;
}
