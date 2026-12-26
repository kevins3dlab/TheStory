// The hero classes. Numbers and names only.
// range: how far away (in world units) the hero can attack from.
// hpUp / atkUp: added for every level after the first.
// shot: what flies through the air. Leave it out for close-up attacks.
// unlock: the stage that has to be cleared before this hero joins. Leave it out for heroes who are there from the start.
// dodge: part of all hits that miss this hero. For fragile heroes, who live by not being hit.
// luck: what differs from LUCK below.
// family: which armor this class wears, see FAMILIES in gear-lines.js.
// stand: the last stand. A hit that would fell this hero does not: for time seconds nothing can, and part heal of max HP comes back.
//   Again after every seconds, and at the start of a stage.
// pet: a helper from helpers.js that is always there, see Hunting Together in passives.js.
// strong: the strong hit, a part of the automatic attacks. It goes off every cd seconds, whenever a monster is in reach.
//   It is not a skill: it is never on the skill bar or in the skill list, and it also goes off on Manual.
//   power, hits and speed work as in skills.js. push: how far it pushes a normal monster back. A boss stands firm. rings: see Off Balance in passives.js. Its look is in skill-visuals.js, under its id.
export const CLASSES = {
  fighter: {
    name: 'Fighter', family: 'heavy', about: 'Stands up close and soaks up hits.',
    hp: 130, hpUp: 14, atk: 11, atkUp: 2.2, range: 60, attackEvery: 0.9,
    strong: { id: 'heavySwing', name: 'Heavy Swing', cd: 4, power: 2, about: 'one big hit' },
  },
  mage: {
    name: 'Mage', family: 'cloth', about: 'Heals friends and burns foes from mid range.',
    hp: 85, hpUp: 9, atk: 10, atkUp: 2.1, range: 140, attackEvery: 1.3, shot: 'orb',
    strong: { id: 'emberToss', name: 'Ember Toss', cd: 5, power: 2.2, speed: 430, about: 'a hot little fireball' },
  },
  archer: {
    name: 'Archer', family: 'light', about: 'Picks off foes from far away.',
    hp: 80, hpUp: 8, atk: 9, atkUp: 2.1, range: 230, attackEvery: 1, shot: 'arrow',
    strong: { id: 'twinArrows', name: 'Twin Arrows', cd: 4, power: 1.1, hits: 2, about: 'two quick arrows' },
  },
  rogue: {
    name: 'Rogue', family: 'light', about: 'Fast and fragile. Lives from lucky hits.', dodge: 0.3,
    hp: 95, hpUp: 10, atk: 8, atkUp: 1.6, range: 60, attackEvery: 0.6, luck: { critChance: 0.25, critHeal: 0.25 },
    strong: { id: 'quickCuts', name: 'Quick Cuts', cd: 4, power: 0.9, hits: 2, about: 'two fast cuts' },
  },
  witch: {
    name: 'Witch', family: 'cloth', about: 'Calls toadlings to stand in front, and poisons whole groups.', unlock: 5,
    hp: 93, hpUp: 10, atk: 9, atkUp: 1.9, range: 185, attackEvery: 1.2, shot: 'spore',
    strong: { id: 'thornSpit', name: 'Thorn Spit', cd: 5, power: 2, speed: 560, about: 'one sharp shot' },
  },
  hunter: {
    name: 'Hunter', family: 'light', about: 'Shoots slowly and hard, with traps and a badger that fights along.', unlock: 10, pet: 'badger',
    hp: 104, hpUp: 11, atk: 10.5, atkUp: 2.05, range: 170, attackEvery: 1.5, shot: 'bolt',
    strong: { id: 'heavyBolt', name: 'Heavy Bolt', cd: 5, power: 2, push: 40, about: 'one heavy bolt that pushes a normal monster back' },
  },
  berserker: {
    name: 'Berserker', family: 'heavy', about: 'Slow and heavy. Most dangerous when badly hurt.', unlock: 13,
    hp: 118, hpUp: 12, stand: { time: 3, every: 30, heal: 0.15 }, atk: 12, atkUp: 2.3, range: 60, attackEvery: 1.15, luck: { rage: 0.8, drain: 0.05, drainRage: 0.2, healPerSecond: 0.035 },
    strong: { id: 'bigChop', name: 'Big Chop', cd: 5, power: 2.4, about: 'one very heavy hit' },
  },
  monk: {
    name: 'Monk', family: 'light', about: 'Fast fists and kicks that knock monsters off their feet.', unlock: 15,
    hp: 120, hpUp: 12.9, atk: 11, atkUp: 2.42, range: 60, attackEvery: 0.7,
    strong: { id: 'beadStrike', name: 'Bead Strike', cd: 4, power: 1.8, rings: 1, about: 'a hard blow that adds a ring' },
  },
  chanter: {
    name: 'Chanter', family: 'cloth', about: 'Sings and makes the whole squad stronger. Does little damage alone.', unlock: 17,
    hp: 120, hpUp: 12.9, atk: 8.8, atkUp: 1.9, range: 123, attackEvery: 1.1, shot: 'fan',
    strong: { id: 'fanSnap', name: 'Fan Snap', cd: 4, power: 0.9, hits: 2, about: 'a quick cut with both fans' },
  },
};

// Critical hits, rage and healing by damage, for everybody. heroStats and rageOf in rules/levels.js work out the numbers of one hero.
// critChance: part of the hits that are critical. critPower: how many times the damage. critHeal: part of that damage that comes back as HP.
// rage: the most extra damage, reached when all HP is missing. drain: part of all damage dealt that comes back as HP (Blood Thirst).
// drainRage: how much bigger that part gets when all HP is missing.
// critHealMost: the most one critical hit heals. healPerSecond: the most all healing by damage gives within any second. Both are parts of max HP.
export const LUCK = { critChance: 0, critPower: 2, critHeal: 0, critHealMost: 0.05, healPerSecond: 0.2, rage: 0, drain: 0, drainRage: 0 };

// How many heroes fight together. Everything counts with this number.
export const SQUAD = 4;
// 1st place first.
export const STARTING_LINEUP = ['fighter', 'rogue', 'mage', 'archer'];
