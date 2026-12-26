# Step 36: lanterns on gear (the gear level)

Plan. Waits for an OK of the owner, above all the numbers. Accessories are included (owner, 2026-12-26).

## For the player
- Every item has a row of 10 small lanterns. "Kindle" lights the next one: Moss Sword +1, +2, up to +10.
- Each lit lantern makes the own stat of the item 4% stronger. All ten: 40%, about as much as one tier.
- It never fails, never breaks and never goes down. In 1 of 10 tries two lanterns light up at once. The page says so.
- **Passing the light on:** somebody who puts on a new item is asked whether the lanterns should move to it, for free. To the same tier or a lower one all of them move, and every tier higher costs 2 lanterns. The old item is dark after that.
- "Better" and "Wear best" count the lanterns that would move, so a better find never looks worse than it is.
- **It shows:** at +5 the weapon has a soft glow in the fight, and at +10 small flames and sparks.
- It is a third tab beside Glow lines and Bonus stats. The button in the bag is called Improve instead of Reroll. No new button.
- **Accessories** get the same row when they come (step with the boss dungeons). For that they get a small own stat, for example HP.

## Prices
Gold: a number of minutes of farming, for the tier of the item. Measured with a squad that dismantles everything it finds.

| Tier | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Gold for one minute | 500 | 1,000 | 2,000 | 6,000 | 18,000 | 100,000 | 380,000 | 1,800,000 |

| Lantern | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Minutes of gold | 1 | 1 | 2 | 3 | 5 | 7 | 10 | 14 | 19 | 28 |
| Lamp oil | - | - | - | - | - | 3 | 4 | 6 | 8 | 12 |

- **Lamp oil** is the new material: 1 from the boss of a stage, 5 from a full reward of a boss raid. Measured: 20 to 58 stage bosses in an hour, fewer in later stages.
- One item to +5: 12 minutes of gold. To +10: about an hour and a half, and 33 oil.
- The 16 items of a squad: all at +5 in about 3 hours, all at +10 in about 24 hours.
- Themed dungeons can give more oil later.

## How it is built
- Data: src/data/lanterns.js. Rules: src/rules/lanterns.js. strengthOf in src/rules/gear.js counts the lanterns, so fights, cards and comparisons agree. The limit on shoes stays, and the page says when another lantern would do nothing.
- The server rolls the double light and signs the item, like the rerolls. The cheat check knows price, oil and the lanterns that were passed on.
- New save version: lanterns on every item (0 for old ones) and oil.

## Balance
- Nothing changes in the first area. After that monsters get a little more HP, as if the squad had +5 on everything, measured with the same script as in step 35. Skills never get weaker.
- So +5 keeps up, and +6 to +10 is what makes a squad feel strong.
- Level 30 must still take 48 to 72 hours.

## How to check
- 20,000 tries: the double light comes 1 time in 10, the price is right, nothing ever goes down.
- Passing on: same tier, higher, lower, from another hero, with a full bag, and twice in a row.
- An old save, two devices, and what the cheat check refuses.
