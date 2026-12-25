# Step 13: Areas that are worlds of their own
Status: part 1 done 2026-12-25: built, measured and checked. Parts 2 to 4 are plans.
Goal: many more stages, every area with its own look and monsters, and a different boss at the end of each one.

All names and numbers are first guesses. Measuring decides.

## Today
- 30 stages in 3 areas, but all of them have the same background, the same four monsters and the same boss, Old Stump.
- Measured on Auto: 1-10 after about 1 hour of play, 2-10 after 7 hours, 3-10 after 42 to 48 hours. By hand it goes faster. The second area goes by quickest for its size, and after 3-10 there is nothing new.

## The areas
| Area | Look | New monsters | Boss at stage 10 | What the boss does | What helps |
|---|---|---|---|---|---|
| 1 Lantern Road | night forest, as today | as today | Old Stump, as today | thick armor | cracks |
| 2 Sunken Meadow | flooded meadow, reeds, fog | mud crab, reed heron | **Bogmaw**, a giant catfish | calls lots of small ones | hits on groups, poison |
| 3 Ember Wood | burning trees, ash, red sky | ash fox, coal beetle | **The Cinder Stag** | gets faster and faster | ice, Heavy Hex |
| 4 Singing Dunes (new) | desert, ruins, two moons | sand burrower, bone vulture, cactus brute | **The Glass Scorpion** | a glass shell, a sting that poisons a hero | cracks, dazes, healing |
| 5 Drowned Harbour (new) | under water, wrecks, glowing plants | jelly lamp, anchor crab, eel | **The Deep Lantern**, an angler fish | heals itself, pulls heroes close | bleed, poison, big hits |
| 6 White Pass (new) | snow storm, frozen bridges | snow imp, ice ram, frost owl | **Old Avalanche**, a stone giant | cannot be chilled, slow and huge hits | shields, weakening, pets in front |

- 60 stages in the end. A boss asks for an effect, never for one certain hero, and several heroes bring each effect.
- You see every special attack coming, as with the Drowned Bell.
- **Every single stage ends with a different boss** (owner, 2026-12-25), often a giant version of a small monster with a name and a trick of its own. The background is the same within an area and different in every area. Old Stump now only stands at 1-10.

## Parts, each one goes live by itself
1. **Areas get their own look, monsters and boss.** The rules for it, then Sunken Meadow and Ember Wood. No new stages yet, but everything after 1-10 feels new.
2. **Singing Dunes**, stages 4-1 to 4-10, for about levels 30 to 38. New gear tiers 9 and 10.
3. **Drowned Harbour**, for about levels 38 to 46.
4. **White Pass**, for about levels 46 to 54.

## What has to stay right
- Level 30 still takes 48 to 72 hours, and nobody loses a cleared stage.
- Bosses are the wall. The new areas must not be a wall of plain HP: a squad that gets stuck should see why.
- The numbers grow a lot over 60 stages, so big numbers need a short form, such as 12.4K.
- Each area costs a phone no more drawing than today.

Done when: every boss is beaten by at least three quite different squads in measuring, each area is recognised at a glance on a phone, all tests pass, and the checker passes it.

## Part 1 in detail
**Small monsters.** Every area has four, one for each job. The new ones have exactly the numbers of the one whose job they take, so fights 1 to 9 stay as hard as they are.
| Job | Lantern Road | Sunken Meadow | Ember Wood |
|---|---|---|---|
| small | Mossling | Mud Crab `mudCrab` | Ash Cub `ashCub` |
| thick | Puddlekin | Puddlekin | Tarling `tarling` |
| fast | Cinder Bat | Marsh Heron `marshHeron` | Cinder Bat |
| armored | Bramblehog | Bog Snail `bogSnail` | Coal Beetle `coalBeetle` |

**Tricks.** Each boss has one, and it can be seen.
- **armor:** a lot of it. Cracks help.
- **quick:** attacks fast, each hit is smaller.
- **slam:** winds up for a moment, then hits everybody. A daze or ice stops it.
- **calls:** brings small ones.
- **rage:** faster below half of its HP.
- **mend:** heals slowly, but not while it bleeds, is poisoned, chilled or dazed, or has 3 cracks.
- **hide:** pulls into its shell for a few seconds and takes much less. 2 cracks bring it out.
- **heat:** gets faster step by step. Ice or a hex cools it down.

| Stage | Boss | id | A giant | Trick |
|---|---|---|---|---|
| 1-1 | Big Moss | bigMoss | Mossling | none |
| 1-2 | Puddle Duke | puddleDuke | Puddlekin | none |
| 1-3 | Night Flapper | nightFlapper | Cinder Bat | quick |
| 1-4 | Thornback | thornback | Bramblehog | armor |
| 1-5 | Grandfather Moss | grandfatherMoss | Mossling | calls Mosslings |
| 1-6 | The Overflow | theOverflow | Puddlekin | slam |
| 1-7 | Soot Mother | sootMother | Cinder Bat | calls Cinder Bats |
| 1-8 | Bristle King | bristleKing | Bramblehog | rage |
| 1-9 | Stone Jaw | stoneJaw | Mossling | hide |
| 1-10 | **Old Stump** | oldStump | as today | armor, as today |
| 2-1 | Pinch | pinch | Mud Crab | hide |
| 2-2 | Lady Longleg | ladyLongleg | Marsh Heron | quick |
| 2-3 | Slow Hilda | slowHilda | Bog Snail | mend |
| 2-4 | The Deep Puddle | deepPuddle | Puddlekin | calls Puddlekins |
| 2-5 | Two-Claw Tom | twoClawTom | Mud Crab | slam |
| 2-6 | The Grey Fisher | greyFisher | Marsh Heron | rage |
| 2-7 | Rain Baron | rainBaron | Puddlekin | mend |
| 2-8 | The Moving Hill | movingHill | Bog Snail | armor |
| 2-9 | Storm Heron | stormHeron | Marsh Heron | slam |
| 2-10 | **Bogmaw** | bogmaw | giant catfish | calls Mud Crabs again and again |
| 3-1 | Ash Nose | ashNose | Ash Cub | quick |
| 3-2 | Black Bubble | blackBubble | Tarling | mend |
| 3-3 | Furnace Wing | furnaceWing | Cinder Bat | rage |
| 3-4 | Anvil | anvil | Coal Beetle | hide |
| 3-5 | The Smoulder | theSmoulder | Ash Cub | calls Ash Cubs |
| 3-6 | Burning Pitch | burningPitch | Tarling | slam |
| 3-7 | The Red Swarm | redSwarm | Cinder Bat | calls Cinder Bats |
| 3-8 | Iron Shell | ironShell | Coal Beetle | armor |
| 3-9 | Nine Embers | nineEmbers | Ash Cub | rage |
| 3-10 | **The Cinder Stag** | cinderStag | burning stag | heat |

**For the screen.** Fields on a monster: `slamming` ({ left, all } or null), `hiding` (seconds left, 0 when not), `raging` (true or false), `heat` (0 to 5). Events, all with `monster` and `x`: `windup` (time), `slam`, `slamstop`, `calls`, `rage`, `mend` (amount, about once a second), `hide`, `hideout` (broken: true when cracks did it), `heat` (count), `cooled`. `boss` gets `kind`.

## Part 1: how it turned out
- The numbers of every trick are in src/data/bosses.js. Each boss is about as hard as Old Stump was on that stage: the average win rate of five squads moved by 11 points at the most, and boss fights last about as long as before.
- Level 30 takes 50 to 59 hours in measuring. The first hour is about the same.
- The Overflow (1-6) was a wall for the starting squad at level 7, so its normal hit got weaker. The big hit stayed.
- Bogmaw calls at most 20 groups, and those give nothing, so nobody can get rich by leaving it alive. Mending has a limit too, so every fight ends.
- Pictures of old bosses are thrown away between stages, so a phone does not run out of memory.
