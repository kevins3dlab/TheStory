// The kingdom preview: the land, and every building on it. Nothing here does anything in the game yet.
export const LAND = 12; // the land is LAND x LAND places

export const GROUPS = {
  center: { name: 'Center', color: '#e0a03c' },
  resources: { name: 'Resources', color: '#5f9a62' },
  army: { name: 'Army', color: '#5f83c4' },
  defense: { name: 'Defense', color: '#b9655e' },
};

// size: how many places wide and deep. x, y: the corner at the back where it starts. x runs down to the right, y down to the left.
// tall: the height of the block, where 1 is half the width of one place. short: the name where there is little room.
const wall = (n, x, y) => ({
  id: `wall${n}`, name: `Wall ${n}`, short: `Wall ${n}`, group: 'defense', size: 1, x, y, tall: 0.8, wall: true,
  about: 'Will slow attackers down and lead them past the towers. Walls will be placed piece by piece.',
});

export const BUILDINGS = [
  { id: 'hall', name: 'Lantern Hall', short: 'Hall', group: 'center', size: 3, x: 5, y: 5, tall: 2.3, about: 'The heart of the kingdom. Its level will decide what else can be built, and how high.' },
  { id: 'lumber', name: 'Lumber Camp', short: 'Lumber', group: 'resources', size: 2, x: 4, y: 0, tall: 1.2, about: 'Will make wood for the other buildings.' },
  { id: 'quarry', name: 'Stone Quarry', short: 'Quarry', group: 'resources', size: 2, x: 7, y: 0, tall: 1, about: 'Will make stone for strong buildings and walls.' },
  { id: 'store', name: 'Storehouse', short: 'Store', group: 'resources', size: 2, x: 0, y: 0, tall: 1.7, about: 'Will hold the resources. A raid will only be able to take a part of them.' },
  { id: 'barracks', name: 'Barracks', short: 'Barracks', group: 'army', size: 2, x: 0, y: 4, tall: 1.7, about: 'Will train warriors. A higher level will unlock new kinds.' },
  { id: 'yard', name: 'Training Yard', short: 'Yard', group: 'army', size: 2, x: 0, y: 7, tall: 0.6, about: 'Will make each kind of warrior stronger.' },
  { id: 'camp', name: 'Camp', short: 'Camp', group: 'army', size: 2, x: 1, y: 10, tall: 0.9, about: 'Will be the place where the army gathers. Its size will limit how many warriors can come on a raid.' },
  { id: 'lodge', name: "Heroes' Lodge", short: 'Lodge', group: 'army', size: 2, x: 4, y: 9, tall: 1.8, about: 'Will be the home of the heroes. Here you will choose who defends and who raids.' },
  { id: 'forge', name: 'Forge', short: 'Forge', group: 'army', size: 2, x: 10, y: 1, tall: 1.4, about: 'Will work on gear for the heroes.' },
  { id: 'watchtower', name: 'Watchtower', short: 'Tower', group: 'defense', size: 1, x: 9, y: 9, tall: 3, about: 'Will shoot arrows at attackers.' },
  { id: 'cannon', name: 'Ember Cannon', short: 'Cannon', group: 'defense', size: 2, x: 8, y: 3, tall: 1.3, about: 'Will fire slow, strong shots at groups on the ground.' },
  { id: 'gate', name: 'Gate', short: 'Gate', group: 'defense', size: 1, x: 10, y: 7, tall: 1.5, about: 'Will be the way through the wall. Attackers will want to break it.' },
  // One corner of the land. The rest stays open.
  ...[[10, 5], [10, 6], [10, 8], [10, 9], [10, 10], [9, 10], [8, 10], [7, 10]].map(([x, y], i) => wall(i + 1, x, y)),
];
