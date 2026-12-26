// The info cards: every skill, ultimate, passive, hero and item has one, and its numbers are those of the fight.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASSES } from '../src/data/classes.js';
import { GEAR } from '../src/data/gear.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { ULTIMATES } from '../src/data/ultimates.js';
import { newGame, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { equip, freshHero, freshProgress } from '../src/rules/team.js';
import { ITEMS } from '../src/ui/siege-words.js';
import { WARRIORS } from '../src/data/siege.js';
import { infoOf } from '../src/ui/info-words.js';

function everybody(level = 60, first = null) {
  const progress = freshProgress();
  for (const cls of Object.keys(CLASSES)) Object.assign(progress.heroes[cls] = freshHero(cls), { level });
  progress.cleared = 20;
  if (first) progress.lineup = [first, ...Object.keys(CLASSES).filter((cls) => cls !== first).slice(0, 3)];
  return newGame(progress, () => 0.99); // no lucky hits
}

test('everything has a card, and nothing on it is broken', () => {
  const game = everybody();
  const all = [
    ...Object.keys(CLASSES).flatMap((cls) => [`hero ${cls}`, `skill ${cls} ${CLASSES[cls].strong.id}`]),
    ...Object.entries(SKILLS).map(([id, { cls }]) => `skill ${cls} ${id}`),
    ...Object.entries(ULTIMATES).map(([id, { cls }]) => `ultimate ${cls} ${id}`),
    ...Object.entries(PASSIVES).map(([id, { cls }]) => `passive ${cls} ${id}`),
    ...[...Object.keys(WARRIORS), ...Object.keys(ITEMS)].map((id) => `raid ${id}`),
  ];
  for (const what of all) {
    const card = infoOf(game, what);
    assert.ok(card?.name && card.about, what);
    assert.doesNotMatch(JSON.stringify(card), /undefined|NaN|Infinity|\[object/, what);
  }
  for (const what of ['', 'skill', 'skill rogue', 'skill rogue moonArrow', 'skill nobody flurry', 'hero toString', 'raid toString', 'item rogue 99', 'passive mage constructor']) assert.equal(infoOf(game, what), null, what);
  assert.match(infoOf(everybody(1), 'skill rogue lightsOut').hint, /From level 30/);
});

test('the damage on the card is the damage of the fight', () => {
  for (const [cls, id] of [['fighter', 'wideSweep'], ['rogue', 'weakSpot'], ['rogue', 'bladeSpin'], ['monk', 'risingFist'], ['berserker', 'wildSwing']]) {
    const game = everybody(20, cls);
    const hero = game.heroes.find((h) => h.cls === cls);
    hero.equipped.fill(null);
    equip(hero, id);
    let seen = null;
    for (let i = 0; i < 1500 && !seen; i++) {
      for (const m of game.monsters) Object.assign(m, { hp: 1e6, maxHp: 1e6, armor: 0, markedFor: 0 });
      hero.hp = 1e6; // no rage
      if (game.monsters.length) tapSkill(game, cls, id);
      step(game, 1 / 60);
      seen = takeEvents(game).find((e) => e.type === 'damage' && e.skill === id);
    }
    const [, shown] = infoOf(game, `skill ${cls} ${id}`).rows.find(([what]) => what === 'Damage');
    assert.equal(seen.amount.toLocaleString('en'), shown, id);
  }
});

test('an item says what it would change, and what it is worth', () => {
  const game = everybody(10);
  const item = (id, type, tier, rank) => ({ id, type, tier, rank });
  const hat = Object.keys(GEAR).find((type) => GEAR[type].slot === 'hat');
  const bow = Object.keys(GEAR).find((type) => GEAR[type].cls === 'archer');
  game.bag = [item(1, hat, 3, 'epic'), item(2, hat, 1, 'rare'), item(3, bow, 2, 'rare')];
  const fighter = game.heroes.find((h) => h.cls === 'fighter');
  assert.equal(infoOf(game, 'item fighter 1').rows.find(([what]) => what === 'HP').at(-1), 'better');
  fighter.gear.hat = item(4, hat, 2, 'legendary');
  assert.equal(infoOf(game, 'item fighter 2').rows.find(([what]) => what === 'HP').at(-1), 'worse');
  assert.match(infoOf(game, 'item fighter 3').about, /Only for the Archer/);
  assert.ok(infoOf(game, 'item fighter 3').rows.some(([what]) => what === 'Dismantle'));
  const worn = infoOf(game, 'item fighter 4');
  assert.match(worn.about, /Worn by the Fighter/);
  assert.equal(worn.rows.find(([what]) => what === 'HP').at(-1), 'better');
  assert.ok(!worn.rows.some(([what]) => what === 'Dismantle'));
});
