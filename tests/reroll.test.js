// Rerolls of glow lines and bonus stats: the rules, what the server decides, and what the cheat check refuses.
import { freshProgress } from '../src/rules/team.js';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { judge } from '../server/guard.js';
import { LINES, SPECIALS } from '../src/data/gear-lines.js';
import { BONUS_TIERS, DUST_GIFT, GLOW, RANK_ORDER, RANK_UP, REROLL_DUST, REROLL_GOLD } from '../src/data/reroll.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { heroStats } from '../src/rules/levels.js';
import { packItem, unpackItem, withLines } from '../src/rules/gear-lines.js';
import { canPay, chancesOf, cleanWish, itemOf, mostHits, priceOf, rankUpOf, reroll, swapItem, takeReroll, turnsOf } from '../src/rules/reroll.js';
import { SAVE_VERSION, packed, sanitise } from '../src/save.js';
import { newClient, startWorld } from './helpers.js';
import { seeded } from './simulate.js';

const copy = (value) => JSON.parse(JSON.stringify(value));
const hat = (rank = 'rare', more = {}) => ({ ...withLines({ id: 5, type: 'hat', tier: 4, rank }, 'heavy'), ...more });
const wish = (more = {}) => cleanWish({ kind: 'glow', ...more });
const roller = (seed = 1) => { const luck = seeded(seed); return () => luck; };

// ---------- the rules ----------

test('a reroll changes what is not locked, and never the item as it was', () => {
  const luck = roller();
  for (const rank of RANK_ORDER) for (const locks of [[], [0], [1], [0, 2]]) for (let i = 0; i < 300; i++) {
    const item = hat(rank), before = copy(item);
    const { keep, fresh, up } = reroll(item, wish({ locks }), luck);
    assert.deepEqual(copy(item), before);
    assert.deepEqual(keep.glow, item.glow, 'the current lines stay');
    for (const at of locks) assert.deepEqual(fresh.glow[at], item.glow[at]);
    assert.equal(fresh.glow.length, GLOW.lines);
    assert.deepEqual([keep.rank, keep.lines, keep.turns], [fresh.rank, fresh.lines, fresh.turns], 'a higher rank stays, whichever lines are chosen');
    assert.deepEqual(turnsOf(keep).slice(0, 2), [GLOW.locks[locks.length], 0]);
    assert.equal(keep.rank, up ? RANK_ORDER[RANK_ORDER.indexOf(rank) + 1] : rank);
    assert.equal(keep.lines.length, RANK_ORDER.indexOf(keep.rank) + 1);
    assert.deepEqual(keep.lines.slice(0, item.lines.length), item.lines);
    const special = fresh.glow.filter(({ id }) => SPECIALS[id]).map(({ id }) => id);
    assert.equal(new Set(special).size, special.length);
  }
});

test('bonus stats: all of them change, never one twice, the glow lines and the rank stay, and there is nothing to lock', () => {
  const luck = roller(2), item = hat('unique');
  const tiers = [0, 0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) {
    const { fresh, up } = reroll(item, wish({ kind: 'bonus' }), luck);
    assert.deepEqual([up, fresh.rank, fresh.glow, fresh.turns], [false, 'unique', item.glow, [0, 1, 0]]);
    assert.equal(new Set(fresh.lines.map(({ id }) => id)).size, 3);
    for (const { roll } of fresh.lines) tiers[Math.min(4, Math.floor(roll * 5))]++;
  }
  tiers.forEach((n, i) => assert.ok(Math.abs(n / 120 - BONUS_TIERS[i]) < 2.5, `tier ${i + 1}: ${n / 120}%, not ${BONUS_TIERS[i]}%`));
  assert.equal(wish({ kind: 'bonus', locks: [0] }), null);
});

test('the rank goes up as often as the page says, for certain in the end, and never down', () => {
  const luck = roller(3);
  for (const [rank, { chance, sure }] of Object.entries(RANK_UP)) {
    let ups = 0;
    for (let i = 0; i < 20000; i++) if (reroll(hat(rank), wish(), luck).up) ups++;
    assert.ok(Math.abs(ups / 20000 - chance) < 0.006, `${rank}: ${ups}`);
    let item = hat(rank), tries = 0;
    while (item.rank === rank) { assert.equal(rankUpOf(item).at, sure - tries); item = reroll(item, wish(), () => () => 0.99).keep; tries++; }
    assert.deepEqual([tries, item.rank, item.turns[2]], [sure, RANK_ORDER[RANK_ORDER.indexOf(rank) + 1], 0]);
  }
  assert.equal(rankUpOf(hat('legendary')), null);
  const { fresh, up } = reroll(hat('rare'), wish({ locks: [0, 1] }), () => () => 0);
  assert.ok(up && fresh.glow[2].rank === 'epic', 'a new rank shows at once, also with the first line locked');
});

test('the lines come as often as the page says', () => {
  const luck = roller(4), item = hat('legendary');
  const seen = {};
  for (let i = 0; i < 30000; i++) { const { id } = reroll(item, wish(), luck).fresh.glow[0]; seen[id] = (seen[id] ?? 0) + 1; }
  const all = chancesOf(item, 'glow');
  assert.ok(Math.abs(all.reduce((sum, one) => sum + one.chance, 0) - 1) < 1e-9);
  for (const { id, chance } of all) assert.ok(Math.abs((seen[id] ?? 0) / 30000 - chance) < 0.012, `${id}: ${seen[id] / 30000}, not ${chance}`);
});

test('until the wanted lines come: it stops there, on a new rank, or after so many tries', () => {
  const luck = roller(5);
  for (let i = 0; i < 200; i++) {
    const { fresh, up, tries, keep } = reroll(hat('unique'), wish({ count: 30, want: ['atk', 'crit'], least: 2 }), luck);
    assert.equal(keep.turns[0], tries);
    if (!fresh) assert.equal(tries, 30);
    else assert.ok(up || fresh.glow.filter(({ id }) => ['atk', 'crit'].includes(id)).length >= 2);
  }
  for (const bad of [{ kind: 'x' }, { locks: [0, 0] }, { locks: [0, 1, 2] }, { locks: [3] }, { locks: 'a' }, { count: 0 }, { count: 101 }, { count: 1.5 }, { want: 'atk' }, { want: [1] }, { least: 4 }]) assert.equal(wish(bad), null, JSON.stringify(bad));
  assert.equal(wish({ count: 50 }).count, 1, 'without wanted lines it is one');
});

test('prices: more with locks, and paying takes gold and dust from whoever still has the item', () => {
  const item = hat('epic');
  assert.deepEqual(priceOf(item, 'glow', [1, 2]), { gold: REROLL_GOLD.glow[3] * 4, dust: REROLL_DUST.glow * 4 });
  assert.equal(canPay({ gold: 1e12, dust: REROLL_DUST.glow * 7 + 1 }, item, 'glow'), 7);
  assert.equal(canPay({ gold: REROLL_GOLD.bonus[3] * 3, dust: 0 }, item, 'bonus'), 3);
  const game = newGame(sanitise({ stage: 9, gold: 100000, dust: 50, nextItem: 9, bag: [item] }));
  const [mine] = game.bag;
  const { keep, fresh } = reroll(mine, wish({ locks: [0] }), roller(6));
  assert.ok(takeReroll(game, mine, keep));
  assert.deepEqual([game.gold, game.dust, game.bag[0]], [100000 - REROLL_GOLD.glow[3] * 2, 50 - REROLL_DUST.glow * 2, keep]);
  swapItem(game, fresh);
  assert.equal(itemOf(game, 5), fresh);
  game.bag = [];
  assert.equal(takeReroll(game, fresh, keep), false);
  assert.equal(game.dust, 50 - REROLL_DUST.glow * 2, 'nothing paid');
});

test('new lines on worn gear count at once', () => {
  const game = newGame(sanitise({ heroes: { fighter: { level: 20, gear: { hat: hat('legendary') } } } }));
  const hero = game.heroes.find((h) => h.cls === 'fighter');
  const before = heroStats(hero).atk;
  swapItem(game, { ...hero.gear.hat, glow: [0, 1, 2].map(() => ({ id: 'atk', rank: 'legendary' })) });
  assert.ok(heroStats(hero).atk > before * (1 + LINES.atk.max * 3));
});

test('a wish that can never come is known before it costs anything', () => {
  const item = hat('legendary', { glow: [{ id: 'bleed', rank: 'legendary' }, { id: 'atk', rank: 'unique' }, { id: 'hp', rank: 'unique' }] });
  const most = (...args) => mostHits(item, ...args);
  assert.deepEqual([most('bonus', [], ['atk']), most('bonus', [], ['atk', 'hp']), most('glow', [], ['atk']), most('glow', [], ['bleed']), most('glow', [], ['bleed', 'echo'])], [1, 2, 3, 1, 2]);
  assert.deepEqual([most('glow', [0], ['bleed']), most('glow', [0], ['bleed', 'echo']), most('glow', [1], ['atk']), most('glow', [1], ['hp']), most('glow', [], ['nothing'])], [1, 2, 3, 2, 0]);
  const all = chancesOf(item, 'glow', 'legendary', [0]);
  assert.ok(!all.some(({ id }) => id === 'bleed') && Math.abs(all.reduce((sum, one) => sum + one.chance, 0) - 1) < 1e-9, 'the page knows what is locked');
});

test('gold that was spent in the meantime: nothing is paid and nothing changes', () => {
  const game = newGame(sanitise({ gold: 10, dust: 50, nextItem: 9, bag: [hat('epic')] }));
  const [mine] = game.bag;
  assert.equal(takeReroll(game, mine, reroll(mine, wish(), roller()).keep), false);
  assert.deepEqual([game.gold, game.dust, game.bag[0]], [10, 50, mine]);
});

// ---------- the save ----------

test('a rerolled item survives the save and the short form, and an older save gets glow lines and a gift of dust once', () => {
  const { fresh } = reroll(hat('epic'), wish(), roller(7));
  const item = { ...fresh, sig: '0123456789abcdef' };
  assert.deepEqual(unpackItem(packItem(item)), item);
  const bow = withLines({ id: 6, type: 'bow', tier: 2, rank: 'unique' });
  assert.deepEqual(unpackItem(packItem(bow)), bow, 'a weapon has no family');
  const save = sanitise({ nextItem: 9, bag: [item], dust: 4 });
  assert.deepEqual(save.bag, [item]);
  assert.deepEqual(sanitise(copy(packed(save))), save);
  const old = sanitise({ nextItem: 9, bag: [{ id: 5, type: 'hat', tier: 4, rank: 'epic', family: 'heavy', lines: [{ id: 'atk', roll: 0.5 }, { id: 'hp', roll: 0.7 }] }] }, NaN, 28);
  assert.deepEqual([old.dust, old.bag[0].lines, old.bag[0].glow.length], [DUST_GIFT, [{ id: 'atk', roll: 0.5 }, { id: 'hp', roll: 0.7 }], 3]);
  assert.equal(sanitise(copy(old)).dust, DUST_GIFT, 'not again');
});

// ---------- the server ----------

const world = await startWorld({ fair: true });
after(() => world.end());
let names = 0;
async function player(name = `Roller${names++}`) {
  const client = newClient(world);
  await client.signUp(name);
  const { data } = await client.call('GET', '/api/save');
  let seq = 0, revision = data.revision;
  const put = async (progress) => {
    world.time += 60_000;
    const answer = await client.call('PUT', '/api/save', { player: data.id, version: SAVE_VERSION, tab: 'tab-12345678', seq: ++seq, baseRevision: revision, progress: packed(progress) });
    if (answer.status === 200) revision = answer.data.revision;
    return answer;
  };
  const ask = (item, more = {}) => client.call('POST', '/api/reroll', { player: data.id, version: SAVE_VERSION, item: item?.lines ? packItem(item) : item, kind: 'glow', locks: [], count: 1, ...more });
  const start = sanitise({ dust: 40, gold: 1500, nextItem: 30, heroes: sanitise(undefined).heroes, bag: [withLines({ id: 21, type: 'hat', tier: 1, rank: 'rare' }, 'heavy'), withLines({ id: 22, type: 'shoes', tier: 1, rank: 'rare' }, 'light')] });
  assert.equal((await put(start)).status, 200);
  return { id: data.id, client, put, ask, start };
}

test('the server rolls, the same question has the same answer, and a paid reroll can be saved', async () => {
  const { ask, put, start } = await player();
  const [item] = start.bag;
  const [one, two] = [await ask(item), await ask(item)];
  assert.equal(one.status, 200, one.text);
  assert.deepEqual(one.data, two.data, 'asking again is no second chance');
  const game = newGame(start);
  const [keep, fresh] = [one.data.item, one.data.fresh].map(unpackItem);
  assert.ok(takeReroll(game, game.bag[0], keep));
  swapItem(game, fresh);
  assert.equal((await put(progressOf(game))).status, 200);
  const next = await ask(game.bag[0]);
  assert.equal(next.status, 200);
  assert.equal(turnsOf(unpackItem(next.data.item))[0], 2);
  assert.notEqual(next.data.fresh, one.data.fresh);
});

test('the server refuses items that are not real, and questions that make no sense', async () => {
  const { ask, start, client, id } = await player();
  const [item] = start.bag;
  const { data } = await ask(item);
  const rolled = unpackItem(data.fresh);
  const better = { ...rolled, glow: rolled.glow.map(() => ({ id: 'atk', rank: 'rare' })) };
  const other = await player();
  assert.equal((await other.ask(data.fresh)).status, 400, 'the item of somebody else');
  for (const bad of [better, { ...item, rank: 'legendary' }, { ...item, glow: better.glow }, '', 'x'.repeat(5000), 7]) assert.equal((await ask(bad)).status, 400, String(bad).slice(0, 20));
  for (const more of [{ kind: 'all' }, { locks: [0, 1, 2] }, { count: 5000 }, { want: 'x' }]) assert.equal((await ask(item, more)).status, 400, JSON.stringify(more));
  assert.equal((await client.call('POST', '/api/reroll', { player: 'other', version: SAVE_VERSION, item: packItem(item), kind: 'glow' })).status >= 400, true);
  assert.equal((await newClient(world).call('POST', '/api/reroll', { player: id, version: SAVE_VERSION, item: packItem(item), kind: 'glow' })).status, 401);
});

test('the cheat check refuses made up lines, unpaid rerolls and dust out of nowhere, and lets a paid one pass', async () => {
  const { ask, start } = await player();
  const [item] = start.bag;
  const { data } = await ask(item);
  const keep = unpackItem(data.item);
  const isSigned = (one) => one.sig === keep.sig;
  const T = Date.UTC(2026, 0, 1);
  const problem = (change, budget = null) => { const after = copy(start); change(after); return judge(start, sanitise(after), budget, T, T + 10_000, SAVE_VERSION, isSigned).problem; };
  assert.equal(problem((p) => { p.bag[0] = keep; p.gold -= REROLL_GOLD.glow[0]; p.dust -= REROLL_DUST.glow; }), null);
  assert.match(problem((p) => { p.bag[0].glow[0].id = p.bag[0].glow[0].id === 'atk' ? 'hp' : 'atk'; }), /changed by itself/);
  assert.match(problem((p) => { p.bag[0].turns = [1, 0, 1]; p.bag[0].sig = '0000000000000000'; }), /nobody made/);
  assert.match(problem((p) => { p.dust += 5000; }), /dust/);
  const spent = { at: T, exp: 9, gold: 1, stages: 9, finds: 9, legends: 9, wins: 9, lanterns: 9, goods: 900, dust: 0 };
  assert.match(problem((p) => { p.bag[0] = keep; }, spent), /dust/, 'not paid');
  // Going back to the lines from before a reroll.
  const paid = copy(start); paid.bag[0] = keep;
  assert.match(judge(sanitise(paid), sanitise(copy(start)), null, T, T + 10_000, SAVE_VERSION, isSigned).problem, /taken back|changed by itself/);
});

test('only what is in the save can be rerolled, so nothing invented gets a signature', async () => {
  const { ask, start } = await player();
  const made = withLines({ id: start.nextItem + 1, type: 'sword', tier: 1, rank: 'legendary' });
  assert.equal((await ask(made, { kind: 'bonus' })).status, 400);
  assert.equal((await ask(start.bag[0], { kind: 'bonus', count: 100, want: ['atk'], least: 2 })).status, 400, 'can never come');
});

test('the secret stays in the users folder and is never served', async () => {
  assert.match(await world.file('reroll-secret.txt'), /^[0-9a-f]{64}\s*$/);
  for (const path of ['/reroll-secret.txt', '/users/reroll-secret.txt', '/server/rolls.js']) assert.equal((await newClient(world).call('GET', path)).status, 404, path);
});
