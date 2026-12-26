# Step 43: a build for every hero, and Wear best follows it
Owner's idea, in DESIGN.md "Armor and bonus stats", approved 2026-12-26.

## What the player gets
- On every hero two drop-downs: a **goal** (damage, tank, support) and an **effect** (none, bleed, freeze, armor break, poison). Only goals and effects the class can use are offered. The start is what suits the class, so nobody has to touch it.
- **Wear best** wears the best set for that build. Everything counts: tier, rank, lanterns, bonus lines, glow lines, armor family and its set, accessories.
- Every find and every item in the bag shows whether it is better for the build of a hero, with the same score everywhere (bag, reveal of finds, info card, filter where it asks "better?"). A short line says why ("better for your bleed build: more bleeding").
- The build is shown next to the name of the hero. It never changes a skill or a number by itself: it only sorts gear.

## Rules for the build
- The weights are data (src/data/builds.js), the score is a rule (src/rules/builds.js). Measured, not guessed: for a few squads, Wear best for damage does the most damage on a boss, tank lives longest, support heals or strengthens the most, and an effect build beats "none" for a class made for it.
- An odd or old value in the save becomes the start value. Save version 32 (step 42 changes the save in the same version). The cheat check does not mind it.
- Locks, sets and "keep what is better in the bag" work as before. Works at 1280, 844x390, 390 and 320.
