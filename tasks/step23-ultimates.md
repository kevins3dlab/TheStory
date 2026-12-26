# Step 23: Ultimates
Status: idea of a reviewer. The owner gave the OK on 2026-12-25 and wants it soon, so the balance is set once. The rules of all seven are built and measured (src/data/ultimates.js, src/rules/ultimates.js). Next: the button and the drawing.
Goal: every hero has one moment that everybody waits for.

All names and numbers are first guesses. Measuring decides.

## How it works
- A fifth button of its own, bigger than the others. The four places on the skill bar stay as they are.
- From level 15, for every hero, so it comes early.
- **Every map starts with an empty bar** (owner, 2026-12-25): also a restart, a new line-up and a raid. Nothing can be saved up for the next fight.
- **A bar that fills by fighting** (owner, 2026-12-25, instead of a flat 50 seconds), so playing well is rewarded. Usually 40 to 55 seconds, near 35 when a squad works well together, 80 when a hero only stands there. What fills it: `CHARGE` in src/data/ultimates.js. A new class needs a line for its own job there. The button fills up and glows when it is ready. The charge stays when the next stage begins, and walking between fights does not count.
- **Just as good against a single boss** (owner, 2026-12-25): when there are fewer monsters, everything lands on the ones that are there. All ten cuts, all frogs and the whole rain hit the boss.
- The fight slows down for half a second, the hero lights up, the name appears, then it goes off. It can be made shorter in the settings, and is with less motion.
- One at a time: a second one waits until the first is over, so the screen stays readable.
- Auto uses it on a boss or a big group. By hand it pays off more, for example while a boss is staggered.
- It fills a good part of the stagger bar, but never skips a boss.

## One for each hero
| Hero | Ultimate | What happens | What it works with |
|---|---|---|---|
| Fighter | **Skyfall Slam** | Jumps out of the picture and comes down shield first. Everything is dazed, a wave runs over the ground | 3 cracks on everything. The damage stored by Stand Firm goes off too |
| Rogue | **Thousand Shadows** | Vanishes and cuts from monster to monster, ten times, the shadow from the other side. At the end every cut lights up at once | Every monster bleeds. Marked and cracked ones are cut more often |
| Mage | **The Great Lantern** | A burning lantern as big as a house falls from the sky like a meteor | Bursts all ice. Its warm light heals the squad for some seconds |
| Archer | **Moonfall** | One arrow at the moon. The moon answers with a rain of light for 4 seconds | Marks everything first, and marked monsters are hit twice |
| Berserker | **Blood Moon** | The sky turns red. 8 seconds of rage: faster, bigger, and cannot fall | The more HP is missing, the harder the hits. Ends with one huge blow |
| Witch | **Frog Rain** | It rains frogs. They bounce over the monsters, and the last one is far too big | Every bounce adds poison. A few frogs stay and fight along |
| Hunter | **The Great Badger** | Burr grows as big as a boss, the hunter rides along, and both run through everything | Leaves a trail of ice. Frozen monsters take more |

## For the heroes to come
| Hero | Ultimate | What happens |
|---|---|---|
| Monk | **Storm of Fists** | Rushes in with a hail of punches and kicks, and ends with an uppercut as high as a house. |
| Chanter | **The Last Verse** | All three chants at once for 8 seconds and everybody's ultimate comes back sooner |
| Stormguard | **Heart of the Storm** | Takes every hit for the squad for 5 seconds, then gives all of it back as lightning |
| Chain fighter | **The Reaping** | The chain catches everything, pulls it together, and the blade goes once around |

**The rule for every new hero:** the ultimate is what the hero does all the time, only far too big. It makes something of the hero stronger that is there already, it looks different from every other, and it can be told in one sentence.

## What has to stay right
- Damage of normal skills or HP of bosses is set again, so fights last as long as today and no squad is more than about 20% faster at bosses than the next.
- Bosses must be possible without dying after farming, with ultimates on Auto.
- Falling Star and Moon Arrow must not look like small copies of the ultimates.

## Parts, each one goes live by itself
1. The button, the charge, the big moment, and the four starters.
2. Berserker, witch and hunter.
