# Step 8: A first look at the kingdom
Status: OK from the owner (2026-12-24). Built right after step 7, before the witch.
Goal: testers see where the game is going. A page to look at and play around with, nothing more.

## What it is
- A new page, **Kingdom**, in the menu. A piece of land seen from above at an angle, with a grid.
- Simple blocks with names, each group in its own colour:
  - Center: Lantern Hall
  - Resources: Lumber Camp, Stone Quarry, Storehouse
  - Army: Barracks, Training Yard, Camp, Heroes' Lodge, Forge
  - Defense: Watchtower, Ember Cannon, walls and a gate
- A tap on a block says what the building will do.
- Blocks can be moved to another free place. A reload puts everything back.
- A clear sign: "Preview. You cannot play this yet."

## What it is not
No resources, building times, upgrades, warriors or raids. Nothing is saved or sent to the server. The fight goes on as on every other page.

## How it is built
- Names, texts, sizes and places in a data file, rules for moving in a file of their own with tests, drawing in the page.
- Works with touch, mouse and keyboard, and with a screen reader through a list of the buildings.
- Our own names and shapes.

Done when: the page works at 320 px and in landscape, a block can be moved by touch and by keyboard and never lands on another one, the save is the same before and after, all tests pass, and the checker passes it.
