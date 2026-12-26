# Design notes

## Squad and combat
- Classes: melee fighter, archer, mage (healer and damage), the rogue (all four from the start, and all of them fight), the witch, who joins after 1-5, the hunter, who joins after 1-10, the berserker, who joins after 2-3, the monk, who joins after 2-5, and the Chanter, who joins after 2-7 (the first four of them within about the first hour and a half of play; owner, 2026-12-25). Levels to 60; skills unlock by level.
- Four fight, the others wait on the bench with half of the EXP. A weapon for the bench drops half as often as one for the squad, so early joiners do not make useful finds rarer (2026-12-25). A squad hero 3 or more levels behind the best one there gets double EXP (step 3).
- Critical hits do double damage. The rogue's also heal, with a limit for each hit and for each second.
- Rage: the less HP the berserker has, the harder the hits, up to 80% more. Blood Thirst gives a part of all damage back as HP, also with a limit for each second.
- Every class has a passive, a talent that is always on (step 6): Shield Wall, Overflow, Piercing, Open Wounds, Slow Venom, Hunting Together, Blood Thirst and Off Balance. A second one comes at level 14 (steps 14, 32 and 33): Bodyguard, Steady Eye, Shadow Twin, Red Harvest, Bad Luck, Easy Prey, Flowing Hands and Last Note. The mage gets one with the change to fire and ice. Four are learned at level 10, Slow Venom, Hunting Together, Blood Thirst and Off Balance are there from the start. The level decides, so nothing is saved. Numbers: src/data/passives.js.
  - A small round picture beside the name on the plate shows it. It cannot be pressed. The words are on the Passives tab.
  - Shield Wall is not the "less damage" of the shoes: shoes take a part of every hit, the shield only takes some hits. In the game the word block is not used for either.
  - Shield Wall gives back a part of the missing HP. So a fighter without a healer gets a lot from it, and one with a healer stays mortal.
- Close-up heroes stand behind each other and strike past the ones in front, so nobody is hidden for long. After a fall two can stand close together for a few seconds.
- What works together (step 14, part 1): Stand Firm stores damage for a shock wave, shields of light burst, marks and hexes jump on when a monster falls, Roar pulls, Red Storm lasts longer with less HP, a shadow repeats the rogue's hits, and toadlings burst into poison. Rules: src/rules/pairs.js and rules/combat.js.
- Helpers (step 10): the witch calls toads who fight along for a while, at most three at once. They have a part of her HP and attack. Monsters attack whoever is closest, helpers too. They are not heroes: no EXP, gear or healing, and a try is lost when all heroes are down. Numbers: src/data/helpers.js, rules: src/rules/helpers.js, also meant for later helpers.
- Pet (step 12): Burr the badger belongs to the hunter. A helper that stays, does not count towards the three, and comes back 10 seconds after a fall. Its bites leave a scent, and the next bolt there does 40% more.
- Ice for two (step 12): a normal monster cannot be frozen again for 3 seconds after it thaws, so mage and hunter together cannot hold it for ever. By itself the hunter only freezes what is not in ice already.
- Off Balance (step 15): the monk fights with fists: punch, punch, kick, and the kick puts a ring under a normal monster. So does a daze by a friend. With 5 rings it topples and lies there for 2 seconds. Then comes **one shared break**: for 2.5 seconds after everything that still held it, no ring, daze, ice, net or pin takes hold. So nobody is held for ever. Without the monk nothing topples, and fights go exactly as before. On a boss a ring fills a part of the stagger bar instead. The monk fills that bar best and pays with less damage. Measured with all 70 squads: at the level of the boss squads with the monk win a little less often than the others, 3 levels later nearly all win, and boss fights take a few percent longer. Numbers: TOPPLE in src/data/effects.js, src/data/passives.js.
- Chants (step 29): while the Chanter stands, one chant always sounds for the four heroes: Wind (attacks 20% faster), Ember (15% more damage) or Stone (30% less damage taken). Every skill of the squad is a beat, and 8 beats make the chant twice as strong for 5 seconds. Only a cast is a beat, and each way of the Flying Fans that hits. Echoes and rings are none, so nothing goes round in a circle. No healing. Rules: src/rules/chant.js, numbers: src/data/passives.js.
- Damage meter (step 40): every event with damage to a monster says who did it, with what, and how much was really taken (`dealt`, see the top of src/rules/combat.js). src/rules/meter.js only adds that up, so it can never change a fight. Per second means seconds with a monster on the road. Screen: src/ui/meter-panel.js. Nothing is saved but open or closed, on the device.
- Poison (step 10): every hit by the witch and her helpers adds one, up to 10. When the monster falls, half of it jumps to the two closest. It works faster on ice. Rules: src/rules/poison.js.
- 4 places on the skill bar of each hero, and 7 skills to choose from, one of them from level 1.
- Every class also has a strong hit, such as Heavy Swing. It is a part of the automatic attacks, also on Manual, and never on the skill bar: nothing there may feel like the normal attack (step 4).
- Team page: pick class for slot 1st, 2nd, 3rd (starting line-up). Classes unlock, not bought.
- Each class attacks from its own range: melee up close, mage mid, archer far.
- Characters never move backwards. Monsters can walk into them; they keep attacking.
- The button in the fight window puts the squad's skills on Auto or Manual. On Manual every skill waits for a tap. On Auto they go off by themselves, except single skills kept on Manual on the hero's page. Tapping a skill uses it as soon as it can (step 2c, button changed in 2d).
- Death: cute, sad fall sprite, countdown (start at 8s), then walk back in from the left. All down: stage restarts.
- Auto mode now. Later: control the main character, others follow.

## Difficulty (owner, 2026-12-23)
- Finishing a stage is never guaranteed. Monsters should outgrow the squad until gear, skills or levels improve.
- The struggle belongs to the boss (owner, 2026-12-24). A squad that fits the stage gets through the normal fights without falling all the time, and then the boss is the wall: come back with better levels, gear or skills. Measured with the passives at level 22 in Rare gear: every lost try on 2-10 and 3-1 is lost at the boss, and falls in normal fights went from about 130 to 26 an hour on 2-10 for a squad without a healer.
- **Falling is not the goal, also not at the end of the game** (owner, 2026-12-25). Late content stays hard, but the answer is the right team, gear and setup for it. Whoever brings that should get through without falling. Whoever brings the wrong setup gets stuck.
- Players should struggle, stall, replay earlier stages to get stronger, then break through. Stage 5 in step 1 felt like a good struggle.
- Level 30 takes 48 to 72 hours of play, by EXP alone. Measured with every chest opened: 48 to 63 hours, 45 to 50 for a player who trains after every wall, and 39 to 44 for one who farms the best cleared stage with Repeat on (step 2d). Late fights are long, not suddenly deadly: monster HP grows faster than attack.
- Measured after the passives (step 6): 50 to 60 hours for normal play with every chest opened. No squad should get clearly slower by an update like this, also not one without a fighter, so builds stay varied. (On 3-10 with the best gear, the berserker with fighter and mage is about 9% slower.) Monsters after 1-4 have a little more HP. A chest takes about 16 minutes to fill now, because the squad gets to later stages sooner, where fights are longer.
- **Every hero has an ultimate** from level 15 (step 23), one at a time in the squad. **Its bar fills by fighting**, not by a timer: slowly for everybody, faster for skills, beaten monsters and the job of the class (the fighter takes hits, the mage heals, the archer hits marked monsters...), and with a chunk for the whole squad when a boss is knocked down or its big moment is stopped. It counts what heroes do, never how much damage it was, so better gear does not fill it faster. Usually 40 to 55 seconds, never under about 35 without big moments. A single boss gets all of it. Bosses and monsters after 2-6 have more HP for it. Measured on whole stages with all 35 squads: at the level of the boss about half of the tries are won, 3 levels later nearly all, and boss fights last about as long as before. Numbers: src/data/ultimates.js.
- **Big numbers stay** (owner, 2026-12-25). When heroes get something new, the HP of bosses and monsters pay for it, not the skills. The first area stays as it is.
- Check stall points by simulation whenever gear, EXP or monster numbers change.

## Screens
- One bar with six places: Fight, Heroes, Bag, Map, Kingdom, More. At the bottom on a phone, at the side on a wide screen. Built in step 4, Kingdom added in step 8.
  - Every page covers the fight, which goes on at full speed but is not drawn. A strip at the top shows the stage and the squad's HP.
  - Fight, Escape and the back button close a page. Small marks show what needs attention.
  - A button for something new only comes when there is something behind it.
- Fight: stage name, wave gauge ending in boss, HP and EXP bars, skill bars, Auto or Manual, repeat, chest and news. It fits on a phone from 320 px wide without scrolling.
- Heroes: the squad with its four places (4th, 3rd, 2nd, 1st from left to right, as they walk in the fight), then the bench as a grid of small portraits, then dark shapes for heroes who can still be earned. A tap opens the page of one hero with tabs: Gear, Skills, Passives, and later Look.
- Rerolls: Current and New next to each other, with Keep current and Take new buttons.
- Combine: 9 of one tier make 1 of the next (8 tiers). Items show tier number and rank border.
- Dismantle: like Combine, deletes items for gold.
- Upgrades (gold): bag space, gear drop rate, gold rate. No skill slots: every hero has all 4 (owner, 2026-12-24).
  - One row per upgrade, with a button for each step. Bought steps are lit, the next one can be bought, later ones are locked.
  - Bag space grows one slot at a time with a progress bar (reference: up to 256).
  - Gear drop rate and bonus gold grow in 5% steps (reference: up to 30%).
  - Right side: a summary of upgrades owned, then the price and details of the clicked upgrade, and a Buy button.
  - The drop rate bought here counts towards the same highest value of +100% as the one on accessories (docs/BUILDS.md).
  - A page of its own, opened from the More page, in our own look.
- Map: Normal and Chaos modes, 3 areas of 10 stages, stage 10 is a boss. Stages are named area-stage, such as 2-7.
  - Built in step 2b, the rewards of the stages in step 39 (tasks/step39-stage-rewards.md). Chaos mode is not built. Areas: Lantern Road, Sunken Meadow, Ember Wood.
  - A winding path of numbered stages, one area at a time. Shows cleared, next and locked stages, and each first-clear reward.
  - Side panel: selected stage, best clear time, highest stage cleared, and an Enter button that is disabled for locked stages.
  - Any cleared stage can be replayed.
- Monsters and bosses (step 13, part 1): fights are written by job (small, thick, fast, armored, boss). src/data/areas.js says who does each job in an area, always with the same numbers, so the small fights stay as hard as they were. src/data/bosses.js has the 30 bosses, one for each stage, and the numbers of their tricks. Rules: src/rules/tricks.js.
  - Tricks: quick, armor, slam, calls, rage, mend, hide and heat. Each asks for an effect, never for one certain hero. The Map page says what helps.
  - A boss with a trick that makes it harder has less HP or attack in return. How hard each boss is in the end is set stage by stage (BOSS_ATK in src/data/monsters.js), so they only get harder. Level 30 takes about 60 hours.
  - Every boss of a stage has a level, shown on the Map page and next to its HP bar (step 17). Each level a hero is above it makes its hits 20% weaker, up to 8 levels, and each level below makes them stronger, up to 4. So farming pays off: a struggle at first, later nobody falls.
  - Stagger bar (step 17): every hit on a boss fills it, and dazes, ice, cracks and strong hits fill more. Full: the boss is down for 5 seconds, its trick stops, and it takes 30% more damage. Each time the bar needs more. The Drowned Bell has it too. Numbers: src/data/stagger.js, rules: src/rules/stagger.js.
  - A slam works like the bell of the raid, with the same rules (src/rules/windup.js): a daze or ice stops it, and on Auto ice goes off for it at once.
  - Called ones give EXP and drops like others and must be beaten before the stage ends. Those of Bogmaw give nothing, or it would pay to leave it alone. Calling and mending have an end, so no fight goes on for ever.
- Kingdom: small and real (step 11, part 1). Five buildings work, with levels 1 to 5: Lantern Hall, Lumber Camp, Stone Quarry, Storehouse and the Boss Gate, which has to be built first. The others can be moved and are marked "Later". Costs, times and texts: src/data/kingdom.js, rules: src/rules/kingdom.js.
  - The hall limits the others and needs only wood, stone and gold itself. The size of the Storehouse slows down whoever only upgrades the hall.
  - Camps work only while the game is played, upgrades go on while away. Finish times use the clock of the server.
  - Workers (step 34): each does one upgrade at a time. Everybody has one, and hires a second (Lantern Hall level 3, 25,000 gold). Two are the most. WORKERS in src/data/kingdom.js.
  - Measured with all 14 parts of the kingdom, without camp raids: the hall is at level 3 after 1 to 2 hours of play, everything at level 5 after about a week: 7 days for somebody who plays 10 hours a day, 9 days with 6 hours, 11 with 4. The work on level 4 takes 2 hours and on level 5 10 hours (towers 1.5 and 7).
  - Own defence (step 24, part 3): three Watchtowers, two Ember Cannons and the wall, five levels each, never above the Lantern Hall. The outer 2 places of the land stay free for attackers. Test my kingdom: your own army against your own kingdom, it costs, brings and breaks nothing. Numbers: OWN_LEVELS in src/data/siege.js, tested by tests/defence-balance.test.js.
  - In a raid every hero has two skills and the ultimate (step 27). On Auto the two come one after the other, never at once.
- Boss raid (step 11, part 2): the Drowned Bell, five levels, opened by the level of the Boss Gate. Numbers: src/data/raids.js, rules: src/rules/raid.js, the armor of the shell: src/rules/effects.js.
  - It rings after a warning of 3 seconds: a daze or ice stops it. The wave hits everybody and puts on a shell of armor. Three cracks break it, and poison and bleeding go through.
  - Auto uses skills as in the stages, so it stops some of the ringing by luck. Playing by hand, or keeping one daze on Manual, is the better way.
  - The boss has the level its raid is made for and hits heroes below that harder, like a stage boss. At that level about 7 of 10 squads or more win on Auto, played by hand it goes without a fall, and 5 levels below hardly anybody wins.
  - The stage waits and is not touched. A raid gives no EXP, no drops and nothing for the chest, only its reward. Loading the page during a raid goes back to the stage.
  - The full reward comes once for every hour of play. With a full bag the item waits and is saved.
- Fight window extras: a short message for each drop, bag button showing used and total space, bag shows how many drops of each gear type.
- Chest: a gauge that fills while fighting, then becomes a button. Pressing it drops a chest in front of the squad, who break it for EXP and one item.
  - Built in step 2d: full after 260 monsters, a fifth of their EXP for every hero, an item with the odds of a boss. It never opens by itself.
- Keep fight effects readable. Do not cover the heroes, HP bars or monsters.
- No skill names over the heroes' heads (owner, 2026-12-24). The icons and effects show what went off.
- Coin shop: two tabs, prices, limited stock. Proposed: outfits and small boosts (not yet agreed).

## Gear
- Slots: weapon, hat, gloves, shoes. Ranks: Rare, Epic, Unique, Legendary.
- Dismantle gold by tier 1-8 (starting values, tune later):
  20, 100, 500, 2500, 12500, 62500, 312500, 1562500

## Build order
1. Layout, team page, 3 classes with ranges, 4 slots, simple sprites, fall and revive
2. Gear, bag, rerolls, combine, dismantle
3. Upgrades, map, saving
4. Chaos mode, chests, coin shop

## Builds (owner's direction, 2026-12-23, not planned in detail yet)
- Heroes get passives, and later a passive tree each, so two players can have a very different rogue. Builds may get wild: lots of damage, lots of healing.
- Dungeons to grind for gear and materials, which feed the builds.
- Very strong bosses at the end of the game, as the test for a build.
- The kingdom stays the main game later on (docs/KINGDOM.md). The heroes built here fight there.
- Every kind of healing by damage has a limit for each second, or one good build ends all difficulty.
- All names, trees and effects are our own.

## Order of the next steps (owner, 2026-12-23)
1. Rogue, then berserker (tasks/step3-rogue-berserker.md).
2. One passive for each hero (tasks/step6-passives.md).
3. Armor types, so a drop does not fit everybody (owner, 2026-12-24). Three families: heavy for fighter and berserker, light for rogue and archer, cloth for the mage. Before the new look, so every item is only drawn once. See "Armor and bonus stats".
4. A new look, see below.
5. A small passive tree for each hero, dungeons with materials, very strong end bosses, and then the kingdom.

## Armor and bonus stats (owner, 2026-12-24)
Built (step 30, part 1): bonus lines, four special lines and the three families. All numbers are in src/data/gear-lines.js. An item only keeps which lines it has and how good each roll is, so numbers can change later without touching a save. Still to come: a build for each hero and the hunt (part 2). The points below are the direction.

Built (step 35): three glow lines on every item, above the bonus stats, and rerolls for both. The four special lines are glow lines now. Prices, chances and strength are in src/data/reroll.js. The server rolls and signs the item (server/rolls.js), because a page could be changed to always be lucky. Monsters, bosses, camps and the towers of the kingdom got more HP for it, measured so that fights take as long and are won as often as before; no skill got weaker.
- Each family leans one way: heavy to HP and blocking, light to speed and critical hits, cloth to healing and stronger skills.
- Items also roll random bonus stats. Heavy can roll attack and critical hits too, so a berserker gets something out of it, and a fighter can be a tank, a damage dealer or a mix.
- Every family can roll every kind of bonus: tank, damage or control. It only leans one way, so a tanky mage or a bleeding rogue is possible.
- Effects come in a few at a time, so each can be balanced. First bleed, freeze and armor break. Buffs for the squad after that.
- Bosses resist freeze, more with every time it works, or the hardest fights are won standing still.
- An effect must be easy to see on the monster without more text on the screen.
- A higher rank rolls more bonus stats. Rerolls (see Screens) then have a purpose: change one bonus and keep the rest.
- One number no longer says which item is best, so every hero gets a build with two drop-downs (owner's idea): a goal (damage, tank, support) and an effect (none, bleed, freeze, armor break, later poison and lightning).
  - The build is saved for each hero. The bag shows items that fit it first, marked as a match.
  - "Wear best" follows the build and shows what changes before it is done. A switch for wearing better gear by itself, for idle play, is off at first.
  - Two drop-downs, not three: an item has only a few bonuses, so a third choice would hardly change the order, and it has to fit a phone.
  - "Dismantle weaker gear" never takes an item with rare bonuses, or one that fits a hero's build, without asking.
- Every effect needs a job of its own. Bleed: damage over time from heavy hits. Poison: weak at first, stacks up and spreads when a monster falls. Lightning: jumps to the next monster. Freeze: stops. Armor break: takes armor away. Mark: more damage, but armor still holds some of it back.
- Effects work together, so every hero fits into any team (owner, 2026-12-24). A team that falls behind gets a new way to work together. The best team is not pulled down.
- Healing by damage keeps its limit for each second, whatever the gear says.
- Gear that players already have is changed over, not lost.

## Look (owner's direction, 2026-12-23, not planned in detail yet)
- For kids and adults: still cute and chunky, but more serious than today.
- Shapes stay simple, so they can be read on a phone. The serious side comes from darker light, worn metal and cloth, scarier monsters and bosses, and heavier skill effects.
- Dungeons get their own mood: deep shadows, and the lantern as the main light.
- The menus change with it: landing page, buttons, Heroes, Bag and Map look like part of the game world, with the same materials and light as the fight. Text stays easy to read, and it still works on a phone and with a keyboard.
- The kingdom has to fit the same look: solid, friendly buildings with weight.
- The body of a hero can be seen nearly all the time (owner, 2026-12-24). Every weapon is held by an arm that can be followed from the shoulder to the hand, in every frame of an attack. Only the biggest skills may hide the body for a moment, with their light. Check all heroes for it.
- First one sample scene, shown next to today's. Only after the owner's OK is everything redrawn.
- Other games are only a mood. Nothing is copied, and no pictures from them come into the repo.

## Later ideas
Healer, summoner, more dungeons, endless tower, hosting for friends.
