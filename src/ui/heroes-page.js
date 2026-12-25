// The Heroes page: the squad with its four places, and the bench as a grid of small portraits.
// Portraits are only drawn again when somebody joins or changes place. Levels and EXP change in place, so many heroes stay cheap.
import { lookAt } from '../data/looks.js';
import { CLASSES } from '../data/classes.js';
import { betterFor } from '../rules/gear.js';
import { MAX_LEVEL, expNeeded } from '../rules/levels.js';
import { everyone } from '../rules/heroes.js';
import { stageName } from '../rules/stages.js';
import { placeInLineup } from '../rules/team.js';
import { drawPortrait } from './fight.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
export const PLACES = ['1st', '2nd', '3rd', '4th'];

export const expOf = (hero) => (hero.level >= MAX_LEVEL ? { words: 'Top level', part: 1 } : { words: `EXP ${hero.exp}/${expNeeded(hero.level)}`, part: hero.exp / expNeeded(hero.level) });

// Last place first, because 1st place walks on the right in the fight. The number of a place stays the same.
const inWalkingOrder = (list) => [...list].reverse();

const option = (cls, picked) => `<option value="${cls}"${picked ? ' selected' : ''}>${CLASSES[cls].name}</option>`;
const better = (cls) => `<span class="better" id="better-${cls}" hidden><span aria-hidden="true">▲ gear</span><span class="unseen">Better gear in the bag</span></span>`;
const card = (cls, place) => `<li><button type="button" class="card" id="card-${cls}" data-value="${cls}">
  <canvas id="portrait-${cls}" aria-hidden="true"></canvas><span class="name">${CLASSES[cls].name}</span><span id="level-${cls}"></span>${better(cls)}
  ${place ? `<span class="meter exp"><i id="exp-${cls}"></i></span><span class="exp-text" id="exp-text-${cls}"></span>` : ''}</button></li>`;
// Heroes who can still be earned: a dark shape and how to get them.
const unknownCard = (cls) => `<li class="unknown"><canvas id="shape-${cls}" aria-hidden="true"></canvas>Clear ${stageName(CLASSES[cls].unlock)} to meet the ${CLASSES[cls].name}</li>`;

// onLineup gets a function that turns the line-up into the new one. onHero(cls) opens the page of one hero.
export function createHeroesPage({ onLineup, onHero }) {
  const root = $('heroes-page');
  let shown = '';
  let shownLineup = '';
  let offered = []; // the classes in the drop-downs

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (button) onHero(button.dataset.value);
  });
  root.addEventListener('change', (event) => {
    if (event.target.dataset.place) onLineup((lineup) => placeInLineup(lineup, Number(event.target.dataset.place), event.target.value));
  });

  function rebuild(game) {
    // Rebuilding replaces the buttons, so remember which one had keyboard focus.
    const active = root.contains(document.activeElement) ? document.activeElement.id : '';
    const all = everyone(game).map((h) => h.cls);
    const here = Object.keys(CLASSES).filter((cls) => all.includes(cls));
    const unknown = Object.keys(CLASSES).filter((cls) => !all.includes(cls));

    // Only when the order changed, so somebody new cannot close an open drop-down. They are added to the ones that are there.
    const lineup = game.heroes.map((h) => h.cls).join();
    if (lineup !== shownLineup || offered.some((cls) => !here.includes(cls))) {
      $('lineup').innerHTML = inWalkingOrder(PLACES.map((place, i) =>
        `<label>${place} place <select id="place-${i}" data-place="${i}">${here.map((cls) => option(cls, game.heroes[i].cls === cls)).join('')}</select></label>`)).join('');
    } else for (const cls of here.filter((one) => !offered.includes(one))) PLACES.forEach((_, i) => $(`place-${i}`).insertAdjacentHTML('beforeend', option(cls)));
    shownLineup = lineup;
    offered = here;

    $('squad').innerHTML = inWalkingOrder(game.heroes).map((h) => card(h.cls, true)).join('');
    $('bench').innerHTML = game.bench.map((h) => card(h.cls, false)).join('') + unknown.map(unknownCard).join('');
    for (const cls of here) drawPortrait($(`portrait-${cls}`), cls, lookAt(game.cleared).id);
    for (const cls of unknown) drawPortrait($(`shape-${cls}`), cls, lookAt(game.cleared).id, true);
    if (active) ($(active) ?? $('heroes-title')).focus({ preventScroll: true });
  }

  function update(game) {
    if (root.hidden) return;
    const now = [lookAt(game.cleared).id, ...[...game.heroes, '', ...game.bench].map((h) => h.cls)].join();
    if (now !== shown) {
      shown = now;
      rebuild(game);
    }
    for (const hero of everyone(game)) {
      setText($(`level-${hero.cls}`), `Level ${hero.level}`);
      const none = !betterFor(game, hero.cls).length;
      if ($(`better-${hero.cls}`).hidden !== none) $(`better-${hero.cls}`).hidden = none;
    }
    for (const hero of game.heroes) {
      const { words, part } = expOf(hero);
      if ($(`exp-text-${hero.cls}`).textContent === words) continue;
      setText($(`exp-text-${hero.cls}`), words);
      $(`exp-${hero.cls}`).style.transform = `scaleX(${part})`;
    }
  }

  return { update };
}
