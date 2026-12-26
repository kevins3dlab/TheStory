// Glow lines and rerolls: chances, prices and how strong a glow line is. Numbers and names only. The lines themselves are in gear-lines.js.
export const RANK_ORDER = ['rare', 'epic', 'unique', 'legendary'];

export const GLOW = {
  name: 'Glow lines',
  lines: 3,
  same: 0.2, // the first line has the rank of the item. Each other one has it this often, or else the rank below
  power: { rare: 0.8, epic: 1.2, unique: 1.7, legendary: 2.4 }, // times the best roll of the same bonus stat. It also grows with the tier of the item
  special: { rare: 0, epic: 0, unique: 0.2, legendary: 0.4 }, // how often a line of this rank is a special one
  specialPower: { unique: 1, legendary: 1.2 }, // times the best roll of the special line
  locks: [1, 2, 4], // times the price, with so many lines locked
};
// With every reroll of the glow lines the rank of the item may go up. chance: how often. sure: with this try at the latest.
export const RANK_UP = { rare: { chance: 0.1, sure: 25 }, epic: { chance: 0.03, sure: 80 }, unique: { chance: 0.01, sure: 200 } };

export const BONUS_TIERS = [35, 30, 20, 11, 4]; // out of 100: how often a bonus stat has tier 1, 2, 3, 4, 5

// For each tier of an item. About two minutes of farming where such items drop, measured. A bonus reroll is cheaper and needs no dust.
export const REROLL_GOLD = {
  glow: [200, 800, 2000, 7500, 20000, 65000, 320000, 1600000],
  bonus: [100, 400, 1000, 4000, 10000, 32000, 160000, 800000],
};
export const REROLL_DUST = { glow: 3, bonus: 0 };
export const DUST = { name: 'Glow dust', common: 0, rare: 1, epic: 2, unique: 5, legendary: 12 }; // from dismantling an item of this rank
export const DUST_GIFT = 60; // for everybody who played before there was any
export const MOST_TRIES = 100; // in one go
