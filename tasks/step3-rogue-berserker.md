# Step 3: Rogue and berserker
Status: part 1 (bench and rogue) built, reviewed and in the game, 2026-12-24. Part 2 (berserker) built and reviewed, 2026-12-24.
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
- Fights up close with a big axe. Less HP than the fighter, and nothing to protect it.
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

Changed in step 5: Hot Soup is now Blood Feast, a heavy hit that gives HP back. The numbers further down were measured with Hot Soup.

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

## Part 2 as built
- The berserker joins like the rogue, when 2-10 is cleared. An old save that is far enough gets both at once, and the news names both.
- **Rage and Blood Thirst are plain numbers** beside the critical hits, in `LUCK` in `src/data/classes.js`. `rageOf` in `src/rules/levels.js` works out what they give at this moment. Any class can have them later.
- Rage grows evenly: half of the HP missing is 40% more damage.
- Blood Thirst gives back 5% of the damage with full HP, and up to 25% when hardly any is left. Every monster that is hit counts, but only the HP it still had.
- It uses the limit for each second that the rogue has, but a lower one for the berserker: 3.5% of max HP within any second, not 20%. With 8% they never fell at level 60 with the best gear.
- **Reckless Blow** costs 12% of max HP, paid after the hit. So the price makes the next hits angrier, not this one. It needs a monster in reach, so nobody gets angry with it between fights.
  - With too little HP it waits: at least 1 HP has to be left. By itself it also waits with 30% HP or less, because the next bite would then be the end. A tap may go lower.
- Roar: power 1, radius 100, dazes for 1.2 seconds. Red Storm: power 3.6, radius 120, between Ground Shaker and Falling Star.
- **Three close-up heroes** stand 46 apart, so the third strikes from 152. The Characters page now shows this real range.
- Rage is a red glow behind the hero and around both HP bars. The bars keep their colours. With less motion it only grows, without the beat and the sparks.
- Save version 7. The shape is the same as in 6, but an older page would throw the berserker and their axes away. **Before the first start: stop the server and copy the users folder.**

Small gaps from part 1, closed:
- A close-up hero who came back in front of another one stood on the same spot. Now whoever is on the way back lines up behind. When a monster comes into reach on the way there, two can still stand close together for some seconds.
- The double EXP could carry a hero past the best one, if the best one had fallen and got only half.
- Tests for an area hit that finds nobody, and for the bag page when the bench changes gear.

## Results of part 2
Hours until 2-9 is cleared, measured as in part 1. 3 runs each: least / middle / most. Heroes in the line-up are there from the start, although a real squad has no berserker before 2-10.

| Squad | Order | Hours |
|---|---|---|
| Archer, Berserker, Fighter | Berserker, Archer, Fighter | 4.4 / 4.5 / 5.4 |
| | Berserker, Fighter, Archer | 4.1 / 4.6 / 6.0 |
| | Archer, Fighter, Berserker | 4.2 / 5.2 / 5.9 |
| | Archer, Berserker, Fighter | 5.0 / 5.2 / 5.5 |
| | Fighter, Berserker, Archer | 5.3 / 5.3 / 6.4 |
| | Fighter, Archer, Berserker | 4.2 / 6.4 / 7.2 |
| Archer, Berserker, Mage | Archer, Berserker, Mage | 3.6 / 3.7 / 5.1 |
| | Berserker, Archer, Mage | 7.8 / 9.8 / 10.4 |
| | Archer, Mage, Berserker | 11.7 / 13.2 / 17.9 |
| | Mage, Berserker, Archer | 13.4 / 13.5 / 16.9 |
| | Berserker, Mage, Archer | 12.5 / 14.7 / 16.1 |
| | Mage, Archer, Berserker | 12.7 / 15.4 / 15.9 |
| Archer, Berserker, Rogue | Berserker, Archer, Rogue | 9.1 / 9.2 / 9.6 |
| | Rogue, Archer, Berserker | 9.4 / 9.6 / 10.4 |
| | Rogue, Berserker, Archer | 9.0 / 9.7 / 9.8 |
| | Berserker, Rogue, Archer | 8.6 / 9.7 / 10.2 |
| | Archer, Rogue, Berserker | 9.4 / 10.2 / 10.7 |
| | Archer, Berserker, Rogue | 9.0 / 10.3 / 12.2 |
| Archer, Fighter, Mage | Archer, Fighter, Mage | 2.7 / 3.1 / 3.9 |
| | Fighter, Archer, Mage | 7.2 / 9.4 / 9.9 |
| | Mage, Archer, Fighter | 9.8 / 10.8 / 11.5 |
| | Mage, Fighter, Archer | 9.8 / 11.1 / 12.5 |
| | Fighter, Mage, Archer | 10.3 / 11.1 / 12.1 |
| | Archer, Mage, Fighter | 11.3 / 12.1 / 15.7 |
| Archer, Fighter, Rogue | Rogue, Fighter, Archer | 6.5 / 7.3 / 7.5 |
| | Fighter, Rogue, Archer | 6.3 / 7.8 / 8.0 |
| | Rogue, Archer, Fighter | 7.4 / 8.0 / 8.2 |
| | Archer, Rogue, Fighter | 8.4 / 8.5 / 9.3 |
| | Fighter, Archer, Rogue | 8.3 / 8.9 / 9.4 |
| | Archer, Fighter, Rogue | 8.9 / 9.4 / 9.4 |
| Archer, Mage, Rogue | Archer, Rogue, Mage | 7.5 / 7.7 / 10.4 |
| | Rogue, Archer, Mage | 11.4 / 13.3 / 14.4 |
| | Rogue, Mage, Archer | 14.5 / 15.2 / 15.7 |
| | Archer, Mage, Rogue | 15.4 / 16.9 / 18.2 |
| | Mage, Rogue, Archer | 14.5 / 16.9 / 17.0 |
| | Mage, Archer, Rogue | 17.3 / 17.8 / 21.5 |
| Berserker, Fighter, Mage | Berserker, Fighter, Mage | 6.7 / 7.2 / 7.6 |
| | Mage, Berserker, Fighter | 7.5 / 7.5 / 7.7 |
| | Berserker, Mage, Fighter | 6.2 / 7.6 / 9.2 |
| | Mage, Fighter, Berserker | 6.4 / 7.7 / 9.1 |
| | Fighter, Berserker, Mage | 7.7 / 7.8 / 8.5 |
| | Fighter, Mage, Berserker | 7.6 / 8.1 / 9.1 |
| Berserker, Fighter, Rogue | Fighter, Berserker, Rogue | 4.7 / 4.8 / 5.9 |
| | Berserker, Fighter, Rogue | 3.4 / 4.8 / 4.9 |
| | Rogue, Berserker, Fighter | 4.5 / 5.3 / 5.6 |
| | Fighter, Rogue, Berserker | 5.2 / 5.8 / 7.3 |
| | Rogue, Fighter, Berserker | 5.3 / 6.0 / 7.0 |
| | Berserker, Rogue, Fighter | 5.4 / 6.7 / 8.3 |
| Berserker, Mage, Rogue | Rogue, Mage, Berserker | 9.7 / 10.8 / 11.2 |
| | Rogue, Berserker, Mage | 9.8 / 11.2 / 13.0 |
| | Mage, Rogue, Berserker | 10.7 / 11.9 / 12.0 |
| | Berserker, Rogue, Mage | 12.0 / 12.0 / 13.4 |
| | Mage, Berserker, Rogue | 10.9 / 12.4 / 13.0 |
| | Berserker, Mage, Rogue | 11.9 / 12.9 / 13.7 |
| Fighter, Mage, Rogue | Rogue, Mage, Fighter | 7.3 / 7.5 / 8.2 |
| | Rogue, Fighter, Mage | 7.3 / 8.7 / 10.2 |
| | Mage, Rogue, Fighter | 8.7 / 9.5 / 9.5 |
| | Mage, Fighter, Rogue | 9.5 / 9.7 / 10.4 |
| | Fighter, Mage, Rogue | 9.7 / 9.8 / 11.7 |
| | Fighter, Rogue, Mage | 9.3 / 9.9 / 12.2 |

- All 60 orders clear 2-9 in all 180 runs. The best order of every squad takes 3.1 to 10.8 hours (middle run), so the target holds.
- Line-ups with one close-up hero and no berserker took exactly as long as in part 1. Fighter with rogue changed a little, because of who stands where after a fall.

Hours to level 30 with today's six line-ups, every chest opened, everybody else on the bench. 3 runs each.

| | Only retries | Goes back 2 stages | Trains first | Farms the best stage |
|---|---|---|---|---|
| Fighter, Mage, Archer | 60.6 / 62.6 / 62.7 | 55.2 / 55.4 / 57.6 | 46.6 / 48.6 / 49.3 | 41.1 / 41.1 / 41.6 |
| Fighter, Archer, Mage | 51.7 / 53.2 / 53.8 | 52.7 / 53.7 / 53.9 | 46.9 / 47.2 / 47.4 | 40.8 / 41.3 / 41.3 |
| Mage, Fighter, Archer | 58.3 / 60.2 / 63.2 | 54.6 / 56.2 / 56.6 | 46.2 / 47.0 / 48.6 | 40.7 / 40.9 / 41.2 |
| Mage, Archer, Fighter | 58.4 / 61.8 / 62.9 | 55.2 / 56.0 / 56.4 | 45.6 / 46.0 / 48.8 | 39.5 / 40.3 / 40.9 |
| Archer, Fighter, Mage | 49.4 / 50.4 / 50.4 | 50.2 / 51.5 / 51.8 | 46.2 / 49.3 / 49.5 | 41.4 / 42.3 / 43.3 |
| Archer, Mage, Fighter | 58.3 / 59.4 / 61.6 | 55.5 / 55.6 / 56.8 | 46.7 / 46.9 / 47.0 | 39.3 / 40.8 / 40.9 |

Bringing the berserker in right after 2-10. Starts as Fighter, Mage, Archer, goes back 2 stages after 3 wipes. 3 runs each.

| New line-up | At hour | Squad / berserker level then | Hours to catch up | Hours to level 30 |
|---|---|---|---|---|
| Berserker, Mage, Archer | 15.0 to 19.4 | 21 to 23 / 20 to 22 | 0 | 59.4 to 61.3 |
| Archer, Fighter, Berserker | 15.0 to 19.4 | 21 to 23 / 20 to 22 | 0 | 54.7 to 57.3 |

Falls per hour in 1st place, with Mage and Archer behind. 3 hours on one stage with Repeat on, 6 runs. In brackets: wipes per hour.

| Where | Fighter | Rogue | Berserker |
|---|---|---|---|
| 1-8, level 15, Rare gear | 37.5 (0.0) | 45.6 (0.0) | 35.7 (0.0) |
| 2-1, level 15, Rare gear | 62.9 (19.0) | 69.7 (34.7) | 64.8 (24.9) |
| 2-5, level 23, Epic gear | 61.6 (9.8) | 72.7 (22.8) | 68.4 (15.1) |
| 3-1, level 28, Epic gear | 65.3 (17.2) | 69.6 (27.7) | 71.7 (22.9) |
| 3-5, level 40, Epic gear | 56.7 (14.3) | 73.8 (26.4) | 58.4 (20.9) |
| 3-10, level 60, best gear | 31.3 (0.0) | 43.8 (0.0) | 30.7 (0.0) |

- First built with 135 HP and 14 more for each level. Then the berserker was the sturdiest of the three everywhere, although the fighter is meant to be the tank. So it is 118 and 12 now, and everything about the berserker here was measured again. The smaller check below and the 8% above are from before that.
- These squads use the first four skills of every hero. A smaller check on 3-10 with a weaker archer (one skill) gave 20 to 37 falls per hour for four choices of berserker skills, also with the berserker alone.

Misses and doubts:
- "Trains first" and "farms" are still under 48 hours for many or all runs, as before this step.
- In 1st place on 1-8, and on 3-10 with the best gear, the berserker falls about as often as the fighter. On the stages between, the fighter falls less often, and the squad wipes clearly less. A passive for the fighter comes later.

Try it: `node tests/pace.js orders 3`, `node tests/pace.js berserker 3` and `node tests/pace.js falls 6`. The first takes about a minute.

## Not here
Passive trees and passives for the other three heroes: see "Builds" in docs/DESIGN.md. Critical hits, healing by damage, rage and their limits are plain numbers in one place, so passives can change them later.
More than three heroes in the squad, a second healer, more classes, looks for worn gear, the kingdom.

## Done when
- All 60 squads clear 2-9 in simulation. No squad's best order takes more than about twice as long as today's typical 10 to 13 hours.
- Level 30 takes about as long as now for the three who fight.
- Tests cover: joining once and only once, joining after an old save, the bench, double EXP, critical hits and their limit, rage, paying HP without falling, gear for the bench, impossible saves.
- All tests pass, and the checker passes each part.
- Going live: the owner stops the game, the saves are backed up, then the update goes in.
