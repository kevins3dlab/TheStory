# Step 2b: Stage map
Status: built and reviewed, 2026-12-23. This is part 2 of step2-gear-map-chest.md.
Goal: a stuck player can go back to an easier stage for gear and EXP, then return and break through.

## Scope
- 3 areas of 10 stages with names, a map page, replaying cleared stages, best times, a hint when stuck.
- Not here: chest, first-clear rewards, new monsters or scenery, Chaos mode, new difficulty numbers.

## Rules
- Inside the game a stage stays a number from 1 to 30. Only its name changes: 11 is shown as 2-1. Every place that shows a stage uses the name, the owner's account list too.
- Area names are data: Lantern Road, Sunken Meadow, Ember Wood.
- `cleared` is the highest stage cleared, 0 to 30. A stage is open when it is at most cleared + 1.
- Entering an open stage starts it at fight 1 with a full, standing squad. A locked stage is refused by the rules, not only by the button.
- After a clear the squad goes on to the next stage, or stays if Repeat is on. Same as now, for replays too. Repeat is never changed by itself.
- Clearing a stage again never lowers `cleared`.
- Clear time: game time from the start of fight 1 to the clear, of the try that worked. A wipe, a line-up change or entering a stage starts it again. The best time per stage is kept.
- Leaving and coming back in the middle of a stage must not give a time that is too short. So the save holds the time at which the current fight began. If that is not known (an old save in the middle of a stage), that try gives no time.
- Wipes in a row on one stage are counted, not saved. At 3, and every 3 after that, the news line suggests replaying an earlier stage from the Map. Not on stage 1-1. Clearing or entering a stage sets the count back to 0. The squad is never moved by itself.

## Map page
- The Map button moves from the side menu to the fight window, beside Bag, so it is easy to reach on a phone. It opens a page under the fight like Bag does. One page at a time.
- One area at a time, with a button for each area. It opens on the area and stage where the squad is.
- A winding path with 10 numbered stages. Cleared, next, locked, "squad is here" and "chosen" all look different, and not by colour alone. The boss stage at the end stands out.
- Side panel, below the path on a phone: chosen stage and area, best clear time, highest stage cleared, the gear tier that drops, and Enter. Choosing a locked stage shows its details with Enter disabled and says why.
- Enter closes the map, brings the fight into view and saves at once.
- Works with a keyboard and a screen reader, at 320 px wide, and with large text. Touch targets at least 44 px.
- Nothing moves under a finger while the squad fights on. The page only rebuilds what changed.
- Own drawing and names only.

## Saves
- Save version 3: adds cleared, best times and the time at which the fight began.
- Version 1 and 2 saves and browser backups load as they are. Every stage before the current one counts as cleared, with no best time.
- Odd values are cleaned like everything else. `cleared` is never less than the current stage - 1.
- A page from before the update is refused and told to reload, as for version 2.

## Check by simulation
- Add a player to tests/simulate.js who goes back after 3 wipes, replays easier stages, and returns. Compare with the player who only retries, most of all at stages 10, 20 and 30.
- Do not change the balance. Report the numbers here.

## Simulated
All 6 line-ups, 20 runs of luck each, 120 in total, always wearing the best gear found. Same luck for both players.
"Goes back" enters the stage 2 before after every 3 wipes in a row, and plays on from there. The balance is unchanged.

| Stage | Minutes, only retries (middle, most) | Minutes, goes back (middle, most) | Wipes, only retries | Wipes, goes back | Cleared after, only retries | Cleared after, goes back |
|---|---|---|---|---|---|---|
| 10 | 7, 18 | 8, 15 | 4, 12 | 3, 7 | 0.35 h | 0.36 h |
| 20 | 43, 124 | 34, 77 | 26, 78 | 14, 31 | 2.6 h | 2.3 h |
| 30 | 54, 194 | 40, 114 | 32, 122 | 16, 46 | 6.6 h | 6.0 h |

Minutes count everything between the first clear of the stage before and the first clear of this one, replays too.

- Stage 10: going back does not save time. It is later in 47 of 120 runs, sooner in 33, the same in 40. Only the unluckiest runs gain.
- Stages 20 and 30: it helps. About half the wipes, and the worst wait falls from 2 to 3 hours to 1.3 to 1.9 hours. Still, 39 and 34 of the 120 runs clear them later than by only retrying.
- Some stages in between take longer, because a squad that got past a boss sooner is weaker after it. Stage 21: middle 10 minutes instead of 6.
- Going back 1, 3 or 5 stages gives much the same: 36, 29 and 29 minutes for stage 20, and 41, 46 and 47 for stage 30.
- So the map takes the edge off bad luck. It is not a shortcut, and the boss of stage 30 can still take almost 2 hours.

Try it: `node tests/simulate.js 10 20 2`. The last number is how many stages to go back. It takes about 15 minutes.

## How it is built
- Names in src/data/areas.js. stageName, open stages and times in src/rules/stages.js. enterStage in src/rules/combat.js. The page is src/ui/map-page.js.
- A wipe ends the try at once: a save from the pause after it gives that try no time.
- The question about two different saves also shows the highest stage cleared, because a squad on a replay looks further back than it is.
- On narrower screens the news line has a row of its own above the Chest, Bag and Map buttons.
- An old save on stage 30, or with Repeat on, does not say whether that stage was ever cleared. So it counts as not cleared yet.
- The old game cannot read version 3 saves. Stop the server and copy the users folder before the first start, to be able to go back.

## Done when
- Old saves load with the same levels, stage, gold, skills, gear and bag.
- All tests pass, new rules have tests, and the checker passes it.
