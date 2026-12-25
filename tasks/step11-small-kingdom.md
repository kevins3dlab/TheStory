# Step 11: A small real kingdom
Status: done. Both parts are built and checked.
Goal: the preview becomes real. You collect, upgrade buildings, and every upgrade opens something in the game. The first boss raid is the big reward.

The numbers are a first guess. Measuring decides them.

## What is real in this step
| Building | What it does now |
|---|---|
| Lantern Hall | Its level is the highest level for all others. Levels 1 to 5 |
| Lumber Camp | Makes wood |
| Stone Quarry | Makes stone |
| Storehouse | Holds more wood and stone. Each level gives 10 more places in the bag, from 40 up to 80 |
| Boss Gate (new) | Level 1 opens the first boss raid. Later levels make it harder, with better rewards |

- The other buildings stand there as they do now, marked "Later". They still can be moved.
- The layout is saved now, so a kingdom stays the way it was built.

## Collecting
- Wood and stone come in while you play, like EXP. They pile up at the camps, and one tap collects them. Full camps stop, but the storehouse gets everything by itself when you open the kingdom, so nothing is lost by forgetting to tap.
- Bosses in the stages drop a bundle of wood or stone too. So playing well is faster than waiting.
- Gold from the stages pays a part of every upgrade.

## Upgrading
- One building at a time. It keeps doing its job meanwhile, and the work goes on while you are away.
- Waiting: level 2 about 30 seconds, level 3 about 5 minutes, level 4 about 45 minutes, level 5 about 3 hours. Never days.
- Before you pay, you see what it costs, how long it takes and what it opens.
- An upgraded building looks different: taller, with more lanterns.

## The first boss raid
- **The Drowned Bell**: an old bronze bell from a sunken tower, carried by something that lives inside. Our own boss, in a flooded hall instead of the forest road.
- Needs the Boss Gate and about hero level 20. Your three heroes, skills on Auto or by hand.
- It asks for an effect, not for a class. When it rings, it puts on a thick shell of armor. Cracks break the shell, freeze or daze stops the ringing, and poison and bleeding go right through.
- With the right team and gear nobody has to fall. With the wrong setup it is a wall.
- Trying costs nothing and has no daily limit. A win gives stone, wood, gold and one very good piece of gear. The full reward comes once each hour of play, a small one always.

## How it is made safe
- Resources, buildings and layout go into the save. Finish times use the clock of the server, so changing the clock of a phone does not help.
- Building rules stay apart from the drawing, as in the fight, so real raids between players can be built on them.

## Parts, each goes live on its own
1. Collecting, upgrading, saved layout, bag space.
2. The Boss Gate and the Drowned Bell.

## Not in this step
Army, towers, attacking friends, the forge, more passives. They follow in KINGDOM.md.

Done when: a new player understands the first upgrade without help, there is always something to do next, level 30 still takes 48 to 72 hours, the raid can be won without a fall by at least three different teams, everything fits at 320 px, old saves lose nothing, all tests pass, and the checker passes it.

## Results of part 1
- Costs and times are in src/data/kingdom.js: 30 s, 5 min, 45 min and 3 h for levels 2 to 5. One upgrade at a time.
- Measured (4 kinds of player, 3 seeds each): the first upgrade starts after about 2 minutes, all buildings are at level 2 or being upgraded to it after 11 to 15 minutes, and all are at level 5 after about 18 to 23 hours of play.
- Bag places by Storehouse level: 40, 50, 60, 70, 80.
- Level 30 still takes 49 to 55 hours of play.
- The time comes from the server, so changing the clock of a phone does not help.
- Fixed after the check: the page said "You can upgrade" while the button was off, and a damaged save could lose items.

## To remember for part 2
- A saved layout without the new Boss Gate counts as odd and would go back to the start. Put the new building on a free spot instead.
- The server believes the levels and resources the browser sends, as it does with gold. This has to change before players raid each other.
- Late on there can be about 2 hours in which nothing can be started. The boss raid should fill that gap.

## Results of part 2
- Five raid levels, for heroes around level 20, 25, 30, 35 and 40. Numbers in src/data/raids.js.
- All 20 teams of three were measured. Played by hand with fitting gear, 14 to 16 teams win without a fall at every level. Without daze, ice, cracks, poison, bleeding and strong healing a team lost every time.
- Stopping the ringing is the strongest answer. Auto wins too, but with more falls.
- Level 1 may be easy for a squad with very good gear. To watch when testers play.
- Fixed after the check: the panel after a loss went away by itself, tips that were not true, words over the HP bar, rows of effects that hopped.
