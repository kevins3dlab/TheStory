// The gear buttons, with a stand-in for the few parts of the page they need.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './fake-canvas.js';
import { createGearActions } from '../src/gear-actions.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { putInBag } from '../src/rules/gear.js';
import { createBagPage } from '../src/ui/bag-page.js';
import { infoOf } from '../src/ui/info-words.js';
import { packItem, unpackItem, withLines } from '../src/rules/gear-lines.js';

const hat = (tier) => ({ type: 'hat', tier, rank: 'rare' });

function setup(t, ...tiers) {
  const clock = { now: 1000 };
  t.mock.method(performance, 'now', () => clock.now);
  const parts = {};
  const part = (id) => (parts[id] ??= Object.assign(new EventTarget(), {
    id, top: 0, innerHTML: '', textContent: '', hidden: false, contains: () => false, querySelectorAll: () => [], getBoundingClientRect() { return { top: this.top }; },
  }));
  globalThis.window = { scrollY: 0 };
  document.getElementById = part;
  const game = newGame();
  tiers.forEach((tier) => putInBag(game, hat(tier)));
  const saved = [];
  const actions = createGearActions(() => game, () => saved.push(progressOf(game)));
  const page = createBagPage(actions);
  page.update(game);
  const press = (action, value, detail = 1) => {
    const event = Object.assign(new Event('click'), { });
    Object.defineProperties(event, { detail: { value: detail }, target: { value: { closest: () => ({ dataset: { do: action, value: String(value) } }) } } });
    part('bag-page').dispatchEvent(event);
  };
  const rows = () => [...part('bag-items').innerHTML.matchAll(/<li class="item( gone)?" id="item-(\d+)"/g)].map(([, gone, id]) => (gone ? `-${id}` : id)).join();
  return { clock, part, page, game, saved, actions, press, rows };
}

test('a used row stays where it is, and new finds go last, until the next sort', (t) => {
  const { clock, game, page, press, rows } = setup(t, 1, 5, 3);
  assert.equal(rows(), '2,3,1');
  press('wear', 2);
  assert.equal(rows(), '-2,3,1');
  press('dismantle', 2); // a slow second press on the same spot, with an old button
  assert.deepEqual([game.gold, game.heroes[0].gear.hat.id], [0, 2]);
  putInBag(game, hat(8));
  page.update(game);
  assert.equal(rows(), '-2,3,1,4');
  press('wear', 4); // it only just appeared under the finger
  assert.equal(game.heroes[0].gear.hat.id, 2);
  clock.now += 800;
  press('wear', 4); // the hat worn before comes back to its own row
  assert.equal(rows(), '2,3,1,-4');
  press('sort');
  assert.equal(rows(), '2,3,1');
});

test('just after the page moved a press does not count, but a key does', (t) => {
  const { clock, game, page, part, press } = setup(t, 1, 5, 3);
  const worn = () => game.heroes[0].gear.hat?.id ?? null;
  part('bag-items').top = 58; // moved, and no frame has seen it yet
  press('wear', 2);
  assert.equal(worn(), null);
  clock.now += 600;
  press('wear', 2);
  assert.equal(worn(), null);
  press('wear', 1, 0);
  assert.equal(worn(), 1, 'keyboard');
  clock.now += 200;
  press('wear', 2);
  assert.equal(worn(), 2);
  // Scrolling is not a move.
  part('bag-items').top -= 30;
  part('bag-top').top -= 30;
  window.scrollY = 30;
  page.update(game);
  press('wear', 3);
  assert.equal(worn(), 3);
});

test('every change of gear is saved at once', (t) => {
  const { actions, saved } = setup(t, 1, 5, 3);
  const last = () => saved.at(-1);
  actions.onWear('fighter', 1);
  assert.equal(last().heroes.fighter.gear.hat.id, 1);
  actions.onTakeOff('fighter', 'hat');
  assert.equal(last().heroes.fighter.gear.hat, null);
  actions.onWearBest('mage');
  assert.equal(last().heroes.mage.gear.hat.id, 2);
  actions.onDismantle([3]);
  assert.deepEqual([last().gold, last().bag.map((item) => item.id), saved.length], [500, [1], 4]);
});

test('a rerolled weapon, as it comes back from the server, is drawn like any other', (t) => {
  const { game, page, part } = setup(t, 1);
  const sword = unpackItem(packItem(withLines({ id: 77, type: 'sword', tier: 2, rank: 'epic' })));
  game.bag.push(sword);
  page.update(game);
  assert.match(part('bag-items').innerHTML, /id="item-77"/);
  assert.match(infoOf(game, 'item fighter 77').sub, /weapon/);
});

test('gear with a special line has a question of its own, together and alone', (t) => {
  const { game, page, press } = setup(t, 1);
  for (const h of game.heroes) h.gear.hat = { id: 90, ...hat(8), lines: [] };
  const echo = { ...hat(1), rank: 'unique', family: 'heavy', lines: [], glow: [{ id: 'echo', rank: 'unique' }] };
  putInBag(game, echo);
  putInBag(game, echo);
  page.update(game);
  const asked = [];
  let answers = [];
  globalThis.confirm = (question) => { asked.push(question); return answers.shift(); };
  t.after(() => { delete globalThis.confirm; });
  const left = () => game.bag.map((item) => item.id);
  answers = [true, false];
  press('weaker', undefined, 0);
  assert.deepEqual([left(), asked.length], [[2, 3], 2], 'yes to the first question never takes one with a special line');
  assert.match(asked[1], /2 items with a special line are weaker too: .*\(Echo\)/);
  answers = [false];
  press('dismantle', 2, 0);
  assert.match(asked[2], /has a special line, Echo/);
  assert.deepEqual(left(), [2, 3]);
  answers = [true];
  press('weaker', undefined, 0);
  assert.deepEqual([left(), asked.length], [[], 4], 'nothing else to ask for');
});
