// Monsters and what each fight is made of. Numbers and names only.
// speed: walking speed. size: rough height, used to place HP bars.
export const MONSTERS = {
  mossling: { name: 'Mossling', hp: 50, atk: 6.5, speed: 55, attackEvery: 1.3, exp: 9, gold: 5, size: 40 },
  puddlekin: { name: 'Puddlekin', hp: 66, atk: 6.5, speed: 48, attackEvery: 1.5, exp: 10, gold: 6, size: 46 },
  cinderBat: { name: 'Cinder Bat', hp: 42, atk: 9, speed: 78, attackEvery: 1.1, exp: 10, gold: 6, size: 62 },
  bramblehog: { name: 'Bramblehog', hp: 90, atk: 9, speed: 44, attackEvery: 1.6, exp: 14, gold: 8, size: 44 },
  oldStump: { name: 'Old Stump', hp: 630, atk: 22, speed: 40, attackEvery: 1.5, exp: 90, gold: 80, size: 128, boss: true },
};

// Ten fights per stage. Odd stages use the first plan, even stages the second.
export const FIGHTS = [
  [
    ['mossling'], ['mossling', 'mossling'], ['puddlekin'], ['cinderBat', 'mossling'], ['puddlekin', 'mossling'],
    ['bramblehog'], ['cinderBat', 'cinderBat'], ['mossling', 'mossling', 'puddlekin'], ['bramblehog', 'cinderBat'], ['oldStump'],
  ],
  [
    ['cinderBat'], ['puddlekin', 'puddlekin'], ['bramblehog'], ['mossling', 'mossling', 'mossling'], ['bramblehog', 'puddlekin'],
    ['cinderBat', 'cinderBat'], ['bramblehog', 'mossling'], ['puddlekin', 'puddlekin', 'cinderBat'], ['bramblehog', 'bramblehog'], ['oldStump'],
  ],
];

export const MAX_STAGE = 30; // 3 areas of 10, see docs/DESIGN.md
export const STAGE_GROWTH = { hp: 0.9, atk: 0.9, reward: 0.25 }; // added per stage after the first
