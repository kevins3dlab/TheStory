// The kingdom: the land, every building on it, what upgrades cost and what they give. Numbers and names only.
export const LAND = 24; // the land is LAND x LAND places
export const EDGE = 2; // nothing may stand in the outer places all around, so attackers always find room to go in

// Every worker does one upgrade at a time. The first one is there from the start. hall: the level of the Lantern Hall that opens the place. gold: what it takes to hire.
export const WORKERS = [{ hall: 1, gold: 0 }, { hall: 3, gold: 25000 }, { hall: 5, gold: 1000000 }];

export const GROUPS = {
  center: { name: 'Center', color: '#e0a03c' },
  resources: { name: 'Resources', color: '#5f9a62' },
  army: { name: 'Army', color: '#5f83c4' },
  defense: { name: 'Defense', color: '#b9655e' },
};

// size: how many places wide and deep. x, y: the corner at the back where it starts. x runs down to the right, y down to the left.
// short: the name where there is little room. How each one looks, and how tall it is: ui/hand/town.js.
// later: it stands there and can be moved, but does nothing yet.
// levels: only for buildings that work. The first entry is level 1, which everybody starts with, or level 0 if start says so: then it is a ruin
//   that has to be built first. since: the save version it came with. In an older save it gets a free place.
// kind: what it is, for a building there is more than one of. The rules of a siege and the drawings go by it. Without it: the id.
//   wood, stone, gold and seconds: what it takes to get to this level. An upgrade to level 3 has to fit in a Storehouse of level 2, and so on.
//   perMinute and holds (camps): how much they make while the game is played, and how much can pile up there.
//   holds and moreBag (Storehouse): how much of each it keeps, and how many places the bag has on top of BAG_SIZE.
//   kinds and more (Barracks): which warriors can come on a raid, and how many more are in a group of those that grow. groups (Camp): how many groups can come.
//   power (Training Yard): how many times as strong the warriors are. See WARRIORS in data/siege.js. does: what the level does, in words for the page.
//   The numbers behind does for towers, cannons and walls: OWN_LEVELS in data/siege.js. A test compares them.
// The walls are not in BUILDINGS: a layout has a list of them. They have one level for all pieces together. first: how many pieces there are at level 1 of the Lantern Hall, each: how many more with every level.
export const WALLS = { first: 60, each: 10 };
export const WALL = { id: 'wall', name: 'Wall', short: 'Wall', group: 'defense', size: 1, wall: true, about: 'Holds attackers up while the towers shoot. The level counts for every piece you have.',
  levels: [
    { does: 'every piece has 1,690 HP' },
    { wood: 30, stone: 80, gold: 400, seconds: 30, does: 'every piece has 4,160 HP' },
    { wood: 200, stone: 450, gold: 5000, seconds: 300, does: 'every piece has 12,480 HP' },
    { wood: 900, stone: 1900, gold: 45000, seconds: 2700, does: 'every piece has 31,200 HP' },
    { wood: 3500, stone: 6800, gold: 350000, seconds: 10800, does: 'every piece has 70,200 HP' },
  ] };
// One corner of the land. The rest waits to be built.
export const START_WALLS = [[16, 11], [16, 12], [16, 13], [16, 14], [16, 15], [16, 16], [15, 16], [14, 16], [13, 16]];

export const BUILDINGS = [
  { id: 'hall', name: 'Lantern Hall', short: 'Hall', group: 'center', size: 3, x: 11, y: 11, about: 'The heart of the kingdom. No other building can have a higher level.',
    levels: [
      {},
      { wood: 30, stone: 30, gold: 200, seconds: 30 },
      { wood: 350, stone: 350, gold: 4000, seconds: 300 },
      { wood: 1500, stone: 1500, gold: 40000, seconds: 2700 },
      { wood: 4500, stone: 4500, gold: 300000, seconds: 10800 },
    ] },
  { id: 'lumber', name: 'Lumber Camp', short: 'Lumber', group: 'resources', size: 2, x: 10, y: 6, about: 'Makes wood while you play. It piles up here until you collect it.', makes: 'wood',
    levels: [
      { perMinute: 10, holds: 150 },
      { wood: 50, stone: 70, gold: 300, seconds: 30, perMinute: 14, holds: 500 },
      { wood: 300, stone: 400, gold: 5000, seconds: 300, perMinute: 20, holds: 1200 },
      { wood: 1400, stone: 1800, gold: 45000, seconds: 2700, perMinute: 28, holds: 2500 },
      { wood: 5500, stone: 6500, gold: 350000, seconds: 10800, perMinute: 40, holds: 5000 },
    ] },
  { id: 'quarry', name: 'Stone Quarry', short: 'Quarry', group: 'resources', size: 2, x: 13, y: 6, about: 'Makes stone while you play. It piles up here until you collect it.', makes: 'stone',
    levels: [
      { perMinute: 10, holds: 150 },
      { wood: 70, stone: 50, gold: 300, seconds: 30, perMinute: 14, holds: 500 },
      { wood: 400, stone: 300, gold: 5000, seconds: 300, perMinute: 20, holds: 1200 },
      { wood: 1800, stone: 1400, gold: 45000, seconds: 2700, perMinute: 28, holds: 2500 },
      { wood: 6500, stone: 5500, gold: 350000, seconds: 10800, perMinute: 40, holds: 5000 },
    ] },
  { id: 'store', name: 'Storehouse', short: 'Store', group: 'resources', size: 2, x: 6, y: 6, about: 'Keeps your wood and stone, and makes room in the bag.',
    levels: [
      { holds: 200, moreBag: 0 },
      { wood: 60, stone: 50, gold: 300, seconds: 30, holds: 600, moreBag: 10 },
      { wood: 350, stone: 300, gold: 5000, seconds: 300, holds: 2000, moreBag: 20 },
      { wood: 1700, stone: 1500, gold: 45000, seconds: 2700, holds: 7000, moreBag: 30 },
      { wood: 6000, stone: 5500, gold: 350000, seconds: 10800, holds: 15000, moreBag: 40 },
    ] },
  { id: 'bossGate', name: 'Boss Gate', short: 'Boss Gate', group: 'center', size: 2, x: 8, y: 12, start: 0, since: 14, about: 'The way down to the Drowned Bell, a boss for the whole squad. Each level opens a harder raid with a better reward.',
    levels: [
      { wood: 100, stone: 100, gold: 1000, seconds: 60 },
      { wood: 150, stone: 150, gold: 2500, seconds: 120 },
      { wood: 400, stone: 400, gold: 8000, seconds: 300 },
      { wood: 1700, stone: 1700, gold: 50000, seconds: 2700 },
      { wood: 6000, stone: 6000, gold: 350000, seconds: 10800 },
    ] },
  { id: 'barracks', name: 'Barracks', short: 'Barracks', group: 'army', size: 2, x: 6, y: 10, about: 'Trains the warriors for the raids. A higher level opens new kinds, and later makes the groups bigger.',
    levels: [
      { kinds: ['militia', 'slinger'], more: 0, does: 'trains Militia and Slingers' },
      { wood: 60, stone: 60, gold: 400, seconds: 30, kinds: ['militia', 'slinger', 'shieldbearer'], more: 0, does: 'also trains Shieldbearers' },
      { wood: 350, stone: 350, gold: 5000, seconds: 300, kinds: ['militia', 'slinger', 'shieldbearer', 'wallbreaker'], more: 0, does: 'also trains Wallbreakers' },
      { wood: 1600, stone: 1600, gold: 45000, seconds: 2700, kinds: ['militia', 'slinger', 'shieldbearer', 'wallbreaker'], more: 1, does: 'trains all four kinds, with 1 warrior more in each group of Militia and Slingers' },
      { wood: 5800, stone: 5800, gold: 350000, seconds: 10800, kinds: ['militia', 'slinger', 'shieldbearer', 'wallbreaker'], more: 2, does: 'trains all four kinds, with 2 warriors more in each group of Militia and Slingers' },
    ] },
  { id: 'yard', name: 'Training Yard', short: 'Yard', group: 'army', size: 2, x: 6, y: 13, about: 'Makes every kind of warrior stronger, on top of what the Lantern Hall does.',
    levels: [
      { power: 1, does: 'the warriors have their normal strength' },
      { wood: 50, stone: 70, gold: 400, seconds: 30, power: 1.15, does: 'all warriors have 15% more HP and attack' },
      { wood: 300, stone: 400, gold: 5000, seconds: 300, power: 1.3, does: 'all warriors have 30% more HP and attack' },
      { wood: 1400, stone: 1800, gold: 45000, seconds: 2700, power: 1.45, does: 'all warriors have 45% more HP and attack' },
      { wood: 5500, stone: 6500, gold: 350000, seconds: 10800, power: 1.6, does: 'all warriors have 60% more HP and attack' },
    ] },
  { id: 'camp', name: 'Camp', short: 'Camp', group: 'army', size: 2, x: 7, y: 16, about: 'The place where the army gathers. Its level says how many groups can come on a raid.',
    levels: [
      { groups: 6, does: '6 groups can come on a raid' },
      { wood: 70, stone: 50, gold: 400, seconds: 30, groups: 7, does: '7 groups can come on a raid' },
      { wood: 400, stone: 300, gold: 5000, seconds: 300, groups: 8, does: '8 groups can come on a raid' },
      { wood: 1800, stone: 1400, gold: 45000, seconds: 2700, groups: 9, does: '9 groups can come on a raid' },
      { wood: 6500, stone: 5500, gold: 350000, seconds: 10800, groups: 10, does: '10 groups can come on a raid' },
    ] },
  { id: 'lodge', name: "Heroes' Lodge", short: 'Lodge', group: 'army', size: 2, x: 10, y: 15, later: true, about: 'Will be the home of the heroes. Here you will choose who defends and who raids.' },
  { id: 'forge', name: 'Forge', short: 'Forge', group: 'army', size: 2, x: 16, y: 7, later: true, about: 'Will work on gear for the heroes.' },
  { id: 'watchtower', name: 'Watchtower', short: 'Tower', group: 'defense', size: 1, x: 15, y: 15, about: 'Shoots quick arrows, always at one attacker.',
    levels: [
      { does: 'every arrow does 12 damage, and the tower has 1,040 HP' },
      { wood: 40, stone: 60, gold: 300, seconds: 30, does: 'every arrow does 23 damage, and the tower has 2,400 HP' },
      { wood: 250, stone: 350, gold: 4000, seconds: 300, does: 'every arrow does 49 damage, and the tower has 7,040 HP' },
      { wood: 1100, stone: 1500, gold: 35000, seconds: 1800, does: 'every arrow does 94 damage, and the tower has 17,280 HP' },
      { wood: 4500, stone: 5500, gold: 280000, seconds: 7200, does: 'every arrow does 187 damage, and the tower has 40,000 HP' },
    ] },
  { id: 'watchtower2', name: 'Second Watchtower', short: 'Tower 2', group: 'defense', size: 1, x: 9, y: 9, kind: 'watchtower', start: 0, since: 25, about: 'Shoots quick arrows, always at one attacker. Best where the first one does not reach.',
    levels: [
      { wood: 30, stone: 40, gold: 200, seconds: 30, does: 'every arrow does 12 damage, and the tower has 1,040 HP' },
      { wood: 40, stone: 60, gold: 300, seconds: 30, does: 'every arrow does 23 damage, and the tower has 2,400 HP' },
      { wood: 250, stone: 350, gold: 4000, seconds: 300, does: 'every arrow does 49 damage, and the tower has 7,040 HP' },
      { wood: 1100, stone: 1500, gold: 35000, seconds: 1800, does: 'every arrow does 94 damage, and the tower has 17,280 HP' },
      { wood: 4500, stone: 5500, gold: 280000, seconds: 7200, does: 'every arrow does 187 damage, and the tower has 40,000 HP' },
    ] },
  { id: 'watchtower3', name: 'Third Watchtower', short: 'Tower 3', group: 'defense', size: 1, x: 6, y: 15, kind: 'watchtower', start: 0, since: 25, about: 'Shoots quick arrows, always at one attacker. With three of them you can look after every side.',
    levels: [
      { wood: 40, stone: 50, gold: 300, seconds: 30, does: 'every arrow does 12 damage, and the tower has 1,040 HP' },
      { wood: 40, stone: 60, gold: 300, seconds: 30, does: 'every arrow does 23 damage, and the tower has 2,400 HP' },
      { wood: 250, stone: 350, gold: 4000, seconds: 300, does: 'every arrow does 49 damage, and the tower has 7,040 HP' },
      { wood: 1100, stone: 1500, gold: 35000, seconds: 1800, does: 'every arrow does 94 damage, and the tower has 17,280 HP' },
      { wood: 4500, stone: 5500, gold: 280000, seconds: 7200, does: 'every arrow does 187 damage, and the tower has 40,000 HP' },
    ] },
  { id: 'cannon', name: 'Ember Cannon', short: 'Cannon', group: 'defense', size: 2, x: 14, y: 9, about: 'Fires slow, strong shots that hit everybody who stands close together.',
    levels: [
      { does: 'every shot does 34 damage to all it hits, and the cannon has 1,560 HP' },
      { wood: 60, stone: 70, gold: 400, seconds: 30, does: 'every shot does 65 damage to all it hits, and the cannon has 3,600 HP' },
      { wood: 350, stone: 400, gold: 5000, seconds: 300, does: 'every shot does 139 damage to all it hits, and the cannon has 10,560 HP' },
      { wood: 1500, stone: 1800, gold: 45000, seconds: 2700, does: 'every shot does 264 damage to all it hits, and the cannon has 25,920 HP' },
      { wood: 5500, stone: 6500, gold: 350000, seconds: 10800, does: 'every shot does 528 damage to all it hits, and the cannon has 60,000 HP' },
    ] },
  { id: 'cannon2', name: 'Second Cannon', short: 'Cannon 2', group: 'defense', size: 2, x: 9, y: 17, kind: 'cannon', start: 0, since: 25, about: 'Fires slow, strong shots that hit everybody who stands close together. Two of them stop a crowd.',
    levels: [
      { wood: 50, stone: 60, gold: 400, seconds: 30, does: 'every shot does 34 damage to all it hits, and the cannon has 1,560 HP' },
      { wood: 60, stone: 70, gold: 400, seconds: 30, does: 'every shot does 65 damage to all it hits, and the cannon has 3,600 HP' },
      { wood: 350, stone: 400, gold: 5000, seconds: 300, does: 'every shot does 139 damage to all it hits, and the cannon has 10,560 HP' },
      { wood: 1500, stone: 1800, gold: 45000, seconds: 2700, does: 'every shot does 264 damage to all it hits, and the cannon has 25,920 HP' },
      { wood: 5500, stone: 6500, gold: 350000, seconds: 10800, does: 'every shot does 528 damage to all it hits, and the cannon has 60,000 HP' },
    ] },
];

// What the boss of a cleared stage leaves: this much wood and this much stone, and a little more with every stage.
export const BUNDLE = { first: 7, each: 1 };
