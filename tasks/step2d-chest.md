# Step 2d: Chest
Status: plan approved by the owner, 2026-12-23. Being built on branch chest.
Goal: something to look forward to every 10 minutes or so, and a small reward for being there.

This replaces the numbers in Part 3 of step2-gear-map-chest.md. Those were written before the 48 to 72 hour target for level 30.

## What the player sees
- The Chest button in the fight window becomes a gauge: "Chest 64%". It fills with every monster that falls.
- At 100% the button lights up and says "Open chest".
- Pressing it changes the text to "Chest is coming". When the current fight is won, a chest drops in front of the squad.
- The squad breaks it in a few seconds. It does not fight back. The lid flies off, the EXP is shown over the heroes, and the item is named in the news line.
- The gauge then starts again at 0%.

## Rules
- Full after 260 monsters, which is about 5 stages or 10 to 13 minutes.
- Monsters from tries that end in a wipe count too, so a hard stage still leads to something.
- The chest holds a fifth of the EXP the squad's monsters gave while the gauge filled: about one stage's worth. Every hero gets it all, also a fallen one.
- One item, with the better odds for high ranks that bosses have. Its tier belongs to the stage where the gauge became full.
- A full chest waits until it is opened. Only one can wait, and nothing more is collected meanwhile.
- With a full bag it does not open. The button says why, so no item is lost.
- The number of hits to break it is fixed, so it takes the same time at level 1 and level 50.
- The stage clock stands still while the chest is there, so best times stay fair.
- A wipe or a change of stage never empties the gauge. If the player had already pressed the button, the chest comes after the next fight won.
- The chest never opens by itself, also not with "Skills: all auto". A night without anybody there gives one chest.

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

## Not here
More than one waiting chest, different kinds of chests, combine, rerolls, upgrades, new classes.

## Done when
- Level 30 takes 48 to 72 hours for somebody who opens every chest, for all 6 line-ups. Anything that misses is written down here.
- Tests cover: filling, wipes, waiting, full bag, changing stage or line-up, reloading at every moment, old saves, impossible saves.
- The button works by touch and keyboard, and fits a 320 px wide phone.
- The chest never covers heroes, monsters or HP bars.
- All tests pass, and the checker passes it.
- Going live: the owner stops the game, the saves are backed up, then the update goes in.
