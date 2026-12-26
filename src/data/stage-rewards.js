// What every stage gives: once for the first clear, and more often than others when it is played again. Numbers and names only.
// The rules are in rules/stage-rewards.js.

// The first clear, for each place in an area. minutes: of farming there, see MINUTE_GOLD in kindle.js. oil: on top of the usual one.
// odds: a weight for each rank that is possible. Without it they are those of a boss.
const USUAL = { minutes: 10, oil: 3 };
export const FIRST_CLEAR = [
  USUAL, USUAL, USUAL, USUAL, { minutes: 15, oil: 5 },
  USUAL, USUAL, USUAL, USUAL, { minutes: 30, oil: 10, odds: { epic: 32, unique: 14, legendary: 4 } },
];
export const FIRST_GEAR = { rare: 1 }; // the odds as long as there are no accessories, see ACCESSORIES in gear.js

// The best rank that can be found in each area, so every new one is exciting. The odds of better ranks go to this one. Later areas take the last entry.
// Boss raids have odds of their own, see raids.js.
export const BEST_RANK = ['epic', 'unique', 'legendary'];

export const FAVOURED = 3; // the weight of a kind on a stage that is good for it is this many times as much

// good: the places of the gear that is found more often here. The four stages of a tier cover everything together. The last tier has only two.
// first: the place of the item for the first clear.
const [A, B, C, D] = [['weapon', 'charm'], ['gloves', 'ring', 'earrings'], ['hat', 'face', 'necklace'], ['shoes', 'belt', 'cape']];
const stage = (good, first) => ({ good, first });
export const STAGE_REWARDS = [
  stage(A, 'weapon'), stage(B, 'gloves'), stage(C, 'hat'), stage(D, 'shoes'), // 1-1 to 1-4
  stage(A, 'charm'), stage(B, 'ring'), stage(C, 'necklace'), stage(D, 'belt'), // 1-5 to 1-8
  stage(A, 'charm'), stage(B, 'ring'), stage(C, 'face'), stage(D, 'cape'), // 1-9 to 2-2
  stage(A, 'charm'), stage(B, 'earrings'), stage(C, 'necklace'), stage(D, 'belt'), // 2-3 to 2-6
  stage(A, 'charm'), stage(B, 'ring'), stage(C, 'face'), stage(D, 'cape'), // 2-7 to 2-10
  stage(A, 'charm'), stage(B, 'ring'), stage(C, 'necklace'), stage(D, 'belt'), // 3-1 to 3-4
  stage(A, 'charm'), stage(B, 'earrings'), stage(C, 'face'), stage(D, 'cape'), // 3-5 to 3-8
  stage([...A, ...B], 'ring'), stage([...C, ...D], 'necklace'), // 3-9 and 3-10
];
