// Boss raids: what the boss does, how hard each level is, and what a win gives. Numbers and names only. The rules are in rules/raid.js.

// RING: every so often the boss lifts itself and winds up for time seconds. first: seconds from the start of the fight, every: from the end of one to the next.
//   power: damage of the wave, as a multiple of its attack. It hits everybody. daze: how long it is dazed when somebody stops it.
export const RING = { first: 10, every: 15, time: 3, power: 4.5, daze: 2 };
// SHELL: put on by the wave, and it closes all cracks. armor: on top of its normal armor, as a part of every hit. time: seconds.
//   breaks: this many cracks at the same time break it. crackTimes: how many times as much armor a crack takes away until then.
//   open: seconds it lies open after that. more: how much more damage it takes in that time.
export const SHELL = { armor: 0.5, time: 12, breaks: 3, crackTimes: 2, open: 6, more: 0.3 };
// HURRY: after this many seconds it gets faster, by this part of its normal speed every minute. So no fight goes on for ever.
export const HURRY = { after: 210, perMinute: 0.4 };
// REWARD: every: seconds of play until a win gives the full reward again. small: the part a win gives before that, without the item.
export const REWARD = { every: 3600, small: 0.15 };

// building: its level is how many levels of the raid are open. boss: its look, name and speed are in monsters.js.
// helpers: who comes when the boss is down to each of these parts of its HP, and how many. hp: a part of the boss's HP. atk: a part of its attack.
// levels: made for four heroes. heroes: the hero level it is made for, also the level of the boss: it hits heroes below that harder, see LEVEL_GAP in monsters.js.
//   Measured with all 126 squads in the usual gear: at that level about 7 of 10 win or more, 5 levels below hardly anybody. hp, atk: of the boss. wood, stone, gold: the full reward.
//   tier and odds: the item. The odds are weights for each rank.
export const RAIDS = {
  drownedBell: {
    name: 'The Drowned Bell', building: 'bossGate', boss: 'drownedBell',
    helpers: { kind: 'puddlekin', at: [0.75, 0.5, 0.25], count: [2, 2, 3], hp: 0.02, atk: 0.3 },
    levels: [
      { heroes: 20, hp: 1000000, atk: 315, wood: 300, stone: 300, gold: 20000, tier: 6, odds: { epic: 70, unique: 30 } },
      { heroes: 25, hp: 2215000, atk: 590, wood: 500, stone: 500, gold: 40000, tier: 7, odds: { epic: 70, unique: 25, legendary: 5 } },
      { heroes: 30, hp: 3960000, atk: 940, wood: 900, stone: 900, gold: 80000, tier: 8, odds: { epic: 65, unique: 28, legendary: 7 } },
      { heroes: 35, hp: 5680000, atk: 1280, wood: 1400, stone: 1400, gold: 150000, tier: 8, odds: { epic: 40, unique: 45, legendary: 15 } },
      { heroes: 40, hp: 7590000, atk: 1690, wood: 2000, stone: 2000, gold: 250000, tier: 8, odds: { epic: 15, unique: 55, legendary: 30 } },
    ],
  },
};
