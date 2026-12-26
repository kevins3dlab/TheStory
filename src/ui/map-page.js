// The Map page: one area at a time, a winding path of ten stages, and what is known about the chosen one.
// The parts are made once. After that only words, marks and classes change, so buttons stay where they are and keep focus.
import { AREAS, STAGES_PER_AREA } from '../data/areas.js';
import { BOSS_LEVELS } from '../data/monsters.js';
import { waiting } from '../rules/stage-rewards.js';
import { areaName, areaOf, isOpen, placeOf, stageAt, stageName, timeText } from '../rules/stages.js';
import { bossWords } from './boss-words.js';
import { fitOf, showFit } from './fit-words.js';
import { drawGearIcons } from './gear-parts.js';
import { drawMapLand } from './hand/map-land.js';
import { againHtml, firstHtml, unpaidWords } from './reward-words.js';
import { createSteady } from './steady.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

// Where the stages lie, in percent of the picture. Along the top, round the bend, and back to the boss.
const PLACES = [[10, 16], [30, 32], [50, 15], [70, 32], [89, 20], [90, 62], [71, 80], [51, 64], [32, 82], [11, 74]];
const ROAD = PLACES.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [fromX, fromY] = PLACES[i - 1];
  const middle = (fromX + x) / 2;
  return i === 5 ? `C100 32 100 50 ${x} ${y}` : `C${middle} ${fromY} ${middle} ${y} ${x} ${y}`;
}).join('');
// How far a point is from the path, in pixels. Roughly: straight lines between the stages.
const fromRoad = (x, y, width, height) => Math.min(...PLACES.slice(1).map(([bx, by], i) => {
  const [ax, ay] = PLACES[i], [sx, sy] = [width / 100, height / 100];
  const [dx, dy, px, py] = [(bx - ax) * sx, (by - ay) * sy, (x - ax) * sx, (y - ay) * sy];
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - dx * t, py - dy * t);
}));
// Small marks, so that nothing depends on colour alone: a tick, an arrow and a padlock.
const MARKS = { cleared: 'M3 8l3 3 7-7', next: 'M5 3l6 5-6 5z', locked: 'M4 7h8v6H4zM6 7V5a2 2 0 0 1 4 0v2' };
const LANTERN = 'M4 6h8v7H4zM6 6a2 2 0 0 1 4 0M8 8v3';
const mark = (cls, d, id = '') => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true"><path${id && ` id="${id}"`} d="${d}"/></svg>`;

const stateOf = (game, stage) => (stage <= game.cleared ? 'cleared' : isOpen(game.cleared, stage) ? 'next' : 'locked');

// onEnter(stage) goes there. onCollect() pays the first clears that wait, and gives back { gold, oil }.
export function createMapPage({ onEnter, onCollect = () => null }) {
  const root = $('map-page');
  let chosen = 1; // always in the area on the screen
  let game = null;
  let shown = '';
  let got = null; // what was collected on this visit. The button stays until the next one, so nothing moves and the focus stays
  const made = {}; // the words that are on the page, so the icons are only drawn again when something changed
  const steady = createSteady(() => [$('map-path'), $('map-enter'), $('map-collect')]);

  $('map-areas').innerHTML = AREAS.map((name, i) => `<button type="button" id="map-area-${i + 1}" data-do="area" data-value="${i + 1}">${i + 1}. ${name}</button>`).join('');
  $('map-path').innerHTML = `<canvas id="map-land" aria-hidden="true"></canvas><svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${ROAD}"/><path d="${ROAD}"/><path d="${ROAD}"/></svg>
    <ol aria-label="Stages">${PLACES.map((_, i) => `<li id="map-place-${i + 1}"><button type="button" id="map-${i + 1}" data-do="choose" data-value="${i + 1}">${i + 1}${i + 1 === STAGES_PER_AREA ? '<small>Boss</small>' : ''}${mark('mark', MARKS.locked, `map-mark-${i + 1}`)}${mark('here', LANTERN)}</button></li>`).join('')}</ol>`;
  PLACES.forEach(([x, y], i) => {
    $(`map-place-${i + 1}`).style.setProperty('--x', `${x}%`);
    $(`map-place-${i + 1}`).style.setProperty('--y', `${y}%`);
  });

  const land = $('map-land');
  let painted = ''; // the area and the size of the painting
  land.addEventListener('contextrestored', () => { painted = ''; });
  function paint() {
    const { clientWidth: width, clientHeight: height } = $('map-path'), dots = Math.min(3, window.devicePixelRatio || 1);
    const wanted = [areaOf(chosen), width, height, dots].join();
    if (!width || painted === wanted) return;
    painted = wanted;
    Object.assign(land, { width: Math.round(width * dots), height: Math.round(height * dots) });
    const ctx = land.getContext('2d');
    ctx.scale(dots, dots);
    drawMapLand(ctx, width, height, areaOf(chosen), fromRoad);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button || !game) return;
    if (event.detail && !steady.look()) return; // the page just moved under the finger. The keyboard has no detail
    const { do: action, value } = button.dataset;
    if (action === 'enter') return onEnter(chosen);
    if (action === 'collect') { if (game.rewarded < game.cleared) got = onCollect(); }
    if (action === 'choose') chosen = stageAt(areaOf(chosen), Number(value));
    if (action === 'area') chosen = startIn(Number(value));
    update(game);
  });

  // Another area opens on the squad, or else on its furthest open stage, or else on its first.
  function startIn(area) {
    if (areaOf(game.stage) === area) return game.stage;
    for (let place = STAGES_PER_AREA; place > 1; place--) if (isOpen(game.cleared, stageAt(area, place))) return stageAt(area, place);
    return stageAt(area, 1);
  }

  function show() {
    const area = areaOf(chosen);
    AREAS.forEach((_, i) => $(`map-area-${i + 1}`).setAttribute('aria-pressed', i + 1 === area));
    PLACES.forEach((_, i) => {
      const stage = stageAt(area, i + 1);
      const state = stateOf(game, stage);
      const here = stage === game.stage;
      const button = $(`map-${i + 1}`);
      button.className = `${state}${here ? ' squad' : ''}${placeOf(stage) === STAGES_PER_AREA ? ' boss' : ''}`;
      button.setAttribute('aria-pressed', stage === chosen);
      button.setAttribute('aria-label', `Stage ${stageName(stage)}${placeOf(stage) === STAGES_PER_AREA ? ', boss stage' : ''}, ${state}${here ? ', the squad is here' : ''}`);
      $(`map-mark-${i + 1}`).setAttribute('d', MARKS[state]);
    });

    const state = stateOf(game, chosen);
    const about = { cleared: 'Cleared.', next: 'Not cleared yet.', locked: `Locked. Clear stage ${stageName(game.cleared + 1)} first.` }[state];
    const best = game.best[chosen];
    setText($('map-stage'), `Stage ${stageName(chosen)}, ${areaName(chosen)}`);
    setText($('map-state'), `${about}${chosen === game.stage ? ' The squad is here. Enter starts it again.' : ''}`);
    showFit($('map-fit'), fitOf(game.heroes, BOSS_LEVELS[chosen - 1]));
    for (const [part, words] of Object.entries(bossWords(chosen))) setText($(`map-boss-${part}`), words);
    $('map-enter').disabled = state === 'locked';
    setText($('map-best'), best === undefined ? 'None yet' : timeText(best));
    setText($('map-top'), game.cleared ? stageName(game.cleared) : 'None yet');
    showRewards();
  }

  function showRewards() {
    const unpaid = game.rewarded < game.cleared, button = $('map-collect');
    $('map-unpaid').hidden = !unpaid && !got;
    setText(button, unpaid ? 'Collect rewards' : '\u2713 Collected');
    button.setAttribute('aria-disabled', !unpaid);
    button.classList.toggle('primary', unpaid);
    setText($('map-unpaid-words'), unpaid || got ? unpaidWords(unpaid ? waiting(game) : got, !unpaid) : '');
    const parts = { 'map-first': firstHtml(game, chosen), 'map-again': againHtml(game, chosen) };
    for (const [id, html] of Object.entries(parts)) {
      if (made[id] === html) continue;
      $(id).innerHTML = made[id] = html;
      drawGearIcons($(id));
    }
  }

  function update(now) {
    game = now;
    if (root.hidden) return steady.reset();
    const state = [chosen, game.stage, game.cleared, game.rewarded, game.heroes[0].cls, game.best[chosen], ...game.heroes.map((h) => h.level)].join();
    if (state !== shown) {
      shown = state;
      show();
    }
    paint();
    steady.look();
  }

  // Every visit, and every other player, starts where the squad is.
  function open(now) {
    chosen = now.stage;
    shown = '';
    got = null;
    update(now);
  }

  return { update, open };
}
