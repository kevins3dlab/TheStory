# Step 2c: Slower levels and manual skills
Status: approved by the owner, 2026-12-23. Starts when the stage map (step 2b) has passed its review.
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

## Not here
Chest, new classes, kingdom.

## Done when
- The targets hold in simulation for all 6 line-ups, and the numbers are written here.
- Old saves load unchanged. All tests pass, and the checker passes it.
