// Sieges: leading an army and the squad against a camp, seen from above. Numbers, names and layouts only. The rules are in rules/siege.js.
// Distances are places of the land, as in kingdom.js.

// time: seconds from the first group to the end. step: seconds of one step of the rules. group: warriors in one group.
// room: how far the places that fighters choose around a building are from each other.
// free: groups go down at least this far from every building and wall. apart: how much room a fighter takes.
// reach: how far a close-up blow goes. through: breaking a piece of wall counts as walking this many places, so nobody walks much further around.
// place: this many world units of the stages are one place, for the range and radius of skills.
export const SIEGE = { time: 180, step: 1 / 20, group: 5, free: 2, apart: 0.8, room: 1.1, reach: 0.9, through: 8, place: 45 };

// The warriors. hp, atk: at level 1 of the Lantern Hall. every: seconds between two hits. range: in places. speed: places a second.
export const WARRIORS = {
  militia: { name: 'Militia', hp: 75, atk: 6, every: 1, range: SIEGE.reach, speed: 1.7, about: 'Cheap and many. Keeps the towers busy.' },
  slinger: { name: 'Slinger', hp: 38, atk: 8, every: 1.4, range: 4, speed: 1.5, about: 'Hits from behind the others, falls quickly.' },
};
export const HALL_POWER = [1, 1.6, 2.5, 3.8, 5.5]; // how many times as strong warriors are, for each level of the Lantern Hall
// near: heroes choose a tower as if it stood this much closer.
export const HEROES = { speed: 1.8, near: 4 };

// What a building can take at level 1, and what shoots. LEVELS: how many times as much HP and damage at each level.
export const TOUGH = { hall: 2600, store: 1100, barracks: 1100, watchtower: 800, cannon: 1200, wall: 260, other: 900 };
export const LEVELS = { hp: [1, 1.8, 3.2, 5.2, 8], atk: [1, 1.7, 2.8, 4.4, 6.5] };
// every: seconds between two shots. splash: hits everybody this close, and aims where most of them stand. fly: seconds until the shot lands.
export const SHOOTS = {
  watchtower: { range: 6, every: 0.7, atk: 17, fly: 0.2 },
  cannon: { range: 7, every: 3, atk: 48, splash: 1.3, fly: 0.6 },
};

// One skill of each hero comes along. The numbers are those of skills.js, this says what the skill does here.
// kind: strike (one target), area (around the target), line (everything from the hero to behind the target), field (the same place again and again),
//       heal, guard, helpers. Anything else written here goes before skills.js.
// A daze, ice, a net or a frog stops a tower from shooting for that time. Cracks and marks make a building take more damage. A hex makes a tower do less.
// friends: a guard for everybody this close, in world units. spread: each hit goes to the next building this close, or to the same one if it is alone.
// pet: calls Burr back if away. later: does not fit yet, and why. Such a skill cannot be chosen.
export const SIEGE_SKILLS = {
  shieldBump: { kind: 'strike' }, standFirm: { kind: 'guard' }, wideSweep: { kind: 'area' },
  shieldThrow: { kind: 'strike', hits: 3, spread: 140 }, secondWind: { kind: 'heal' },
  lanternBanner: { kind: 'area', power: 2.2, radius: 120, amount: 0.25, friends: 200 }, groundShaker: { kind: 'area' },

  warmGlow: { kind: 'heal' }, sparkRing: { kind: 'area' }, frostNap: { kind: 'area' }, iceLantern: { kind: 'field', every: 1 },
  lanternCircle: { kind: 'heal', all: true }, emberRain: { kind: 'field' }, fallingStar: { kind: 'area' },

  longShot: { kind: 'strike' }, pinningShot: { kind: 'strike' }, arrowRain: { kind: 'area' }, netArrow: { kind: 'area' },
  fireflyVolley: { kind: 'strike' }, whistlingArrow: { kind: 'strike', later: true, why: 'It has to collect the damage of everybody.' }, moonArrow: { kind: 'strike' },

  weakSpot: { kind: 'strike' }, smokeCloak: { kind: 'guard' }, bladeSpin: { kind: 'area' }, fanOfKnives: { kind: 'area' }, flurry: { kind: 'strike' },
  tradePlaces: { kind: 'line', hits: 2 }, lightsOut: { kind: 'strike' },

  wildSwing: { kind: 'area' }, bloodFeast: { kind: 'strike' }, roar: { kind: 'area' }, leap: { kind: 'area' }, recklessBlow: { kind: 'strike' },
  bloodOath: { kind: 'area' }, redStorm: { kind: 'area' },

  frostTrap: { kind: 'area' }, powderFlask: { kind: 'area' }, getThemBurr: { kind: 'strike', pet: true },
  netSnare: { kind: 'area', later: true, why: 'Buildings cannot be pulled together.' }, barbedBolts: { kind: 'strike' },
  goodBadger: { kind: 'strike', pet: true, hits: 4, every: 0.7 }, winterGround: { kind: 'area' },

  callToadlings: { kind: 'helpers' }, bubblingBrew: { kind: 'area' }, heavyHex: { kind: 'strike' }, smallAndGreen: { kind: 'strike' },
  boilOver: { kind: 'strike', later: true, why: 'Poison on buildings is not counted yet.' }, swampGround: { kind: 'field' }, oldCroaker: { kind: 'helpers' },

  risingFist: { kind: 'strike' }, lowSweep: { kind: 'area' }, flyingKick: { kind: 'line' }, echoFist: { kind: 'line' }, deepBreath: { kind: 'heal' },
  counterStance: { kind: 'guard', amount: 1 }, mountainBreaker: { kind: 'area' },
};
// fill: seconds a hero has to stand on the land until the ultimate is ready. skill: what each skill adds.
// reach: blows without a radius of their own go around between the buildings this close. radius: goes before ultimates.js, in world units.
export const SIEGE_ULTIMATES = { fill: 45, skill: 0.05, reach: 4, radius: { greatBadger: 150 } };

// The camps of the Ash Crows, a band of robbers. The next one opens with the first lantern of the one before.
// level: the hero level it is made for. tough, sharp: how many times as much HP and damage as LEVELS says. army: who comes along. reward: for each new lantern.
const b = (kind, x, y, level) => ({ kind, x, y, level });
const row = (x1, y1, x2, y2) => Array.from({ length: Math.max(x2 - x1, y2 - y1) + 1 }, (_, i) => [x1 + (x2 > x1 ? i : 0), y1 + (y2 > y1 ? i : 0)]);
const ARMY = { militia: 20, slinger: 10 };
export const CAMPS = [
  // An open village. The only tower looks after one side.
  { id: 'woodcutters', name: "Woodcutters' Rest", about: 'A few huts of the Ash Crows, one tower and no walls.', level: 7, tough: 3, sharp: 2.5, army: ARMY, reward: { wood: 40, stone: 40, gold: 300 },
    buildings: [b('hall', 11, 10, 1), b('lumber', 7, 7, 1), b('quarry', 15, 6, 1), b('store', 7, 12, 1), b('barracks', 12, 15, 1), b('camp', 16, 11, 1), b('watchtower', 13, 14, 1)],
    walls: [] },
  // Half a ring to the front, with the towers behind it. The back is open.
  { id: 'tollBend', name: 'The Toll Bend', about: 'A wall and two towers guard the road. Nobody looks after the back.', level: 12, tough: 1.5, sharp: 1, army: ARMY, reward: { wood: 100, stone: 100, gold: 2000 },
    buildings: [b('hall', 11, 11, 2), b('lumber', 5, 9, 2), b('quarry', 9, 5, 2), b('store', 8, 8, 2), b('barracks', 15, 8, 2), b('yard', 8, 15, 2), b('forge', 13, 6, 2), b('watchtower', 15, 12, 2), b('watchtower', 12, 15, 2), b('cannon', 15, 15, 2)],
    walls: [...row(18, 7, 18, 18), ...row(7, 18, 17, 18)] },
  // A closed ring. Three corners have a tower, the cannon stands behind the fourth.
  { id: 'crowhold', name: 'Crowhold', about: 'The home of the Ash Crows, with a wall all around, three towers and a cannon.', level: 18, tough: 2, sharp: 1.25, army: ARMY, reward: { wood: 250, stone: 250, gold: 10000 },
    buildings: [b('hall', 10, 10, 3), b('lumber', 6, 9, 3), b('quarry', 9, 6, 3), b('store', 13, 6, 3), b('barracks', 15, 9, 3), b('yard', 6, 13, 3), b('lodge', 9, 15, 3), b('forge', 12, 15, 3), b('watchtower', 6, 6, 3), b('watchtower', 16, 6, 3), b('watchtower', 16, 13, 3), b('cannon', 14, 13, 3)],
    walls: [...row(4, 4, 18, 4), ...row(4, 18, 18, 18), ...row(4, 5, 4, 17), ...row(18, 5, 18, 17)] },
];

// stage: the first camp opens when this stage is cleared.
// Winning again pays this small part of the reward for each lantern, at most times in every so many seconds of play.
export const SIEGE_OPENS = { stage: 5 };
export const SIEGE_AGAIN = { small: 0.15, times: 6, every: 3600 };
