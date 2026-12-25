# Step 19: The whole game hand-drawn
Status: the owner chose the style on 2026-12-25 (sample A, hand-drawn, not pixels) and gave the OK to start part 1. Parts 1 to 5 are drawn.
Why: friends of the owner said the look of today is too computer made, and that they cannot unsee it.
Goal: heroes, monsters, bosses, helpers, shots, skills, backgrounds, the town, menus and icons look as if one person drew them all.

The drawings of the sample are kept in docs/art-sample. They are our own, nothing is copied.

## Rules of the style
1. Three or four flat shades for each colour, placed by hand. No smooth fades on characters. Shadows lean to another colour.
2. A line in a dark tone of the part itself, a little thicker below. Not one black line around everything.
3. Calm shapes. Detail only where the eye should go: face, hair, hat, weapon.
4. Real poses instead of gliding: get ready, strike, hold, go back. About 12 drawings a second. Moving across the screen stays smooth.
5. Skills are a small show: build up, burst, break apart, fall. Bigger than the hero, but the hero and the monster can still be found.
6. Worlds have colour and depth. Night areas stay, but with colour in the dark.
7. Heads stay big, faces bright. Cute at first sight, cool when you look closer.
8. The face stands out (owner, 2026-12-25). The head is a shape of its own with a dark line all around, chin included, and it is in front of scarf, collar and shoulders. Plenty of plain bright skin, eyes low and far apart, a small mouth. Hair, hats and helmets frame the face and cast only a thin shadow. No weapon or arm in front of it. The same goes for the faces of monsters and bosses.
9. Gear is what makes them cool (owner, 2026-12-25). Weapons nearly as long as the hero, with an outline nobody mixes up. Dark armor with bright edges and one glowing colour for each hero. Layers and points on shoulders, torn capes and scarves that move. Eyes with a sharp upper lid. Gold only as an edge or on one main piece. All designs are our own.

## Limbs: nothing stretches too far, nothing comes off
The owner saw the leg of the rogue grow long at the end of the attack. The reason: the pose said where the foot goes, and the leg was drawn as long as needed.
- A little stretch is good (owner, 2026-12-25): it looks alive, and not stuck or like a paper cut-out. Bodies breathe, crouch and stretch by up to 16 percent (life.js), the arms of monsters by up to a fifth. Only too much is wrong.
- Apart from that, arms, legs, wings, necks and tails have bones of a fixed length. A foot or hand comes as close as the bones reach, and no further. A far strike is made by moving the whole body.
- A test goes through every pose of every hero, monster, boss and helper and fails when a limb gets too long or leaves its joint.
- Weapons never go through a body (owner, 2026-12-25, about the dagger at the end of the attack). In every pose the hand and the weapon can be seen, or it is clear that they are behind the body, and nothing covers the face.
- For every character a sheet with all poses is looked at, large and one by one, before it goes live.

## How it works in the game
- Every pose is drawn once and kept as a picture. In the fight only finished pictures are put on the screen, one for a whole character instead of many small ones. That should be faster than today, and it is measured, also for picture memory on a phone.
- Weapon, hat and armor stay parts of their own, so that worn gear can change the look later (armor families, skins).
- Only the drawing changes. Rules, numbers and saves stay as they are.

## Parts, each one goes live by itself
1. **The four starters in the Lantern Forest:** fighter, rogue, mage and archer, their 20 skills with icons, all shots, Mossling, Puddlekin, Cinder Bat, Bramblehog, the 10 bosses of the area, each with something of its own, the forest, damage numbers, signs for poison, ice and the like, the chest.
   First to the owner: the four heroes with all their poses. Then the rest.
   - [x] The four heroes on one shared body, 11 poses each, no bone stretches (docs/art-sample/body.js and heroes.js). Shown to the owner on 2026-12-25, waiting for the OK
   - [x] Cooler gear for the four (heroes.js). The simpler set before it is kept in heroes-simple.js. Idea: the simple set is the starting gear and the cool one comes with strong gear, so players see their progress. Waiting for the owner
   - [x] Looked at once more: bigger eyes, visible hair for everybody, and an archer with a design of its own (antlers of twigs, a dark bow of two antlers, firefly light). Every new hero and boss gets this check: is anything missing, and is anything too close?
   - [x] Into the game (2026-12-25): the heroes in src/ui/hand/poses.js, 24 skills with shots and icons, 4 monsters and 10 bosses in beasts.js, the forest by day in forest.js, chest, ice, stars and splinters in props.js, damage numbers. The owner said yes to simple gear at the start; the Lantern gear comes for all four at once when 1-10 is cleared (src/data/looks.js)
   - Measured on a slowed-down phone screen: the slowest frames went from 28 to 14 milliseconds, with 20 instead of 161 pictures put on the screen for each frame
2. **Berserker, witch and hunter:** 15 skills with icons, toadlings and Burr.
   - [x] Drawn (2026-12-25): the three heroes in both looks (berserker.js, witch.js, hunter.js in src/ui/hand), their 18 skills and strong hits with icons (skills-more.js, icons.js), Burr, the toadlings and Old Croaker (helpers.js), bolts, spores, the trap and poison bubbles
   - [x] The old drawings of all seven heroes, their skills and helpers are gone from sprites.js and effects.js, about 1,800 lines
3. **Sunken Meadow:** three new kinds of monsters, 10 bosses, the background.
   - [x] Drawn (2026-12-25): Mud Crab, Marsh Heron, Bog Snail and the 10 bosses (beasts-meadow.js, shared parts in beast-kit.js), each boss with something of its own: Pinch under a boat, Lady Longleg with a fan tail and a hat, Slow Hilda with her cottage, The Deep Puddle with a light to lure you, Two-Claw Tom with an eye patch, The Grey Fisher with rod and straw hat, Rain Baron with a cloud for a wig, The Moving Hill with a tower on its back, Storm Heron on a thunder cloud, Bogmaw with a swallowed lantern post
   - [x] The meadow at sunrise (meadow.js): drowned houses, windmills that turn, willows, a path of planks. What all painted backgrounds share is in scenery.js
   - [x] The old drawings of these monsters are gone
   - [x] Arms of all monsters and bosses keep their length, up to a fifth, with a test
4. **Ember Wood:** three new kinds of monsters, 10 bosses, the background.
   - [x] Drawn (2026-12-25): Ash Cub, Tarling, Coal Beetle and the 10 bosses (beasts-ember.js), each with something of its own: Ash Nose with a red scarf, Black Bubble in its pot, Furnace Wing as a flying stove, Anvil as an anvil that walks, The Smoulder out of a camp fire, Burning Pitch in a barrel, The Red Swarm above its small bats, Iron Shell with a helmet and a lance, Nine Embers with nine tails, The Cinder Stag with burning antlers
   - [x] The wood at dusk (ember.js): burnt trees that still glow, kilns, fire baskets, sparks on the wind
   - [x] Everybody breathes, crouches, stretches into a strike and gives way when hit (life.js)
   - [x] The old drawings and the paper puppets are gone; only the Drowned Bell is still one, until part 5
5. **The town and the raid:** all buildings with their levels, ground, walls and paths, the Drowned Bell and its hall.
   - [x] Drawn (2026-12-25): all 14 kinds of buildings, five levels each for the ones that work, the ruin of the Boss Gate and the scaffold (town.js, made with the tools in town-kit.js). Buildings for later are paler and have no light
   - [x] The land (land.js): a clearing between woods and fields, with a road from the gate out into the world, because attackers come by land (owner). Paths find their way from the hall to every building by themselves, also after something was moved. Walls join, with small towers at corners and ends
   - [x] The Drowned Bell (beast-bell.js) in all poses, with its shell and broken open, and the sunken hall (hall.js). No paper puppet is left
   - [x] The bar over a hero in the fight is only there below half HP (owner). The display under the fight always shows it
   - Measured: the picture of the kingdom is drawn again only when something changes, no longer every second of a long upgrade
6. **Menus:** login, fight screen, Heroes, Bag, Map, Upgrades, Kingdom. Frames, buttons, bars, and icons for gear, passives and the menu. Text stays large and easy to read.

Until all parts are done, old and new stand next to each other in some places. That is the price for being able to play each part early.

## What moves because of this
- What was left in step 18 (something of its own for every boss, backgrounds, icons) is done here, in the new style.
- The new skills of step 14 and the Shadow Twin come after part 2, so nothing has to be drawn twice.
- The desert, the monk and everybody after them are drawn in the new style from the start.

## Check for every part
Every pose on one sheet, the limb test, all tests, a real boss fight at 320, 390, 568 and 1280 wide, speed and picture memory, then the checker.
