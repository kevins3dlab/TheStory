# Step 4: Menus of their own, and a skill bar worth pressing
Status: plan, waiting for the owner's OK. Nothing is built yet.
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

## Not here
Passives, armor families, the new look, skins. This step sorts the rooms, the art step decorates them.

## Done when
- The fight, the skill bar and the bottom bar fit on a phone without scrolling, from 320 px wide.
- Every page works by touch and keyboard, and the focus goes back to where it was.
- The fight goes on at full speed behind an open page.
- Nobody loses a skill, an item or a setting. Tests cover old saves.
- Level 30 takes about as long as now, by simulation.
- All tests pass, and the checker passes it.
