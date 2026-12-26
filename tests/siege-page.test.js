// The page of the raids on camps: its words, starting, putting groups down, pausing and paying once.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fakePage } from './fake-page.js';
import { CAMPS, SIEGE_OPENS } from '../src/data/siege.js';
import { newGame } from '../src/rules/combat.js';
import { armyChoice, groupsAllowed, paySiege, setArmy, startSiege, startTest } from '../src/rules/siege-reward.js';
import { HOME } from '../src/rules/siege-progress.js';
import { deploy, mayDeploy } from '../src/rules/siege.js';
import { clockWords, endWords, giftWords, gotWords, groupWords, hurdleWords, testWords, weakWords } from '../src/ui/siege-words.js';

test('the clock and the words of a siege', () => {
  assert.deepEqual([180, 59.2, 9, 0].map(clockWords), ['3:00', '1:00', '0:09', '0:00']);
  assert.equal(groupWords('slinger', { militia: 0, slinger: 1, heroes: 0 }), 'Slingers go in. 1 group left.');
  assert.equal(groupWords('heroes', { militia: 0, slinger: 0, heroes: 0 }), 'The squad goes in. Everybody is in the fight.');
  for (const why of ['all', 'nobody', 'time', 'left']) assert.ok(endWords({ why, lanterns: 1 }));
  assert.match(gotWords({ lanterns: 2, fresh: 2, wood: 80, stone: 80, gold: 600, waits: 0, left: 0 }, 'The Toll Bend'), /^2 new lanterns: \+80 wood, 80 stone and 600 gold\. The Toll Bend is open now!$/);
  assert.match(gotWords({ lanterns: 0, fresh: 0, wood: 0, stone: 0, gold: 0, waits: 0, left: 0 }), /No lantern yet/);
  assert.match(gotWords({ lanterns: 3, fresh: 0, wood: 0, stone: 0, gold: 0, waits: 0, left: 0 }), /No reward this time/);
});

test('a closed camp says what opens it, an open one what it gives', () => {
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage - 1;
  assert.match(hurdleWords(game, CAMPS[1].id), /^Opens after stage 1-5\.$/);
  game.cleared = SIEGE_OPENS.stage;
  assert.ok(hurdleWords(game, CAMPS[1].id).includes(CAMPS[0].name));
  assert.match(giftWords(game, CAMPS[0].id), /^Each new lantern brings/);
  game.kingdom.sieges.best[CAMPS[0].id] = 3;
  assert.match(giftWords(game, CAMPS[0].id), /You have all three lanterns.*this hour/);
});

test('start, put down, pause, give up: paid exactly once', async (t) => {
  const { part } = fakePage(t);
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const { createSiegePage } = await import('../src/ui/siege-page.js');
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage;
  let paid = 0, siege = null;
  const page = createSiegePage({
    onStart: (camp, skills) => (siege = startSiege(game, camp, skills)),
    onPay: (one) => { paid += 1; return paySiege(game, one); },
    onBack() {},
  });
  part('siege-page').hidden = false;
  page.open(game);
  assert.equal(page.isFighting(), false);
  assert.equal(part('siege-start').disabled, false);
  part('siege-start').onclick();
  assert.ok(siege, 'the fight begins');
  assert.deepEqual([page.isFighting(), part('siege-before').hidden, part('siege-fight').hidden], [true, true, false]);

  page.update(game, [], 1);
  assert.equal(siege.time, 0, 'the clock waits for the first group');
  const cv = part('siege-view');
  const press = (key) => cv.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key }));
  press('ArrowDown');
  assert.ok(mayDeploy(siege, 21.5, 21.5));
  press('Enter');
  assert.equal(siege.waiting.militia, 3);
  page.update(game, [], 1);
  assert.ok(siege.time > 0.9);

  part('siege-page').hidden = true; // another page
  const { time } = siege;
  page.update(game, [], 1);
  assert.deepEqual([siege.time, page.isFighting(), page.isWaiting()], [time, false, true]);
  part('siege-page').hidden = false;

  part('siege-leave').onclick();
  for (let i = 0; i < 5; i++) page.update(game, [], 0.1);
  assert.equal(siege.over.why, 'left');
  assert.equal(paid, 1);
  assert.equal(part('siege-result').hidden, false);
  part('siege-done').onclick();
  assert.deepEqual([page.isWaiting(), part('siege-before').hidden], [false, false]);
  page.reset();
});

test('whoever goes away in the middle of a siege keeps the lanterns that are won, once', async (t) => {
  const { part } = fakePage(t);
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const { createSiegePage } = await import('../src/ui/siege-page.js');
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage;
  let paid = 0, siege = null;
  const page = createSiegePage({ onStart: (camp, skills) => (siege = startSiege(game, camp, skills)), onPay: (one) => { paid += 1; return paySiege(game, one); }, onBack() {} });
  part('siege-page').hidden = false;
  page.open(game);
  page.settle();
  part('siege-start').onclick();
  page.settle();
  assert.deepEqual([paid, siege.over], [0, null], 'nothing won yet: it may go on');
  siege.lanterns = 2;
  page.settle();
  page.settle();
  page.update(game, [], 0.1);
  assert.equal(paid, 1);
  assert.equal(game.kingdom.sieges.best[CAMPS[0].id], 2);
});

test('the army: more and fewer groups, never above the Camp, never nobody', async (t) => {
  const { part } = fakePage(t);
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const { createSiegePage } = await import('../src/ui/siege-page.js');
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage;
  const page = createSiegePage({ onArmy: (groups) => setArmy(game, groups), onStart() {}, onPay() {}, onBack() {} });
  part('siege-page').hidden = false;
  page.open(game);
  const press = (id, kind, by) => {
    const button = { id, disabled: false, dataset: { kind, by }, closest: () => button, focus() {} };
    part('siege-kinds').dispatchEvent(Object.defineProperty(new Event('click'), 'target', { value: button }));
  };
  const full = armyChoice(game), all = (army) => Object.values(army).reduce((a, b) => a + b, 0);
  assert.equal(all(full), groupsAllowed(game));
  press('siege-less-militia', 'militia', '-1');
  assert.equal(armyChoice(game).militia, full.militia - 1);
  press('siege-more-slinger', 'slinger', '1');
  assert.equal(armyChoice(game).slinger, full.slinger + 1);
  press('siege-more-slinger', 'slinger', '1');
  assert.equal(all(armyChoice(game)), groupsAllowed(game), 'one too many is not taken');
  assert.match(part('siege-kinds').innerHTML, /Opens with level 2 of the Barracks/);
});

test('testing the own kingdom: never paid, nothing changes, and it says where the wall broke', async (t) => {
  const { part } = fakePage(t);
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const { createSiegePage } = await import('../src/ui/siege-page.js');
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage;
  const before = JSON.stringify(game.kingdom);
  let [paid, siege, back] = [0, null, 0];
  const tested = [];
  const page = createSiegePage({
    onStart: (camp, skills) => { assert.equal(camp, HOME); return (siege = startTest(game, skills)); },
    onPay() { paid += 1; },
    onTested: (weak) => tested.push(weak),
    onBack() { back += 1; },
  });
  part('siege-page').hidden = false;
  page.choose(HOME);
  page.open(game);
  assert.deepEqual([part('siege-title').textContent, part('siege-camps').hidden, part('siege-start').disabled], ['Test my kingdom', true, false]);
  part('siege-start').onclick();
  for (const what of ['militia', 'heroes', 'slinger']) assert.ok(deploy(siege, what, 23.5, 23.5));
  page.update(game, [], 0.5);
  page.settle(); // leaving the page in the middle pays nothing either
  siege.firsts.wall = { x: 16, y: 16, time: 12 };
  part('siege-leave').onclick();
  page.update(game, [], 0.1);
  assert.match(part('siege-result-got').textContent, /^Nothing is broken for real\..*The wall broke for the first time after 0:12\./);
  part('siege-done').onclick();
  assert.deepEqual([paid, back, tested, page.isWaiting(), JSON.stringify(game.kingdom)], [0, 1, [[16, 16]], false, before]);
  page.choose('camp');
  page.open(game);
  assert.deepEqual([part('siege-title').textContent, part('siege-camps').hidden], ['Raid a camp', false]);
});

test('the words after a test', () => {
  const siege = (why, lanterns, hall) => ({ over: { why, lanterns }, buildings: [{ kind: 'hall', fallen: hall }], walls: [], firsts: { wall: null, building: null } });
  assert.match(testWords(siege('nobody', 0, false)), /held/);
  assert.match(testWords(siege('time', 1, true)), /Lantern Hall/);
  assert.match(testWords(siege('time', 1, false)), /Half/);
  assert.match(testWords(siege('all', 3, true)), /whole/);
  assert.match(weakWords(siege('nobody', 0, false)), /There is no wall/);
});

test('choosing two skills: a third one takes the place of the older one, what is shown comes along, and the fight has a button for each', async (t) => {
  const { part } = fakePage(t);
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  const { createSiegePage } = await import('../src/ui/siege-page.js');
  const game = newGame();
  game.cleared = SIEGE_OPENS.stage;
  const archer = game.heroes.find(({ cls }) => cls === 'archer');
  Object.assign(archer, { level: 40, equipped: ['longShot', 'pinningShot', 'moonArrow', null] });
  let siege = null, sent = null;
  const page = createSiegePage({ onStart: (camp, skills) => { sent = skills; return (siege = startSiege(game, camp, skills)); }, onPay() {}, onBack() {} });
  part('siege-page').hidden = false;
  page.open(game);
  const press = (id) => {
    const button = { id: `siege-skill-${id}`, dataset: { hero: 'archer', skill: id }, closest: () => button };
    part('siege-heroes').dispatchEvent(Object.defineProperty(new Event('click'), 'target', { value: button }));
  };
  assert.match(part('siege-heroes').innerHTML, /Long Shot \+ Pinning Shot/);
  press('moonArrow');
  assert.match(part('siege-heroes').innerHTML, /Pinning Shot \+ Moon Arrow/);
  press('pinningShot'); // stays, and is the newer one now
  assert.match(part('siege-heroes').innerHTML, /Moon Arrow \+ Pinning Shot/);
  press('longShot');
  assert.match(part('siege-heroes').innerHTML, /Pinning Shot \+ Long Shot/);
  part('siege-start').onclick();
  assert.deepEqual(sent.archer, ['pinningShot', 'longShot']);
  assert.deepEqual(siege.squad.find(({ cls }) => cls === 'archer').skills, sent.archer);
});
