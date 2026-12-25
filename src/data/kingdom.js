// The kingdom: the land, every building on it, what upgrades cost and what they give. Numbers and names only.
export const LAND = 12; // the land is LAND x LAND places

export const GROUPS = {
  center: { name: 'Center', color: '#e0a03c' },
  resources: { name: 'Resources', color: '#5f9a62' },
  army: { name: 'Army', color: '#5f83c4' },
  defense: { name: 'Defense', color: '#b9655e' },
};

// size: how many places wide and deep. x, y: the corner at the back where it starts. x runs down to the right, y down to the left.
// short: the name where there is little room. How each one looks, and how tall it is: ui/kingdom-art.js.
// later: it stands there and can be moved, but does nothing yet.
// levels: only for buildings that work. The first entry is level 1, which everybody starts with, or level 0 if start says so: then it is a ruin
//   that has to be built first. since: the save version it came with. In an older save it gets a free place.
//   wood, stone, gold and seconds: what it takes to get to this level. An upgrade to level 3 has to fit in a Storehouse of level 2, and so on.
//   perMinute and holds (camps): how much they make while the game is played, and how much can pile up there.
//   holds and moreBag (Storehouse): how much of each it keeps, and how many places the bag has on top of BAG_SIZE.
const wall = (n, x, y) => ({
  id: `wall${n}`, name: `Wall ${n}`, short: `Wall ${n}`, group: 'defense', size: 1, x, y, wall: true, later: true,
  about: 'Will slow attackers down and lead them past the towers. Walls will be placed piece by piece.',
});

export const BUILDINGS = [
  { id: 'hall', name: 'Lantern Hall', short: 'Hall', group: 'center', size: 3, x: 5, y: 5, about: 'The heart of the kingdom. No other building can have a higher level.',
    levels: [
      {},
      { wood: 30, stone: 30, gold: 200, seconds: 30 },
      { wood: 350, stone: 350, gold: 4000, seconds: 300 },
      { wood: 1500, stone: 1500, gold: 40000, seconds: 2700 },
      { wood: 4500, stone: 4500, gold: 300000, seconds: 10800 },
    ] },
  { id: 'lumber', name: 'Lumber Camp', short: 'Lumber', group: 'resources', size: 2, x: 4, y: 0, about: 'Makes wood while you play. It piles up here until you collect it.', makes: 'wood',
    levels: [
      { perMinute: 10, holds: 150 },
      { wood: 50, stone: 70, gold: 300, seconds: 30, perMinute: 14, holds: 500 },
      { wood: 300, stone: 400, gold: 5000, seconds: 300, perMinute: 20, holds: 1200 },
      { wood: 1400, stone: 1800, gold: 45000, seconds: 2700, perMinute: 28, holds: 2500 },
      { wood: 5500, stone: 6500, gold: 350000, seconds: 10800, perMinute: 40, holds: 5000 },
    ] },
  { id: 'quarry', name: 'Stone Quarry', short: 'Quarry', group: 'resources', size: 2, x: 7, y: 0, about: 'Makes stone while you play. It piles up here until you collect it.', makes: 'stone',
    levels: [
      { perMinute: 10, holds: 150 },
      { wood: 70, stone: 50, gold: 300, seconds: 30, perMinute: 14, holds: 500 },
      { wood: 400, stone: 300, gold: 5000, seconds: 300, perMinute: 20, holds: 1200 },
      { wood: 1800, stone: 1400, gold: 45000, seconds: 2700, perMinute: 28, holds: 2500 },
      { wood: 6500, stone: 5500, gold: 350000, seconds: 10800, perMinute: 40, holds: 5000 },
    ] },
  { id: 'store', name: 'Storehouse', short: 'Store', group: 'resources', size: 2, x: 0, y: 0, about: 'Keeps your wood and stone, and makes room in the bag.',
    levels: [
      { holds: 200, moreBag: 0 },
      { wood: 60, stone: 50, gold: 300, seconds: 30, holds: 600, moreBag: 10 },
      { wood: 350, stone: 300, gold: 5000, seconds: 300, holds: 2000, moreBag: 20 },
      { wood: 1700, stone: 1500, gold: 45000, seconds: 2700, holds: 7000, moreBag: 30 },
      { wood: 6000, stone: 5500, gold: 350000, seconds: 10800, holds: 15000, moreBag: 40 },
    ] },
  { id: 'bossGate', name: 'Boss Gate', short: 'Boss Gate', group: 'center', size: 2, x: 2, y: 6, start: 0, since: 14, about: 'The way down to the Drowned Bell, a boss for the whole squad. Each level opens a harder raid with a better reward.',
    levels: [
      { wood: 100, stone: 100, gold: 1000, seconds: 60 },
      { wood: 150, stone: 150, gold: 2500, seconds: 120 },
      { wood: 400, stone: 400, gold: 8000, seconds: 300 },
      { wood: 1700, stone: 1700, gold: 50000, seconds: 2700 },
      { wood: 6000, stone: 6000, gold: 350000, seconds: 10800 },
    ] },
  { id: 'barracks', name: 'Barracks', short: 'Barracks', group: 'army', size: 2, x: 0, y: 4, later: true, about: 'Will train warriors. A higher level will unlock new kinds.' },
  { id: 'yard', name: 'Training Yard', short: 'Yard', group: 'army', size: 2, x: 0, y: 7, later: true, about: 'Will make each kind of warrior stronger.' },
  { id: 'camp', name: 'Camp', short: 'Camp', group: 'army', size: 2, x: 1, y: 10, later: true, about: 'Will be the place where the army gathers. Its size will limit how many warriors can come on a raid.' },
  { id: 'lodge', name: "Heroes' Lodge", short: 'Lodge', group: 'army', size: 2, x: 4, y: 9, later: true, about: 'Will be the home of the heroes. Here you will choose who defends and who raids.' },
  { id: 'forge', name: 'Forge', short: 'Forge', group: 'army', size: 2, x: 10, y: 1, later: true, about: 'Will work on gear for the heroes.' },
  { id: 'watchtower', name: 'Watchtower', short: 'Tower', group: 'defense', size: 1, x: 9, y: 9, later: true, about: 'Will shoot arrows at attackers.' },
  { id: 'cannon', name: 'Ember Cannon', short: 'Cannon', group: 'defense', size: 2, x: 8, y: 3, later: true, about: 'Will fire slow, strong shots at groups on the ground.' },
  { id: 'gate', name: 'Gate', short: 'Gate', group: 'defense', size: 1, x: 10, y: 7, later: true, about: 'Will be the way through the wall. Attackers will want to break it.' },
  // One corner of the land. The rest stays open.
  ...[[10, 5], [10, 6], [10, 8], [10, 9], [10, 10], [9, 10], [8, 10], [7, 10]].map(([x, y], i) => wall(i + 1, x, y)),
];

// What the boss of a cleared stage leaves: this much wood and this much stone, and a little more with every stage.
export const BUNDLE = { first: 7, each: 1 };
