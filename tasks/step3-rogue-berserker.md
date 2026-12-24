# Step 3: Rogue and berserker
Status: plan approved by the owner, 2026-12-23. Part 1 is being built on branch heroes, part 2 follows.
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

## Not here
Passive trees and passives for the other three heroes: see "Builds" in docs/DESIGN.md. Critical hits, healing by damage, rage and their limits are plain numbers in one place, so passives can change them later.
More than three heroes in the squad, a second healer, more classes, looks for worn gear, the kingdom.

## Done when
- All 60 squads clear 2-9 in simulation. No squad's best order takes more than about twice as long as today's typical 10 to 13 hours.
- Level 30 takes about as long as now for the three who fight.
- Tests cover: joining once and only once, joining after an old save, the bench, double EXP, critical hits and their limit, rage, paying HP without falling, gear for the bench, impossible saves.
- All tests pass, and the checker passes each part.
- Going live: the owner stops the game, the saves are backed up, then the update goes in.
