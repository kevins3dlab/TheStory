import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { typeFor } from './kit.js';
import { BAG_SIZE, GEAR, GEAR_SLOTS, RANKS, TIERS } from '../src/data/gear.js';
import { FOUR, LINES_PAY, MORE_HP, MAX_STAGE, MONSTERS } from '../src/data/monsters.js';
import { changeGear, maxHp, newGame, progressOf, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import {
  betterFor, bonusOf, canWear, compare, dismantle, goldFor, isWeaker, noGear, putInBag, rollDrop, strengthOf, takeOff, tierAt, weakerItems, wear, wearBest,
} from '../src/rules/gear.js';
import { everyone } from '../src/rules/heroes.js';
import { heroStats } from '../src/rules/levels.js';
import { GEAR_ICONS } from '../src/ui/hand/gear.js';
import { drawGearIcon } from '../src/ui/skill-icons.js';
import { swingTime } from '../src/ui/fight.js';
import { found } from '../src/ui/gear-parts.js';
import { plain } from './plain.js';
import { fakeCanvas } from './fake-canvas.js';
import { LINEUPS, seeded, simulate } from './simulate.js';

const DT = 1 / 60;
const linesPay = (stage) => LINES_PAY.findLast(({ after }) => stage > after) ?? { hp: 1, small: 1, bossAtk: 1 };
const hero = (game, cls) => game.heroes.find((h) => h.cls === cls);
const gear = (type, tier = 1, rank = 'rare') => ({ type, tier, rank });
// A game with these items in the bag. Their ids are 1, 2, 3 and so on.
const withBag = (...items) => {
  const game = newGame();
  items.forEach((item) => putInBag(game, item));
  return game;
};
const ids = (items) => items.map((item) => item.id);
const fill = (game) => { while (putInBag(game, gear('hat'))); };
// The fighter alone, with one harmless monster right in front.
const duel = (game, extra = {}) => {
  for (const h of game.heroes) if (h.cls !== 'fighter') Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = [{ ...game.monsters[0], x: hero(game, 'fighter').x, hp: 1e9, maxHp: 1e9, atk: 0, ...extra }];
  return hero(game, 'fighter');
};

test('data: 19 types, 12 slots, 8 tiers, 5 ranks, and a higher tier or rank is always stronger', () => {
  assert.deepEqual([Object.keys(GEAR).length, Object.keys(GEAR_SLOTS).length, TIERS.length, Object.keys(RANKS).length], [19, 12, 8, 5]);
  for (const cls of Object.keys(CLASSES)) assert.equal(Object.values(GEAR).filter((g) => g.cls === cls && g.slot === 'weapon').length, 1);
  for (const key of ['odds', 'bossOdds']) assert.equal(Object.values(RANKS).reduce((sum, r) => sum + r[key], 0), 100);
  for (let tier = 1; tier <= 8; tier++) {
    const row = Object.keys(RANKS).map((rank) => strengthOf(gear('hat', tier, rank)));
    assert.deepEqual(row, [...row].sort((a, b) => a - b));
    if (tier > 1) assert.ok(row[1] > strengthOf(gear('hat', tier - 1)));
  }
});

test('the tier goes up every 4 stages and stops at 8', () => {
  assert.deepEqual([1, 4, 5, 8, 9, 28, 29, MAX_STAGE].map(tierAt), [1, 1, 2, 2, 3, 7, 8, 8]);
});

test('the same luck gives the same drops, a boss always drops, and bosses give better ranks', () => {
  const many = (boss, seed) => { const luck = seeded(seed); return Array.from({ length: 4000 }, () => rollDrop(9, boss, luck)); };
  assert.deepEqual(many(false, 5), many(false, 5));
  const boss = many(true, 5);
  const normal = many(false, 6).filter(Boolean);
  assert.ok(boss.every((d) => d && d.tier === 3));
  assert.ok(normal.length > 80 && normal.length < 220, `${normal.length} of 4000`);
  const good = (list) => list.filter((d) => d.rank !== 'rare').length / list.length;
  assert.ok(good(boss) > good(normal));
  assert.equal(new Set(boss.map((d) => d.type)).size, 7);
  assert.deepEqual(plain(rollDrop(1, true, () => 1)), { type: 'sword', tier: 1, rank: 'rare' }, 'odd luck is still a real item');
});

test('about 3 items per cleared stage, and the one of the first clear', () => {
  let drops = 0;
  let stages = 0;
  for (let seed = 1; seed <= 30; seed++) {
    for (const row of simulate({ minutes: 6, gear: true, seed }).rows.slice(0, 4)) { drops += row.drops; stages++; }
  }
  assert.ok(drops / stages > 3.4 && drops / stages < 4.6, String(drops / stages));
});

test('a boss drop lands in the bag and nobody puts it on; a full bag leaves it behind', () => {
  for (const full of [false, true]) {
    const game = newGame(undefined, seeded(3));
    if (full) fill(game);
    const before = game.bag.length;
    duel(game, { boss: true, kind: 'oldStump', hp: 0 });
    step(game, DT);
    const drops = takeEvents(game).filter((e) => e.type === 'drop');
    assert.deepEqual([drops.length, drops[0].left, game.bag.length - before], [1, full, full ? 0 : 1]);
    assert.ok(game.heroes.every((h) => Object.values(h.gear).every((item) => item === null)));
  }
});

test('each class only wears its own weapon, everything else fits everyone', () => {
  for (const [type, { cls }] of Object.entries(GEAR)) for (const who of Object.keys(CLASSES)) assert.equal(canWear(who, gear(type)), !cls || cls === who);
  const game = withBag(gear('sword'));
  assert.equal(wear(game, 'mage', 1), false);
  assert.equal(wear(game, 'fighter', 99), false);
  assert.equal(wear(game, 'fighter', 1), true);
  assert.deepEqual([game.bag.length, hero(game, 'fighter').gear.weapon.id], [0, 1]);
  assert.equal(wear(game, 'fighter', 1), false, 'not twice');
});

test('swapping works with a full bag, taking off does not', () => {
  const game = withBag(gear('hat', 1), gear('hat', 2));
  wear(game, 'mage', 1);
  fill(game);
  assert.equal(wear(game, 'mage', 2), true);
  assert.equal(game.bag.length, BAG_SIZE);
  assert.equal(takeOff(game, 'mage', 'hat'), false);
  assert.equal(hero(game, 'mage').gear.hat.id, 2);
  dismantle(game, [1]);
  assert.equal(takeOff(game, 'mage', 'hat'), true);
  assert.equal(takeOff(game, 'mage', 'hat'), false, 'nothing there any more');
  assert.equal(new Set(ids(game.bag)).size, BAG_SIZE);
});

test('wear best takes the strongest that fits, and leaves other heroes alone', () => {
  const game = withBag(gear('hat', 3), gear('hat', 2), gear('hat', 3, 'epic'), gear('sword', 1), gear('bow', 8));
  wear(game, 'archer', 3);
  assert.deepEqual(ids(betterFor(game, 'fighter')).sort(), [1, 4]);
  assert.equal(wearBest(game, 'fighter'), 2);
  assert.equal(wearBest(game, 'fighter'), 0);
  assert.deepEqual([hero(game, 'fighter').gear.hat.id, hero(game, 'archer').gear.hat.id], [1, 3]);
  assert.ok(compare(hero(game, 'fighter'), gear('hat', 2)) < 0);
});

test('weaker means: everybody who could wear it already has something as good', () => {
  const game = withBag(gear('hat', 2), gear('hat', 2), gear('hat', 1), gear('hat', 2), gear('sword', 3), gear('sword', 3), gear('sword', 4), gear('hat', 2));
  assert.deepEqual(weakerItems(game), [], 'empty slots keep everything');
  wear(game, 'fighter', 5);
  assert.deepEqual(ids(weakerItems(game)), [6], 'an equal sword goes, a better one stays');
  wear(game, 'fighter', 1);
  wear(game, 'mage', 2);
  assert.equal(isWeaker(game, gear('hat', 1)), false, 'the archer has no hat');
  wear(game, 'archer', 3);
  assert.equal(isWeaker(game, gear('hat', 2)), false, 'the archer could use it');
  assert.equal(isWeaker(game, gear('hat', 1)), false, 'the rogue on the bench has no hat');
  wear(game, 'rogue', 8);
  assert.equal(isWeaker(game, gear('hat', 1)), true);
});

test('dismantling pays once, by tier, and never takes worn gear', () => {
  const game = withBag(gear('hat', 1), gear('hat', 3), gear('sword', 2, 'legendary'));
  wear(game, 'mage', 1);
  assert.equal(goldFor(game.bag), 600);
  assert.deepEqual(dismantle(game, [1, 2, 2, 3, 99]), { count: 2, gold: 600, dust: 13, oil: 0 });
  assert.deepEqual(dismantle(game, [1, 2, 3]), { count: 0, gold: 0, dust: 0, oil: 0 });
  assert.deepEqual([game.gold, game.dust, game.bag.length, hero(game, 'mage').gear.hat.id], [600, 13, 0, 1]);
  assert.equal(putInBag(game, gear('bow')).id, 4, 'an old number is never used again');
});

test('each slot changes its own number', () => {
  const plain = heroStats({ cls: 'fighter', level: 10, gear: noGear() });
  const best = Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot) => [slot, gear(typeFor(slot, 'fighter'), 8, 'legendary')]));
  const geared = heroStats({ cls: 'fighter', level: 10, gear: best });
  assert.ok(geared.atk > plain.atk && geared.maxHp > plain.maxHp && geared.attackEvery < plain.attackEvery);
  assert.equal(plain.block, 0);
  assert.equal(geared.block, GEAR_SLOTS.shoes.most, 'the best shoes reach the limit and stay there');
  // A swing on the screen is over before the next one starts.
  for (const cls of Object.keys(CLASSES)) assert.ok(heroStats({ cls, level: 1, gear: { gloves: best.gloves } }).attackEvery > swingTime(cls), cls);
});

test('gloves really give more attacks', () => {
  const attacks = (gloves) => {
    const game = newGame();
    const h = duel(game);
    h.equipped = [null, null, null, null];
    h.gear.gloves = gloves;
    let n = 0;
    for (let t = 0; t < 30; t += DT) { step(game, DT); n += takeEvents(game).filter((e) => e.type === 'attack').length; }
    return n;
  };
  const extra = attacks(gear('gloves', 8)) / attacks(null) - 1;
  assert.ok(Math.abs(extra - bonusOf(gear('gloves', 8))) < 0.06, String(extra));
});

test('shoes and guard work together, and never stop everything', () => {
  const bite = (shoes, guardFor) => {
    const game = newGame();
    const h = duel(game, { atk: 100, attackIn: 0 });
    h.gear.shoes = shoes;
    Object.assign(h, { guardFor, guard: 0.5, castIn: 9 }); // no skill dazes the monster first
    step(game, DT);
    return maxHp(h) - h.hp;
  };
  const best = gear('shoes', 8, 'legendary');
  assert.deepEqual([bite(null, 0), bite(best, 0), bite(best, 4)].map(Math.round), [100, 60, 30]);
});

test('a hat never heals and never kills, however often it is swapped, and the stage goes on', () => {
  const game = withBag(gear('hat', 8, 'legendary'));
  const h = hero(game, 'fighter');
  Object.assign(game, { fight: 4 });
  h.hp = 40;
  for (let i = 0; i < 5; i++) {
    changeGear(game, (g) => wear(g, 'fighter', 1));
    assert.equal(h.hp, 40);
    changeGear(game, (g) => takeOff(g, 'fighter', 'hat'));
    assert.equal(h.hp, 40);
  }
  changeGear(game, (g) => wear(g, 'fighter', 1));
  h.hp = maxHp(h);
  changeGear(game, (g) => takeOff(g, 'fighter', 'hat'));
  assert.ok(h.hp > 0 && h.hp === maxHp(h));
  Object.assign(h, { fallen: true, hp: 0, reviveIn: 5 });
  changeGear(game, (g) => wear(g, 'fighter', 1));
  assert.deepEqual([h.hp, h.fallen, h.reviveIn, game.fight], [0, true, 5, 4]);
  assert.ok(!takeEvents(game).some((e) => e.type === 'restart'));
});

test('gear and bag survive a round trip, and the copy is separate', () => {
  const game = withBag(gear('hat', 2), gear('bow', 1, 'epic'));
  wear(game, 'archer', 2);
  const saved = progressOf(game);
  assert.deepEqual(progressOf(newGame(saved)), saved);
  takeOff(game, 'archer', 'weapon');
  assert.equal(saved.heroes.archer.gear.weapon.id, 2);
});

test('balance: early stages are safe, no gear stalls, and gear gets past the walls', () => {
  for (const lineup of LINEUPS) {
    const plain = simulate({ minutes: 150, lineup });
    // Without gear, 1-4 may be lost twice. It was once before levels needed 15% more EXP (step 2d).
    assert.ok(plain.rows.slice(0, 4).every((r) => r.wipes <= (r.stage < 4 ? 0 : 2)), `${lineup} stages 1 to 4`);
    // Usually 2 to 9 falls. One lucky run has a single one, before and after step 14.
    const fifth = plain.rows[4] ?? plain.unfinished;
    assert.ok(fifth.wipes >= 1 || fifth.falls >= 1, `${lineup} stage 5 is a struggle`);
    const lucky = simulate({ minutes: 150, lineup, gear: true });
    assert.ok(lucky.rows.slice(0, 4).every((r) => r.wipes === 0), `${lineup} stages 1 to 4 with gear`);
    // Without gear hardly anybody clears 1-10. It was 1-8 until Pinning Shot, which dazes a boss, came at level 8 (step 7),
    // and nobody until there were four heroes (step 16). Now and then a run gets to 2-3, before and after step 14.
    assert.ok(lucky.unfinished.stage >= plain.unfinished.stage + 4 && plain.unfinished.stage <= 13, `${lineup}: stage ${lucky.unfinished.stage} with gear, ${plain.unfinished.stage} without`);
    assert.equal(lucky.topLevelAt, null, 'level 60 takes longer than this');
  }
});

test('every gear type has its own icon that draws, and comes back after a graphics reset', async () => {
  for (const type of [...Object.keys(GEAR), 'ring', 'earrings', 'mask', 'necklace', 'belt', 'cape', 'charm']) assert.ok(GEAR_ICONS[type], type);
  assert.equal(new Set(Object.values(GEAR_ICONS).map(([color]) => color)).size, Object.keys(GEAR_ICONS).length);
  globalThis.window = { devicePixelRatio: 1 };
  const { keepDrawn } = await import('../src/ui/skill-icons.js');
  for (const type of Object.keys(GEAR_ICONS)) {
    const { ctx, count } = fakeCanvas();
    const canvas = Object.assign(new EventTarget(), { getContext: () => ctx });
    keepDrawn(canvas, (c) => drawGearIcon(c, type));
    const once = count.drawn;
    assert.ok(once >= 4, type);
    canvas.dispatchEvent(new Event('contextrestored'));
    assert.equal(count.drawn, once * 2);
  }
});

test('drops close together share one message', () => {
  const drop = (left, ...item) => ({ left, item: gear(...item) });
  assert.equal(found([drop(false, 'hat', 7, 'epic')]), 'Found Epic Moon Hat.');
  assert.equal(found([drop(false, 'hat'), drop(false, 'bow'), drop(false, 'bow'), drop(true, 'shoes')]), 'Found 3 items. Bag full! Left behind: Rare Twig Shoes.');
});

test('a whole game with the same luck finds the same things', () => {
  const play = (seed) => progressOf(simulate({ minutes: 12, seed }).game).bag;
  assert.ok(play(4).length > 5);
  assert.deepEqual(play(4), play(4));
  assert.notDeepEqual(play(4), play(5));
});

test('a normal monster drops something 3.6% of the time', () => {
  const luck = seeded(1);
  let drops = 0;
  for (let i = 0; i < 100_000; i++) if (rollDrop(1, false, luck)) drops++;
  assert.ok(drops > 3400 && drops < 3800, String(drops));
});

test('monsters grow as planned, and some bosses are stronger', () => {
  const first = (stage, fight) => {
    const game = newGame({ ...progressOf(newGame()), stage, fight });
    spawnFight(game);
    while (fight === 9 && !game.monsters.some((m) => m.boss)) { game.monsters = []; step(game, 0.1); }
    const m = fight === 9 ? game.monsters.find((one) => one.boss) : game.monsters[0];
    const atk = m.boss ? m.atk : m.atk / FOUR; // the attack of a boss has its own number for every stage since step 17
    return { ...m, all: m.maxHp, maxHp: m.maxHp / FOUR, atk, now: [Math.round(m.maxHp / FOUR), Number(atk.toFixed(1))] };
  };
  assert.deepEqual([first(1, 0).all, first(1, 9).all], [Math.round(30 * FOUR), Math.round(405 * FOUR)], 'four heroes: everybody has more. The rest is without that');
  // The small one, stages 1, 3, 5 and 29.
  assert.deepEqual([1, 3, 5].map((stage) => first(stage, 0).now), [[30, 2.4], [81, 5.8], [156, 9.4]]);
  const [late, hits] = first(29, 0).now;
  assert.ok(Math.abs(late - 15985.4 * linesPay(29).small) <= 2 && hits === 193.8, `${late} ${hits}`);
  // The HP of every boss grow as Old Stump's did when it stood at the end of every stage: these were its HP on 1, 5, 10, 20 and 30, before MORE_HP and LINES_PAY. The last number is how many times its own attack a boss has there.
  const { hp } = MONSTERS.oldStump;
  for (const [stage, wasHp, times] of [[1, 405, 1], [5, 2059, 7.5], [10, 8571, 15.4], [20, 33567, 50], [30, 165672, 130]]) {
    const boss = first(stage, 9);
    const own = MONSTERS[boss.kind];
    assert.ok(Math.abs(boss.maxHp - (wasHp * own.hp * (MORE_HP.findLast(({ after }) => stage > after)?.boss ?? 1) * linesPay(stage).hp) / hp) <= 3 && Math.abs(boss.atk - times * own.atk * linesPay(stage).bossAtk) <= 0.15, `${stage}: ${boss.now}`);
  }
  assert.deepEqual(first(10, 9).now, [Math.round(8571 * linesPay(10).hp), Number((323.4 * linesPay(10).bossAtk).toFixed(1))], 'Old Stump itself');
});

test('shoes past the limit are no better than shoes at the limit', () => {
  const game = withBag(gear('shoes', 7, 'legendary'), gear('shoes', 8, 'legendary'));
  for (const h of everyone(game)) h.gear.shoes = game.bag[0];
  assert.equal(compare(game.heroes[0], game.bag[1]), 0);
  assert.deepEqual([betterFor(game, 'fighter'), isWeaker(game, game.bag[1])], [[], true]);
});
