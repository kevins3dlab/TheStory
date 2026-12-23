// The three hero classes. Numbers and names only.
// range: how far away (in world units) the hero can attack from.
// hpUp / atkUp: added for every level after the first.
// shot: what flies through the air. Leave it out for close-up attacks.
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
};

export const STARTING_LINEUP = ['fighter', 'mage', 'archer'];
