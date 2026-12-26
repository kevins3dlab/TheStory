# Step 27: two skills for each hero in a raid

Idea of the owner, OK on 2026-12-25. For combos: an opener and a big hit.

- Every hero brings **two** skills to a raid instead of one, and the ultimate. Who has learned only one brings one.
- **Choosing:** two are always chosen, so nobody has to do anything. Tapping another one swaps it in for the one that was tapped longer ago. What is lit up is what comes along.
- **On Auto** a hero uses the first one, then the other one a moment later, never both at once.
- **Buttons:** three for each hero on wide screens. On phones the two skills are side by side and the ultimate is a wide button below. Nothing gets narrower than before.
- **Balance:** no skill gets weaker. The ten camps, and the towers, cannons, buildings and walls of the kingdom, get more HP until a good attack is as hard as before.
- The log for playing a raid again says which of the two skills it was.

Done when: both skills work by hand and on Auto, the camps and the own defence measure like before, it fits 320 px, all tests pass, and the checker passes it.

## How it came out

- With two skills raids went about 20% faster. HP of the camps is up by 13 to 55% (`tough` in src/data/siege.js), of the own kingdom by 23 to 35% (`OWN_LEVELS`). A good attack takes about as long and wins about as much as before.
- Somebody who uses no skills at all has it harder now, because only the HP went up.
- Slingers are now better than Militia in Foxfire Keep instead of the Bramble Maze, so the test looks there.
- Whoever has fewer than two raid skills on the bar can choose from all learned ones. The page always shows what comes along.
- On a small phone the picture of the raid is a little lower, so the ultimates can be seen without scrolling. The buttons for Auto and Give up are below, as before.
- Open: the choice is forgotten when the page is loaded again, as before.
