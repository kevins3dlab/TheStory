// How much EXP a level takes. Numbers only. The formula is expNeeded in rules/levels.js.
// first and each: the straight part, which rules the first few levels.
// bend and power: from about level "bend" on, every level takes a good deal longer than the last.
// steepTo: after this level the steep part stops growing, or level 50 would take months of play.
// more: every level takes this many times as much. It makes up for the EXP from chests, see tasks/step2d-chest.md.
export const EXP_CURVE = { first: 25, each: 27, bend: 4, power: 3, steepTo: 30, more: 1.15 };
export const MAX_LEVEL = 60;
