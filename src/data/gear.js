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
  // Accessories fit everybody. They never drop like the others, see ACCESSORIES. weight: compared with each other.
  ring: { name: 'Ring', many: 'Rings', slot: 'ring', weight: 2, accessory: true },
  earrings: { name: 'Earrings', many: 'Earrings', slot: 'earrings', weight: 1, accessory: true },
  mask: { name: 'Mask', many: 'Masks', slot: 'face', weight: 1, accessory: true },
  necklace: { name: 'Necklace', many: 'Necklaces', slot: 'necklace', weight: 1, accessory: true },
  belt: { name: 'Belt', many: 'Belts', slot: 'belt', weight: 1, accessory: true },
  cape: { name: 'Cape', many: 'Capes', slot: 'cape', weight: 1, accessory: true },
  charm: { name: 'Charm', many: 'Charms', slot: 'charm', weight: 1, accessory: true },
};
// The boss of a stage leaves one this often, on top of its other item, from this stage on. The full reward of a boss raid always is one.
// lines: how strong every line on one is, compared with a weapon or armor. There are eight places for them, so each one alone gives less.
// usual: how many a hero has who got this far. The HP of the monsters counts on it (LINES_PAY), and heroes from before there were any got that many as a gift.
export const ACCESSORIES = { from: 5, chance: 0.3, lines: 0.35, usual: [{ cleared: 20, count: 6 }, { cleared: 12, count: 4 }, { cleared: 7, count: 2 }] };

// each: what one point of strength adds, as a part of the hero's own number. Strength is tier power times rank power.
// most: the limit, however strong the item is. like: the same as another slot, so whatever fits there fits here too.
export const GEAR_SLOTS = {
  weapon: { name: 'Weapon', stat: 'atk', each: 0.2, about: 'attack' },
  gloves: { name: 'Gloves', stat: 'speed', each: 0.04, about: 'attack speed' },
  hat: { name: 'Hat', stat: 'hp', each: 0.18, about: 'HP' },
  shoes: { name: 'Shoes', stat: 'block', each: 0.025, most: 0.4, about: 'less damage taken' },
  ring: { name: 'Ring', stat: 'atk', each: 0.03, about: 'attack' },
  ring2: { name: 'Second ring', stat: 'atk', each: 0.03, about: 'attack', like: 'ring' },
  earrings: { name: 'Earrings', stat: 'speed', each: 0.008, about: 'attack speed' },
  face: { name: 'Mask', stat: 'hp', each: 0.03, about: 'HP' },
  necklace: { name: 'Necklace', stat: 'atk', each: 0.03, about: 'attack' },
  belt: { name: 'Belt', stat: 'hp', each: 0.03, about: 'HP' },
  cape: { name: 'Cape', stat: 'hp', each: 0.03, about: 'HP' },
  charm: { name: 'Charm', stat: 'speed', each: 0.008, about: 'attack speed' },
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
// Common is what the first heroes start with. It never drops and has no lines.
export const RANKS = {
  common: { name: 'Common', power: 0.6, odds: 0, bossOdds: 0 },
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
