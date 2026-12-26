// Bonus lines, special lines and families of armor: what an item gets, what it gives in a fight and in a raid, and what a save makes of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { FREEZE } from '../src/data/effects.js';
import { FAMILIES, GOALS, LINES, LINE_RANKS, NO_USE, SPECIALS, SPECIAL_WORTH, START_GOAL } from '../src/data/gear-lines.js';
import { GLOW, RANK_ORDER } from '../src/data/reroll.js';
import { DROP_CHANCE, GEAR, RANKS } from '../src/data/gear.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { CAMPS } from '../src/data/siege.js';
import { cooldownOf, maxHp, newGame, progressOf, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { freeze, gearChill, iceTakes, noEffects } from '../src/rules/effects.js';
import { canWear, compare, isWeaker, noGear, putInBag, rollDrop, rollPrize, weakerItems, weakerSpecials, wear, wearBest, worthOf } from '../src/rules/gear.js';
import { cleanLines, familyOf, isSpecial, lineSums, newItem, packItem, specialOf, squadSums, unpackItem, valueOf, withLines } from '../src/rules/gear-lines.js';
import { heroStats } from '../src/rules/levels.js';
import { deploy, newSiege, stepSiege, takeSiegeEvents } from '../src/rules/siege.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { packed, sanitise } from '../src/save.js';
import { linesInShort, pipsOf } from '../src/ui/gear-parts.js';
import { infoOf } from '../src/ui/info-words.js';
import { seeded } from './simulate.js';
import { usual } from './siege-measure.js';

const DT = 1 / 30;
const ALL = Object.keys(CLASSES);
const copy = (value) => JSON.parse(JSON.stringify(value));
const of = (events, type) => events.filter((e) => e.type === type);
const close = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-9, `${why} ${a} is not ${b}`);
const item = (type, tier = 1, rank = 'rare', more = {}) => ({ type, tier, rank, ...more });
const line = (id, roll = 1) => ({ id, roll });
// The special ones among them are glow lines.
const apart = (lines) => ({ lines: lines.filter((one) => !isSpecial(one)), glow: lines.filter(isSpecial).map(({ id }) => ({ id, rank: 'unique' })) });
const hat = (family, lines, more = {}) => ({ id: 1, type: 'hat', tier: 1, rank: 'rare', family, ...apart(lines), ...more });
// What a hero with only these lines has, on a rare hat of tier 1, over the same hat without them.
const withThem = (cls, ...lines) => [[], lines].map((some) => heroStats({ cls, level: 30, gear: { ...noGear(), hat: hat(familyOf(cls), some) } }));

// ---------- the data ----------

test('every class has a family, every line a place in every goal, and a class without a family does not crash', (t) => {
  for (const cls of ALL) assert.ok(Object.hasOwn(FAMILIES, CLASSES[cls].family), cls);
  for (const family of Object.values(FAMILIES)) assert.ok(family.leans.every((id) => LINES[id]), family.name);
  for (const goal of Object.values(GOALS)) assert.deepEqual(Object.keys(goal).sort(), Object.keys(LINES).sort());
  assert.deepEqual(Object.keys(SPECIAL_WORTH).sort(), Object.keys(SPECIALS).sort());
  for (const goal of Object.values(START_GOAL)) assert.ok(GOALS[goal]);
  for (const [id, { min, max, about }] of Object.entries({ ...LINES, ...SPECIALS })) assert.ok(min > 0 && max > min && (LINES[id] || about.includes('#')), id);
  for (const cls of Object.keys(NO_USE)) assert.ok(CLASSES[cls]);
  assert.ok(Object.keys(LINES).every((id) => !SPECIALS[id]), 'one list of names');

  const { family } = CLASSES.monk;
  t.after(() => { CLASSES.monk.family = family; });
  delete CLASSES.monk.family;
  assert.equal(familyOf('monk'), null);
  assert.ok(['heavy', 'light', 'cloth'].every((one) => canWear('monk', item('hat', 1, 'rare', { family: one }))));
  assert.ok(newItem(item('fists', 3, 'legendary'), seeded(1), ['monk']).lines.length === 4);
  assert.ok(FAMILIES[newItem(item('hat', 3, 'epic'), seeded(1), ['monk']).family]);
  assert.ok(sanitise({ stage: 30, cleared: 30, heroes: { monk: { level: 20, gear: { hat: { id: 1, type: 'hat', tier: 1, rank: 'rare' } } } } }).heroes.monk.gear.hat);
});

// ---------- what an item gets ----------

test('1, 2, 3 and 4 bonus stats by rank, never one twice, and three glow lines on top', () => {
  const luck = seeded(3);
  for (const [rank, count] of [['rare', 1], ['epic', 2], ['unique', 3], ['legendary', 4]]) {
    let special = 0, same = 0;
    for (let i = 0; i < 3000; i++) {
      const { lines, glow, family } = newItem(item(i % 2 ? 'hat' : 'sword', 5, rank), luck, ALL);
      assert.equal(lines.filter((one) => !isSpecial(one)).length, count);
      assert.equal(new Set(lines.map(({ id }) => id)).size, lines.length);
      assert.ok(lines.every(({ roll }) => roll >= 0 && roll <= 1 && Math.abs(roll * 100 - Math.round(roll * 100)) < 1e-9));
      assert.equal(family !== undefined, i % 2 === 1, 'only armor has a family');
      assert.ok(!lines.some(isSpecial));
      assert.deepEqual([glow.length, glow[0].rank], [3, rank], 'the first one has the rank of the item');
      const lower = RANK_ORDER[Math.max(0, RANK_ORDER.indexOf(rank) - 1)];
      for (const one of glow.slice(1)) { assert.ok([rank, lower].includes(one.rank)); if (one.rank === rank) same++; }
      const rare = glow.filter(isSpecial).map(({ id }) => id);
      assert.equal(new Set(rare).size, rare.length, 'no special line twice');
      if (rare.length) special++;
    }
    const [low, high] = { rare: [0, 0], epic: [0, 0], unique: [710, 870], legendary: [1850, 2050] }[rank];
    if (rank !== 'rare') assert.ok(Math.abs(same / 6000 - GLOW.same) < 0.02, `${rank}: ${same}`);
    assert.ok(special >= low && special <= high, `${rank}: ${special}`);
  }
});

test('the lines of a family come about twice as often, and every family can have every line', () => {
  const luck = seeded(4);
  for (const [family, { leans }] of Object.entries(FAMILIES)) {
    const seen = Object.fromEntries(Object.keys(LINES).map((id) => [id, 0]));
    const one = ALL.find((cls) => familyOf(cls) === family);
    for (let i = 0; i < 20000; i++) seen[newItem(item('hat'), luck, [one]).lines[0].id]++;
    const mean = (ids) => ids.reduce((sum, id) => sum + seen[id], 0) / ids.length;
    const others = Object.keys(LINES).filter((id) => !leans.includes(id));
    assert.ok(Math.min(...Object.values(seen)) > 0);
    const times = mean(leans) / mean(others);
    assert.ok(times > 1.8 && times < 2.2, `${family}: ${times}`);
  }
  for (let i = 0; i < 2000; i++) assert.ok(newItem(item('bow', 5, 'unique'), luck, ALL).lines.every(({ id }) => id !== 'healing'), 'nothing an archer has can heal');
});

test('the family of a find is one that somebody who joined can wear, and those who fight count twice', () => {
  const luck = seeded(5);
  const families = (joined, squad) => Array.from({ length: 6000 }, () => rollDrop(9, true, luck, joined, squad)).filter((one) => one.family).map((one) => one.family);
  assert.deepEqual([...new Set(families(['fighter', 'berserker']))], ['heavy']);
  const share = families(['fighter', 'rogue', 'mage', 'archer', 'witch', 'hunter'], ['fighter', 'rogue', 'mage', 'archer']);
  const part = (family) => share.filter((one) => one === family).length / share.length;
  assert.ok(Math.abs(part('heavy') - 1 / 5) < 0.03 && Math.abs(part('light') - 2.5 / 5) < 0.03 && Math.abs(part('cloth') - 1.5 / 5) < 0.03);
  assert.equal(rollPrize(6, { legendary: 1 }, luck, ALL).glow.length, 3, 'the prize of a raid too');
});

test('armor only fits its family, and a weapon only its class', () => {
  for (const cls of ALL) for (const family of Object.keys(FAMILIES)) assert.equal(canWear(cls, item('shoes', 1, 'rare', { family })), CLASSES[cls].family === family, `${cls} ${family}`);
  assert.deepEqual([canWear('mage', item('staff')), canWear('witch', item('staff'))], [true, false]);
  const game = newGame();
  putInBag(game, item('hat', 8, 'legendary', { family: 'heavy', lines: [] }));
  assert.deepEqual([wear(game, 'mage', 1), wearBest(game, 'mage'), wear(game, 'fighter', 1)], [false, 0, true]);
});

// ---------- what lines give ----------

test('a line grows with its roll and with the tier, a glow line with its rank, and a special one only with its rank', () => {
  for (const id of Object.keys(LINES)) {
    close(valueOf(item('hat'), line(id, 0)), LINES[id].min);
    close(valueOf(item('hat'), line(id, 1)), LINES[id].max);
    assert.ok(valueOf(item('hat', 8), line(id, 0.5)) > valueOf(item('hat', 7), line(id, 0.5)));
  }
  const glow = (id, rank, tier = 1) => valueOf(item('hat', tier, 'legendary'), { id, rank });
  for (const id of Object.keys(LINES)) assert.ok(glow(id, 'rare') < glow(id, 'epic') && glow(id, 'epic') < glow(id, 'unique') && glow(id, 'unique') < glow(id, 'legendary') && glow(id, 'rare') < glow(id, 'rare', 2));
  for (const id of Object.keys(SPECIALS)) {
    assert.deepEqual([glow(id, 'unique'), glow(id, 'unique', 8)], [SPECIALS[id].max, SPECIALS[id].max]);
    assert.ok(glow(id, 'legendary') > SPECIALS[id].max);
  }
});

test('lines work on top of the main numbers, and each one does what it says', () => {
  const part = (id) => LINES[id].max;
  const [bare, more] = withThem('rogue', ...Object.keys(LINES).map((id) => line(id)));
  close(more.atk / bare.atk, 1 + part('atk'));
  assert.ok(Math.abs(more.maxHp / bare.maxHp - 1 - part('hp')) < 0.002);
  close(bare.attackEvery / more.attackEvery, 1 + part('speed'));
  close(more.critChance - bare.critChance, part('crit'));
  close(more.critPower - bare.critPower, part('critPower'));
  close(more.block, part('block'));
  for (const id of ['skills', 'boss', 'healed', 'healing', 'sooner', 'ult']) close(more[id], part(id), id);
  const [, all] = withThem('fighter', ...Object.keys(SPECIALS).map((id) => line(id)));
  for (const [id, { max }] of Object.entries(SPECIALS)) close(all[id], max, id);
});

test('every limit holds with the best lines there are, and everybody still finishes one swing before the next', () => {
  const lines = [...Object.keys(LINES), ...Object.keys(SPECIALS)].map((id) => line(id));
  for (const cls of ALL) {
    const gear = Object.fromEntries(['weapon', 'gloves', 'hat', 'shoes'].map((slot, i) => [slot, { id: i + 1, type: slot === 'weapon' ? Object.keys(GEAR).find((type) => GEAR[type].cls === cls) : slot, tier: 8, rank: 'legendary', lines: lines.filter((one) => LINES[one.id]), glow: lines.map(({ id }) => ({ id, rank: 'legendary' })) }]));
    const stats = heroStats({ cls, level: 60, gear });
    const plain = heroStats({ cls, level: 60, gear: Object.fromEntries(Object.entries(gear).map(([slot, one]) => [slot, { ...one, lines: [], glow: [] }])) });
    assert.ok(plain.attackEvery / stats.attackEvery <= 1 + LINES.speed.most + 1e-9);
    assert.ok(stats.critChance <= LINES.crit.most && stats.block < 0.5 && stats.sooner <= LINES.sooner.most && stats.ult <= LINES.ult.most, cls);
    assert.equal(stats.healPerSecond, plain.healPerSecond, 'healing by damage keeps its limit for each second');
    for (const [id, { most }] of Object.entries(SPECIALS)) assert.ok(stats[id] <= most, id);
  }
});

// The fighter alone with these lines and one harmless monster. random 0.99: nothing happens by luck.
function duel(cls, lines, { random = () => 0.99, kind, equipped = [] } = {}) {
  const heroes = Object.fromEntries(ALL.map((one) => [one, Object.assign(freshHero(one), { level: 30 })]));
  unlockSkills(heroes[cls], 1);
  heroes[cls].equipped = [...equipped, null, null, null, null].slice(0, 4);
  const lineup = [cls, ...['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls)].slice(0, 4);
  const game = newGame(sanitise({ stage: 20, cleared: 20, repeat: true, lineup, heroes }), random);
  takeEvents(game);
  const hero = game.heroes.find((h) => h.cls === cls);
  for (const h of game.heroes) h.gear = noGear();
  for (const h of game.heroes) if (h !== hero) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  hero.gear.hat = hat(familyOf(cls), lines);
  hero.hp = maxHp(hero);
  spawnFight(game);
  game.waves = [];
  Object.assign(game.monsters[0], { x: hero.x + 40, hp: 1e12, maxHp: 1e12, atk: 0, attackIn: 1e9, ...(kind ? { kind, boss: true } : {}) });
  game.monsters.length = 1;
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9, castIn: 0 });
  return { game, hero, monster: game.monsters[0] };
}
function run(game, seconds) {
  const events = [];
  for (let t = 0; t < seconds; t += DT) { step(game, DT); events.push(...takeEvents(game)); }
  return events;
}
const hurt = (events) => of(events, 'damage').reduce((sum, e) => sum + (e.amount ?? 0), 0);

test('skill lines count for skills and not for normal attacks, and boss lines only for a boss', () => {
  const normal = (...lines) => { const { game, hero } = duel('fighter', lines); hero.attackIn = 0; return hurt(run(game, 0.6)); };
  assert.equal(normal(line('skills')), normal());
  const skill = (lines, kind) => hurt(run(duel('fighter', lines, { kind, equipped: ['shieldBump'] }).game, 1.5));
  assert.ok(Math.abs(skill([line('skills')]) / skill([]) - 1 - LINES.skills.max) < 0.01);
  assert.equal(skill([line('boss')]), skill([]));
  assert.ok(Math.abs(skill([line('boss')], 'oldStump') / skill([], 'oldStump') - 1 - LINES.boss.max) < 0.01);
});

test('skills are ready sooner, and heals grow with whoever gives and whoever gets them', () => {
  const { hero } = duel('mage', [line('sooner')], { equipped: ['warmGlow'] });
  close(cooldownOf(hero, 'warmGlow'), SKILLS.warmGlow.cd * (1 - LINES.sooner.max));
  const healed = (...lines) => {
    const { game, hero: mage } = duel('mage', lines, { equipped: ['warmGlow'] });
    mage.hp = 1;
    return of(run(game, 0.3), 'heal')[0].amount;
  };
  const times = (healed(line('healing'), line('healed'))) / healed();
  assert.ok(Math.abs(times - (1 + LINES.healing.max) * (1 + LINES.healed.max)) < 0.02, String(times));
});

test('EXP, gold and drops add up over the squad and stop at +100% each', () => {
  const four = (tier, rank) => Array.from({ length: 4 }, () => ({ gear: Object.fromEntries(['weapon', 'gloves', 'hat', 'shoes'].map((slot) => [slot, item(slot, tier, rank, { lines: ['exp', 'gold', 'drop'].map((id) => line(id)) })])) }));
  assert.deepEqual(squadSums([{ gear: noGear() }]), { exp: 0, gold: 0, drop: 0 });
  close(squadSums(four(1, 'rare')).exp, Math.min(1, 16 * LINES.exp.max));
  assert.deepEqual([squadSums(four(8, 'legendary')).gold, squadSums(four(8, 'legendary')).drop], [1, 1]);
  const count = (more) => { const luck = seeded(6); let drops = 0; for (let i = 0; i < 60000; i++) if (rollDrop(1, false, luck, ALL, ALL, more)) drops++; return drops / 60000; };
  assert.ok(Math.abs(count(1) / DROP_CHANCE - 2) < 0.1);
  const paid = (...lines) => {
    const { game, monster } = duel('fighter', lines);
    Object.assign(game, { gold: 0 });
    for (const h of game.heroes) h.exp = 0;
    monster.hp = 0;
    step(game, DT);
    return [game.gold, game.heroes.find((h) => h.cls === 'fighter').exp];
  };
  const [[gold, exp], [moreGold, moreExp]] = [paid(), paid(line('gold'), line('exp'))];
  assert.ok(moreGold > gold && moreExp > exp, `${gold} ${moreGold}, ${exp} ${moreExp}`);
});

// ---------- special lines ----------

test('Bleed: a critical hit opens a wound for everybody, and deeper ones for the rogue', () => {
  const { time, perSecond } = PASSIVES.openWounds;
  const woundOf = (cls, lines) => {
    const { game, hero, monster } = duel(cls, lines, { random: () => 0 });
    hero.attackIn = 0;
    const [first] = of(run(game, 0.6), 'damage');
    return { share: (monster.wounds?.[0]?.perSecond ?? 0) * time / first.amount };
  };
  assert.equal(woundOf('fighter', []).share, 0);
  assert.ok(Math.abs(woundOf('fighter', [line('bleed')]).share - SPECIALS.bleed.max) < 0.02);
  assert.ok(Math.abs(woundOf('rogue', [line('bleed')]).share - SPECIALS.bleed.max - perSecond * time) < 0.02);
  const [bare, more] = withThem('fighter', line('bleed'));
  close(more.critChance - bare.critChance, SPECIALS.bleed.crit);
});

test('Frost: hits chill, real ice still works on top and lasts longer, and it never chills for ever', () => {
  const { game, hero } = duel('fighter', [line('frost')], { random: () => 0 });
  hero.attackIn = 0;
  assert.equal(of(run(game, 0.6), 'chill').length, 1);
  const small = { ...noEffects(), boss: false, stunFor: 0 };
  assert.ok(gearChill(small));
  assert.ok(!gearChill(small), 'not again while it lasts');
  assert.ok(iceTakes(small), 'a freezing skill is not kept from working');
  freeze(small);
  close(small.frozenFor, FREEZE.time * SPECIALS.frost.longer);
  close(small.freezeRest, small.frozenFor + FREEZE.rest);
  const rested = { ...noEffects(), boss: false, stunFor: 0, freezeRest: 1 };
  assert.ok(!gearChill(rested), 'not while it rests from ice');
  const plain = freeze({ ...noEffects(), boss: false, stunFor: 0 });
  close(plain.frozenFor, FREEZE.time);
});

test('Breaker: the strong hit makes cracks, a second one only above 100%', () => {
  const cracks = (lines, random) => {
    const { game, hero, monster } = duel('fighter', lines, { random, kind: 'coalBeetle' });
    hero.strongIn = 0;
    run(game, 0.8);
    return monster.cracks;
  };
  const without = cracks([], () => 0.99);
  assert.equal(cracks([line('breaker')], () => 0), without + 1);
  assert.equal(cracks([line('atk')], () => 0), without);
});

test('Echo: the skill goes off a second time and never a third, and only skills that hit or heal can', () => {
  const { game, monster } = duel('fighter', [line('echo')], { random: () => 0, equipped: ['shieldBump'] });
  const events = run(game, 3);
  assert.equal(of(events, 'again').length, 1);
  const { game: other } = duel('fighter', [], { random: () => 0, equipped: ['shieldBump'] });
  assert.ok(of(events, 'damage').length >= 2 * of(run(other, 3), 'damage').length, 'both hit');
  assert.ok(monster.hp < 1e12);
  assert.ok(SPECIALS.echo.kinds.every((kind) => !['helpers', 'field', 'guard', 'trap'].includes(kind)));
  assert.ok(SPECIALS.echo.kinds.every((kind) => Object.values(SKILLS).some((skill) => skill.kind === kind)));
});

// ---------- what is better ----------

test('worth counts the main number and the lines, for the goal of the class', () => {
  const lines = (id) => hat('heavy', [line(id)]);
  assert.ok(worthOf(lines('hp'), 'fighter') > worthOf(lines('atk'), 'fighter') && worthOf(lines('atk'), 'berserker') > worthOf(lines('hp'), 'berserker'));
  assert.ok(worthOf(hat('heavy', [line('hp', 1)]), 'fighter') > worthOf(hat('heavy', [line('hp', 0)]), 'fighter'));
  const bow = (id) => ({ ...item('bow'), lines: [line(id)] });
  assert.equal(worthOf(bow('healing'), 'archer'), worthOf({ ...item('bow'), lines: [] }, 'archer'), 'useless lines are worth nothing');
  for (const cls of ALL) for (const id of Object.keys(LINES)) assert.ok(worthOf(hat(null, [line(id)]), cls) >= worthOf(hat(null, []), cls));
  const game = newGame();
  const fighter = game.heroes.find((h) => h.cls === 'fighter');
  fighter.gear.hat = hat('heavy', [line('hp')]);
  assert.equal(compare(fighter, { ...fighter.gear.hat, id: 9 }), 0);
});

test('nothing with a special line counts as weak gear like the rest', () => {
  const game = newGame();
  for (const h of game.heroes) h.gear.hat = { ...hat(familyOf(h.cls), [], { tier: 8, rank: 'legendary' }) };
  putInBag(game, item('hat', 1, 'rare', { family: 'heavy', lines: [line('gold')] }));
  putInBag(game, item('hat', 1, 'unique', { family: 'heavy', ...apart([line('gold'), line('echo')]) }));
  assert.deepEqual([weakerItems(game).map(({ id }) => id), weakerSpecials(game).map(({ id }) => id)], [[1], [2]]);
  assert.ok(isWeaker(game, game.bag[1]));
  assert.ok(linesInShort(game.bag[1]).includes('★ Echo'));
});

// ---------- the save ----------

const oldItem = (id, type, rank = 'epic', tier = 4) => ({ id, type, tier, rank });
function oldSave() {
  const heroes = Object.fromEntries(ALL.map((cls, i) => [cls, Object.assign(freshHero(cls), { level: 30, gear: { ...noGear(), hat: oldItem(100 + i, 'hat', 'legendary'), weapon: oldItem(200 + i, Object.keys(GEAR).find((type) => GEAR[type].cls === cls), 'unique') } })]));
  return copy({ stage: 30, cleared: 30, heroes, bag: Array.from({ length: 40 }, (_, i) => oldItem(i + 1, ['hat', 'gloves', 'shoes', 'bow'][i % 4], ['rare', 'epic', 'unique', 'legendary'][i % 4])), nextItem: 300 });
}

test('gear from before keeps its tier and rank, gets its lines once and always the same ones, and nobody loses what they wear', () => {
  const clean = sanitise(oldSave());
  assert.deepEqual(sanitise(oldSave()), clean, 'loading twice gives the same');
  assert.deepEqual(sanitise(copy(clean)), clean, 'and the second loading changes nothing');
  assert.equal(clean.bag.length, 40);
  for (const cls of ALL) {
    const { hat: worn, weapon } = clean.heroes[cls].gear;
    assert.deepEqual([worn.family, worn.tier, worn.rank, worn.lines.length, weapon.family], [CLASSES[cls].family, 4, 'legendary', 4, undefined], cls);
    assert.equal(worn.glow.length, 3);
    assert.ok(canWear(cls, worn));
  }
  assert.deepEqual([...new Set(clean.bag.filter((one) => one.type !== 'bow').map((one) => one.family))].sort(), ['cloth', 'heavy', 'light']);
  for (const { rank, lines } of clean.bag) assert.equal(lines.filter((one) => !isSpecial(one)).length, LINE_RANKS[rank].lines);
  const early = sanitise({ bag: Array.from({ length: 60 }, (_, i) => oldItem(i + 1, 'hat')) });
  assert.ok(early.bag.every((one) => ['fighter', 'rogue', 'mage', 'archer'].some((cls) => canWear(cls, one))), 'a family of somebody who has joined');
  assert.deepEqual(progressOf(newGame(clean)).bag, clean.bag);
});

test('made up lines are thrown out, and what is missing is filled up', () => {
  const bad = [line('atk', 7), line('atk', 0.5), line('toString'), line('__proto__'), line('hp', NaN), { id: 'hp' }, null, 5, line('echo', 1), line('bleed', 1), line('gold', -3), line('skills'), line('crit'), line('boss')];
  const check = (rank, lines) => {
    const [one] = sanitise({ bag: [{ id: 4, type: 'hat', tier: 3, rank, family: 'cloth', lines, hack: 1 }] }).bag;
    assert.deepEqual(Object.keys(one), ['id', 'type', 'tier', 'rank', 'family', 'lines', 'glow']);
    assert.equal(one.glow.length, rank === 'common' ? 0 : 3);
    assert.equal(one.lines.length, LINE_RANKS[rank].lines, rank);
    assert.equal(new Set(one.lines.map(({ id }) => id)).size, one.lines.length);
    assert.ok(one.lines.every((l) => Object.keys(l).join() === 'id,roll' && l.roll >= 0 && l.roll <= 1));
    return one;
  };
  assert.deepEqual(check('rare', bad).lines, [line('atk', 1)]);
  assert.deepEqual(check('unique', bad).lines, [line('atk', 1), line('gold', 0), line('skills')]);
  assert.deepEqual(check('unique', bad).glow[0], { id: 'echo', rank: 'unique' }, 'a special line from before the glow lines stays');
  for (const lines of [[], null, 'x', {}, 7, [[]], Array(5000).fill(line('atk'))]) for (const rank of Object.keys(LINE_RANKS)) check(rank, lines);
  assert.equal(sanitise({ bag: [{ id: 4, type: 'hat', tier: 3, rank: 'rare', family: 'toString' }, { id: 5, type: 'bow', tier: 1, rank: 'rare', family: 'heavy' }] }).bag.map((one) => one.family).join(), `${sanitise({ bag: [oldItem(4, 'hat', 'rare', 3)] }).bag[0].family},`);
  assert.ok(cleanLines(withLines({ id: 1, type: 'hat', tier: 1, rank: 'rare' }, 'cloth'), undefined).length === 1);
});

test('the short form on the way to the server holds everything, and a broken one is only a lost item', () => {
  const clean = sanitise(oldSave());
  assert.deepEqual(sanitise(copy(packed(clean))), clean);
  for (const one of clean.bag) { const back = unpackItem(packItem(one)); assert.deepEqual([back.lines, back.glow], [one.lines, one.glow]); }
  assert.ok(typeof packed(clean).bag[0] === 'string' && typeof clean.bag[0] === 'object', 'the save itself is not touched');
  for (const text of ['', ' ', '1', '1 hat', '1 hat 9 rare - ', 'x hat 1 rare - ', '1 toString 1 rare - ', `1 hat 1 ${'rare'.repeat(1e4)}`]) assert.deepEqual(sanitise({ bag: [text] }).bag, [], text.slice(0, 30));
  assert.equal(sanitise({ bag: ['1 hat 1 rare - atk999,hp,??'] }).bag[0].lines.length, 1);
});

// ---------- raids on camps ----------

test('in a raid on a camp the lines work too, and the server gets the same result', () => {
  const lines = ['bleed', 'frost', 'breaker', 'echo', 'skills', 'sooner', 'healing', 'boss', 'ult'].map((id) => line(id));
  const heroes = (more) => ['fighter', 'mage', 'rogue', 'archer'].map((cls) => ({ cls, level: 12, gear: Object.fromEntries(['weapon', 'gloves', 'hat', 'shoes'].map((slot, i) => [slot, { id: i + 1, type: slot === 'weapon' ? Object.keys(GEAR).find((type) => GEAR[type].cls === cls) : slot, tier: 3, rank: 'rare', ...apart(more) }])) }));
  const camp = CAMPS.find(({ id }) => id === 'tollBend');
  const fight = (more) => {
    const setup = { camp, heroes: heroes(more), army: { ...usual(5), level: 2, barracks: 1, yard: 1 }, items: [], seed: 4 };
    const siege = newSiege(setup);
    for (let n = 0; n < 4; n++) deploy(siege, siege.squad[n]?.cls ?? 'militia', 1, 12);
    deploy(siege, 'heroes', 1, 12);
    let slowed = 0;
    const events = [];
    while (!siege.over && siege.time < 60) { stepSiege(siege, 0.05); events.push(...takeSiegeEvents(siege)); if (siege.buildings.some((one) => one.slow)) slowed++; }
    return { siege, slowed, hits: of(events, 'hit').length, share: siege.buildings.reduce((sum, one) => sum + Math.max(0, one.hp) / one.maxHp, 0), sent: siege.units.some((unit) => unit.cls), skills: siege.units.find((unit) => unit.cls)?.skills };
  };
  const [bare, more] = [fight([]), fight(lines)];
  assert.ok(bare.sent && more.sent);
  assert.ok(more.share < bare.share, `${more.share} left, not ${bare.share}`);
  assert.equal(bare.slowed, 0);
  assert.ok(more.slowed > 0, 'Frost makes towers slower');
  assert.ok(more.skills[0].all < bare.skills[0].all);
  assert.deepEqual(fight(lines).siege.buildings.map((one) => one.hp), more.siege.buildings.map((one) => one.hp), 'the same luck, the same raid');
});

// ---------- on the screen ----------

test('the card of an item: the main number apart, every line with its mark, and the special one with a sentence', () => {
  const game = newGame(freshProgress());
  const lines = [line('atk', 1), line('gold', 0), line('hp', 0.5), line('echo', 0.5)];
  game.bag.push(hat('heavy', lines, { id: 7, rank: 'unique' }), { ...item('bow'), id: 8, lines: [line('healing')] });
  const card = infoOf(game, 'item fighter 7');
  assert.match(card.sub, /heavy armor/);
  assert.match(card.gives, /HP/);
  assert.equal(card.lines.match(/<li/g).length, 4);
  assert.match(card.lines, /Unique/, 'the rank of a glow line');
  assert.match(card.lines, /special.*Echo.*chance that a skill/s);
  assert.match(card.lines, /roll 5 of 5.*roll 1 of 5.*roll 3 of 5/s);
  assert.deepEqual(card.rows.find(([what]) => what === 'Overall').at(-1), 'better');
  assert.match(infoOf(game, 'item mage 7').about, /Heavy armor, for the Fighter\.$/, 'the Berserker is not here yet');
  assert.match(infoOf(game, 'item archer 8').hint, /does nothing for the Archer/);
  assert.deepEqual([0, 0.19, 0.2, 0.5, 0.99, 1].map(pipsOf), [1, 1, 2, 3, 5, 5]);
  assert.deepEqual(lineSums(null).atk, 0);
});

test('two items with Bleed both bring their critical chance', () => {
  const gear = { ...noGear(), hat: hat('light', [line('bleed')]), gloves: { ...hat('light', [line('bleed')]), id: 2, type: 'gloves' } };
  close(lineSums(gear).crit, 2 * SPECIALS.bleed.crit);
});

test('the shield of Fan Wave grows with the healing line', () => {
  const shield = (lines) => {
    const { game, hero } = duel('chanter', lines);
    run(game, 0.05); // the song begins
    game.chant.id = game.tune = 'stone';
    hero.equipped[0] = 'fanWave';
    hero.castIn = 0;
    hero.hp = maxHp(hero) * 0.3;
    return of(run(game, 1), 'shield')[0].amount;
  };
  assert.ok(shield([line('healing')]) > shield([]));
});

test('an Echo fills the ultimate of the healer only once', () => {
  const charge = (lines) => {
    const { game, hero } = duel('mage', lines, { random: () => 0, equipped: ['warmGlow'] });
    Object.assign(hero, { attackIn: 1e9, strongIn: 1e9, hp: maxHp(hero) * 0.2 });
    const events = run(game, 1.5);
    return [hero.ult.charge, of(events, 'again').length];
  };
  const [[once, none], [twice, one]] = [charge([]), charge([line('echo')])];
  assert.deepEqual([none, one], [0, 1]);
  close(once, twice, 'the charge');
});
