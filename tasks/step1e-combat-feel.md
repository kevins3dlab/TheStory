# Step 1e: More action, clearer skills, cooler look
Status: all three parts are built, 2026-12-23. Still to do: a check on a real phone, and the owner's verdict on the polished art. The first try at part 3 (tall heroes) was turned down.
Goal: fights feel busy, every skill is recognisable at a glance, and the squad looks cool instead of only cute.

## Requested by the owner (2026-12-23)
- More enemies per stage section. Fights feel short and there is too little action.
- More attack animation, a little flashy but less than big online games. Skills must be easy to tell apart.
- More serious, cooler character models.
- Gear, because only levels and skills matter now. Gear is step 2.

## Measured before the change
Stages 1 and 2: 36 monsters in 130 seconds, and an enemy in reach for only 73 of them. Most fights have 1 or 2 monsters.

## Proposed plan
1. More action
   - Groups of 4 to 8 monsters that arrive in small waves, so the next ones come before the last are beaten.
   - Shorter walks between fights. Aim for an enemy in reach at least 80% of the time.
   - Each monster is weaker and gives less, so a stage lasts about 90 seconds and total EXP and gold stay close to now.
   - Area skills become worth choosing. Difficulty is checked again by simulation, keeping stage 5 a struggle.
2. Skills you can tell apart
   - Each of the 18 skills gets its own shape, colour and motion, for example a wide golden arc for Wide Sweep and a falling star for Falling Star.
   - A wind-up pose before a skill, a short impact, and a small screen shake only for the biggest ones.
   - Skill icons with cooldowns under each hero, lighting up when used.
   - Effects never hide heroes, monsters or HP bars. Follows the "reduce motion" setting.
3. Cooler look: small but powerful (owner, 2026-12-23)
   - Keep the heroes at their current size and cuteness: big heads, small bodies. Not tall, not adult.
   - Make them look cooler: determined eyes, sharper hair and helmets, better outfits and weapons, shading and glowing accents. Small, but clearly strong.
   - Monsters must stop looking like a child drew them: cartoonish but serious. Solid shapes, shading, texture, claws, horns and good faces. Bosses look big and dangerous.
   - The owner sent pictures of another game as a mood only. Nothing is copied from them: no characters, monsters, poses or outfits, and the pictures are not kept in this repo.
   - The owner saw a side-by-side of old and new and said to polish it and put it in the game.
   - Polished: each hero has a face of their own (stern fighter, calm mage, sly archer), the archer aims high with three arrows for a skill, Mossling is a mossy boulder with a glowing lure, Old Stump's moss hangs in clumps, fallen heroes sit up more, and monsters have less small detail so a crowd stays readable.
   - The art is in src/ui/sprites.js.
   - A skill has a pose of its own instead of the normal attack swing. Shots and Warm Glow start at the bow and the staff.
   - Measured with 8 monsters on the owner's PC: drawing one frame takes the same time as with the old art, about 0.7 ms, and about 3 ms on a sharp screen with the processor slowed 4 times. Not measured on a real phone.

All art stays our own and drawn in code.

## Done when
- The numbers above are met in simulation and all tests pass.
- The owner can name the skill being used without reading its label.
- Runs smoothly with 8 monsters and effects, also on a phone.
