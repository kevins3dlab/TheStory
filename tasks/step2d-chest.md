# Step 2d: Chest
Status: built and reviewed, 2026-12-23. On branch chest, not live yet.
Goal: something to look forward to every 10 minutes or so, and a small reward for being there.

This replaces the numbers in Part 3 of step2-gear-map-chest.md. Those were written before the 48 to 72 hour target for level 30.

## What the player sees
- The Chest button in the fight window becomes a gauge: "Chest 64%". It fills with every monster that falls.
- At 100% the button lights up and says "Open chest".
- Pressing it changes the text to "Chest is coming". When the current fight is won, a chest drops in front of the squad.
- The squad breaks it in a few seconds. It does not fight back. The lid flies off, the EXP is shown once above the squad, and the item is named in the news line.
- The gauge then starts again at 0%.

## Rules
- Full after 260 monsters, which is about 5 stages or 10 to 13 minutes.
- Monsters from tries that end in a wipe count too, so a hard stage still leads to something.
- The chest holds a fifth of the EXP the squad's monsters gave while the gauge filled: about one stage's worth. Every hero gets it all, also a fallen one.
- One item, with the better odds for high ranks that bosses have. Its tier belongs to the stage where the gauge became full.
- A full chest waits until it is opened. Only one can wait, and nothing more is collected meanwhile.
- With a full bag it does not open. The button says why, so no item is lost.
- The number of hits to break it is fixed, so it takes the same time at level 1 and level 50.
- The stage clock stands still while the chest is there, so best times stay fair. Cooldowns and falls keep counting down, so a chest is also a short rest of about 4 seconds.
- A wipe or a change of stage never empties the gauge. If the player had already pressed the button, the chest comes after the next fight won.
- The chest never opens by itself, also not with "Skills: Auto". A night without anybody there gives one chest.

Why a share of the EXP earned, and not a fixed amount: otherwise the best trick is to fill the gauge on 1-1, where everything falls at once, and open it on a hard stage.

## EXP and pace
Hours to level 30, simulated in a trial copy: 3 line-ups, 1 run of luck each, always wearing the best gear found.

| | Only retries | Goes back 2 stages | Farms with Repeat |
|---|---|---|---|
| Today, no chest | 53 to 64 | 53 to 59 | 51 to 54 |
| First idea: a full stage of EXP every 3 stages | 39 to 50 | 39 to 44 | 38 to 39 |
| A fifth of the EXP, levels as today | 43 to 54 | 42 to 49 | 42 to 44 |
| **Proposed: a fifth, and levels need 15% more EXP. Always opened** | 48 to 62 | 49 to 55 | 48 to 51 |
| The same, never opened | 60 to 74 | 58 to 67 | 58 to 63 |

- So the first idea would undo part of the slower levelling. The proposed one stays in the target for somebody who opens every chest.
- The price: somebody who never opens one is 7 to 13 hours slower than with the chest always opened. Leaving the game on alone still works.
- The faster farmer that the checker found in step 2c (41 to 47 hours) uses more stages than the one here. The builder adds that player to tests/pace.js and measures again.
- Nobody loses a level when levels need more EXP.

## How it is built
- `src/data/chest.js`: monsters to fill it, share of the EXP, hits to break it.
- `src/rules/chest.js`: fill, open, pay out. `src/rules/combat.js` calls it when a monster falls and when a fight is won. No drawing in either.
- `src/data/levels.js`: the 15%.
- `src/ui/hud.js` and `index.html`: the gauge button. `src/ui/sprites.js` and `src/ui/effects.js`: our own chest, in the lantern style.
- The EXP, the item and the empty gauge happen in one step, so closing the page while the squad is hitting the chest neither loses it nor pays twice.
- Saves get the gauge, the EXP inside and the stage for the item. Save version 5. Old saves start with an empty gauge and keep everything else.
- The server checks the new numbers against the most a chest could ever hold.
- The gauge does not make a screen reader talk with every monster, only when the chest is ready.

## As built
- A break is 9 normal attacks. With all three standing it takes 3.4 to 4 seconds, from the moment the chest falls. One hero alone needs 8 to 12, which is longer than the 3 to 6 that were asked for, but others are back after 8 seconds at most.
- Gloves do not make the squad hit the chest faster, or it would take less time at level 50. Skills are not used on it. Heals still go off, and a tapped skill waits for the next fight.
- The save holds the full EXP of the monsters. The fifth is taken when the chest breaks.
- The button is a wish, `called`. It is not saved: after a reload the gauge is full and the button has to be pressed again. Pressing while the chest is coming does nothing but say so.
- **Full bag, one rule: with no room for the item, nothing is paid and nothing is taken away.** It is checked at the button, when the chest would come and at the last hit. At the last hit the chest leaves, the gauge stays full and the squad walks on. The wish stays too, so the chest comes after the first fight won with room in the bag.
- After the last fight of a stage, the stage is cleared first (time, Repeat, next stage). Then the chest comes, before the first fight of what follows.
- The chest is not in the list of monsters, so nothing counts it, and it gives no gold. It is `game.chest.here`.
- Check of a save: a gauge from 0 to 260, and never more EXP than that many bosses on the furthest open stage would give. That is far above a real chest (up to about 18 times), but it never cuts a real one. The stage has to be an open one, and only a full gauge has it. Without a good one it becomes the stage the squad is on.
- Saving: a monster already changed gold and EXP in the save, so the gauge adds no writes to the autosave of every 3 seconds. One extra save comes right after a chest breaks.
- The old game cannot read version 5 saves. Stop the server and copy the users folder before the first start, to be able to go back.

## Results
Hours to level 30, simulated, always wearing the best gear found. Least, middle and most of 3 runs of luck for each line-up with every chest opened.

| Chests opened | Only retries | Goes back 2 stages | Trains first | Farms the best stage |
|---|---|---|---|---|
| Fighter, Mage, Archer | 58.8 / 59.6 / 61.6 | 54.8 / 55.4 / 55.8 | 45.8 / 46.7 / 47.3 | 40.8 / 40.8 / 41.3 |
| Fighter, Archer, Mage | 51.2 / 51.9 / 54.5 | 51.2 / 52.5 / 54.9 | 46.9 / 46.9 / 47.7 | 40.7 / 41.8 / 42.0 |
| Mage, Fighter, Archer | 57.2 / 60.3 / 62.5 | 54.5 / 55.1 / 55.6 | 45.9 / 46.0 / 47.6 | 40.5 / 40.6 / 40.7 |
| Mage, Archer, Fighter | 57.9 / 59.8 / 61.1 | 54.9 / 55.7 / 56.5 | 46.8 / 46.9 / 48.2 | 38.8 / 40.0 / 40.3 |
| Archer, Fighter, Mage | 47.8 / 48.4 / 48.8 | 50.0 / 51.6 / 52.9 | 47.0 / 48.9 / 49.9 | 43.1 / 43.6 / 44.0 |
| Archer, Mage, Fighter | 58.7 / 59.9 / 60.0 | 54.5 / 54.5 / 55.3 | 45.3 / 46.2 / 49.0 | 39.4 / 39.6 / 39.8 |

The same, never opened. 2 runs of luck for each line-up, both shown.

| Never opened | Only retries | Goes back 2 stages | Trains first | Farms the best stage |
|---|---|---|---|---|
| Fighter, Mage, Archer | 74.3, 74.4 | 65.3, 66.3 | 54.6, 56.1 | 48.3, 48.9 |
| Fighter, Archer, Mage | 63.8, 64.1 | 64.0, 65.3 | 55.6, 56.4 | 48.4, 49.7 |
| Mage, Fighter, Archer | 72.2, 73.1 | 67.1, 67.7 | 54.2, 57.0 | 47.8, 48.0 |
| Mage, Archer, Fighter | 73.9, 75.9 | 66.5, 67.1 | 54.8, 57.2 | 47.4, 47.6 |
| Archer, Fighter, Mage | 59.4, 59.7 | 57.8, 58.3 | 58.1, 58.2 | 51.8, 53.5 |
| Archer, Mage, Fighter | 70.4, 71.6 | 65.1, 65.7 | 52.7, 54.0 | 47.8, 48.0 |

- "Trains first" repeats a stage 2 back after 3 wipes, until everybody has a new level. "Farms" has Repeat on for the one of the 5 highest cleared stages that gives the most EXP an hour, and makes one try at the next stage for every new level.
- Chests an hour, in the middle: 5 for only retries and goes back, 6 for trains first, 10 for the farmer.

Misses:
- **The target is 48 to 72 hours for everybody who opens every chest. The farmer is far under it: 39 to 44 hours, in every line-up.** The 15% and the chest cancel each other out for this player, who was too fast before the chest too.
- "Trains first" is just under it: 45 to 50 hours. 14 of the 18 runs take less than 48.
- "Only retries" with Archer, Fighter, Mage has one run just under 48 hours (47.8). The other line-ups and "goes back" hold.
- Never opening costs more than the plan said: about 11 to 15 hours in the middle for only retries, instead of 7 to 13. Some of those runs pass 72 hours, up to 75.9.
- Without gear, 1-4 can now be lost twice before it is cleared. It was once. With gear nothing changes there. The test for it was changed on purpose.
- Nothing was tuned again. That is a choice for the owner.

Try it: `node tests/pace.js 120 1 0 30` takes about a minute and stops at level 30. Add `never` for the player who never opens a chest.

## Also in this update: Auto or Manual
The owner asked for plain words on the squad button (2026-12-23).
- It said "all auto" or "my settings". Now it says "Skills: Auto" or "Skills: Manual".
- Manual means every skill waits for a tap. Auto means they go off by themselves, except a skill kept on Manual in Characters.
- Normal attacks are not skills. They have their own timer and always go on.
- Saves have `auto` instead of `autoAll`. Everybody starts on Auto. Whoever had "all auto" on loses the Manual marks, so the squad still does everything.

## Not here
More than one waiting chest, different kinds of chests, combine, rerolls, upgrades, new classes.

## Done when
- Level 30 takes 48 to 72 hours for somebody who opens every chest, for all 6 line-ups. Anything that misses is written down here.
- Tests cover: filling, wipes, waiting, full bag, changing stage or line-up, reloading at every moment, old saves, impossible saves.
- The button works by touch and keyboard, and fits a 320 px wide phone.
- The chest never covers heroes, monsters or HP bars.
- All tests pass, and the checker passes it.
- Going live: the owner stops the game, the saves are backed up, then the update goes in.
