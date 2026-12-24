# Step 6: Passives
Status: done. Live since 2026-12-24.
Goal: every hero gets one talent that is always on and that you can see working. The fighter becomes a real tank, also without a healer.

## The five passives
These are the measured numbers. They are in src/data/passives.js.

| Hero | Passive | What it does |
|---|---|---|
| Fighter | **Shield Wall** | 35% of all hits land on the shield: 20% less damage, and the fighter gets 20% of the missing HP back. During Stand Firm every hit lands on the shield. |
| Mage | **Overflow** | Every heal by the mage's skills also gives a shield of light worth 25% of the heal, and healing above full HP goes into it too, up to 15% of max HP. It takes damage first and fades after 6 seconds. |
| Archer | **Piercing** | An arrow flies on and hits the next monster behind for 60% of the damage. |
| Rogue | **Open Wounds** | A critical hit makes the monster bleed: 60% of that damage again, over 4 seconds. Up to 5 wounds add up, so it is best against one strong monster. |
| Berserker | **Blood Thirst** | Is there already and stays as it is: part of all damage comes back as HP, more when badly hurt. |

## How it works
- **Learned at level 10,** with a line in the news. Whoever is past level 10 has it at once. Blood Thirst stays there from the start.
- **Always on.** It takes no place on the skill bar, and Auto or Manual makes no difference.
- **A new tab, Passives,** on the page of each hero: icon, name, what it does with real numbers. Later the small passive trees go there.
- **You can see it in the fight:** a spark on the shield and a green number, a pale piece on the HP bar, an arrow that flies on, one red drop with a counter above a bleeding monster. A small round icon beside the name of the hero shows the passive. It is not a button.
- **Old saves simply work.** The level decides, so nothing new has to be saved.

## Rules that keep it fair
- Shield Wall heals a part of the missing HP, not of max HP. So it helps a badly hurt fighter without a healer a lot, and one with a healer only a little.
- It heals at most 12% of max HP in a second, so a crowd of monsters does not make the fighter immortal.
- With Overflow, a tap on a healing skill also works at full HP. A player on Manual can put shields up just before the boss.
- Piercing does not carry the daze of Pinning Shot, and rain or other hits on a whole group do not pierce.
- Bleeding never heals anybody, never hits a chest, and a monster that falls to it gives everything as usual.

## What to watch
- Overflow may do little on Auto, because the mage only heals somebody who is badly hurt. If measuring shows that, healing also gives a small shield directly.
- Everybody gets stronger, so monsters after 1-4 get a little stronger too. The last area is already easy for a fighter with the best gear and is looked at first.
- "Block" on the shoes is another thing: it takes a part of every hit. The page needs words that keep the two apart.

## Parts
1. Rules and numbers, with tests.
2. The Passives tab, icons and what is seen in the fight.
3. Measuring, then the numbers of the monsters.

Not here: choosing between passives, passive trees, freeze, armor break, the stagger bar. See docs/BACKLOG.md.

Measured at the end: about 34 falls an hour on 2-10 and 42 on 3-1, so the goal is just missed on 3-1. Stronger numbers made the fighter with a mage nearly immortal, so this is the better balance.

Done when: a fighter in 1st place without a healer falls clearly less often on 2-10 and 3-1 (about 80 and 90 times an hour today with berserker and rogue; the goal is under 40), every line-up can still win, level 30 still takes 48 to 72 hours of normal play, everything fits at 320 px, all tests pass, and the checker passes it.
