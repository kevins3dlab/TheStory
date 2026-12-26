// Sieges: leading an army and the squad against a camp, seen from above. Numbers, names and layouts only. The rules are in rules/siege.js.
// Distances are places of the land, as in kingdom.js.

// time: seconds from the first group to the end. step: seconds of one step of the rules.
// room: how far the places that fighters choose around a building are from each other.
// free: groups go down at least this far from every building and wall. apart: how much room a fighter takes.
// reach: how far a close-up blow goes. through: breaking a piece of wall counts as walking this many places, so nobody walks much further around.
// place: this many world units of the stages are one place, for the range and radius of skills.
export const SIEGE = { time: 180, step: 1 / 20, free: 2, apart: 0.8, room: 1.1, reach: 0.9, through: 8, place: 45 };

// The warriors. hp, atk: at level 1 of the Lantern Hall. every: seconds between two hits. range: in places. speed: places a second.
// group: how many are in one group. grows: the higher levels of the Barracks add some more. Which level opens a kind: Barracks in data/kingdom.js.
// towers: goes for the closest tower first, and a tower that can reach one shoots at it before the others.
// breaks: blows up once and is gone. To a wall it does this many times its attack, also to the pieces this close to the middle (blast).
//   through: like the one in SIEGE. A small number, so it takes the short way through the wall and not the long one around.
export const WARRIORS = {
  militia: { name: 'Militia', hp: 75, atk: 8, every: 1, range: SIEGE.reach, speed: 1.7, group: 5, grows: true, about: 'Cheap and many. Keeps the towers busy.' },
  slinger: { name: 'Slinger', hp: 42, atk: 10, every: 1.4, range: 4, speed: 1.5, group: 5, grows: true, about: 'Hits from behind the others, falls quickly.' },
  shieldbearer: { name: 'Shieldbearer', hp: 210, atk: 10, every: 1.5, range: SIEGE.reach, speed: 1.3, group: 2, towers: true, about: 'Slow and very tough. Goes for the towers and draws their shots.' },
  wallbreaker: { name: 'Wallbreaker', hp: 60, atk: 45, every: 1, range: SIEGE.reach, speed: 2.6, group: 3, breaks: 45, blast: 0.6, through: 1, about: 'Fast but weak. Runs to the wall and breaks it with one big blow.' },
};
// In groups. Who has not chosen brings these, and more of the first kind if the Camp holds more.
export const START_ARMY = { militia: 4, slinger: 2 };
export const HALL_POWER = [1, 1.6, 2.5, 5, 9]; // how many times as strong warriors are, for each level of the Lantern Hall
// near: heroes choose a tower as if it stood this much closer.
export const HEROES = { speed: 1.8, near: 4 };

// What a building can take at level 1, and what shoots. LEVELS: how many times as much HP and damage at each level.
export const TOUGH = { hall: 2600, store: 1100, barracks: 1100, watchtower: 800, cannon: 1200, wall: 260, other: 900 };
export const LEVELS = { hp: [1, 1.8, 3.2, 5.2, 8], atk: [1, 1.7, 2.8, 4.4, 6.5] };
// The same for the player's own kingdom, where nothing else makes it harder (tough, sharp and stone of a camp). wall: HP of the walls, by their own level.
// Measured against the army and the heroes of a player at the same level of the Lantern Hall: node tests/siege-measure.js home
export const OWN_LEVELS = { hp: [1.46, 4.33, 18.6, 47, 110], atk: [0.74, 1.62, 4.45, 7.78, 16.5], wall: [7.28, 23.1, 101, 261, 731] };
// every: seconds between two shots. splash: hits everybody this close, and aims where most of them stand. fly: seconds until the shot lands.
export const SHOOTS = {
  watchtower: { range: 6, every: 0.7, atk: 17, fly: 0.2 },
  cannon: { range: 7, every: 3, atk: 48, splash: 1.3, fly: 0.6 },
};

// So many skills of each hero come along. pause: on Auto, seconds between two skills of one hero.
export const HERO_SKILLS = { most: 2, pause: 0.6 };
// Which ones fit. The numbers are those of skills.js, this says what the skill does here.
// kind: strike (one target), area (around the target), line (everything from the hero to behind the target), field (the same place again and again),
//       heal, guard, helpers. Anything else written here goes before skills.js.
// A daze, ice, a net or a frog stops a tower from shooting for that time. Cracks and marks make a building take more damage. A hex makes a tower do less.
// Of the Chanter: tune, encore, bell and voice work as in skills.js, the bell on a building. chants: what each chant adds to Fan Wave, instead of skills.js.
//   beats: each hit that lands is a beat
// friends: a guard for everybody this close, in world units. spread: each hit goes to the next building this close, or to the same one if it is alone.
// pet: calls Burr back if away. later: does not fit yet, and why. Such a skill cannot be chosen.
export const SIEGE_SKILLS = {
  shieldBump: { kind: 'strike' }, standFirm: { kind: 'guard' }, wideSweep: { kind: 'area' },
  shieldThrow: { kind: 'strike', hits: 3, spread: 140 }, secondWind: { kind: 'heal' },
  lanternBanner: { kind: 'area', power: 2.2, radius: 120, amount: 0.25, friends: 200 }, groundShaker: { kind: 'area' },

  warmGlow: { kind: 'heal' }, sparkRing: { kind: 'area' }, frostNap: { kind: 'area' }, iceLantern: { kind: 'field', every: 1 },
  lanternCircle: { kind: 'heal', all: true }, emberRain: { kind: 'field' }, fallingStar: { kind: 'area' },

  longShot: { kind: 'strike' }, pinningShot: { kind: 'strike' }, arrowRain: { kind: 'area' }, netArrow: { kind: 'area' },
  fireflyVolley: { kind: 'strike' }, whistlingArrow: { kind: 'strike', later: true, why: 'It has to collect the damage of everybody.' }, moonArrow: { kind: 'line', hits: 2, far: 230 },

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

  fanWave: { kind: 'area', chants: { wind: { stun: 0.8 }, ember: { cracks: 1 }, stone: { shelters: 0.15, time: 4 } } }, changeOfTune: { kind: 'tune' }, encore: { kind: 'encore' },
  flyingFans: { kind: 'line', beats: true }, bellOfEchoes: { kind: 'bell' }, secondVoice: { kind: 'voice' }, danceOfSilk: { kind: 'area' },
};
// The chants and the Rhythm work on the heroes, and this part of them on warriors this close to the Chanter, in places.
// The Chanter begins what fits with every new building to go for: Ember for the Lantern Hall, as for a boss.
export const SIEGE_CHANT = { near: 4, warriors: 0.5 };
// fill: seconds a hero has to stand on the land until the ultimate is ready. skill: what each skill adds.
// reach: blows without a radius of their own go around between the buildings this close. radius: goes before ultimates.js, in world units.
export const SIEGE_ULTIMATES = { fill: 45, skill: 0.05, reach: 4, radius: { greatBadger: 150 } };

// Things to throw on any place of the land, each once in a raid. camp: the first lantern there brings it. time: seconds. radius: in places.
// heal: this part of the full HP for everybody inside, every so many seconds. faster: everybody inside walks and hits this much faster.
export const RAID_ITEMS = {
  lantern: { name: 'Healing Lantern', camp: 'tollBend', time: 8, radius: 3.5, heal: 0.05, every: 1 },
  horn: { name: 'War Horn', camp: 'crowhold', time: 8, radius: 4, faster: 0.5 },
};

// The camps of two bands of robbers, first the Ash Crows, then the Thorn Foxes. The next one opens with the first lantern of the one before.
// level: the hero level it is made for. tough, sharp: how many times as much HP and damage as LEVELS says. stone: the same for the walls alone, on top of tough. reward: for each new lantern.
const b = (kind, x, y, level) => ({ kind, x, y, level });
const row = (x1, y1, x2, y2) => Array.from({ length: Math.max(x2 - x1, y2 - y1) + 1 }, (_, i) => [x1 + (x2 > x1 ? i : 0), y1 + (y2 > y1 ? i : 0)]);
export const CAMPS = [
  // An open village. The only tower looks after one side.
  { id: 'woodcutters', name: "Woodcutters' Rest", about: 'A few huts of the Ash Crows, one tower and no walls.', level: 7, tough: 3.81, sharp: 2.65, reward: { wood: 40, stone: 40, gold: 300 },
    buildings: [b('hall', 11, 10, 1), b('lumber', 7, 7, 1), b('quarry', 15, 6, 1), b('store', 7, 12, 1), b('barracks', 12, 15, 1), b('camp', 16, 11, 1), b('watchtower', 13, 14, 1)],
    walls: [] },
  // Half a ring to the front, with the towers behind it. The back is open.
  { id: 'tollBend', name: 'The Toll Bend', about: 'A wall and two towers guard the road. Nobody looks after the back.', level: 12, tough: 2.42, sharp: 1.16, reward: { wood: 100, stone: 100, gold: 2000 },
    buildings: [b('hall', 11, 11, 2), b('lumber', 5, 9, 2), b('quarry', 9, 5, 2), b('store', 8, 8, 2), b('barracks', 15, 8, 2), b('yard', 8, 15, 2), b('forge', 13, 6, 2), b('watchtower', 15, 12, 2), b('watchtower', 12, 15, 2), b('cannon', 15, 15, 2)],
    walls: [...row(18, 7, 18, 18), ...row(7, 18, 17, 18)] },
  // A closed ring. Three corners have a tower, the cannon stands behind the fourth.
  { id: 'crowhold', name: 'Crowhold', about: 'The home of the Ash Crows, with a wall all around, three towers and a cannon.', level: 18, tough: 5.22, sharp: 1.81, reward: { wood: 250, stone: 250, gold: 10000 },
    buildings: [b('hall', 10, 10, 3), b('lumber', 6, 9, 3), b('quarry', 9, 6, 3), b('store', 13, 6, 3), b('barracks', 15, 9, 3), b('yard', 6, 13, 3), b('lodge', 9, 15, 3), b('forge', 12, 15, 3), b('watchtower', 6, 6, 3), b('watchtower', 16, 6, 3), b('watchtower', 16, 13, 3), b('cannon', 14, 13, 3)],
    walls: [...row(4, 4, 18, 4), ...row(4, 18, 18, 18), ...row(4, 5, 4, 17), ...row(18, 5, 18, 17)] },
  // From here on: the Thorn Foxes, who live behind the land of the Ash Crows.
  // Five towers look to one side. The other side has none.
  { id: 'foxwatch', name: 'Foxwatch', about: 'The Thorn Foxes put all their towers on one side. The other one is only a few huts.', level: 21, tough: 7.67, sharp: 1.62, reward: { wood: 260, stone: 260, gold: 20000 },
    buildings: [b('hall', 11, 10, 3), b('lumber', 6, 6, 2), b('quarry', 10, 5, 2), b('store', 6, 10, 2), b('barracks', 7, 15, 2), b('yard', 11, 15, 2), b('forge', 14, 6, 2), b('camp', 14, 13, 2), b('watchtower', 17, 5, 3), b('watchtower', 17, 8, 3), b('watchtower', 17, 11, 3), b('watchtower', 17, 14, 3), b('watchtower', 15, 17, 3)],
    walls: [...row(19, 4, 19, 18), ...row(14, 19, 19, 19)] },
  // Two small villages, each with a ring of its own.
  { id: 'twinHollows', name: 'Twin Hollows', about: 'Two villages, each behind a wall of its own. Take half of the army to each, or one after the other.', level: 24, tough: 8.35, sharp: 1.02, reward: { wood: 280, stone: 280, gold: 35000 },
    buildings: [b('hall', 4, 4, 4), b('lumber', 8, 4, 1), b('quarry', 4, 8, 1), b('store', 8, 8, 1), b('watchtower', 7, 7, 4), b('watchtower', 6, 9, 4), b('barracks', 14, 14, 1), b('yard', 18, 14, 1), b('lodge', 14, 18, 1), b('forge', 18, 18, 1), b('cannon', 16, 16, 4), b('watchtower', 16, 14, 4), b('watchtower', 14, 16, 4)],
    walls: [...row(3, 3, 10, 3), ...row(3, 10, 10, 10), ...row(3, 4, 3, 9), ...row(10, 4, 10, 9), ...row(13, 13, 20, 13), ...row(13, 20, 20, 20), ...row(13, 14, 13, 19), ...row(20, 14, 20, 19)] },
  // A lane with walls on both sides and two that stand across it. The way in is at the far end from the hall.
  { id: 'longLane', name: 'The Long Lane', about: 'One long way in, between walls, with towers all along it. Or you make a way of your own.', level: 28, tough: 14, sharp: 1.22, reward: { wood: 310, stone: 310, gold: 50000 },
    buildings: [b('hall', 16, 11, 4), b('lumber', 4, 9, 1), b('quarry', 4, 14, 1), b('store', 8, 11, 1), b('barracks', 12, 9, 1), b('yard', 12, 14, 1), b('lodge', 16, 8, 1), b('forge', 16, 15, 1), b('cannon', 13, 11, 4), b('watchtower', 7, 9, 4), b('watchtower', 7, 15, 4), b('watchtower', 11, 13, 4), b('watchtower', 18, 10, 4), b('watchtower', 18, 14, 4)],
    walls: [...row(3, 7, 20, 7), ...row(3, 17, 20, 17), ...row(20, 8, 20, 16), ...row(10, 8, 10, 13), ...row(15, 11, 15, 16)] },
  // Four cannons in the middle and hardly any wall.
  { id: 'powderRow', name: 'Powder Row', about: 'Four cannons, which love a crowd. Come from many sides.', level: 32, tough: 17.4, sharp: 1.25, reward: { wood: 340, stone: 340, gold: 75000 },
    buildings: [b('hall', 11, 11, 4), b('lumber', 5, 5, 1), b('quarry', 17, 5, 1), b('store', 5, 17, 1), b('barracks', 17, 17, 1), b('yard', 11, 5, 1), b('lodge', 5, 11, 1), b('forge', 17, 11, 1), b('camp', 11, 17, 1), b('cannon', 9, 9, 4), b('cannon', 14, 9, 4), b('cannon', 9, 14, 4), b('cannon', 14, 14, 4), b('watchtower', 12, 9, 4), b('watchtower', 12, 15, 4)],
    walls: [...row(8, 8, 10, 8), ...row(14, 8, 16, 8), ...row(8, 16, 10, 16), ...row(14, 16, 16, 16), [8, 9], [8, 15], [16, 9], [16, 15]] },
  // A ring in a ring.
  { id: 'thornring', name: 'Thornring', about: 'A wall behind a wall. The Lantern Hall stands in the middle with four towers.', level: 36, tough: 10.4, sharp: 1.41, stone: 3, reward: { wood: 380, stone: 380, gold: 110000 },
    buildings: [b('hall', 10, 10, 5), b('lumber', 5, 5, 1), b('quarry', 10, 5, 1), b('store', 15, 6, 1), b('barracks', 16, 10, 1), b('yard', 15, 15, 1), b('lodge', 10, 16, 1), b('forge', 5, 15, 1), b('camp', 5, 10, 1), b('cannon', 13, 5, 5), b('cannon', 8, 16, 5), b('watchtower', 9, 9, 5), b('watchtower', 13, 9, 5), b('watchtower', 9, 13, 5), b('watchtower', 13, 13, 5)],
    walls: [...row(4, 4, 18, 4), ...row(4, 18, 18, 18), ...row(4, 5, 4, 17), ...row(18, 5, 18, 17), ...row(8, 8, 14, 8), ...row(8, 14, 14, 14), ...row(8, 9, 8, 13), ...row(14, 9, 14, 13)] },
  // Walls with gaps that never stand in one line.
  { id: 'brambleMaze', name: 'The Bramble Maze', about: 'Walls everywhere, and the gaps are never in one line. The towers have time to shoot.', level: 40, tough: 22.2, sharp: 1.71, stone: 2, reward: { wood: 420, stone: 420, gold: 160000 },
    buildings: [b('hall', 11, 10, 5), b('lumber', 4, 5, 1), b('quarry', 9, 5, 1), b('store', 16, 5, 1), b('barracks', 18, 10, 1), b('yard', 17, 16, 1), b('lodge', 11, 17, 1), b('forge', 5, 17, 1), b('camp', 4, 11, 1), b('cannon', 8, 10, 5), b('cannon', 14, 14, 5), b('watchtower', 7, 5, 5), b('watchtower', 14, 6, 5), b('watchtower', 15, 10, 5), b('watchtower', 9, 14, 5), b('watchtower', 15, 17, 5)],
    walls: [...row(3, 3, 12, 3), ...row(15, 3, 20, 3), ...row(20, 4, 20, 13), ...row(20, 16, 20, 19), ...row(9, 19, 19, 19), ...row(3, 19, 6, 19), ...row(3, 9, 3, 18), ...row(3, 4, 3, 6), ...row(7, 8, 16, 8), ...row(16, 9, 16, 13), ...row(7, 11, 7, 15), ...row(8, 15, 13, 15)] },
  // Everything at once: a ring, a second one around the hall, towers and cannons on every side.
  { id: 'foxfireKeep', name: 'Foxfire Keep', about: 'The fortress of the Thorn Foxes. Walls, towers and cannons on every side.', level: 45, tough: 18.7, sharp: 1.51, stone: 2, reward: { wood: 460, stone: 460, gold: 250000 },
    buildings: [b('hall', 10, 10, 5), b('lumber', 5, 8, 1), b('quarry', 8, 5, 1), b('store', 13, 5, 1), b('barracks', 16, 8, 1), b('yard', 16, 13, 1), b('lodge', 13, 16, 1), b('forge', 8, 16, 1), b('camp', 5, 13, 1), b('cannon', 5, 5, 5), b('cannon', 16, 16, 5), b('cannon', 9, 13, 5), b('watchtower', 17, 5, 5), b('watchtower', 5, 17, 5), b('watchtower', 9, 9, 5), b('watchtower', 13, 9, 5), b('watchtower', 13, 13, 5), b('watchtower', 11, 6, 5)],
    walls: [...row(4, 4, 18, 4), ...row(4, 18, 18, 18), ...row(4, 5, 4, 17), ...row(18, 5, 18, 17), ...row(8, 8, 14, 8), ...row(8, 15, 14, 15), ...row(8, 9, 8, 14), ...row(14, 9, 14, 14)] },
];

// stage: the first camp opens when this stage is cleared.
// Winning again pays this small part of the reward for each lantern, at most times in every so many seconds of play.
export const SIEGE_OPENS = { stage: 5 };
export const SIEGE_AGAIN = { small: 0.15, times: 6, every: 3600 };
