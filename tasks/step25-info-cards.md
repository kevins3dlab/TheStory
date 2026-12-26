# Step 25: info cards

Nobody could see what a skill does without opening the page of the hero. Now a card shows it on the spot.

- PC: rest the mouse on it. Phone and tablet: press and hold, tap anywhere to close. Keyboard: it comes with the focus, Escape closes it.
- A short tap still uses the skill. Letting go after holding does nothing.
- Skills, strong hits, ultimates, passives, heroes (their name under the fight), items in the bag and on a hero, warriors and things to throw in a raid.
- The damage is that of the hero right now, against no armor, without luck and rage. An item shows what would change on the chosen hero.

`src/ui/info-words.js` says what is on a card (no page parts), `src/ui/info-card.js` opens and closes it. A new place only needs `data-info`, for example `data-info="skill rogue flurry"`.
`tests/info.test.js` goes through every skill, ultimate and passive, so a new one is checked too, and compares the damage with a real fight.

Still open: a card with the keyboard for what is no button (passives and names under the fight, items), the numbers a skill has in a raid, effects on monsters (cracks, bleeding, poison), buildings.
