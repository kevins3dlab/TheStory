# Step 31: a lighter game, and saves that can be true
OK of the owner, 2026-12-25.

## Lighter
- Files are packed (Brotli or gzip) and kept by the browser. Each has a mark (ETag): the browser asks if it changed, and mostly hears "no".
- Saves go to the server every 10 seconds instead of 3, packed. The copy in the browser is still written every 3 seconds. Whatever matters goes at once: a level, a cleared stage, gear, the kingdom, closing the page.

## Fair
The server looks at every save next to the one before: **can this have happened in the time between?** See server/guard.js.
- EXP, gold, finds, legendary finds, cleared stages, wood and stone, raids: at most about twice what the best squad there can be earns in that time. Measured: 46 seconds for a stage, 5 finds a minute. What is not used is kept for a while, so chests and long pauses are no problem.
- Nobody clears a boss far below its level. Measured: even with perfect gear it cannot be done.
- Gear that was there stays as it is, and a new find is not better than what drops there.
- Buildings need their time and their price.
- A save that cannot be true is not taken. The page says so and goes back to the last good one. The refused one is kept beside it (save.refused.json), so nothing is lost if the check was wrong.

What it does not do: somebody can still claim a little luck or play a bit "too well". Before players raid each other, the server plays those fights itself. Before anything can be bought, the server hands out the rewards.

**For later changes:** whoever makes heroes much faster, or adds a new way to earn something, looks at the numbers in server/guard.js. tests/guard.test.js plays hours of the game against it.
