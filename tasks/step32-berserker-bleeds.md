# Step 32: The berserker makes them bleed
Status: approved by the owner and built, 2026-12-25. Numbers are first guesses, measuring decides.
Goal: he hits hard, but only for himself. Now whole groups bleed, that feeds him, and the others can use it.

| What | How it works |
|---|---|
| **Wild Swing** and **Red Storm** | Everybody they hit bleeds: a part of that hit again over 10 seconds. The same wounds as the rogue's, but small ones for the whole group. The rogue keeps the deep ones on one target. A wound that is stronger is never pushed out. |
| **Blood Thirst** | Hits on a monster that already bleeds give half as much HP more back, and the limit for each second is 20% higher (with much more he could hardly fall any more in the best gear). It does not matter who made it bleed, so the rogue feeds him. |
| **Red Harvest**, second passive, level 14 | While he stands, a bleeding monster that falls bursts. The burst hurts everybody close by and leaves half of its deepest wound on them, so one can set off the next. A bleeding boss bursts each time it has lost another tenth of its HP. The burst heals nobody. |

**With others:** the rogue's wounds set off bursts and feed him. His roar and the hunter's net bring a group together for the burst. A new wound starts the time again for all wounds, so he keeps the rogue's going.

**In a raid on a camp** nothing can bleed, so a wound does its damage to the building at once, as with the Bleed line on gear. Red Harvest stays in the stages and at the bosses of the Boss Gate, like the other second passives.

Checked with: tests/berserker-bleeds.test.js, the squad and boss measurements, and the balance rule: change the HP of monsters and bosses, never make a skill weaker.
