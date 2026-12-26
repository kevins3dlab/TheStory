# Step 34: workers in the kingdom

Wish of the owner: upgrade more than one building at a time. Approved on 2026-12-25.

## What it does
- Every worker does one upgrade at a time. Everybody starts with 1, and 3 is the most.
- Second worker: Lantern Hall level 3 and 25,000 gold. Third: Hall level 5 and 1,000,000 gold.
- The page shows a helmet for every place: green is free, yellow is at work, dashed can still be hired. The button says the price, or which hall level is needed.
- Upgrades still go on while away, and several can get ready at once.

## How it is built
- Data: WORKERS in src/data/kingdom.js. Rules: hireHurdle, hireWorker, freeWorkers and worksOf in src/rules/kingdom.js.
- Save version 28: workers (a number) and works (a list) instead of work. An upgrade that was going on is kept.
- The cheat check (server/guard.js) counts the price of a worker, the time of every building by itself, and all of them together against the number of workers.

## Measured
- A squad that farms has earned about 50,000 gold after 1.3 hours and 1,000,000 after 5. The second worker is about half an hour of saving once the hall is ready.
- Whole kingdom at level 5: 33 to 37 hours of play with workers, 46 to 55 with one. Camp raids were not counted, they make it faster.
- The third worker saves little time on its own, because wood and stone are the limit then. Opening it at Hall level 4 changed nothing, so it stays at 5.
