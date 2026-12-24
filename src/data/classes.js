// The hero classes. Numbers and names only.
// range: how far away (in world units) the hero can attack from.
// hpUp / atkUp: added for every level after the first.
// shot: what flies through the air. Leave it out for close-up attacks.
// unlock: the stage that has to be cleared before this hero joins. Leave it out for heroes who are there from the start.
// luck: what differs from LUCK below.
export const CLASSES = {
  fighter: {
    name: 'Fighter', about: 'Stands up close and soaks up hits.',
    hp: 130, hpUp: 14, atk: 11, atkUp: 2.2, range: 60, attackEvery: 0.9,
  },
  mage: {
    name: 'Mage', about: 'Heals friends and burns foes from mid range.',
    hp: 85, hpUp: 9, atk: 10, atkUp: 2.1, range: 140, attackEvery: 1.3, shot: 'orb',
  },
  archer: {
    name: 'Archer', about: 'Picks off foes from far away.',
    hp: 80, hpUp: 8, atk: 9, atkUp: 2.1, range: 230, attackEvery: 1, shot: 'arrow',
  },
  rogue: {
    name: 'Rogue', about: 'Fast and fragile. Lives from lucky hits.', unlock: 10,
    hp: 95, hpUp: 10, atk: 8, atkUp: 1.6, range: 60, attackEvery: 0.6, luck: { critChance: 0.25, critHeal: 0.25 },
  },
  berserker: {
    name: 'Berserker', about: 'Slow and heavy. Most dangerous when badly hurt.', unlock: 20,
    hp: 118, hpUp: 12, atk: 12, atkUp: 2.3, range: 60, attackEvery: 1.15, luck: { rage: 0.8, drain: 0.05, drainRage: 0.2, healPerSecond: 0.035 },
  },
};

// Critical hits, rage and healing by damage, for everybody. heroStats and rageOf in rules/levels.js work out the numbers of one hero.
// critChance: part of the hits that are critical. critPower: how many times the damage. critHeal: part of that damage that comes back as HP.
// rage: the most extra damage, reached when all HP is missing. drain: part of all damage dealt that comes back as HP (Blood Thirst).
// drainRage: how much bigger that part gets when all HP is missing.
// critHealMost: the most one critical hit heals. healPerSecond: the most all healing by damage gives within any second. Both are parts of max HP.
export const LUCK = { critChance: 0, critPower: 2, critHeal: 0, critHealMost: 0.05, healPerSecond: 0.2, rage: 0, drain: 0, drainRage: 0 };

export const STARTING_LINEUP = ['fighter', 'mage', 'archer'];
