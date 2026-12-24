# Step 3: Rogue and berserker
Status: plan approved by the owner, 2026-12-23. Part 1 built, not reviewed (branch heroes). Part 2 follows.
Goal: two new heroes to earn by playing, and a real choice of who comes along.

Built in two parts, each playable on its own: part 1 is the bench and the rogue, part 2 is the berserker.

## How players get them
- **Rogue: clear stage 1-10.** **Berserker: clear stage 2-10.** Whoever has cleared the stage already gets the hero right after the update.
- The Characters page shows both from the start, as a dark shape with "Clear 1-10 to meet the Rogue".
- A new hero joins one level below the weakest hero in the squad, wearing a full set of Rare gear from the area just cleared. So they can fight at once.
- The squad stays at three. The other heroes wait on the bench. The line-up is changed as today, and starts the stage again.

## The bench
- Heroes on the bench earn half of the EXP, from monsters and from chests. They do not fight, and keep their gear, skills and settings.
- A hero in the squad who is 3 or more levels behind the best one there earns double EXP until the gap is smaller.
- How that works out: when a squad is level 20, a hero who was always on the bench is about 17. At 30 it is about 26. So nobody becomes useless, but playing a hero still counts.
- The squad earns no less than today, so the time to level 30 stays the same for the three who fight.

## The rogue
Fast, fragile, and lives from lucky hits.
- Fights up close with a dagger. Less HP than the fighter, much faster attacks.
- **Critical hits:** 1 in 4 hits does double damage, and heals the rogue for a part of it. One hit never heals more than 5% of the rogue's HP, so skills with many hits cannot make the rogue immortal.

| Level | Skill | What it does |
|---|---|---|
| 1 | Quick Cuts | Two fast cuts. |
| 3 | Weak Spot | One hit that is always critical. |
| 6 | Smoke Cloak | Takes much less damage for 3 seconds. |
| 12 | Blade Spin | Hits everything nearby. |
| 20 | Flurry | Five cuts in a row, each can be critical. |
| 30 | Lights Out | One huge hit, always critical. |

## The berserker
Slow, heavy, and more dangerous the worse it gets.
- Fights up close with a big axe. As much HP as the fighter, but nothing to protect it.
- **Rage:** the less HP is left, the harder the hits, up to 80% more. The HP bar glows as the rage grows.
- **Blood Thirst (always on, added at the owner's wish):** a part of all damage dealt comes back as HP. The angrier, the bigger the part, so the berserker fights their way back up instead of lying down all the time. There is a limit for each second, so no number of monsters makes them immortal.

| Level | Skill | What it does |
|---|---|---|
| 1 | Big Chop | One very heavy hit. |
| 3 | Wild Swing | Hits a small group. |
| 8 | Hot Soup | Heals the berserker when badly hurt. |
| 12 | Roar | Hurts and dazes everything nearby. |
| 20 | Reckless Blow | A giant hit that costs some of the berserker's own HP. It never knocks them out. |
| 30 | Red Storm | Spins through a whole group. |

## Gear
- Two new weapon types: daggers and axes. Hats, gloves and shoes fit everybody, as today.
- Daggers and axes only drop once that hero has joined, so the bag does not fill with things nobody can wear.
- With more weapon types, each single type drops a little less often.
- "Dismantle weaker gear" also looks at the heroes on the bench, so it never takes something they could use.

## Tried out
A rough version of both heroes in a trial copy. Every order of every squad started at level 15 on 2-1 with Rare gear, and went back 2 stages after 3 wipes. Hours until 2-9 was cleared, 1 run for each order:

| Squad | Best order | Worst order |
|---|---|---|
| Archer, Fighter, Mage (today) | 3.9 | 15.9 |
| Archer, Berserker, Mage | 5.4 | 21.7 |
| Berserker, Fighter, Rogue | 5.6 | 10.5 |
| Archer, Berserker, Fighter | 6.3 | 8.9 |
| Archer, Fighter, Rogue | 6.9 | 13.5 |
| Berserker, Fighter, Mage | 8.0 | 8.6 |
| Fighter, Mage, Rogue | 9.4 | 14.9 |
| Archer, Mage, Rogue | 9.5 | 20.6 |
| Berserker, Mage, Rogue | 11.9 | 15.6 |
| Archer, Berserker, Rogue | 12.1 | 16.7 |

- All 60 got through, also the ones without the mage. So no squad is a dead end.
- The order matters a lot, as it does today.
- One run each is only a rough look. The builder measures again with more runs and the real skills.

## How it is built
- `src/data/classes.js`: both classes, and which stage unlocks them. Critical hits and rage are numbers there, so other classes can use them later.
- `src/data/skills.js`: 12 skills. Two new things a skill can have: always critical, and a cost in own HP.
- `src/rules/heroes.js`: joining, the bench and who gets how much EXP. No drawing.
- Today the game only holds the three heroes in the squad, because there were only three. It gets a bench, and every place that means "all heroes" is checked: saving, wearing gear, dismantling and the Characters page.
- Luck for critical hits comes in as a function, like for drops, so tests are the same every time.
- Our own art for both: body, three moods, fall and sad pose, weapon, 12 skill effects and icons, in the current style.
- Critical hits show a bigger number, and stay readable on a phone.
- The Characters page has five cards. They must fit a 320 px wide phone and work with a keyboard.
- Save version 6. Old saves keep everything. The server checks that nobody has a hero without having cleared the stage.

## Part 1 as built
- `src/rules/heroes.js` has joining and the EXP shares. `game.heroes` is still the squad, `game.bench` is new, and `everyone(game)` gives both. A hero in neither does not exist for gear, drops or the line-up.
- The rogue joins when 1-10 is cleared, or when an older save that has cleared it is loaded. The news line and the fight window say so. The line-up is never changed by itself.
- **Choosing a hero from the bench for a place sends the hero there to the bench.** Choosing somebody from the squad swaps the two, as before. The card of a hero on the bench also has three buttons to bring them in.
- The cards stand in the order of the squad, then the bench, then the dark shapes. On a phone the squad is the first row.
- Half EXP for the bench: the halves are kept until the next reward, so small rewards are not lost and it is never more than half. They are not saved, so loading a save can cost less than 1 EXP.
- Double EXP is decided for each reward, before anybody is paid. The extra part never carries a hero past the best one in the squad, so two heroes cannot pull each other up in turns.
- Levels and new skills on the bench give no message. The card shows them.
- **Critical hits and healing by damage are plain numbers:** `LUCK` in `src/data/classes.js`, with what differs for each class. `heroStats` gives them out with the other numbers of a hero, which is the one place where builds can change them later.
- The new limit for each second: healing by damage never gives more than 20% of max HP within any second. That is four of the biggest heals at once. In a test of half an hour at level 60 it took away less than 3% of the rogue's healing.
- An area hit is critical, and heals, once for the whole group.
- Without a rogue in the squad no luck is used for critical hits, so the drops of a squad stay the same as before.
- Lights Out has power 3.5, which the critical hit doubles to 7. The rogue has less attack than the archer, so it lands a little under Moon Arrow. The other numbers are those of the trial.
- Save version 6. A rogue in a save without 1-10 cleared is taken out, their gear goes to the bag if there is room, and a line-up with them becomes Fighter, Mage, Archer. The old game cannot read version 6: stop the server and copy the users folder before the first start.

Added to the plan:
- **Two close-up heroes do not stand on one spot.** The fighter hid the rogue completely. The second one in the line-up now stands 46 further back and strikes past the first. Line-ups with one close-up hero are not changed.
- The rogue's swing on the screen takes 0.24 seconds and not 0.32, because with the best gloves the next attack comes after 0.32.

## Results of part 1
Hours until 2-9 is cleared. Every order starts at level 15 on 2-1 with Rare gear, and goes back 2 stages after 3 wipes. 3 runs each: least / middle / most.

| Squad | Order | Hours |
|---|---|---|
| Archer, Fighter, Mage | Archer, Fighter, Mage | 2.7 / 3.1 / 3.9 |
| | Fighter, Archer, Mage | 7.2 / 9.4 / 9.9 |
| | Mage, Archer, Fighter | 9.8 / 10.8 / 11.5 |
| | Mage, Fighter, Archer | 9.8 / 11.1 / 12.5 |
| | Fighter, Mage, Archer | 10.3 / 11.1 / 12.1 |
| | Archer, Mage, Fighter | 11.3 / 12.1 / 15.7 |
| Archer, Fighter, Rogue | Rogue, Archer, Fighter | 5.3 / 7.4 / 7.6 |
| | Rogue, Fighter, Archer | 5.3 / 7.8 / 8.0 |
| | Fighter, Rogue, Archer | 6.9 / 8.1 / 9.1 |
| | Archer, Rogue, Fighter | 8.2 / 8.3 / 9.5 |
| | Fighter, Archer, Rogue | 8.9 / 9.4 / 10.0 |
| | Archer, Fighter, Rogue | 9.3 / 11.7 / 12.2 |
| Fighter, Mage, Rogue | Rogue, Fighter, Mage | 7.3 / 8.3 / 8.6 |
| | Fighter, Mage, Rogue | 8.4 / 8.5 / 10.4 |
| | Fighter, Rogue, Mage | 9.3 / 9.6 / 10.9 |
| | Rogue, Mage, Fighter | 9.1 / 9.6 / 11.5 |
| | Mage, Rogue, Fighter | 9.4 / 9.8 / 10.5 |
| | Mage, Fighter, Rogue | 9.3 / 9.9 / 10.6 |
| Archer, Mage, Rogue | Archer, Rogue, Mage | 7.5 / 7.7 / 10.4 |
| | Rogue, Archer, Mage | 11.4 / 13.3 / 14.4 |
| | Rogue, Mage, Archer | 14.5 / 15.2 / 15.7 |
| | Archer, Mage, Rogue | 15.4 / 16.9 / 18.2 |
| | Mage, Rogue, Archer | 14.5 / 16.9 / 17.0 |
| | Mage, Archer, Rogue | 17.3 / 17.8 / 21.5 |

Hours to level 30 with today's six line-ups, every chest opened, the rogue on the bench. 3 runs each: least / middle / most. The table without a bench is in step2d-chest.md.

| | Only retries | Goes back 2 stages | Trains first | Farms the best stage |
|---|---|---|---|---|
| Fighter, Mage, Archer | 60.5 / 62.2 / 62.3 | 54.9 / 54.9 / 57.5 | 47.1 / 48.6 / 48.9 | 41.1 / 41.1 / 41.6 |
| Fighter, Archer, Mage | 52.6 / 53.2 / 55.4 | 53.7 / 54.0 / 54.6 | 46.8 / 47.5 / 48.8 | 40.8 / 41.3 / 41.3 |
| Mage, Fighter, Archer | 57.2 / 60.8 / 62.0 | 54.4 / 55.5 / 55.6 | 45.9 / 46.3 / 47.7 | 40.7 / 40.9 / 41.2 |
| Mage, Archer, Fighter | 59.4 / 59.4 / 62.7 | 54.6 / 55.3 / 56.4 | 45.9 / 47.6 / 48.5 | 39.5 / 40.3 / 40.9 |
| Archer, Fighter, Mage | 49.3 / 49.8 / 51.4 | 49.2 / 49.5 / 50.7 | 48.2 / 48.2 / 49.5 | 41.4 / 42.3 / 43.0 |
| Archer, Mage, Fighter | 58.5 / 59.2 / 59.8 | 54.6 / 55.3 / 57.0 | 45.4 / 46.9 / 48.2 | 39.3 / 40.8 / 40.9 |

Bringing the rogue in. Starts as Fighter, Mage, Archer, goes back 2 stages after 3 wipes. 3 runs each. Caught up: within 1 level of the best in the squad.

| New line-up | When | Squad / rogue level then | Hours to catch up | Hours to level 30 |
|---|---|---|---|---|
| Fighter, Rogue, Mage | right after 1-10, about 2 hours in | 14 / 13 | 0 | 52.0 to 52.5 |
| Archer, Fighter, Rogue | right after 1-10 | 14 / 13 | 0 | 51.2 to 51.9 |
| Rogue, Mage, Archer | right after 1-10 | 14 / 13 | 0 | 55.6 to 56.9 |
| Fighter, Rogue, Mage | at level 20 | 20 / 17 | 1.8 | 53.8 to 55.8 |
| Fighter, Rogue, Mage | at level 25 | 25 / 21 | 8.0 to 8.5 | 58.9 to 61.0 |

- All 24 orders clear 2-9. The best order of every squad takes 3 to 8.5 hours, so the target holds.
- The three who fight are not slowed down much: the middle runs are at most about 5% slower and 4% faster than without a bench. "Only retries" is slower by a little more than 1% on average. A likely reason is that a tenth of the drops are now daggers.
- Around 2-1 to 2-9 a rogue instead of a fighter is slower in most orders: 13 to 18 hours in five of the six orders of Archer, Mage, Rogue.

Misses, all from before this step: "trains first" and "farms" are still under 48 hours for many or all runs, see step2d-chest.md.

Try it: `node tests/pace.js orders 3` and `node tests/pace.js rogue 3` take about half a minute each.

## Not here
Passive trees and passives for the other three heroes: see "Builds" in docs/DESIGN.md. Critical hits, healing by damage, rage and their limits are plain numbers in one place, so passives can change them later.
More than three heroes in the squad, a second healer, more classes, looks for worn gear, the kingdom.

## Done when
- All 60 squads clear 2-9 in simulation. No squad's best order takes more than about twice as long as today's typical 10 to 13 hours.
- Level 30 takes about as long as now for the three who fight.
- Tests cover: joining once and only once, joining after an old save, the bench, double EXP, critical hits and their limit, rage, paying HP without falling, gear for the bench, impossible saves.
- All tests pass, and the checker passes each part.
- Going live: the owner stops the game, the saves are backed up, then the update goes in.
