// The bar with the six places, its small marks, and the strip at the top of every page: the stage and the HP of the squad.
import { CLASSES } from '../data/classes.js';
import { maxHp } from '../rules/combat.js';
import { bagFull, isWeaker } from '../rules/gear.js';
import { bagSize, hireHurdle, readyToUpgrade } from '../rules/kingdom.js';
import { stageName } from '../rules/stages.js';
import { builtWords, listed, namesOf } from './kingdom-words.js';
import { PAGES } from './pages.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

export function createNav({ onGo }) {
  let fresh = []; // heroes who joined and were not looked at yet
  let built = []; // buildings that got ready and were not looked at yet
  let squad = '';
  let bars = {};
  for (const name of ['fight', ...PAGES]) $(`open-${name}`).onclick = () => onGo(name);

  // A mark is never only a colour: it is a sign on the button, and words for a screen reader.
  function mark(name, words) {
    $(`mark-${name}`).hidden = !words;
    setText($(`why-${name}`), words);
  }

  function showStrip(game) {
    const now = game.heroes.map((h) => h.cls).join();
    if (now !== squad) {
      squad = now;
      bars = {};
      $('strip-squad').replaceChildren(...[...game.heroes].reverse().map(({ cls }) => {
        const el = document.createElement('li');
        el.innerHTML = `<span>${CLASSES[cls].name}</span><span class="unseen"></span><div class="meter"><i></i></div>`;
        bars[cls] = { el, say: el.querySelector('.unseen'), meter: el.querySelector('.meter'), fill: el.querySelector('i') };
        return el;
      }));
    }
    setText($('strip-stage'), game.raid ? `Raid, level ${game.raid.level}` : `Stage ${stageName(game.stage)}`);
    for (const hero of game.heroes) {
      const { el, say, meter, fill } = bars[hero.cls];
      const part = hero.hp / maxHp(hero);
      el.classList.toggle('down', hero.fallen);
      meter.classList.toggle('low', part < 0.3);
      fill.style.transform = `scaleX(${part})`;
      setText(say, hero.fallen ? 'fallen' : `${Math.round(part * 10) * 10}% HP`);
    }
  }

  // open: the page on the screen, or 'fight'.
  function update(game, events, open) {
    fresh = open === 'heroes' ? [] : [...fresh, ...events.filter((e) => e.type === 'join').map((e) => CLASSES[e.hero].name)];
    const better = game.bag.some((item) => !isWeaker(game, item));
    mark('heroes', [fresh.length && `New: ${listed(fresh)}.`, better && 'Better gear in the bag.'].filter(Boolean).join(' '));
    const full = bagFull(game);
    setText($('bag-count'), `${game.bag.length}/${bagSize(game)}`);
    mark('bag', full ? 'Full: new finds are left behind.' : '');
    built = open === 'kingdom' ? [] : [...built, ...events.filter((e) => e.type === 'built').map(builtWords)];
    const ready = readyToUpgrade(game);
    mark('kingdom', [...built, ready.length && `You can upgrade: ${namesOf(ready)}.`, !hireHurdle(game) && 'You can hire a worker.'].filter(Boolean).join(' '));
    if (open !== 'fight') showStrip(game);
  }

  // A different player's game starts.
  const reset = () => { fresh = []; built = []; };

  return { update, reset };
}
