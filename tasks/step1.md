# Step 1
Status: built and reviewed 2026-12-23. Three small review findings fixed and tested. Waiting for the owner to play it.
Goal: new screen layout, team page, 3 classes with their ranges, 4 skill slots, simple sprites, fall and revive.

## Files
- index.html, style.css: page and layout
- src/data/: classes, skills, monsters (numbers and names only)
- src/rules/: combat, levels, team. Never touches the page, canvas or storage
- src/ui/: fight window, team page, sprites
- src/main.js, src/save.js: game loop, saving
- tests/: rule tests using Node's built-in test runner
- serve.js: tiny local web server, no packages, listens on 127.0.0.1 only

lantern-squad-v1.html stays unchanged.

## Combat rules
- Three heroes, a line-up of 1st, 2nd, 3rd. Any class can go in any slot, each class once.
- Fighter attacks up close, mage from mid range, archer from far. Mage can heal and do damage.
- Heroes walk right until a monster is in their own range, then stop and attack. They never move backwards.
- Monsters walk left until they reach a hero. They can walk into heroes, who keep attacking.
- Each hero has their own HP, level, EXP and skill cooldowns.
- About 6 skills per class, 4 equipped, unlocked by level. Max level 60.
- 10 fights per stage, the 10th is a boss.
- A hero at 0 HP falls, waits 8 seconds, then walks back in from the left with full HP. Fallen heroes cannot act or be hit.
- If all three are down at once, the stage restarts with everyone alive.

## Screens
- Fight window: HP bars, repeat toggle, stage number, wave gauge ending in a boss, revive countdowns.
- Repeat on: replay the same stage. Repeat off: move on after the boss.
- Side menu: gold, Characters, Cube Rerolls, Combine, Dismantle, Upgrades, Map. Only Characters works; the rest say "coming soon".
- Characters: three cards with level and EXP, line-up picker, equipped skills left, skill list right, locked skills show their level.
- Chest and bag buttons are shown but disabled until step 2.

## Decisions
- All three classes unlocked for now, for testing.
- v2 uses its own save key and starts fresh. A broken save must not crash the game.
- The v1 sword upgrade is gone until gear arrives in step 2.
- Sprites are our own, drawn in code.

## Done when
- Rule tests pass, and the game runs in the browser with no console errors.
- Checker says PASS.
