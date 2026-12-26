# Step 34: workers in the kingdom

Wish of the owner: upgrade more than one building at a time. Approved on 2026-12-25.

## What it does
- Every worker does one upgrade at a time. Everybody starts with 1, and 2 is the most (it was 3 first; the owner chose 2 on 2026-12-25, because the third saved no time).
- Second worker: Lantern Hall level 3 and 25,000 gold.
- Upgrades take longer: 15 minutes, 2 hours and 10 hours for levels 3, 4 and 5 (towers 15 minutes, 1.5 and 7 hours). It was 5 minutes, 45 minutes and 3 hours. An upgrade that is already going on keeps its time.
- The page shows a helmet for every place: green is free, yellow is at work, dashed can still be hired. The button says the price, or which hall level is needed.
- Upgrades still go on while away, and several can get ready at once.

## How it is built
- Data: WORKERS in src/data/kingdom.js. Rules: hireHurdle, hireWorker, freeWorkers and worksOf in src/rules/kingdom.js.
- Save version 28: workers (a number) and works (a list) instead of work. An upgrade that was going on is kept.
- The cheat check (server/guard.js) counts the price of a worker, the time of every building by itself, and all of them together against the number of workers.

## Measured
- A squad that farms has earned about 50,000 gold after 1.3 hours. The second worker is about half an hour of saving once the hall is ready.
- Whole kingdom at level 5, with two workers and without camp raids: 7 days for somebody who plays 10 hours a day, 9 days with 6 hours, 11 with 4, 18 with 2.
- With the old times it was 4 days at 10 hours a day.
