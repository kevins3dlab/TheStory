// The bosses, one for every stage, and the trick of each one. Numbers and names only. The rules of the tricks are in rules/tricks.js.
// The numbers of a boss mean the same as in monsters.js, and MONSTERS there has all of them.

// quick: only a name. Its numbers are in the boss itself: it attacks more often, and each hit is smaller.
// armor: only a name too. The boss has more armor than others, and less HP in return.
// slam:  winds up for time seconds, close to the squad. Then it hits everybody with power times its attack. first: seconds until the first one,
//        every: from the end of one to the next. daze: how long it is dazed when a daze or ice stops it.
// calls: small ones come when the boss is down to each of these parts of its HP, count at a time. small: which job from areas.js they have.
// swarm: the same, but every so many seconds, up to most of them at the same time, and times groups in one fight, so no fight goes on for ever.
//        They give nothing, or it would pay to leave the boss alone.
// rage:  below this part of its HP it attacks faster. faster: by which part.
// mend:  gets this part of its max HP back every second. Not while it bleeds, is poisoned, chilled or dazed, or has this many cracks.
//        most: all of it in one fight, also as a part of max HP. So it can always be beaten.
// hide:  sits in its shell for time seconds and does nothing. less: the part of every hit that this takes away. Bleeding and poison go right through.
//        The shell closes all cracks, and this many new ones bring it out.
// heat:  one step every so many seconds. Each makes it attack faster by the part each. most: how many. Ice or a hex takes all of them away.
export const TRICKS = {
  quick: {},
  armor: {},
  slam: { first: 6, every: 12, time: 2, power: 1.2, daze: 1.5 },
  calls: { at: [0.66, 0.33], count: 2 },
  swarm: { first: 5, every: 14, count: 2, most: 4, times: 20 },
  rage: { below: 0.5, faster: 0.4 },
  mend: { perSecond: 0.006, cracks: 3, most: 0.5 },
  hide: { first: 8, every: 14, time: 4, less: 0.6, cracks: 2 },
  heat: { every: 7, each: 0.1, most: 5 },
};

const boss = (name, size, trick = null, more = {}) => ({
  name, hp: 405, armor: 0.25, atk: 21, speed: 40, attackEvery: 1.5, exp: 90, gold: 80, size, room: 100, boss: true, trick, ...more,
});
// What a trick makes harder is taken away here, so every boss is about as hard as Old Stump would be on that stage. Measured with many squads.
const QUICK = { attackEvery: 1, atk: 14 };
const THICK = { armor: 0.4, hp: 335 };
const SLAMS = { atk: 16 };
const CALLS = { hp: 380, atk: 18.5 };
const RAGES = { atk: 18.5 };
const HIDES = { hp: 430, atk: 22.5 };

export const BOSSES = {
  bigMoss: boss('Big Moss', 123),
  puddleDuke: boss('Puddle Duke', 138),
  nightFlapper: boss('Night Flapper', 160, 'quick', QUICK),
  thornback: boss('Thornback', 125, 'armor', THICK),
  grandfatherMoss: boss('Grandfather Moss', 140, 'calls', { ...CALLS, small: 'small' }),
  theOverflow: boss('The Overflow', 165, 'slam', { atk: 12.5 }),
  sootMother: boss('Soot Mother', 160, 'calls', { hp: 370, atk: 18, small: 'fast' }),
  bristleKing: boss('Bristle King', 136, 'rage', RAGES),
  stoneJaw: boss('Stone Jaw', 144, 'hide', HIDES),
  oldStump: boss('Old Stump', 128, 'armor'),

  pinch: boss('Pinch', 120, 'hide', HIDES),
  ladyLongleg: boss('Lady Longleg', 161, 'quick', QUICK),
  slowHilda: boss('Slow Hilda', 131, 'mend'),
  deepPuddle: boss('The Deep Puddle', 165, 'calls', { ...CALLS, small: 'thick' }),
  twoClawTom: boss('Two-Claw Tom', 116, 'slam', SLAMS),
  greyFisher: boss('The Grey Fisher', 162, 'rage', RAGES),
  rainBaron: boss('Rain Baron', 165, 'mend'),
  movingHill: boss('The Moving Hill', 159, 'armor', THICK),
  stormHeron: boss('Storm Heron', 165, 'slam', { atk: 17.5 }),
  bogmaw: boss('Bogmaw', 128, 'swarm', { hp: 340, atk: 17, small: 'small' }),

  ashNose: boss('Ash Nose', 121, 'quick', QUICK),
  blackBubble: boss('Black Bubble', 123, 'mend'),
  furnaceWing: boss('Furnace Wing', 160, 'rage', RAGES),
  anvil: boss('Anvil', 130, 'hide', HIDES),
  theSmoulder: boss('The Smoulder', 136, 'calls', { ...CALLS, small: 'small' }),
  burningPitch: boss('Burning Pitch', 153, 'slam', SLAMS),
  redSwarm: boss('The Red Swarm', 165, 'calls', { ...CALLS, small: 'fast' }),
  ironShell: boss('Iron Shell', 127, 'armor', THICK),
  nineEmbers: boss('Nine Embers', 148, 'rage', RAGES),
  cinderStag: boss('The Cinder Stag', 165, 'heat', { atk: 20 }),
};

// Who waits at the end of stage 1-1, 1-2 and so on.
export const STAGE_BOSSES = [
  'bigMoss', 'puddleDuke', 'nightFlapper', 'thornback', 'grandfatherMoss', 'theOverflow', 'sootMother', 'bristleKing', 'stoneJaw', 'oldStump',
  'pinch', 'ladyLongleg', 'slowHilda', 'deepPuddle', 'twoClawTom', 'greyFisher', 'rainBaron', 'movingHill', 'stormHeron', 'bogmaw',
  'ashNose', 'blackBubble', 'furnaceWing', 'anvil', 'theSmoulder', 'burningPitch', 'redSwarm', 'ironShell', 'nineEmbers', 'cinderStag',
];
