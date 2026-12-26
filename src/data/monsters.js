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
  mudCrab: { name: 'Mud Crab', size: 42, ...SMALL },
  marshHeron: { name: 'Marsh Heron', size: 67, ...FAST },
  bogSnail: { name: 'Bog Snail', size: 50, ...ARMORED },
  ashCub: { name: 'Ash Cub', size: 52, ...SMALL },
  tarling: { name: 'Tarling', size: 44, ...THICK },
  coalBeetle: { name: 'Coal Beetle', size: 52, ...ARMORED },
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
// The numbers here were made for a squad of three. With four heroes the HP and the attack of all monsters and bosses are this many times as much,
// but not the attack of a boss: that has its own numbers below.
// EXP and gold stay as they are. The raid has its own numbers in raids.js.
export const FOUR = 1.4;
// Every stage after this one is also this many times harder. HP grows faster than attack, so later fights get longer, not deadlier at once.
export const LATE_GROWTH = { from: 4, hp: 1.105, atk: 1.036 };
export const LAST_GROWTH = { from: 20, hp: 1.02, atk: 1.055, exp: 1.01 }; // and on top of that in the last area, which also teaches more. EXP lines on gear give the rest
// The bosses. HP grow as above, and these stages have this many times as much on top: a first test on stage 5, and the last boss of each area.
export const BOSS_HP = { 5: 1.15, 10: 1.5, 20: 1.1, 30: 1.1 };
// The skills hit hard, and HP pay for it. Stages after this one have this many times as much on top, and the last line that fits counts.
// The first area stays as it is. From 2-7 on bosses are for level 15 and more, so there it also pays for the ultimates, and from 2-9 on
// for the skills of level 16. Found by playing whole stages, because the squad comes to the boss with its bars about half full: at the level of the boss a third to four fifths of the tries are won, 3 levels later nearly all.
// The second passives of every class (step 33) are worth a tenth more HP of the bosses from 2-6 on, and a twentieth more of the others.
// small: normal monsters. beside: those in the fight with the boss. They get no more, or the hits of all together would fell a squad that has farmed.
export const MORE_HP = [{ after: 10, boss: 1.03, small: 1.18, beside: 1.03 }, { after: 15, boss: 1.15, small: 1.24, beside: 1.03 }, { after: 16, boss: 1.74, small: 1.45, beside: 1.03 }, { after: 18, boss: 2.18, small: 1.72, beside: 1.03 }, { after: 20, boss: 1.96, small: 1.69, beside: 1.03 }, { after: 22, boss: 1.75, small: 1.64, beside: 1.03 }, { after: 23, boss: 1.68, small: 1.67, beside: 1.03 }];
// And they pay for the bonus lines on gear, see gear-lines.js, again on top. hp: of bosses. small: HP of the others, but not next to a boss. In the last stages it is a lot, because a squad farms there for days and
// gets all twelve places and most lanterns. Without that level 30 would come after 37 hours instead of 48 to 72. bossAtk: only the boss, because lines also keep a squad alive.
// The bonus stats alone were worth 1.04 and 1.12 HP. The rest is for the three glow lines (step 35): a script searched, for 16 bosses, the numbers with which a fight takes
// as long and is won as often as before them. After 7 they also pay for lanterns and accessories (step 36), found the same way with 1 to 4 lanterns on the main gear
// and 1 to 5 Rare accessories, one tier behind. That is about half of what there is: a full set, or ten lanterns, makes a squad feel strong. Only the first stage stays as it is, because nobody has gear there.
export const LINES_PAY = [
  { after: 1, hp: 1.08, small: 1.08, bossAtk: 1 }, { after: 4, hp: 1.18, small: 1.18, bossAtk: 1.04 }, { after: 7, hp: 1.27, small: 1.2, bossAtk: 1.04 },
  { after: 10, hp: 1.43, small: 1.32, bossAtk: 1.1 }, { after: 14, hp: 1.68, small: 1.45, bossAtk: 1.12 }, { after: 19, hp: 1.8, small: 1.5, bossAtk: 1.25 }, { after: 20, hp: 2.35, small: 2.4, bossAtk: 1.6 },
  { after: 23, hp: 2.35, small: 3.1, bossAtk: 1.6 }, { after: 26, hp: 2.5, small: 3.2, bossAtk: 1.78 },
];
// How many times its attack in bosses.js the boss of each stage has. A script found these with all 35 squads: at the level of the boss (below), in gear
// of the stage before, about half of the tries are won. The first four are easier on purpose. So the numbers go up and down with the tricks, but how hard the bosses are only goes up.
export const BOSS_ATK = [
  1, 1.7, 2.4, 3.1, 7.5, 15, 11.4, 12, 22, 15.4,
  33, 22.5, 24, 25.5, 26.5, 33.3, 27.5, 44, 39.5, 50,
  44.2, 81, 64, 98, 69, 94, 99.7, 97, 85, 130,
];
export const BOSS_LEVELS = [
  2, 2, 3, 3, 4, 5, 6, 7, 8, 9,
  10, 11, 12, 12, 13, 14, 15, 15, 16, 17,
  18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
];
// A stage boss hits a hero this many times as hard for each level the hero is above it, and that much harder for each level below, up to so many levels.
// This is what makes farming pay: a few levels turn a boss that is won half of the time into one where nobody falls.
export const LEVEL_GAP = { each: 0.8, above: 8, below: 4 };
