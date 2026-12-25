// Monsters and what each fight is made of. Numbers and names only. The bosses are in bosses.js, and who does which job in an area in areas.js.
// speed: walking speed. size: rough height, used to place HP bars.
// room: how much ground it takes up, so a crowd stands in a row and not on one spot.
// armor: the part of every hit that it takes away. Leave it out for monsters without any. Armored monsters have less HP in return.
//   Skills crack it, see effects.js.
import { BOSSES } from './bosses.js';

// The ones with the same job have the same numbers, so a fight is as hard in every area.
const SMALL = { hp: 30, atk: 2.4, speed: 55, attackEvery: 1.3, exp: 3, gold: 2, room: 34 };
const THICK = { hp: 40, atk: 2.4, speed: 48, attackEvery: 1.5, exp: 4, gold: 2, room: 36 };
const FAST = { hp: 25, atk: 3.2, speed: 78, attackEvery: 1.1, exp: 3, gold: 2, room: 36 };
const ARMORED = { hp: 49, armor: 0.15, atk: 3.6, speed: 44, attackEvery: 1.6, exp: 5, gold: 3, room: 44 };

export const MONSTERS = {
  mossling: { name: 'Mossling', size: 40, ...SMALL },
  puddlekin: { name: 'Puddlekin', size: 46, ...THICK },
  cinderBat: { name: 'Cinder Bat', size: 62, ...FAST },
  bramblehog: { name: 'Bramblehog', size: 44, ...ARMORED },
  mudCrab: { name: 'Mud Crab', size: 34, ...SMALL },
  marshHeron: { name: 'Marsh Heron', size: 63, ...FAST },
  bogSnail: { name: 'Bog Snail', size: 46, ...ARMORED },
  ashCub: { name: 'Ash Cub', size: 44, ...SMALL },
  tarling: { name: 'Tarling', size: 42, ...THICK },
  coalBeetle: { name: 'Coal Beetle', size: 40, ...ARMORED },
  ...BOSSES,
  // Only in a raid. Its HP and attack are in raids.js, and it teaches nothing.
  drownedBell: { name: 'The Drowned Bell', hp: 0, armor: 0.2, atk: 0, speed: 40, attackEvery: 1.8, exp: 0, gold: 0, size: 150, room: 110, boss: true },
};

const [moss, pud, bat, hog, stump] = ['small', 'thick', 'fast', 'armored', 'boss']; // jobs, not kinds. The names are of the first area

// Ten fights per stage. Odd stages use the first plan, even stages the second.
// A fight is a list of waves, and a wave is a list of jobs, see kindAt in rules/stages.js. The next wave comes before the last one is beaten, see rules/combat.js.
export const FIGHTS = [
  [
    [[moss, moss], [moss, moss, moss]],
    [[moss, moss], [pud, moss, moss]],
    [[pud, moss], [moss, bat], [moss]],
    [[bat, moss, moss], [bat, moss]],
    [[pud, moss], [pud, moss, moss]],
    [[hog, moss], [bat, moss, moss]],
    [[bat, bat], [bat, bat], [moss]],
    [[moss, moss, pud], [moss, moss, pud]],
    [[hog, bat], [moss, moss, moss], [bat, pud]],
    [[moss, moss], [stump], [bat, moss]],
  ],
  [
    [[bat, moss], [bat, moss]],
    [[pud, pud], [moss, pud]],
    [[hog, moss], [moss, moss, moss]],
    [[moss, moss, moss], [bat, moss, moss]],
    [[hog, pud], [pud, moss, moss]],
    [[bat, bat, bat], [bat, bat]],
    [[hog, moss], [hog, moss, moss]],
    [[pud, pud], [bat, bat], [pud, moss]],
    [[hog, hog], [moss, moss, moss], [hog, pud, bat]],
    [[moss, moss], [stump], [bat]],
  ],
];

export const MAX_STAGE = 30; // 3 areas of 10, see docs/DESIGN.md
export const STAGE_GROWTH = { hp: 0.75, atk: 0.7, reward: 0.25 }; // added per stage after the first
// The numbers here were made for a squad of three. With four heroes the HP and the attack of all monsters and bosses are this many times as much.
// EXP and gold stay as they are. The raid has its own numbers in raids.js.
export const FOUR = 1.4;
// Every stage after this one is also this many times harder. HP grows faster than attack, so later fights get longer, not deadlier at once.
export const LATE_GROWTH = { from: 4, hp: 1.105, atk: 1.036 };
export const LAST_GROWTH = { from: 20, hp: 1.02, atk: 1.055, exp: 1.055 }; // and on top of that in the last area, which also teaches more
// Bosses that are stronger than their stage: a first test on stage 5, and the last boss of each area.
export const BIG_BOSSES = { 5: { hp: 1.15, atk: 1.2 }, 10: { hp: 1.5, atk: 1.15 }, 20: { hp: 1.1, atk: 1 }, 30: { hp: 1.1, atk: 1 } };
