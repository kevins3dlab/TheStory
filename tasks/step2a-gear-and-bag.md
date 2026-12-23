# Step 2a: Gear and bag
Status: built 2026-12-23, waiting for the checker and the owner's verdict. This is part 1 of step2-gear-map-chest.md.
Goal: the squad stalls, finds and wears better gear, and breaks through.

## Scope
- 6 gear types in 4 slots, 8 tiers, 4 ranks. Drops, bag, wear, take off, wear best, dismantle.
- Harder late stages and slower late levels. Saves go to version 2.
- Not here: map, chest, combine, rerolls, upgrades, and looks for worn gear.

## Rules
- Strength is tier power times rank power. All numbers are in src/data/gear.js, all rules in src/rules/gear.js.
- Hero numbers: level first, then gear, in heroStats (src/rules/levels.js).
- Shoes work first, then guard on what is left. So the best shoes (40%) and Stand Firm (50%) stop 70% together.
- A change of hat keeps the HP a hero has, cut to the new top. It never heals or kills.
- Weaker gear: every hero who could wear it already wears something at least as good. An empty slot keeps it. Shoes past the 40% limit count as 40%.
- Dismantling one item that is not weaker asks first.
- Taking off needs a free place in the bag. Swapping does not.
- Nothing on the bag page moves under a finger. New finds go to the end, and a used item leaves an empty row. Opening the bag or "Sort by best" tidies up.
- Notes, the full warning and the news line have their own space. If the page moves anyway, clicks and taps do not count for 0.7 seconds. The keyboard always works.

## Numbers
| | |
|---|---|
| Tier power 1 to 8 | 1, 2, 3, 4.2, 5.8, 7.8, 10.2, 13 |
| Rank power | Rare 1, Epic 1.2, Unique 1.4, Legendary 1.7 |
| Per point of strength | weapon +20% attack, gloves +4% attack speed, hat +18% HP, shoes 2.5% less damage (limit 40%) |
| Drop chance | normal monster 3.6%, boss always |
| Ranks from monsters / bosses | 78, 17, 4.5, 0.5 / 50, 32, 14, 4 percent |
| Tier | one higher every 4 stages |
| Monsters | as before up to stage 4, then 5% extra HP and attack on top for every stage |
| Stronger bosses (HP, attack) | stage 5: +10%, +15%. Stage 10: +25%, +15%. Stage 20: +10%, +5%. Stage 30: +25%, +10% |
| EXP for a level | as before up to level 10, then 0.5 x (level - 10) cubed on top |

## Simulated
All 6 line-ups. With gear: 20 runs of luck each, 120 in total, always wearing the best found. A stuck squad only retries its stage.

| Stage | Wipes (middle, most) | Minutes (middle, most) | Items found | Reached after |
|---|---|---|---|---|
| 1 to 4 | 0, 0 | 1, 1 | 2 to 3 | |
| 5 | 0, 3 | 2, 5 | 5 | |
| 10 | 4, 12 | 7, 18 | 9 | 0.4 h |
| 15 | 5, 28 | 9, 45 | 13 | 0.8 h |
| 19 | 13, 50 | 21, 72 | 28 | 1.8 h |
| 20 | 26, 78 | 43, 124 | 50 | 2.6 h |
| 24 | 16, 59 | 28, 94 | 29 | 3.9 h |
| 28 | 15, 69 | 27, 109 | 32 | 5.4 h |
| 30 | 32, 122 | 54, 194 | 60 | 6.6 h |

- Every one of the 120 runs clears stage 30, the slowest after 9.3 hours. Level 60 comes after about 12.6 hours.
- Without gear: stage 5 takes 3 wipes. Stage 9 or 10 after 1 hour, 12 to 15 after 10 hours, 14 to 16 after 20 hours.
- A squad from the old balance at stage 11 (levels 23 to 25, no gear) clears stage 11 in 7 to 10 minutes, at most 18.

Not quite on target:
- Without gear the squad slows to one stage in several hours, but levels still push it on. It never stops completely.
- With gear, stage 5 is a struggle (about 4 falls) but more than half of the runs do not wipe.
- Unlucky runs need 2 to 3 hours for the bosses of stages 20 and 30. The map (part 2) gives those players something better to do.

Try it: `npm run simulate`, or `node tests/simulate.js 10 50` for 10 game hours and 50 runs per line-up.

## Saves
- Version 1 saves, previous copies and browser backups load as they are, with an empty bag.
- A page from before the update is refused with "Reload the page". Its unsent progress stays in the browser and is used after the reload.
- New files with the old server still running: the page says that the owner has to restart the server, and changes nothing.
- The old game cannot read version 2 saves. Copy the users folder before the first start, to be able to go back.

## Done when
- All tests pass, and the bag works on a phone and with a keyboard.
- The checker passes it, and the owner has played it past stage 11.
