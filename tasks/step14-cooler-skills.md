# Step 14: Cooler skills, and two more for every hero
Status: part 1 and the ultimates (step 23) are done. Part 2, the skills at level 16, is built and drawn too (2026-12-25). Part 3, the skills at level 26: the rules are built (2026-12-25), the drawings are next.
Goal: every hero gets what makes the hunter so much fun: parts that work together, and a moment that feels powerful.

All names and numbers are first guesses. Measuring decides.

## Is one or two more skills too much?
No. Four places on the bar stay, so a fight gets no fuller. With 5 skills there are 5 ways to fill the bar, with 7 there are 35. That is where builds start.
- The new ones come at levels 16 and 26, so there is a real choice early on.
- They only make sense if they play differently. A second skill that is just "more damage" does not count.

## Why the hunter feels good
Burr bites, the paw appears, the next bolt hits harder, and now both get HP back. One thing sets up the next, and you see it. The witch (poison, then Boil Over) and the rogue (critical hits, then bleeding) have that too. The fighter, the mage, the archer and the berserker have too many skills that only hit.

## The idea for each hero
| Hero | What works together (changes to skills there are) | New at 16 | New at 26 |
|---|---|---|---|
| Fighter | Stand Firm stores what it blocks. The next Wide Sweep or Ground Shaker lets it out as a shock wave. | **Shield Throw:** bounces between 3 monsters, a crack each | **Lantern Banner:** planted for 8 s, friends near it take less damage |
| Mage | A shield of light bursts when it runs out and hurts what is close. | **Ice Lantern:** hangs over the road and slows whatever comes near | **Ember Rain:** burning ground for some seconds |
| Archer | When a marked monster falls, the mark jumps on. Firefly Volley flies to marked ones. | **Net Arrow:** holds a small group in place | **Whistling Arrow:** sticks, collects damage for 3 s, then blows up |
| Rogue | **Shadow Twin** as a passive, see below. The first hit out of the Smoke Cloak is critical and opens two wounds. | **Fan of Knives:** a wound on a whole group | **Trade Places:** the rogue and the shadow swap, and both cut whoever stands between them |
| Berserker | Roar pulls monsters in. Red Storm spins longer the more HP is missing. | **Leap:** jumps into the middle of a group and dazes it | **Blood Oath:** for 6 s much faster, but no healing except by hitting |
| Witch | Toadlings burst into poison when they go. A hex jumps on when the monster falls. | **Small and Green:** turns a normal monster into a frog for 4 s, a boss is weakened | **Swamp:** ground that slows and poisons |
| Hunter | Works well already. | **Net Snare:** pulls a group together over the trap | **Good Badger:** Burr holds one monster down, a boss gets slower |

**Shadow Twin is a passive** (owner, 2026-12-25: a buff should not take up a skill place). Proposed: the shadow is always there and repeats every cut a moment later, for about a quarter of the damage. Smoke Cloak makes it solid for 4 seconds, and then it hits nearly as hard as the rogue. So it needs no place on the bar and still has a big moment. The rogue keeps Open Wounds too, so this is the first hero with two passives. The cuts of the shadow do not open wounds of their own, or bleeding would double. Measuring decides the numbers.
- The same rule for everybody: what is only a buff becomes a passive or a part of another skill, never a skill of its own.

This also brings more control (net, frog, pull, slow), more weakening (hex, swamp) and more summons (Shadow Twin), without waiting for new heroes.

## More power to feel
- A short stop, a bigger number and a shake for the largest skill of each hero.
- When two things work together, the screen says so, as with the paw and the burst of ice.

## Parts, each one goes live by itself
1. What works together for the fighter, archer, mage and berserker, the four that need it most. Then the rogue and the witch.
2. The seven skills at level 16. Numbers: src/data/skills.js. Decided while building:
   - A net, a frog and a pull fill the stagger bar of a boss as much as one daze, but only a daze, ice or a knockdown stops a bell or a slam.
   - Of several slows only the strongest counts. Small and Green cools a boss down like a hex.
   - The camera does not follow a leap until the others have caught up, so nobody is left off the screen.
   - Bosses from 2-9 on have more HP for it. On 2-9, 2-10, 3-5, 3-7 and 3-9 they also hit a little harder, because HP alone changed nothing there.
3. The seven skills at level 26. Numbers: src/data/skills.js. Decided while building:
   - Of the banner and a guard like Stand Firm only the stronger counts. The banner also covers helpers and Burr.
   - The rogue is back at once after Trade Places, so nobody can be left behind. The run is only something to see.
   - During the Blood Oath nobody else can heal the berserker, but shields still work. Healers on Auto look after somebody else meanwhile.
   - By themselves these skills wait for a boss or a group with enough HP left, and nobody lays a third thing on the ground. A tap does not mind.
   - Bosses and monsters stay as they are: the new skills only come on the bar if the player puts them there, and then the squad gets a little faster, not more.

## What has to stay right
- No squad more than about 20% faster at bosses than the next. Whoever falls behind is lifted.
- Auto plays the pairs simply, by hand they pay off more.
- Two sorts of ground effects at the most at once, so a phone screen stays readable.
