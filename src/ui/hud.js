// The page parts around the fight: stage, wave gauge, HP plates, gold and news.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { maxHp } from '../rules/combat.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

export function createHud({ onRepeat }) {
  $('gauge').innerHTML = '<li></li>'.repeat(9) + '<li class="boss">Boss</li>';
  const pips = [...$('gauge').children];
  $('repeat').onclick = onRepeat;
  let plates = {};
  let order = '';

  function buildPlates(game) {
    order = game.heroes.map((h) => h.cls).join();
    plates = {};
    $('plates').replaceChildren(...game.heroes.map((h) => {
      const el = document.createElement('div');
      el.className = 'plate';
      el.innerHTML = `<div class="top"><strong>${CLASSES[h.cls].name}</strong><span class="state"></span></div><div class="meter"><i></i></div>`;
      plates[h.cls] = { el, state: el.querySelector('.state'), meter: el.querySelector('.meter'), fill: el.querySelector('i') };
      return el;
    }));
  }

  function news(e, game) {
    const name = e.hero && CLASSES[e.hero].name;
    if (e.type === 'unlock') {
      const worn = game.heroes.find((h) => h.cls === e.hero).equipped.includes(e.skill);
      return `${name} learned ${SKILLS[e.skill].name}${worn ? '' : '. Equip it in Characters'}.`;
    }
    if (e.type === 'fall') return `${name} fell over. Back in 8 seconds.`;
    if (e.type === 'stageclear') return `Stage ${e.stage} cleared.`;
    if (e.type === 'wipe') return 'Everyone is down. The stage starts again.';
    return null;
  }

  return function update(game, events) {
    if (order !== game.heroes.map((h) => h.cls).join()) buildPlates(game);
    setText($('stage'), `Stage ${game.stage}`);
    setText($('gold'), game.gold.toLocaleString('en'));
    setText($('repeat'), `Repeat: ${game.repeat ? 'on' : 'off'}`);
    $('repeat').setAttribute('aria-pressed', game.repeat);

    const now = String(game.fight);
    if ($('gauge').dataset.now !== now) {
      $('gauge').dataset.now = now;
      $('gauge').setAttribute('aria-label', game.fight === 9 ? 'Boss fight' : `Fight ${game.fight + 1} of 10, boss at the end`);
      pips.forEach((pip, i) => {
        pip.classList.toggle('done', i < game.fight);
        pip.classList.toggle('now', i === game.fight);
      });
    }

    for (const h of game.heroes) {
      const { el, state, meter, fill } = plates[h.cls];
      const part = h.hp / maxHp(h);
      setText(state, h.fallen ? `Back in ${Math.ceil(h.reviveIn)}s` : `Lv ${h.level}, ${Math.ceil(h.hp)}/${maxHp(h)}`);
      el.classList.toggle('down', h.fallen);
      meter.classList.toggle('low', part < 0.3);
      fill.style.transform = `scaleX(${part})`;
    }
    for (const e of events) {
      const words = news(e, game);
      if (words) setText($('news'), words);
    }
  };
}
