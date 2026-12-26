// What a skill can leave behind on a monster, so that other skills can use it. Numbers only. The rules are in rules/effects.js.
// CRACKS: each takes this much armor away, as a part of every hit. most: how many one monster can have.
//   time: seconds until they are gone. Every new crack starts the time again for all of them.
// MARK: more: how much more damage a marked monster takes, from everybody. It does not add up. time: seconds.
//   least: when that monster falls, the mark jumps to the nearest one with the time that was left, but at least these seconds.
// FREEZE: time: seconds a normal monster stands still in a block of ice. rest: seconds after that in which it cannot be frozen again,
//   so two heroes with ice cannot hold it for ever.
// CHILL: a boss is never frozen, only slower. slower: how much slower it walks and attacks. time: seconds.
//   rest: seconds after that in which it cannot be chilled again. A mage alone never notices either of the two rests.
// SHATTER: a skill with shatters bursts the ice. share: part of that hit which hurts everything within reach, the frozen monster too.
//   boss: part of the hit that a chilled boss takes on top, once for each chill. It hurts nobody else.
export const CRACKS = { each: 0.05, most: 5, time: 10 };
export const MARK = { more: 0.2, time: 8, least: 2 };
export const FREEZE = { time: 3, rest: 3 };
export const CHILL = { slower: 0.4, time: 8, rest: 3 };
export const SHATTER = { share: 1, boss: 1, reach: 80 };
// HEX: less: how much less damage a hexed monster does, a boss too. It does not add up. time: seconds. least: it jumps like the mark.
export const HEX = { less: 0.25, time: 6, least: 2 };
// HOLD: a net never holds a boss. slower: how much slower it is for that time. Of all slows, with chill and Ice Lantern, only the strongest counts.
// FROG: pace: how fast a frog hops, as a part of the monster's own speed. less: how much less damage a boss does instead. The stronger of this and a hex counts.
export const HOLD = { slower: 0.25 };
export const FROG = { pace: 0.4, less: 0.35 };
// PIN: a boss under Burr. slower: how much slower it is. Of all slows only the strongest counts.
// GROUND: most: by itself nobody lays another field or trap while this many lie there, so a phone screen stays readable. A tap does not mind.
export const PIN = { slower: 0.3 };
export const GROUND = { most: 2 };
// TOPPLE: with this many rings a normal monster falls over. time: seconds it lies there and does nothing.
//   rest: seconds after that, and after every daze, ice, net or pin it still had, in which it stands firm: no ring, daze, ice, net or pin takes hold.
//   So all of them together never hold a monster for ever.
//   more: how much more damage it takes from everybody while it lies there.
export const TOPPLE = { rings: 5, time: 2, rest: 2.5, more: 0.2 };
