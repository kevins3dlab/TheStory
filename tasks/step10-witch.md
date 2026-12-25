# Step 10: The witch
Status: done. Live since 2026-12-25.
Goal: a hero who fights with little helpers and poison. She fits into teams without a fighter, because her helpers can stand in front.

The final numbers are in src/data (classes, skills, passives, helpers, effects).

## Who she is
- Joins after stage 1-10, where the rogue used to come. In Rare gear, one level under the weakest in the squad.
- Dark green and violet, a crooked hat with glowing mushrooms, a bubbling flask on her belt. Cute, but nobody to joke with. Clearly different from the mage: bent and wild instead of tall and tidy.
- Mid range, little HP. A weapon of her own: a crooked branch.
- Her helpers are **toadlings**: small, chunky toads with glowing backs.

## Passive: Slow Venom
- Every hit by the witch and her helpers adds one poison, up to 10. It lasts 10 seconds, and every new one starts the time again (the rule for everything that adds up).
- Weak alone, strong when it is full.
- **When a poisoned monster falls, half of its poison jumps to the two closest.** So it is best against groups, and bleeding stays the best against one strong monster.
- On a chilled or frozen monster it works 50% faster. That makes witch and mage a team.

## Skills
| Skill | From level | What it does |
|---|---|---|
| Call Toadlings | 1 | Two toadlings fight along for 12 seconds. Monsters attack them too. |
| Bubbling Brew | 6 | A flask bursts over a group: damage and 2 poison each. |
| Heavy Hex | 12 | A monster does 25% less damage for 6 seconds. Works on bosses. |
| Boil Over | 20 | All poison on a monster goes off at once. Half of it stays. |
| Old Croaker | 30 | A giant toad jumps in, hits a whole group and stays for 10 seconds as a wall. |

Strong hit: **Thorn Spit**, one sharp shot.

## Rules for helpers
- They have a part of her HP and attack, so her gear makes them better too.
- They walk with the squad, choose the closest monster, and are gone when their time is up, when they fall, or when the stage starts again. If the witch falls, they finish their time.
- They are not heroes: no EXP, no gear, no healing by the mage. When all three heroes are down, the try is lost, helpers or not.
- At most three at once, so a phone screen stays readable. They have a small HP bar.
- The rules are written so that the pet of the hunter and the warriors of the kingdom can be built on them later.

## What you see
- A green drop with a counter ("7x") above the HP bar, next to the others. A purple eye for the hex.
- Green puffs that jump from a fallen monster to the next ones.

## Parts
1. Rules for helpers and poison, with tests.
2. The witch, toadlings, weapon, icons and effects.
3. Measuring with every squad, then the check, then live.

## What to watch
- Poison, bleeding and cracks together on a boss. If one team runs far ahead, the others get something new.
- Helpers in front could make squads too safe.

Done when: a squad with the witch and without a fighter gets clearly further than such squads today, poison can be seen jumping, she fits into every team, no squad is more than about 20% faster at bosses than the next, bosses are still where a squad gets stuck, level 30 still takes 48 to 72 hours, everything fits at 320 px, all tests pass, and the checker passes it.

## How it turned out
- Two hours of bosses per squad, in fitting gear: rogue, mage and witch win about half of their tries at 2-10 and 3-10. With the archer instead of her it was 2 to 3%. Her best squad is about 10% faster than the best one without her, up to 19% with Old Croaker on the bar (measured before her range went up).
- Level 30 takes 49 to 62 hours with a mixed player. A player who only trains needs 41 to 50, with or without her.
- Her range went from 160 to 185, because she stood right on top of the mage.
- **Still weak:** witch, mage and archer together lose nearly every late boss. More HP for the toads would make fighter, rogue and witch too strong. Look at it again with the hunter and the bonus lines on gear.
- Old Croaker makes most of her squads stronger, but a player has to put it on the bar.
