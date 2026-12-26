// Lanterns on gear: what the next one costs, lighting it, and what comes back. No drawing.
// They stay on their item for good. So it is a choice: make this one stronger now, or save for a better one.
// Nothing here can fail. Whether two light up at once is fixed for each item and each step, so the cheat check can work out every price again.
import { LANTERNS, MINUTES, MINUTE_GOLD, OIL } from '../data/kindle.js';
import { luckFrom } from './gear-lines.js';
import { itemOf, swapItem } from './reroll.js';

export const litOf = (item) => item?.lit ?? 0;
export const withLight = ({ lit, ...item }, count) => (count > 0 ? { ...item, lit: count } : item);

// What the next lantern costs: { gold, oil }, or null if all are lit.
export const kindlePrice = (item, lit = litOf(item)) => (lit < LANTERNS.most ? { gold: MINUTES[lit] * MINUTE_GOLD[item.tier - 1], oil: OIL.next[lit] } : null);
export const canKindle = ({ gold, oil }, item) => { const price = kindlePrice(item); return !!price && gold >= price.gold && oil >= price.oil; };
const isTwo = ({ id, type, tier }, lit) => lit + 1 < LANTERNS.most && luckFrom(`kindle ${id} ${type} ${tier} ${lit}`)() < LANTERNS.two;
const after = (item, lit) => lit + (isTwo(item, lit) ? 2 : 1);

// Pays and lights the next lantern, or two. Gives back how many, 0 if it is not possible.
export function kindle(state, id) {
  const item = itemOf(state, id);
  if (!item || !canKindle(state, item)) return 0;
  const { gold, oil } = kindlePrice(item);
  state.gold -= gold;
  state.oil -= oil;
  const lit = after(item, litOf(item));
  swapItem(state, withLight(item, lit));
  return lit - litOf(item);
}

// What it costs to get an item from so many lanterns to so many.
export function costBetween(item, from, to) {
  const cost = { gold: 0, oil: 0 };
  for (let lit = from; lit < to; lit = after(item, lit)) {
    const { gold, oil } = kindlePrice(item, lit);
    cost.gold += gold;
    cost.oil += oil;
  }
  return cost;
}
// What comes back when these items are dismantled: a part of what their lanterns cost.
export function lightBack(items) {
  const back = { gold: 0, oil: 0 };
  for (const item of items) {
    const { gold, oil } = costBetween(item, 0, litOf(item));
    back.gold += Math.floor(gold * LANTERNS.back);
    back.oil += Math.floor(oil * LANTERNS.back);
  }
  return back;
}
