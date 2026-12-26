// Four heroes: the size of the squad, saves from when there were three, room on the screen, and a raid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, SQUAD, STARTING_LINEUP } from '../src/data/classes.js';
import { changeLineup, newGame, progressOf, spawnFight, startRaid, step, takeEvents } from '../src/rules/combat.js';
import { everyone } from '../src/rules/heroes.js';
import { freshHero, freshProgress, isValidLineup, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { plain } from './plain.js';
import { LINEUPS, seeded } from './simulate.js';

const DT = 1 / 30;
const EDGE = 25; // half an HP bar and a little air
const copy = (value) => JSON.parse(JSON.stringify(value));
const classes = (list) => list.map((h) => h.cls);
const heroes = (levels) => Object.fromEntries(Object.entries(levels).map(([cls, level]) => {
  const hero = Object.assign(freshHero(cls), { level, exp: 7 });
  unlockSkills(hero, 1);
  return [cls, hero];
}));
// A save from version 15, with a squad of three. Before the stage of the monk, who did not exist yet.
const old = (lineup, levels, more = {}) => ({ ...freshProgress(), stage: CLASSES.monk.unlock, cleared: CLASSES.monk.unlock - 1, lineup, heroes: heroes(levels), ...more });
const EVEN = { fighter: 20, mage: 20, archer: 20, rogue: 20, witch: 20, hunter: 20, berserker: 20 };

test('the squad has four places, and a new game fills them in the planned order', () => {
  assert.equal(SQUAD, 4);
  assert.deepEqual(STARTING_LINEUP, ['fighter', 'rogue', 'mage', 'archer']);
  assert.deepEqual(classes(newGame().heroes), STARTING_LINEUP);
  assert.ok(isValidLineup(STARTING_LINEUP, STARTING_LINEUP));
  for (const lineup of LINEUPS) assert.ok(isValidLineup(lineup, STARTING_LINEUP), 'the simulated squads too');
});

// ---------- saves with three ----------

test('an old squad of three gets the hero from the bench with the highest level, in the right place', () => {
  const grown = (lineup, levels) => sanitise(copy(old(lineup, { ...EVEN, ...levels }))).lineup;
  // Close up: in front of the first one who shoots, after the others who fight close up.
  assert.deepEqual(grown(['fighter', 'mage', 'archer'], { berserker: 25 }), ['fighter', 'berserker', 'mage', 'archer']);
  assert.deepEqual(grown(['mage', 'archer', 'fighter'], { rogue: 21 }), ['rogue', 'mage', 'archer', 'fighter']);
  assert.deepEqual(grown(['rogue', 'berserker', 'witch'], { fighter: 21 }), ['rogue', 'berserker', 'fighter', 'witch']);
  assert.deepEqual(grown(['mage', 'archer', 'witch'], { fighter: 21 }), ['fighter', 'mage', 'archer', 'witch']);
  // A shooter goes to the end.
  assert.deepEqual(grown(['fighter', 'mage', 'archer'], { witch: 21 }), ['fighter', 'mage', 'archer', 'witch']);
  assert.deepEqual(grown(['fighter', 'rogue', 'berserker'], { hunter: 21 }), ['fighter', 'rogue', 'berserker', 'hunter']);
  // The same level: the first one in classes.js.
  assert.deepEqual(grown(['archer', 'mage', 'fighter'], {}), ['rogue', 'archer', 'mage', 'fighter']);
  assert.deepEqual(grown(['fighter', 'rogue', 'berserker'], {}), ['fighter', 'rogue', 'berserker', 'mage']);
});

test('nothing else in an old save changes, and reading it twice is the same', () => {
  const item = (id, type) => ({ id, type, tier: 3, rank: 'epic' });
  const before = old(['fighter', 'mage', 'archer'], { ...EVEN, witch: 25 }, { fight: 4, began: 33.5, gold: 777, best: { 3: 60.5 }, bag: [item(1, 'hat')], nextItem: 9, chest: { count: 40, exp: 50, stage: null } });
  before.heroes.witch.gear.weapon = item(2, 'branch');
  const clean = sanitise(copy(before));
  assert.deepEqual(plain(clean), { ...before, lineup: ['fighter', 'mage', 'archer', 'witch'] });
  assert.deepEqual(sanitise(copy(clean)), clean);
  assert.deepEqual(progressOf(newGame(clean)).lineup, clean.lineup);
});

test('a save from before the rogue: the rogue takes the place, one level under the weakest', () => {
  const clean = sanitise(copy(old(['fighter', 'mage', 'archer'], { fighter: 12, mage: 10, archer: 11 }, { stage: 5, cleared: 4 })));
  assert.deepEqual([clean.lineup, clean.heroes.rogue.level, clean.heroes.rogue.equipped], [STARTING_LINEUP, 9, ['weakSpot', 'smokeCloak', null, null]]);
  assert.deepEqual([clean.heroes.fighter.level, clean.heroes.fighter.exp], [12, 7]);
});

test('a broken line-up falls back to the first four, and no hero is lost', () => {
  for (const lineup of [['fighter', 'mage'], ['fighter', 'mage', 'mage'], ['fighter', 'mage', 'dragon'], [...STARTING_LINEUP, 'witch'], null, 'abc', [1, 2, 3], ['toString', 'mage', 'archer']]) {
    const clean = sanitise(copy(old(lineup, EVEN)));
    assert.deepEqual([clean.lineup, Object.keys(clean.heroes).length], [STARTING_LINEUP, 7], JSON.stringify(lineup));
    assert.ok(Object.values(clean.heroes).every((h) => h.level === 20));
  }
});

// ---------- the line-up ----------

test('three or five heroes are refused, and nothing changes', () => {
  const game = newGame(sanitise(old([...STARTING_LINEUP], EVEN)), seeded(1));
  game.fight = 3;
  for (const bad of [['fighter', 'mage', 'archer'], [...STARTING_LINEUP, 'witch'], []]) assert.equal(changeLineup(game, bad), false);
  assert.deepEqual([classes(game.heroes), game.fight, everyone(game).length], [STARTING_LINEUP, 3, 7]);
  assert.ok(changeLineup(game, ['witch', 'hunter', 'berserker', 'mage']));
  assert.deepEqual(classes(game.heroes), ['witch', 'hunter', 'berserker', 'mage']);
});

// ---------- room on the screen ----------

test('all four start on the screen, whatever the order', () => {
  for (const lineup of LINEUPS) {
    const xs = newGame({ ...freshProgress(), lineup }).heroes.map((h) => h.x);
    assert.ok(xs.every((x) => x >= EDGE), String(xs));
    for (let i = 1; i < SQUAD; i++) assert.ok(xs[i - 1] - xs[i] > 42, 'wider than an HP bar');
  }
});

test('nobody who walks with the squad is left behind the edge', () => {
  for (const lineup of [STARTING_LINEUP, ['fighter', 'rogue', 'berserker', 'mage'], ['witch', 'hunter', 'mage', 'archer']]) {
    const game = newGame(sanitise(old(lineup, EVEN, { stage: 8, repeat: true })), seeded(3));
    for (let t = 0; t < 600; t += DT) {
      step(game, DT);
      for (const h of game.heroes) if (!h.fallen && !h.returning) assert.ok(h.x - game.camera >= EDGE, `${h.cls} in ${lineup}: ${h.x - game.camera}`);
    }
  }
});

test('four close-up heroes all hit, and stand apart on the screen', () => {
  // Only three classes fight close up so far, so the archer does it here too.
  const { range, shot } = CLASSES.archer;
  Object.assign(CLASSES.archer, { range: 60, shot: undefined });
  try {
    const game = newGame(sanitise(old(['fighter', 'rogue', 'berserker', 'archer'], EVEN)), () => 0.99);
    spawnFight(game);
    game.waves = [];
    game.monsters = [{ ...game.monsters[0], x: 700, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }];
    const hit = new Set();
    for (let t = 0; t < 12; t += DT) { step(game, DT); for (const e of takeEvents(game)) if (e.type === 'attack') hit.add(e.hero); }
    assert.equal(hit.size, SQUAD);
    const xs = game.heroes.map((h) => h.x);
    for (let i = 1; i < SQUAD; i++) assert.ok(xs[i - 1] - xs[i] > 42, String(xs));
    assert.ok(xs.at(-1) - game.camera >= EDGE, `${xs.at(-1) - game.camera}`);
  } finally { Object.assign(CLASSES.archer, { range, shot }); }
});

// ---------- a raid ----------

test('a raid with four: everybody fights the bell, and it can be won', () => {
  const progress = old([...STARTING_LINEUP], { ...EVEN, fighter: 30, rogue: 30, mage: 30, archer: 30 });
  progress.kingdom.levels = { ...progress.kingdom.levels, hall: 5, bossGate: 1 };
  const types = { fighter: 'sword', rogue: 'dagger', mage: 'staff', archer: 'bow' };
  let id = 1;
  for (const [cls, weapon] of Object.entries(types)) for (const [slot, type] of Object.entries({ weapon, gloves: 'gloves', hat: 'hat', shoes: 'shoes' })) progress.heroes[cls].gear[slot] = { id: id++, type, tier: 6, rank: 'epic' };
  const game = newGame(sanitise(progress), seeded(2));
  assert.ok(startRaid(game, 'drownedBell', 1));
  const hit = new Set();
  let won = false;
  for (let t = 0; t < 400 && !won; t += DT) {
    step(game, DT);
    for (const e of takeEvents(game)) { if (e.type === 'attack') hit.add(e.hero); won ||= e.type === 'raidwin'; }
  }
  assert.deepEqual([won, hit.size, game.heroes.length], [true, SQUAD, SQUAD]);
});

test('whoever gets up again comes onto the screen, also when the front stands far back', () => {
  const lineup = ['rogue', 'archer', 'hunter', 'mage'];
  for (const seed of [3, 7, 24, 31]) {
    const game = newGame(sanitise({ stage: 27, cleared: 30, repeat: true, lineup, heroes: Object.fromEntries(Object.keys(CLASSES).map((cls) => [cls, { level: 41 }])) }), seeded(seed));
    const unseen = Object.fromEntries(lineup.map((cls) => [cls, 0]));
    for (let t = 0; t < 400; t += DT) {
      step(game, DT);
      takeEvents(game);
      for (const h of game.heroes) {
        unseen[h.cls] = h.fallen || h.x >= game.camera ? 0 : unseen[h.cls] + DT;
        assert.ok(unseen[h.cls] < 3, `${h.cls}, seed ${seed}, after ${t.toFixed(0)} s`);
      }
    }
  }
});
