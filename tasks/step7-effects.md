# Step 7: Effects that work together
Status: OK from the owner (2026-12-24), being built.
Goal: skills leave something behind on a monster that other skills can use. Every hero fits into any team and finds something to play with there.

These are the measured numbers. They are in src/data/effects.js and src/data/skills.js.

## Part A: armor, armor break and the mark
**Armor** is new: it takes away a part of every hit. A boss has 25%, a Bramblehog 15%, small monsters none. Bosses get less HP in return, so a team without armor break needs about as long as today.

**Armor break** takes armor away: each crack removes 5 points, up to 5 cracks, never below zero. Cracks last 10 seconds, and every new one starts the time again for all.

| Hero | Skill | From level | Cracks |
|---|---|---|---|
| Fighter | Shield Bump | 1 | 2 |
| Rogue | Weak Spot | 1 | 1 |
| Berserker | Reckless Blow | 20 | 2, because it costs HP and comes less often |

**The mark** of the archer: Pinning Shot (level 8) marks a monster for 8 seconds. It takes 20% more damage from the whole squad. It does not add up.

They work together, because armor still holds back a part of the extra damage. A hit of 100 on a boss:

| | Not marked | Marked |
|---|---|---|
| Full armor | 75 | 90 |
| Armor gone | 100 | 120 |

**Effects last longer** (owner, 2026-12-24): a player should be able to build up all 5 and enjoy them. Everything that adds up follows one rule: it lasts 10 seconds, and every new one starts the time again for all. So bleeding goes from 4 to 10 seconds. Its damage per second is measured anew: 5 wounds on a boss should feel strong, but not make the rogue a must. The mark lasts 8 seconds, a bit less than the wait for the skill, so timing still matters. Freeze stays short, because it stops monsters.

## Part B: freeze and shatter
**Freeze:** Frost Nap of the mage (level 12) freezes normal monsters for 3 seconds (today a daze of 2). A boss is only chilled: it walks and attacks 40% slower for 8 seconds, instead of standing still for 2.

**Shatter:** the next big hit bursts the ice and hurts everything close by for 100% of that hit once more. A chilled boss takes one such burst for each chill.
- **The mage can do it alone:** Spark Ring (level 6, now every 6 seconds) and Falling Star (level 30) burst ice. On Auto the mage freezes first.
- So do Long Shot (archer), Weak Spot (rogue) and Reckless Blow (berserker).
- Every freeze bursts once. The monster stays dazed for the rest of the time, so nobody loses safety by it, also on Auto.

## A taste early on
The early levels should already show how heroes work together (owner, 2026-12-24). So two skills change places with another one, and no hero waits longer for something new:
- Archer: Pinning Shot at level 8 (was 14), Arrow Rain at 14 (was 8).
- Mage: Frost Nap at level 12 (was 20) and every 12 seconds (was 15), because Lantern Circle now comes at 20 (was 12).

## What each hero brings
| Hero | Brings | Uses |
|---|---|---|
| Fighter | cracks | marks and cracks of others |
| Mage | ice, and bursts it too | cracks and marks make the bursts bigger |
| Archer | the mark | ice, cracks |
| Rogue | cracks, bleeding | ice; wounds are bigger on a marked or cracked monster |
| Berserker | cracks | ice; more damage also means more HP back |

## Also in this update
- **The rogue is there from the start** (testers, 2026-12-24), on the bench, level 1, without gear.
- **The rogue dodges 30% of all hits.** Squads with archer and rogue lost about 40% more tries than fighter, mage and archer. Now about 25%. A dodge for the archer as well made the first squad too strong without gear.

## Rules that keep it fair
- **If a team falls behind, it is lifted. The best team is not pulled down.** A gap of more than about 20% shows who needs help.
- A crack or a mark counts from the next hit on.
- Wounds are worked out from the damage that got through. Cracks and marks do not count a second time while it bleeds.
- One skill may burst several monsters, but each monster takes only one burst from it. A burst never sets off another one.
- An arrow that flies on (Piercing) meets the armor of the monster it hits. It does not mark.
- The chest has no armor and cannot be marked or frozen.
- Nothing new is saved. On Manual a player can put mark, cracks and big hits together at the right moment.

## What you see
- Above the HP bar, next to the red drop: a cracked shield with a counter ("3x"), a target sign for the mark, a snowflake for chilled.
- A short flash of a crack with flying splinters when the armor cracks, then only the small shield with the counter (owner, 2026-12-24: no cracks that stay on the body). A glowing ring for the mark.
- Blocks of ice that burst with big numbers. A chilled boss turns blue.
- The texts of the skills say what they do, with real numbers.

## How it is built
Part A first, then part B. Each gets rules with tests, icons and effects, measuring, a check, and goes live on its own. So it is clear which part changed the balance.

## What to watch
- Everybody gets stronger, so monsters may need a little more HP. The boss stays the wall.
- Fighter and mage are the strongest pair already. Shatter must not widen that gap.
- The squad heal of the mage now comes at level 20. Levels 12 to 20 must not become much harder by that.

Not here: poison (with the witch: spreads when a monster falls, and ticks faster on a chilled monster), a second hero with freeze (the hunter), raid bosses with thick armor, the stagger bar, effects from gear.

Done when: every effect is easy to see on a phone, mark and armor break together beat a boss clearly faster than either alone, the mage can shatter without help, every squad of three gets something from it, bosses are still where a squad gets stuck, level 30 still takes 48 to 72 hours of normal play, everything fits at 320 px, all tests pass, and the checker passes it.
