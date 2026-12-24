# Step 2c: Slower levels and manual skills
Status: built and reviewed, 2026-12-23.
Goal: getting strong takes days, the stages stay a contest, and the player can choose when skills go off.

## Levelling
- Level 30 after 48 to 72 hours of play, by EXP alone. No waiting timers.
- EXP only counts while playing. Nothing is earned while away (owner, 2026-12-23).
- Starting point from simulation: EXP for a level = (25 + 25 x level) x (1 + (level / 4) cubed). Level 10 after about 0.5 h, 20 after 10 h, 30 after 56 h.
- The first 5 levels stay quick, a few minutes.
- Everybody keeps their level, stage, gear and gold. EXP inside a level is kept, and nobody gains or loses a level by the update.
- A stuck squad that only retries wipes about 36 times an hour with this curve alone. Tune the stages so that it feels like a fight: walls at the area bosses, steady progress between them. Compare with a player who goes back after 3 wipes.
- The game must never be impossible: a squad that keeps playing always gets further.
- Report what happens to a squad at level 45 on stage 2-10 with its gear.

## Skills
- Each equipped skill is on Auto or Manual. New skills start on Auto. Set it in Characters.
- Tapping a skill in the fight window uses it as soon as it can be used, for Auto skills too. Tapping again before it goes off takes it back.
- A tapped heal is used even when nobody is badly hurt, but not when everybody is at full HP.
- A tapped skill waits for a target in range and for its cooldown. A fall or a new stage forgets the tap.
- One button in the fight window puts the whole squad on Auto, whatever the single settings are. Turning it off brings the single settings back.
- Icons show ready, recovering, waiting to go off, and Manual, and not by colour alone. At least 44 px to tap on a phone, and usable with a keyboard.
- The simulated player uses Auto, so the balance never needs manual play. Manual play is a bonus.

## Saves
- Save version 4: Auto or Manual for each skill, and the squad button. Older saves start with everything on Auto.

## Numbers
| | Before | Now |
|---|---|---|
| EXP for a level | 25 + 25 x level, from level 10 plus 0.5 x (level - 10) cubed | (25 + 27 x level) x (1 + (level / 4) cubed). Above level 30 the cubed part stays as at level 30 |
| Monsters, each stage | +90% HP, +90% attack | +75% HP, +70% attack |
| On top after stage 4, each stage | x1.05 HP, x1.05 attack | x1.083 HP, x1.036 attack |
| On top after stage 20, each stage | nothing | x1.02 HP, x1.055 attack, x1.055 EXP |
| Stronger bosses (HP, attack) | 1-5: +10%, +15%. 1-10: +25%, +15%. 2-10: +10%, +5%. 3-10: +25%, +10% | 1-5: +15%, +20%. 1-10: +25%, +15%. 2-10 and 3-10: +10% HP |

- In one place each: src/data/levels.js and the end of src/data/monsters.js.
- Monster attack used to outgrow the heroes, so late fights were lost in seconds. Now HP grows faster: a late stage takes about 3 minutes, with falls and returns, instead of 1.6.
- EXP for one level: 5 needs 473, 10 needs 4,904, 20 needs 71,190, 30 needs 353,101, 45 needs 524,365.

## Simulated
Always wearing the best gear found. 72 game hours, 3 runs of luck for each line-up. Steps differ a little in length, as on a real screen.
"Goes back" plays from 2 stages earlier after every 3 wipes in a row. Hours to level 30 are all 3 runs, the rest is the middle one.

| Line-up | Level 30 before | Level 30 now, only retries | Level 30 now, goes back | 2-10 cleared after, before | 2-10 now, only retries | 2-10 now, goes back | Wipes an hour now, retries / goes back |
|---|---|---|---|---|---|---|---|
| Fighter, Mage, Archer | 1.0 h | 64, 68, 65 | 59, 60, 58 | 2.4 h | 28 h | 20 h | 25 / 17 |
| Fighter, Archer, Mage | 1.0 h | 57, 53, 56 | 57, 56, 57 | 2.6 h | 12 h | 14 h | 23 / 17 |
| Mage, Fighter, Archer | 1.0 h | 64, 65, 67 | 59, 58, 58 | 2.4 h | 22 h | 20 h | 25 / 17 |
| Mage, Archer, Fighter | 1.1 h | 65, 64, 67 | 58, 59, 59 | 2.1 h | 23 h | 20 h | 25 / 17 |
| Archer, Fighter, Mage | 1.0 h | 55, 54, 54 | 53, 53, 54 | 1.2 h | 7 h | 7 h | 22 / 16 |
| Archer, Mage, Fighter | 1.0 h | 63, 65, 63 | 58, 57, 58 | 2.5 h | 27 h | 22 h | 26 / 17 |

- All 36 runs reach level 30 in 52.5 to 68.3 hours. Level 5 after 2 to 3 minutes, 10 after 0.5 h, 15 after 3 h, 20 after 10 to 12 h, 25 after 26 to 32 h.
- The new EXP with the old monsters: 36 wipes an hour for only retries, 25 for goes back.
- A patient player, who repeats a stage 2 back until everybody has a new level, wipes 2 times an hour and is level 30 after 48 to 54 h. So training pays.

Time on one stage in minutes, and wipes (middle, most):

| Stage | Only retries | Wipes | Goes back | Wipes |
|---|---|---|---|---|
| 1-1 to 1-4 | 1 to 2 | 0 | 1 to 2 | 0 |
| 1-5 | 9, 15 | 5, 10 | 9, 14 | 3, 6 |
| 1-10 | 63, 81 | 39, 49 | 58, 68 | 23, 26 |
| 2-5 | 91, 180 | 44, 91 | 71, 153 | 23, 49 |
| 2-9 | 125, 336 | 55, 151 | 144, 342 | 42, 106 |
| 2-10 | 316, 762 | 119, 325 | 269, 474 | 74, 143 |
| 3-3 | 530, 1260 | 225, 577 | 376, 1015 | 100, 282 |
| 3-4 | 552, 1700 | 217, 651 | 417, 894 | 107, 246 |

A squad at level 45 on 2-10 with Epic gear of tier 5, 2 runs for each line-up, only retries:

| Stage | Before: cleared after | Now: cleared after | Now: wipes (middle, most) |
|---|---|---|---|
| 2-10 to 3-3 | about 0.2 h | 0.15 h | 0, 2 on each |
| 3-7 | 0.6 h | 1.2 h | 9, 44 |
| 3-8 | 1.1 h | 8.2 h | 168, 185 |
| 3-10 | 2.2 h | 11.1 h (1 to 14.6) | 40, 115 |

- So the first three stages are still easy, 3-4 to 3-7 are a fight, and 3-8 is the wall. Level 46 takes about 10 hours instead of half an hour.

Not quite on target:
- The checker found a faster player: Repeat on for one of the 5 highest cleared stages, and one try at the next stage for every new level. Level 30 after 41 to 47 hours (4 runs), with about 1 wipe in 2 hours. tests/pace.js does not have this player yet.
- A player who only retries still wipes 22 to 26 times an hour. A squad that never leaves a stage it cannot win loses every try, and a try takes about 2.5 minutes. Only longer tries or going back can lower it.
- 3-3 and 3-4 take 6 to 9 hours in the middle and up to 28 at worst. A level takes about 5 hours there.
- After level 30 the walls are longer than a contest should be. In a second run of 200 hours, 1 run for each line-up and player, 3-7 to 3-10 took 7 to 23 hours each in the middle and 39 at worst. All 12 runs cleared 3-10, after 53 to 157 hours.
- The walls are not only at the area bosses: 2-10 is one, but 3-3, 3-4 and 3-7 are as long.
- Archer, Fighter, Mage gets through 2-10 three times as fast as most. With the archer in front the falls are spread out, so somebody is always standing. It was the strongest before too. Not changed here.
- Without any gear a squad clears 2-1 after 62 hours. Slow, but it never stops.

Try it: `npm run pace` takes a few minutes. `node tests/pace.js 24 1` is a quick look, `node tests/pace.js 48 2 45` starts at level 45 on 2-10.

## How it is built
- A tap is hero.wanted, a list in the order of the taps. It is not saved. tapSkill and heroActs in src/rules/combat.js.
- If the first tapped skill cannot be used yet, a later one goes first. A tapped guard waits for a target in range, like every skill that is not a heal.
- "Full HP" for a tapped heal means full as shown, so less than one missing HP does not count.
- Manual is a list of skills for each hero, so taking a skill off and putting it back keeps its setting. setManual in src/rules/team.js.
- The squad button says "Skills: all auto" or "Skills: my settings". The first label, "All auto: off", sounded as if every skill had stopped.
- Marks on a skill button: a dark clock is recovering, M is Manual, a number is a tapped skill that waits (1 goes first).
- Skill buttons are made once and only their contents change. 44 px at 320 px wide in 2 rows of 2, 48 px and up to 4 in a row where there is room.
- The old game cannot read version 4 saves. Stop the server and copy the users folder before the first start, to be able to go back.

## Not here
Chest, new classes, kingdom.

## Done when
- The targets hold in simulation for all 6 line-ups, and the numbers are written here.
- Old saves load unchanged. All tests pass, and the checker passes it.
