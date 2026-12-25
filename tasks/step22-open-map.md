# Step 22: The open map
Status: the owner gave the OK on 2026-12-25. It comes right after part 5 of step 19 is live, and before the hand-drawn menus.
Goal: a kingdom that feels like your own fortress. Room to arrange everything, and enough walls to go all the way around.

## What changes for the player
1. **Four times the land:** 24 x 24 places instead of 12 x 12. Open fields lie on every side, so attackers will be able to come from anywhere. The strip outside the land stays free: that is where they will start.
2. **Zoom and drag:** two fingers on a phone, the wheel and dragging on a PC, and buttons for both, so it also works with the keyboard. The page opens on the Lantern Hall, close enough to read everything.
3. **Many walls, no gate:** 60 pieces at Lantern Hall level 1, and 10 more with each level, up to 100. They cost nothing for now.
4. **Building walls:** a tool of its own. Drag to draw a whole line. Tap or drag over walls to take them back. The page shows how many are left. Undo takes back the last step.
5. **Moving:** tap a building, then drag it right to its new place. Or press Move and tap the place, or use the arrows, as before. A straight row of walls can be moved as one.

## How it is saved
- A layout keeps the place of each building, and a list of walls: `walls: [[x, y], ...]`. Walls are no longer buildings with a name each.
- Old saves: everything moves 6 places down both sides, so the town stands in the middle and looks as before. The 9 old walls go along, the rest waits to be built. Nothing else changes. New save version.
- The rules check every list: whole numbers, on the land, not on a building, not twice, not more than the Lantern Hall allows.

## What stays as it is
Costs, times, levels, camps, raids. Walls do nothing yet; that comes with raiding friends.

## Order
- [x] Rules, data, save and tests
- [x] The view: zoom, drag, painting only what can be seen
- [x] The wall tool and moving by dragging
- [ ] Checker, then live

## Check
All tests, saves of versions 13 to 17, a real phone size with touch at 320 and 390, PC with mouse and only with keys, speed on a slowed-down phone with 100 walls.
