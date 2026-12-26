# Step 35: glow lines, rerolls and locks

Approved by the owner on 2026-12-25 (docs/BACKLOG.md, "Three layers on every item"). This step has the glow lines and both kinds of rerolls. The gear level (+1, +2 and so on) is step 36.

## For the player
- **Bonus stats:** the lines every item has today. They stay exactly as they are. A line has a tier from 1 to 5.
- **Glow lines:** three strong lines on top, on every item, also on what somebody owns already. How strong a line is depends on its rank. The same line can come twice or three times. Bleed, Frost, Breaker and Echo are glow lines now.
- **Reroll** either kind for gold. Glow lines also cost glow dust, which comes from dismantling gear.
- **Lock** one or two glow lines. Price 1x, 2x, 4x.
- **The rank of the item can go up** with a glow reroll, never down. It is certain after 25, 80 and 200 tries. The item gets one more bonus stat with it.
- Old or new is always a choice. If nothing is chosen, the old lines stay.
- **Reroll until:** pick wanted lines and how often to try at most. It also stops when the rank goes up.
- All chances are on the page.

## How it is built
- Data: src/data/reroll.js. Rules: src/rules/reroll.js, used by the server and by the tests. Values: valueOf in src/rules/gear-lines.js.
- The server rolls (POST /api/reroll, server/rolls.js) and signs the item. The luck comes from a secret in the users folder, the player, the item and how much was paid for it so far, so asking twice gives the same.
- An item that was rerolled has turns: [glow paid, bonus paid, tries since the last rank], and sig. The cheat check wants a true signature for every item that changed, and counts what it cost.
- Save version 29. The special line moves from the bonus stats to the glow lines.

## Balance
- Heroes with glow lines do 20% to 40% more damage. So bosses and monsters have more HP (LINES_PAY and MORE_HP in src/data/monsters.js), and so do camps, the Drowned Bell and the player's own towers and walls. Measured against the game before this step with the same squads: the same length, and won as often.
- Level 30 still takes 48 to 72 hours.

## How to check
- tests/reroll.test.js: chances against 20,000 rolls, locks, certain rank up, prices, signatures, and what the cheat check refuses.
- On the page: Bag, Reroll on any item. Lock a line, reroll, press Keep current and Take new. Reload: what was taken is still there. New lines that were not chosen yet stay while the page is open, also on another page of the game, but not after a reload.
