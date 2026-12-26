// Gear. Numbers and names only.
// slot: where it is worn. cls: the only class that can use it. Leave it out for gear that fits everyone.
// weight: how often it drops, compared with the others. Every hero needs gloves, a hat and shoes, but only one needs a bow.
export const GEAR = {
  sword: { name: 'Sword', many: 'Swords', slot: 'weapon', cls: 'fighter', weight: 1 },
  staff: { name: 'Staff', many: 'Staffs', slot: 'weapon', cls: 'mage', weight: 1 },
  bow: { name: 'Bow', many: 'Bows', slot: 'weapon', cls: 'archer', weight: 1 },
  dagger: { name: 'Dagger', many: 'Daggers', slot: 'weapon', cls: 'rogue', weight: 1 }, // weapons of a class only drop once that hero is here: daggers from the start
  axe: { name: 'Axe', many: 'Axes', slot: 'weapon', cls: 'berserker', weight: 1 }, // after 2-3
  branch: { name: 'Branch', many: 'Branches', slot: 'weapon', cls: 'witch', weight: 1 }, // after 1-5
  crossbow: { name: 'Crossbow', many: 'Crossbows', slot: 'weapon', cls: 'hunter', weight: 1 }, // after 1-10
  fists: { name: 'Knuckles', many: 'Knuckles', slot: 'weapon', cls: 'monk', weight: 1 }, // after 2-5
  fans: { name: 'Fans', many: 'Fans', slot: 'weapon', cls: 'chanter', weight: 1 }, // after 2-7
  gloves: { name: 'Gloves', many: 'Gloves', slot: 'gloves', weight: 2 },
  hat: { name: 'Hat', many: 'Hats', slot: 'hat', weight: 2 },
  shoes: { name: 'Shoes', many: 'Shoes', slot: 'shoes', weight: 2 },
};

// each: what one point of strength adds, as a part of the hero's own number. Strength is tier power times rank power.
// most: the limit, however strong the item is.
export const GEAR_SLOTS = {
  weapon: { name: 'Weapon', stat: 'atk', each: 0.2, about: 'attack' },
  gloves: { name: 'Gloves', stat: 'speed', each: 0.04, about: 'attack speed' },
  hat: { name: 'Hat', stat: 'hp', each: 0.18, about: 'HP' },
  shoes: { name: 'Shoes', stat: 'block', each: 0.025, most: 0.4, about: 'less damage taken' },
};

// Tier 1 to 8. power grows faster in the later tiers, because the monsters do too. gold: what dismantling gives.
export const TIERS = [
  { name: 'Twig', power: 1, gold: 20 },
  { name: 'Moss', power: 2, gold: 100 },
  { name: 'Copper', power: 3, gold: 500 },
  { name: 'Iron', power: 4.2, gold: 2500 },
  { name: 'Ember', power: 5.8, gold: 12500 },
  { name: 'Frost', power: 7.8, gold: 62500 },
  { name: 'Moon', power: 10.2, gold: 312500 },
  { name: 'Dawn', power: 13, gold: 1562500 },
];
export const STAGES_PER_TIER = 4;

// odds: out of 100 drops, from normal monsters and from bosses.
export const RANKS = {
  rare: { name: 'Rare', power: 1, odds: 78, bossOdds: 50 },
  epic: { name: 'Epic', power: 1.2, odds: 17, bossOdds: 32 },
  unique: { name: 'Unique', power: 1.4, odds: 4.5, bossOdds: 14 },
  legendary: { name: 'Legendary', power: 1.7, odds: 0.5, bossOdds: 4 },
};

export const DROP_CHANCE = 0.036; // for each normal monster. A boss always drops something.
// The weapon of a hero on the bench drops this many times as often as one of the squad. All heroes join early, and without this
// the squad would find a tenth less it can use around stage 2-10. Now it is as much as when they joined later.
export const BENCH_WEAPON = 0.5;
export const BAG_SIZE = 40; // at the start. The Storehouse adds more, see bagSize in rules/kingdom.js
