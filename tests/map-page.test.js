// The Map page and what the news line says about stages, with a stand-in for the few parts of the page they need.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { enterStage, newGame } from '../src/rules/combat.js';
import { sanitise } from '../src/save.js';
import { createHud } from '../src/ui/hud.js';
import { createMapPage } from '../src/ui/map-page.js';

function fakePage(t) {
  const clock = { now: 1000 };
  t.mock.method(performance, 'now', () => clock.now);
  const parts = {};
  const blank = (id) => {
    const attributes = {};
    const inside = {}; // the same part every time, as on a real page
    const marks = new Set();
    return Object.assign(new EventTarget(), {
      id, top: 0, attributes, innerHTML: '', textContent: '', className: '', hidden: false, disabled: false, dataset: {}, children: [],
      style: { setProperty() {} }, marks, classList: { toggle(name, on) { if (on) marks.add(name); else marks.delete(name); } }, replaceChildren(...list) { this.children = list; }, getContext: () => fakeCanvas().ctx,
      querySelector: (what) => (inside[what] ??= blank(what)), querySelectorAll: (what) => (inside[`all ${what}`] ??= Array.from({ length: 4 }, () => blank(what))),
      setAttribute(name, value) { attributes[name] = String(value); }, getBoundingClientRect() { return { top: this.top }; },
    });
  };
  globalThis.window = { scrollY: 0 };
  document.getElementById = (id) => (parts[id] ??= blank(id));
  t.mock.method(document, 'createElement', () => blank(''));
  return { clock, part: document.getElementById };
}

function setup(t, progress) {
  const { clock, part } = fakePage(t);
  const game = newGame(sanitise(progress));
  const entered = [];
  const page = createMapPage({ onEnter: (stage) => entered.push([stage, enterStage(game, stage)]) });
  page.open(game);
  const press = (action, value, detail = 1) => {
    const event = new Event('click');
    Object.defineProperties(event, { detail: { value: detail }, target: { value: { closest: () => ({ dataset: { do: action, value: String(value) } }) } } });
    part('map').dispatchEvent(event);
  };
  const states = () => Array.from({ length: 10 }, (_, i) => part(`map-${i + 1}`).className);
  const text = (id) => part(id).textContent;
  return { clock, part, page, game, entered, press, states, text };
}

test('it opens on the squad, and shows cleared, next, locked and boss', (t) => {
  const { part, states, text } = setup(t, { stage: 12, cleared: 13, best: { 12: 92.4 } });
  assert.deepEqual(states(), ['cleared', 'cleared squad', 'cleared', 'next', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked boss']);
  assert.deepEqual([1, 2, 3].map((area) => part(`map-area-${area}`).attributes['aria-pressed']), ['false', 'true', 'false']);
  assert.equal(part('map-2').attributes['aria-pressed'], 'true');
  assert.equal(part('map-2').attributes['aria-label'], 'Stage 2-2, cleared, the squad is here');
  assert.equal(part('map-10').attributes['aria-label'], 'Stage 2-10, boss stage, locked');
  assert.equal(new Set([2, 4, 5].map((n) => part(`map-mark-${n}`).attributes.d)).size, 3, 'a mark for each state');
  assert.deepEqual(['map-stage', 'map-best', 'map-gear', 'map-top'].map(text), ['Stage 2-2, Sunken Meadow', '1:32.4', 'Tier 3, Copper', '2-3']);
});

test('a locked stage can be looked at but not entered', (t) => {
  const { part, press, text } = setup(t, { stage: 3 });
  press('choose', 5);
  assert.deepEqual([text('map-stage'), part('map-enter').disabled, text('map-state')], ['Stage 1-5, Lantern Road', true, 'Locked. Clear stage 1-3 first.']);
  press('choose', 2);
  assert.deepEqual([part('map-enter').disabled, text('map-state'), text('map-best')], [false, 'Cleared.', 'None yet']);
});

test('another area opens on its furthest open stage, and Enter takes the stage on the screen', (t) => {
  const { entered, press, text, game } = setup(t, { stage: 14 });
  press('area', 1);
  assert.equal(text('map-stage'), 'Stage 1-10, Lantern Road');
  press('area', 3);
  assert.equal(text('map-stage'), 'Stage 3-1, Ember Wood');
  press('area', 2);
  assert.equal(text('map-stage'), 'Stage 2-4, Sunken Meadow');
  press('area', 1);
  press('choose', 7);
  press('enter');
  assert.deepEqual([entered, game.stage, game.cleared], [[[7, true]], 7, 13]);
});

test('while the squad fights on, the chosen stage stays and only the marks change', (t) => {
  const { page, game, part, press, states, text } = setup(t, { stage: 4 });
  press('choose', 5);
  const made = part('map-path').innerHTML;
  Object.assign(game, { stage: 5, cleared: 4 });
  page.update(game);
  assert.deepEqual([text('map-stage'), part('map-enter').disabled, states()[3], states()[4]], ['Stage 1-5, Lantern Road', false, 'cleared', 'next squad']);
  assert.equal(part('map-path').innerHTML, made);
});

test('a clear without a time, with Repeat on, still opens the next stage on the page', (t) => {
  const { page, game, states } = setup(t, { stage: 4 });
  game.cleared = 4; // the squad stays on 4
  page.update(game);
  assert.deepEqual([states()[3], states()[4]], ['cleared squad', 'next']);
});

test('just after the page moved a press does not count, but a key does', (t) => {
  const { clock, part, press, entered } = setup(t, { stage: 4 });
  part('map-enter').top = 40;
  press('enter');
  assert.deepEqual(entered, []);
  press('enter', undefined, 0);
  assert.equal(entered.length, 1);
  clock.now += 800;
  press('enter');
  assert.equal(entered.length, 2);
});

test('another player, or starting over, shows nothing of the last game', (t) => {
  const { page, press, states, text } = setup(t, { stage: 25, best: { 24: 70 } });
  press('choose', 4);
  assert.equal(text('map-best'), '1:10.0');
  page.open(newGame());
  assert.deepEqual([text('map-stage'), text('map-best'), text('map-top'), states()[0]], ['Stage 1-1, Lantern Road', 'None yet', 'None yet', 'next squad']);
});

test('the news line: clear times, entering, and a hint after every 3 wipes but not on 1-1', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {} });
  const game = newGame();
  const says = (event) => { hud.update(game, [event]); return part('news').textContent; };
  assert.equal(says({ type: 'stageclear', stage: 11, time: 92.4, newBest: true }), 'Stage 2-1 cleared in 1:32.4, a new best time.');
  assert.equal(says({ type: 'stageclear', stage: 11, time: 99, newBest: false }), 'Stage 2-1 cleared in 1:39.0.');
  assert.equal(says({ type: 'stageclear', stage: 11, time: null, newBest: false }), 'Stage 2-1 cleared.');
  assert.equal(says({ type: 'enter', stage: 3 }), 'The squad starts stage 1-3.');
  const hints = (stage) => [1, 2, 3, 4, 6].map((wipes) => /Map/.test(says({ type: 'wipe', stage, wipes })));
  assert.deepEqual([hints(2), hints(1)], [[false, false, true, false, true], [false, false, false, false, false]]);
  assert.equal(part('stage').textContent, 'Stage 1-1');
});

test('skill buttons: the same ones all the time, with a name and a state in words for each skill', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const taps = [];
  const hud = createHud({ onRepeat() {}, onAutoAll: () => taps.push('all auto'), onTap: (...tap) => taps.push(tap) });
  const game = newGame();
  const [fighter] = game.heroes;
  fighter.manual = ['heavySwing'];
  const show = () => {
    hud.update(game, []);
    const slot = part('plates').children[0].querySelectorAll('.icons li')[0];
    const button = slot.querySelector('button');
    return { button, marks: [...slot.marks].filter((m) => m !== 'used').sort().join(' '), order: slot.querySelector('b').textContent, name: button.attributes['aria-label'], pressed: button.attributes['aria-pressed'], says: slot.querySelector('.say').textContent };
  };
  const { button, ...ready } = show();
  assert.deepEqual(ready, { marks: 'manual ready', order: '', name: 'Heavy Swing, Manual', pressed: 'false', says: 'Ready' });
  fighter.wanted = ['heavySwing'];
  fighter.cooldowns.heavySwing = 3;
  const { button: same, ...waiting } = show();
  assert.deepEqual(waiting, { marks: 'manual wanted', order: 1, name: 'Heavy Swing, Manual', pressed: 'true', says: 'Waiting to go off. Recovering' });
  game.autoAll = true;
  assert.deepEqual([show().name, show().marks, part('auto-all').textContent], ['Heavy Swing, Auto', 'wanted', 'Skills: all auto']);

  // Nothing new: the words are left alone, so nothing is read out again and again.
  let writes = 0;
  button.setAttribute = () => { writes++; };
  for (let i = 0; i < 100; i++) { fighter.cooldowns.heavySwing -= 0.02; show(); }
  assert.equal(writes, 0);
  fighter.equipped = ['shieldBump', null, null, null];
  assert.ok(same === button && show().button === button, 'another skill, but the same button');
  assert.equal(button.dataset.skill, 'shieldBump');

  Object.assign(button.dataset, { cls: 'fighter' });
  const click = new Event('click');
  Object.defineProperty(click, 'target', { value: { closest: () => button } });
  part('plates').dispatchEvent(click);
  part('auto-all').onclick();
  assert.deepEqual(taps, [['fighter', 'shieldBump'], 'all auto']);
  assert.ok(part('auto-all').marks.has('on'));
});
