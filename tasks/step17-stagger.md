# Step 17: the stagger bar, and squads that grow out of a boss
Status: built 2026-12-25.

## Why
- The owner wants a stagger bar: enough hits knock the boss down, it can do nothing for a moment, and everybody hits harder.
- Farming has to pay off. A new boss is a struggle at first. After farming the stage before it for levels and gear, nobody should fall any more.
- Measured 2026-12-25 with four squads (fight against the boss only, 12 tries each): squads learn to win soon, but one hero nearly always falls. At 2-10 with Epic gear and level 26, all four win every time, and three of them never without a fall.

## The bar
- A thin bar under the HP bar of every boss. Every hit fills it a little, so every squad gets there. Dazes, ice, cracks and strong hits fill a lot more.
- Full: the boss is down for a few seconds. It cannot attack or use its trick, and takes more damage. Then the bar starts again and needs a bit more each time, so no boss stays down for ever.
- It also ends the trick that is running: a wind-up stops, a shell opens, the Cinder Stag cools off completely, mending stops.
- Ice, a daze and cracks keep what they do today. The Drowned Bell gets the bar too.

## Goals to measure
- At the level where a player first arrives at 1-10, 2-10 and 3-10: a struggle, with falls and some lost tries.
- About 4 to 6 levels later, or with clearly better gear: most squads win without anybody falling. The farmed stage before the boss feels easy.
- Level 30 still takes 48 to 72 hours of play.
- Every squad can beat the Cinder Stag at some point, also fighter, berserker, rogue and archer.

## Why now
The cooler skills (step 14), the desert bosses (step 13, part 2) and the monk (step 15) all use the bar. So they are balanced once and not twice. A skill gets its own number for the bar in the data, so new skills only add a number.

## Exact rules
- Numbers in src/data/stagger.js, rules in src/rules/stagger.js. Only bosses have it, the Drowned Bell too.
- Damage fills the bar by its share of the boss's max HP. So a stronger squad knocks the boss down sooner, and every squad gets there. Bleeding, poison, pets and helpers count too.
- On top: a fixed part for each daze, freeze or chill, each new crack, and each strong hit. These have to be worth it: a squad with control gets clearly more knockdowns.
- Full: down for about 5 seconds. The boss does nothing, its trick stops, all heat is gone, a shell opens, mending waits. It takes about 30% more damage. The bar does not fill meanwhile.
- After each knockdown the bar needs more than before. So the boss is never down for more than about a quarter of a long fight.
- A knockdown is not a daze: hero skills cannot make it longer.
- For the screen: monster.stagger = { fill: 0 to 1, downFor, downAll }, null for small monsters. Events: stagger { monster, x, time } and staggerend { monster, x }. Nothing of it is saved.

## How it turned out
- The bar alone was not enough: even with much better gear, somebody nearly always fell in the late boss fights. So every stage boss now has a level, shown on the Map page and next to its HP bar. For each level a hero is above the boss, its hits are 20% weaker (up to 8 levels). For each level below, they are stronger (up to 4).
- Every boss stage has its own attack number, found by a script with all 35 squads, so the bosses only get harder from stage to stage. At the level of the boss, about half of the tries are won.
- 6 levels above the boss and in epic gear, all 35 squads win every boss, and most of them have fights without a fall.
- Pace (simulated player): 2-10 after 3.6 hours, 3-10 after 28, level 30 after 60. Raids are within 5 points of before.
- Open: some bosses in areas 1 and 2 are beaten in 25 to 45 seconds. The next hero skills and gear will show if they need more HP.

## Not here
Small bosses in the middle of a stage (backlog 7).
