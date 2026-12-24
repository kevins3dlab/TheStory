# Step 4: Menus of their own, and a skill bar worth pressing
Status: built, not reviewed, 2026-12-24.
Goal: the fight has the screen to itself, and every button on the skill bar is a real choice.

Comes after the berserker and before the passives, because passives need a page to live on.

## The skill bar
- Today the first skill of every hero is a plain hit every 4 or 5 seconds: Heavy Swing, Ember Toss, Twin Arrows, Quick Cuts, and Big Chop for the berserker. On the bar it feels like pressing the normal attack by hand.
- These become part of the normal attacks. They go off by themselves, also when the squad is on Manual, keep their own timer and effect, and leave the skill bar and the skill list.
- The bar holds 4 skills that do something special: daze, shield, heal, hit a group, a big finisher.
- The second skill of every hero is there from level 1, so the bar is never empty.
- A slot becomes free, so heroes get a little stronger from about level 20. The builder measures it, and monsters are adjusted if level 30 or the walls move.
- Each hero has 5 skills left for 4 places. Passives and weapons add more to choose from later.

## Pages of their own
- A bar at the bottom of the screen: Fight, Heroes, Bag, Map, More. Always in the same place, easy to reach with a thumb. On a wide screen it stands at the side.
- Every page covers the game. The fight goes on behind it, and a small strip at the top shows the stage and the HP of the squad.
- While a page is open the fight is not drawn, only worked out. So menus make the game lighter for a phone, not heavier.
- Back, Escape or Fight closes a page. The phone's own back button too.
- More holds the account, the password and logging out. "Coming soon" buttons go away until there is something behind them.

## Heroes
- First the squad with its three places, then the bench as a grid of small portraits with name and level. It scrolls, so ten or twenty heroes fit.
- A tap on a hero opens their own page with tabs: Gear, Skills, and later Passives and Look.
- Only what the open tab needs is built, so many heroes do not make the page slow.
- The bench is never shown in the fight.

## How it is built
- One file for opening and closing pages, `src/ui/pages.js`. Bag, map and Characters move into it instead of being written again.
- The first skills move from `skills.js` into the class, with the same numbers. Their effects stay.
- Saves: a first skill on the bar is taken off, and the next free skill takes the place. Auto and Manual of the others are kept. The save version goes up.
- No package and no framework, as today.

## As built
**Skill bar**
- The strong hits are data of the class: `strong` in `src/data/classes.js`, with the same power, number of hits, speed and seconds as before. The looks stay in `skill-visuals.js`. They are not in `skills.js` any more, so nothing can put them on a bar, tap them or set them to Manual.
- A strong hit comes between the normal attacks, as soon as its own timer is ready and a monster is in reach. It never goes off together with a skill, so both can be seen. A chest gets normal blows only.
- Every hero has 5 skills, and one of them from level 1: Shield Bump, Warm Glow, Long Shot, Weak Spot and Wild Swing. The other levels are unchanged.
- Save version 8. The strong hit leaves the bar, and the next unlocked skill that is not on it takes that place, set to Auto unless the player had it on Manual before. Places the player left free stay free. If there is nothing left to put there, the place is free until the next skill. An older page is refused. **Before the first start: stop the server and copy the users folder.**

**Pages**
- `src/ui/pages.js` opens and closes them and keeps the browser's history in step. Every page is one step, and the page of a hero is a second step on top of the list. From any page one step back is the fight, or the list of heroes.
- Reloading opens the same page again.
- `src/frame.js` is one frame of the game: the rules always run, the fight is only drawn while it can be seen.
- `src/ui/nav.js` has the bar, its marks and the strip. A mark is a "!" with words for screen readers: a new hero (until the Heroes page is opened), better gear in the bag, or a full bag.
- Heroes is now two files: `heroes-page.js` (squad and bench) and `hero-page.js` (one hero). A new tab is one more entry in `TABS`.
- Portraits are only drawn again when somebody joins or changes place, not with every level.
- The bag count is on the Bag button, and the gold is on the Bag page. Skills have their icon beside the name, because the bar only shows icons.
- On a computer and on a phone on its side the bar stands on the left. On a phone on its side the scene is on the left and everything to press on the right.

## Measured
Before means the numbers from step 3. The strong hits alone changed nothing up to level 20. After that the free place made heroes stronger: level 30 came about 7% sooner, and 2-9 was cleared after 7.7 hours on average instead of 9.4. So monsters now get 9% more HP for each stage after 1-4, not 8.3%. That is 4% more HP on 1-10, 11% on 2-10 and 18% on 3-10. Attack is unchanged, so fights are a little longer, not deadlier.

Hours to level 30, every chest opened, 3 runs each, the middle one. Before / now:

| | Only retries | Goes back 2 stages | Trains first | Farms the best stage |
|---|---|---|---|---|
| Fighter, Mage, Archer | 62.6 / 60.8 | 55.4 / 55.8 | 48.6 / 47.9 | 41.1 / 40.5 |
| Fighter, Archer, Mage | 53.2 / 55.4 | 53.7 / 54.5 | 47.2 / 46.5 | 41.3 / 41.0 |
| Mage, Fighter, Archer | 60.2 / 59.4 | 56.2 / 55.5 | 47.0 / 46.7 | 40.9 / 40.2 |
| Mage, Archer, Fighter | 61.8 / 60.1 | 56.0 / 56.2 | 46.0 / 47.0 | 40.3 / 39.8 |
| Archer, Fighter, Mage | 50.4 / 53.0 | 51.5 / 53.6 | 49.3 / 48.6 | 42.3 / 41.3 |
| Archer, Mage, Fighter | 59.4 / 56.0 | 55.6 / 54.7 | 46.9 / 47.8 | 40.8 / 39.7 |

Hours until 2-9 is cleared, from level 15 on 2-1. The best and the worst order of each squad, the middle of 3 runs:

| Squad | Before | Now |
|---|---|---|
| Archer, Berserker, Fighter | 4.5 to 6.4 | 5.2 to 6.9 |
| Archer, Berserker, Mage | 3.7 to 15.4 | 4.9 to 12.8 |
| Archer, Berserker, Rogue | 9.2 to 10.3 | 9.5 to 11.6 |
| Archer, Fighter, Mage | 3.1 to 12.1 | 4.4 to 9.0 |
| Archer, Fighter, Rogue | 7.3 to 9.4 | 7.8 to 9.6 |
| Archer, Mage, Rogue | 7.7 to 17.8 | 8.4 to 13.5 |
| Berserker, Fighter, Mage | 7.2 to 8.1 | 7.5 to 8.1 |
| Berserker, Fighter, Rogue | 4.8 to 6.7 | 4.9 to 7.1 |
| Berserker, Mage, Rogue | 10.8 to 12.9 | 9.5 to 10.5 |
| Fighter, Mage, Rogue | 7.5 to 9.9 | 7.5 to 8.3 |

- All 60 orders clear 2-9 in all 180 runs. The slowest run took 16.3 hours. The middle runs take 8.7 hours on average, before it was 9.4.
- Bringing the rogue or the berserker in: level 30 after 50.7 to 64.2 hours, before it was 51.2 to 61.3.

Falls per hour in 1st place, with Mage and Archer behind, 6 runs. In brackets: wipes per hour.

| Where | Fighter | Rogue | Berserker |
|---|---|---|---|
| 1-8, level 15, Rare gear | 39.4 (0.0) | 47.7 (0.1) | 36.0 (0.0) |
| 2-1, level 15, Rare gear | 59.9 (22.6) | 69.9 (33.1) | 64.8 (24.8) |
| 2-5, level 23, Epic gear | 42.1 (1.1) | 68.8 (8.1) | 61.8 (6.0) |
| 3-1, level 28, Epic gear | 44.2 (1.4) | 71.2 (15.1) | 61.3 (7.8) |
| 3-5, level 40, Epic gear | 45.3 (2.4) | 66.4 (13.9) | 61.3 (11.3) |
| 3-10, level 60, best gear | 4.9 (0.0) | 33.3 (0.0) | 30.9 (0.0) |

- The fighter is clearly the best tank from 2-1 on. Before, the lead was small. The likely reason is Second Wind, which now fits on the bar from level 20.

## Choices and doubts
- First tried: the strong hit takes the place of a normal attack. Then level 30 stayed the same without any change to monsters, but the first four stages were no longer safe. So it comes on top, as it did before.
- Going back from the fight itself leaves the page, as on any site. Nothing is lost, because the game saves then. Holding players back there would be a trap, and browsers often skip it anyway.
- With large text or a very small screen the fight page can scroll a little instead of cutting something off.
- A new hero's mark is not saved, so it is gone after a reload. The Heroes page still shows the hero.
- "Trains first" and "farms" are still under 48 hours for many or all runs, as before this step.
- On 3-10 with the best gear the squad with the fighter hardly falls any more. The last area may need a look when passives make heroes stronger again.

## Not here
Passives, armor families, the new look, skins. This step sorts the rooms, the art step decorates them.

## Done when
- The fight, the skill bar and the bottom bar fit on a phone without scrolling, from 320 px wide.
- Every page works by touch and keyboard, and the focus goes back to where it was.
- The fight goes on at full speed behind an open page.
- Nobody loses a skill, an item or a setting. Tests cover old saves.
- Level 30 takes about as long as now, by simulation.
- All tests pass, and the checker passes it.
