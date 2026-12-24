# Step 2: Gear, stage map and chest
Status: plan approved by the owner, 2026-12-23. Part 1 is in step2a-gear-and-bag.md. Part 2 is in step2b-stage-map.md. Part 3 is in step2d-chest.md.
Goal: the squad stalls, the player gets stronger through gear and replays, then breaks through.

Three parts, built and playable one after the other. Each gets its own task file when it starts, and goes builder, checker, explainer.

## What the game does today (simulated, 2 hours of play, 2 line-ups)
| Extra attack and HP on every hero | How far the squad gets | Wipes |
|---|---|---|
| none | stage 24, level 60 | 22 to 24 |
| +15% | stage 28, level 60 | 27 to 32 |
| +30% | clears stage 30 | a few |
| +60% | clears stage 30 | almost none |

- Even small gear bonuses finish the game. Gear can only be exciting if later stages get harder too.
- Heroes reach the top level (60) in about 2 hours. After that EXP is worth nothing, and so would the chest be.
- So part 1 also makes later stages grow faster, and high levels take longer. Nobody loses levels they already have.

## Part 1: Gear and bag
- 4 slots per hero, one clear job each:
  - Weapon: more attack. Each class has its own kind: sword, staff, bow.
  - Gloves: faster normal attacks.
  - Hat: more HP.
  - Shoes: less damage taken, with a limit.
- Gloves, hats and shoes fit every hero. That makes 6 gear types.
- Tier 1 to 8 comes from the stage: about one tier higher every 4 stages. Rank is luck: Rare, Epic, Unique, Legendary. A higher rank makes the same item stronger.
- Drops: a boss always drops one item, other monsters sometimes. Aim for about 3 items per stage. Boss drops have better odds for high ranks.
- A short message for each drop, in the news line and beside the fight, never on top of heroes or monsters.
- Bag: 40 places. The button shows used and total, for example Bag 12/40, and warns when full. A full bag leaves the item behind and says so.
- Bag page: items with tier number and rank border, how many of each gear type, and a comparison with what the hero wears now.
- Buttons: Wear, Take off, Wear best (for one hero), Dismantle, and Dismantle weaker gear (asks first and shows the count and the gold).
- Basic dismantling moves into this part, because the bag fills up in about 15 stages. Gold values per tier are in docs/DESIGN.md.
- Worn gear changes the numbers only, not how the hero looks. Looks come later.

## Part 2: Stage map
- 3 areas of 10 stages, named 1-1 to 3-10. Today's stage 11 becomes 2-1. Our own area names: Lantern Road, Sunken Meadow, Ember Wood.
- One area at a time: a winding path of numbered stages, marked cleared, next or locked.
- Side panel: chosen stage, best clear time, highest stage cleared, the gear tier that drops there, and Enter.
- Any cleared stage can be replayed. After a replay the squad goes on to the next stage, or stays if Repeat is on.
- After 3 wipes in a row on one stage, the news line suggests replaying an earlier stage. It never moves the squad by itself.
- Not in this part: first-clear rewards, new monsters or scenery for areas 2 and 3, Chaos mode.

## Part 3: Chest
The numbers here are old. step2d-chest.md has the ones that were built.
- A gauge fills as monsters fall, full after about 3 stages. Then it becomes a button.
- Pressing it drops a chest in front of the squad between two fights. The squad breaks it. It does not fight back.
- It gives about one full stage of EXP, and one item. The gauge then starts again. It is saved, and is not lost in a wipe.

## Difficulty targets (checked by simulation, all 6 line-ups)
- Stages 1 to 4: no wipes. Stage 5: a struggle, as now.
- Without gear, the squad stalls for good around 2-1 to 2-5.
- With gear from its own stage, a squad gets past a wall after a few replays, not after hours.
- The bosses at 1-10, 2-10 and 3-10 are the biggest walls.
- Level 60 takes much longer than 2 hours. The exact time is chosen from simulation and shown to the owner.

## How it is built
- New data file `src/data/gear.js`: types, names, tiers, ranks, drop odds. New rules file `src/rules/gear.js`: roll, wear, compare, dismantle. No drawing in either.
- Luck comes in as a function, so tests can replay the same drops every time.
- Hero numbers are worked out in one place: level first, then gear.
- Saves get new fields: gear, bag, highest stage, best times, chest gauge. The save version goes up to 2. Old saves and browser backups are upgraded, not dropped. Earlier stages count as cleared.
- An old page left open during the update must not save over the new fields. The server tells it to reload.
- The server checks gear like everything else in a save: known types, tiers, ranks and bag size.
- Known limit: fights run in the player's browser, so somebody who knows how can edit their own save. Fine among friends. It must change before trading or rankings.

## Done when
- Old saves, including the owner's, load with the same levels, stage, gold and skills.
- The targets above hold, with and without gear.
- Bag and map work on a phone and with a keyboard.
- All tests pass and the checker passes each part.

## After this
Combine, then rerolls, then Upgrades (bag space, drop rate, skill slots). Reference pictures are for layout ideas only and stay out of the repo.
