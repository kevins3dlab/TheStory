# Step 24: The first real raids
Status: OK of the owner 2026-12-25. Part 1 is done and checked. Parts 2 and 3 are next.
Goal: you lead your army and your heroes against a kingdom, seen from above, and you see walls break and buildings fall. First against camps made by the game, so nobody can lose anything yet. Raiding friends comes right after it (docs/KINGDOM.md).

All names and numbers are first guesses. Measuring decides.

## Why this piece first
- The kingdom can be built today, but nothing happens to it. The raid is what every wall, tower and warrior is for.
- Everything here is needed for raiding friends: the fight from above, warriors, towers, walls, the result. Then only the part on the server is missing.

## How a raid plays
1. On the Kingdom page: **Raid**. A small map shows the camps, one after the other, each harder than the last.
2. You see the camp from above, just as your own kingdom, with its walls, towers and buildings.
3. You put your groups down at the edge, wherever and whenever you want: a tap for each group. The heroes come as a group of their own.
4. Everybody walks in and chooses targets by themselves. Towers shoot, walls hold them up, buildings lose HP, crack and fall.
5. You set off the skills of the heroes, or put them on Auto.
6. It ends when everything has fallen, nobody is left, or 3 minutes are over.
7. The result: one lantern for half of the camp, one for its Lantern Hall, one for everything. Up to three lanterns, with wood, stone and gold for each new one. Smaller loot for winning again.

## The army
| Warrior | Good at |
|---|---|
| Militia | Cheap and many. Keeps the towers busy |
| Shieldbearer | Slow and tough. Goes for towers and takes the hits |
| Slinger | Hits from behind the others, falls quickly |
| Wallbreaker | Runs to the nearest wall and opens a way in |

- **Barracks:** opens the kinds, one with each level. **Camp:** how many can come along. **Training Yard:** makes each kind stronger.
- The army is ready again right after a raid. It costs a little wood and stone, never waiting time.

## The heroes in a raid
- The squad of four, with their level and gear, so everything that was farmed counts.
- To start with, each hero has the normal attack, **one skill you choose from the bar**, and the **ultimate**. All skills were made for a fight on one line and have to be made to fit the open land one by one. The others follow once this feels good.
- Heroes stay special: few and strong. They cannot be lost. Whoever falls is back after the raid.

## Defence
- **Watchtower:** quick arrows at one attacker. **Ember Cannon:** slow and strong, at groups on the ground. **Walls:** hold attackers up, and can be broken anywhere.
- All of them get levels, like the camps.
- **Test my kingdom:** attack your own kingdom with your own army. Nothing is lost, and you see where the wall is weak.

## Parts, each goes live on its own
1. **The raid itself:** fight from above, heroes with one skill and their ultimate, Militia and Slingers, towers, walls, and three camps to beat.
2. **The army grows:** Barracks, Camp and Training Yard work, Shieldbearer and Wallbreaker, up to ten camps.
3. **Your own defence:** levels for towers, cannon and walls, and Test my kingdom.

Then the next step: raids on friends, worked out on the server, with shields, a replay and revenge.

## What to watch
- The rules stay apart from the drawing, work without luck from the browser and give the same result for the same input, because the server has to run them later.
- Warriors have to find their way around walls, or through them if the way around is much longer. The hardest part of the rules.
- A phone: up to about 40 fighters and 60 pieces of wall have to stay smooth and readable at 320 px.
- The stage waits during a raid, as with the Drowned Bell. No EXP from camps, so the way to level 30 stays 48 to 72 hours.
- Own names, layouts and drawings, in the hand-drawn style.

Done when: a new player wins the first camp without help, where you put your groups clearly changes the result, each of the four kinds is worth bringing, the last camps ask for a good army and good heroes, it runs well at 320 px, old saves lose nothing, all tests pass, and the checker passes it.

## Part 2 in detail: the army grows
Nobody may end up weaker than on the day before. All numbers are first guesses, measuring decides.

**Three buildings start to work,** each with 5 levels, costs in line with the other buildings, never higher than the Lantern Hall:
- **Barracks**: which kinds can come. Level 1: Militia and Slingers. 2: Shieldbearers. 3: Wallbreakers. 4 and 5: every group of Militia and of Slingers has one warrior more.
- **Camp**: how many groups can come. Level 1: 6, as today. One more with each level.
- **Training Yard**: each level above the first makes all warriors 15% stronger, on top of what the Lantern Hall does.

**You choose your army**: any mix of the kinds you have, as many groups as the Camp holds. It is remembered. Without a choice, or if it does not fit any more: 4 Militia and 2 Slingers, and Militia fills what is left.

| Warrior | One group | What is special |
|---|---|---|
| Shieldbearer | 2 | Slow, very tough. Goes for the closest tower first. Towers that can reach one shoot at it before the others |
| Wallbreaker | 3 | Fast, weak. Runs to the wall that is in the way of the army and breaks it with one big blow each, then is gone. Without a wall it goes for the closest building |

**Two raid items**, one of each for every raid, thrown on any place of the land, also into the camp:
- **Healing Lantern**, won with the first lantern of The Toll Bend: for 8 seconds everybody in its light gets HP back.
- **War Horn**, won with the first lantern of Crowhold: for 8 seconds everybody near it walks and hits faster.
- Whoever has those lanterns already has the items at once.

**Seven more camps**, up to ten, each with an idea of its own that asks for something else (many towers on one side, a ring in a ring, cannons that punish a crowd, a long way in, two villages, a wall maze, the fortress at the end). The last ones ask for a good army and good heroes. For heroes around level 21 to 45. Own names, a second band after Crowhold.

Done when: each of the four kinds is worth bringing somewhere, a second item changes when you act, the ten camps rise evenly, today's players have the same army or a better one, old saves load.

### How part 2 came out
Measured with `node tests/siege-measure.js`: the army of a typical player at the level of each camp, four squads, eight sides.
- With a good plan every camp gives 2.7 to 3.0 lanterns, everybody at one place with skills on Auto 2.1 to 2.9, and without skills 0 to 1.8.
- Each kind is the best choice in at least two camps. The Militia wins only in the first two, and the lead of the Slingers is small.
- The steps between the camps are not all the same: Foxwatch and Powder Row are only a little harder than the one before.
- Militia, Slingers and the last two levels of the Lantern Hall became stronger, or a big army would hardly count beside heroes of level 40.
- What players have at level 21 to 45 is a guess until somebody is there. Then measure again.
- The biggest raid has 74 fighters and 84 pieces of wall, more than planned. The rules need less than 1 ms for each step. Not tried yet: a slow phone.
- `tests/siege-balance-1` to `4` hold these results. They run side by side.

## Part 3 in detail: your own defence
The owner gave the OK on 2026-12-25. Nobody attacks you yet: that comes with raids on friends. Until then **Test my kingdom** shows how good your defence is.

**What works and gets levels** (5 each, never higher than the Lantern Hall, costs in line with the other buildings):
- **Three Watchtowers and two Ember Cannons.** One of each stands from the start, the others are ruins that have to be built first, like the Boss Gate. With only one tower there would be nothing to arrange.
- **Walls:** one level for all pieces together, so nobody has to upgrade a hundred of them. More pieces still come with the Lantern Hall.
- Every other building is tougher with its own level.

**The edge stays free.** Two places all around the land can hold nothing, so attackers always find room to go in. A building of an old save that stands there moves to the closest free place, walls there go back to the pieces that are left.

**Test my kingdom:**
- Your army and team, as chosen for the camps, against your own buildings where they stand now. Opens together with the raids.
- It costs nothing, brings nothing and breaks nothing for real. As often as you like. Your saved places and levels never change.
- Afterwards: how long the defence held, what fell first, and where the wall broke first.
- Same rules as a camp, so it can be worked out again on the server later, when friends raid each other.

**Strength:** your own buildings have their own table of HP and damage for each level, measured against the army and heroes of a player at the same level of the Lantern Hall. With everything upgraded and a sensible ring of walls, a careless attack gets 0 to 1 lanterns and a good one about 2. With the places of the first day the attacker wins. A better placed defence with the same levels has to make a clear difference.

Done when: each upgrade makes the defence measurably better, a good ring of walls is worth it, tests leave the save untouched, old saves lose nothing but walls at the edge, it works at 320 px, all tests pass, and the checker passes it.

### How part 3 came out

- **Defence:** three Watchtowers and two Ember Cannons. The first of each stands from the start, the others are ruins to build. Each has five levels and a look for every level. The wall has five levels for all pieces together. Nothing gets higher than the Lantern Hall.
- **The edge:** the outer 2 places of the land stay free, so attackers always find room. In old saves, buildings there move to the closest free place and pieces of wall there go back to the unused ones. The grid shows only the places that can be used.
- **Test my kingdom:** on the kingdom page, as soon as raids are open. Same fight as a raid, with id `home` instead of a camp. It costs, brings and breaks nothing. Afterwards: how it went, what fell first and when, when the wall broke. On the way back the page shows that piece of wall.
- **Measured** (`node tests/siege-measure.js home`): against a full ring a careless attack gets about 0 lanterns, a good one about 2. One level behind the Lantern Hall, even a careless attack nearly always gets all three. Levels 4 and 5 rest on a guess about the gear of the players.
- **Old bug fixed for all camps too:** in three camps a hero could start inside of a building or wall. The careless result of the Woodcutters' Rest went from 1.81 to 1.91 lanterns, so its limit in the test is 2 now.
- **Open:** a defence one level behind may fall too easily, look at it again when friends can raid each other. Not tried on a real phone.
