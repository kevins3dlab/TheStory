# Step 39: every stage has its rewards
Wished for by the owner on 2026-12-26: players should know why they play a stage and what they can get there.

## First clear
Every stage gives a set reward once.

| Stage | Gold | Lamp oil | Item |
|---|---|---|---|
| x-1 to x-9 | about 10 minutes of farming there | 3 | 1-1 to 1-4: a Rare piece of gear. From 1-5 on: an accessory of the kind the stage is good for |
| x-5 | 15 minutes | 5 | the same |
| x-10 | 30 minutes | 10 | an accessory, Epic or better |

- The usual lamp oil for clearing a stage comes on top.
- The kind of item is set and shown. Its lines are still luck.
- Whoever cleared stages before this step can collect their gold and oil on the map with one button. The accessories came already as a gift with step 36.

## Playing it again
Finds stay random, and there are not more of them. But every stage is good for something: those kinds come three times as often there.
Always four stages share a tier, and together they cover everything: weapons and charms, gloves with rings and earrings, hats with masks and necklaces, shoes with belts and capes. The last tier has only two stages, so each covers two groups.

## The best rank of each area (owner, 2026-12-26)
Every new area should feel exciting, and nobody should have to farm an old one for the best items.

| Area | Best rank that can be found |
|---|---|
| 1, Lantern Road | Epic |
| 2, Sunken Meadow | Unique |
| 3, Ember Wood, and later ones | Legendary |

- It counts for monsters, bosses, accessories, first clears, chests and farming while away. The odds of better ranks go to the best one there is, so there are as many finds as before.
- 1-10 gives an Epic accessory, 2-10 Epic or Unique.
- Boss raids keep their own odds. Items that players have stay as they are, and a reroll of the glow lines works as before.

## On the map
Choosing a stage shows: the first clear reward (with a tick when it is collected), what drops more often here, the tier, the chances of the ranks, the gold for each clear and EXP. Short, with icons, on a phone too. Also for stages that are still locked, so there is something to look forward to.
Boss raids and camps say in the same way what they give.

## Rules
- Numbers in src/data/stage-rewards.js, rules in src/rules/stage-rewards.js, nothing about drawing in there.
- A new save version. One new number: up to which stage the rewards are paid. The cheat check knows it.
- Balance: the pace stays (stage 2-3 after about an hour, level 30 in 48 to 72 hours).
