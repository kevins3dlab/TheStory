# Design notes

## Squad and combat
- Classes: melee fighter, archer, mage (healer and damage). Levels to 60; skills unlock by level.
- 4 equip slots per character; about 6 skills per class to choose from.
- Team page: pick class for slot 1st, 2nd, 3rd (starting line-up). Classes unlock, not bought.
- Each class attacks from its own range: melee up close, mage mid, archer far.
- Characters never move backwards. Monsters can walk into them; they keep attacking.
- Death: cute, sad fall sprite, countdown (start at 8s), then walk back in from the left. All down: stage restarts.
- Auto mode now. Later: control the main character, others follow.

## Screens
- Floating fight window: HP bars, repeat toggle, stage number, wave gauge ending in boss, chest and bag buttons, bag-full warning.
- Side menu with currencies: Characters, Cube Rerolls, Combine, Dismantle, Upgrades, Map.
- Characters: three cards with level and EXP; equipped skills left, skill list right, locked show level.
- Rerolls: Before and After, with Keep old and Keep new buttons.
- Combine: 9 of one tier make 1 of the next (8 tiers). Items show tier number and rank border.
- Dismantle: like Combine, deletes items for gold.
- Upgrades (gold): skill slots, bag space, offline time, gear drop rate, gold rate.
- Map: Normal and Chaos modes, 3 areas of 10 stages, stage 10 is a boss.
- Coin shop: two tabs, prices, limited stock. Proposed: outfits and small boosts (not yet agreed).

## Gear
- Slots: weapon, hat, gloves, shoes. Ranks: Rare, Epic, Unique, Legendary.
- Dismantle gold by tier 1-8 (starting values, tune later):
  20, 100, 500, 2500, 12500, 62500, 312500, 1562500

## Build order
1. Layout, team page, 3 classes with ranges, 4 slots, simple sprites, fall and revive
2. Gear, bag, rerolls, combine, dismantle
3. Upgrades, map, saving
4. Chaos mode, chests, offline rewards, coin shop

## Later ideas
Rogue (crit life steal with a cap), healer, summoner, more dungeons, endless tower, hosting for friends.
