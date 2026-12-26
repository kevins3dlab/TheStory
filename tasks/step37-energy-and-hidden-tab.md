# Step 37: the fight goes on in a hidden tab, and energy for the time away
Approved by the owner on 2026-12-26.

1. **Hidden tab or small window = online.** Browsers draw no frames there, so a small timer beside the page (`src/heartbeat.js`) keeps the rules going, without drawing. It costs no energy and earns it like playing.
2. **Closed = offline.** The server counts whole half hours since the last save. Each takes 1 energy.
3. **Energy:** 30 minutes of playing earn 2 (the owner wants it fair for people with little time), 16 fit in (8 hours), everybody starts with 4. All numbers are in `src/data/energy.js`.
4. **What it gives:** the server plays the real fights at half speed (`src/rules/away.js`), so about half of the gold, EXP and finds. The squad gets past a boss exactly when it is strong enough. After two losses in a row it farms the stage before for a while and tries again. With Repeat on it stays where it is. No boss gate, no camps, no chest.
5. **Full bag:** a better find takes the place of a worse one from the same time away. What was in the bag before is never touched.
6. **A computer or phone that sleeps** for more than 5 minutes counts as closed, and the page loads the save again by itself.
7. **Safe:** the energy is kept by the server beside the progress, and the page cannot set it. The same time is never given twice. The fights run in a thread of their own, one player after the other, about 3 seconds for 8 hours.

Tests: `tests/energy.test.js`.
