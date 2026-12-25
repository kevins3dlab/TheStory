// The stagger bar of a boss. Numbers only. The rules are in rules/stagger.js.
// The bar is full at 1. All of these add to it:
// damage: this many times the part of the boss's max HP that a hit, bleeding or poison took away. So every squad fills it.
// daze:   each daze. ice: each time it is chilled. crack: each new crack in its armor.
// strong: each strong hit, shared between its blows if it has several. A skill in skills.js can have a number of its own too: stagger.
// grows:  after each knockdown the bar needs this many times as much as before.
// time:   seconds the boss is down. more: how much more damage it takes meanwhile.
export const STAGGER = { damage: 2.5, daze: 0.25, ice: 0.25, crack: 0.08, strong: 0.04, grows: 1.3, time: 5, more: 0.3 };
