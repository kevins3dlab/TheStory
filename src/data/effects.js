// What a skill can leave behind on a monster, so that other skills can use it. Numbers only. The rules are in rules/effects.js.
// CRACKS: each takes this much armor away, as a part of every hit. most: how many one monster can have.
//   time: seconds until they are gone. Every new crack starts the time again for all of them.
// MARK: more: how much more damage a marked monster takes, from everybody. It does not add up. time: seconds.
export const CRACKS = { each: 0.05, most: 5, time: 10 };
export const MARK = { more: 0.2, time: 8 };
