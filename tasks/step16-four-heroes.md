# Step 16: four heroes in the squad
Status: done 2026-12-25: built, measured and checked.

## Why
With three places, the healer and the hero who freezes or dazes leave one place for a fun hero. Four places make more combinations possible.

## What the player gets
- Four heroes fight together from the first minute: fighter, mage, archer and rogue. Choosing begins when the witch joins after 1-10.
- A saved game gets a fourth hero: the one on the bench with the highest level. The others keep their places, and all progress stays.
- The boss text on the map has three lines: Boss, Trick, Counter.

## Rules
- SQUAD in src/data/classes.js is the size of the squad. All code counts with it, not with a number of its own.
- A new game: 1st fighter, 2nd rogue, 3rd mage, 4th archer.
- Save version 16. A line-up of three from an older save stays in its order, and close-up fighters who come new go in front of the first one who shoots.
- Everybody in the squad gets the same EXP as before.

## Numbers
- Monsters, bosses and the raid get stronger, so a squad of four has as much of a fight as a squad of three had. One set of factors for all, not 30 new numbers.
- Goals: level 30 in 48 to 72 hours of play. The first hour feels the same. The starting squad gets through area 1 without a wall. A squad without the mage or the witch has a real chance at 2-10 and 3-10.
- The numbers from the kingdom (wood, stone, times) do not change.

## Screens
- The fight: four plates side by side on a phone, each with its four skills. Sizes to check: 320 x 568, 360 x 640, 390 x 844, 568 x 320, 812 x 375, 768 x 1024, 1280 x 800. The page of the fight never scrolls.
- Four heroes and their HP bars stay visible on the road, also when all four fight close up.
- Heroes page: four places and four drop-downs. Hero page: "bring to 4th place" too.

## Later
The Heroes' Lodge was going to open the fourth place. It needs another reward now, for example who defends the kingdom.

## How it turned out
- Monsters and bosses have 1.4 times the HP and the attack (FOUR in src/data/monsters.js). The raid has about 1.5 times the HP and 1.4 times the attack. EXP and gold stay the same.
- Level 10, 20 and 30 after 0.5, 10 and 54 hours of play, as before. The first hour gets one or two stages further.
- 2-10 is won more often than before (78% against 59%, averaged over all squads), 3-10 about as often (37% against 33%).
- Squads without mage and witch: fighter, berserker, rogue and hunter win 72% at 3-10 with Rare gear. Four of the five measured ones win 86% or more with Epic gear.
- The EXP bar in the fight is a thin line of 2 pixels on a lighter ground (owner's choice).
