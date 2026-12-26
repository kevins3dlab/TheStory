# Step 38: finds that are dismantled at once

## Why
Later in the game most Rare and Epic finds are not needed any more, and they fill the bag.

## What
- On the Bag page: "Dismantle finds at once": Off, Rare, or Rare and Epic. It starts Off.
- "Keep what is better for a hero" is on from the start: a find that helps any hero who has joined, also on the bench, goes in the bag as always. Not if something at least as good for them already waits in the bag.
- Unique and Legendary finds are never taken. Neither is anything from a chest or a raid.
- The find pays the same gold and glow dust as dismantling by hand, and a small "+dust" shows over the monster.
- It works with a full bag, and while the squad farms with energy. The card after that says how many there were.

## Heroes who are not here yet
Checked at the same time: nobody can put gear on a hero who has not joined, there is no mark for them, and their weapons never drop. The card of a piece of armor only names heroes who are here.

## Where
- Rules: `src/rules/gear.js` (`FILTERS`, `isUnwanted`, `melt`), used by `dropFrom` in `src/rules/combat.js`.
- Saved as `filter`: { upTo, keep }. An older save without it starts with Off.
- Tests: `tests/finds.test.js`.
