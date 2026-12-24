// The page parts around the fight: stage, wave gauge, HP plates, gold and news.
import { CLASSES } from '../data/classes.js';
import { BAG_SIZE } from '../data/gear.js';
import { SKILLS } from '../data/skills.js';
import { maxHp } from '../rules/combat.js';
import { bagFull } from '../rules/gear.js';
import { stageName, timeText } from '../rules/stages.js';
import { found } from './gear-parts.js';
import { drawSkillIcon, keepDrawn } from './skill-icons.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

const SHOW_DROPS = 4000;
const STUCK = 3; // after every so many wipes in a row, point at the map
const GROUP_DROPS = 2000; // drops this close together share one message

export function createHud({ onRepeat }) {
  $('gauge').innerHTML = '<li></li>'.repeat(9) + '<li class="boss">Boss</li>';
  const pips = [...$('gauge').children];
  $('repeat').onclick = onRepeat;
  let plates = {};
  let order = '';
  let drops = [];
  let lastDrop = 0;

  function buildPlates(game) {
    order = game.heroes.map((h) => h.cls).join();
    plates = {};
    $('plates').replaceChildren(...game.heroes.map((h) => {
      const el = document.createElement('div');
      el.className = 'plate';
      el.innerHTML = `<div class="top"><strong>${CLASSES[h.cls].name}</strong><span class="state"></span></div><div class="meter"><i></i></div><ul class="icons" aria-label="${CLASSES[h.cls].name} skills"></ul>`;
      plates[h.cls] = { icons: el.querySelector('.icons'), worn: '', slots: [], el, state: el.querySelector('.state'), meter: el.querySelector('.meter'), fill: el.querySelector('i') };
      return el;
    }));
  }

  function buildIcons(plate, h) {
    plate.worn = h.equipped.join();
    plate.slots = [];
    plate.icons.replaceChildren(...h.equipped.map((id) => {
      const el = document.createElement('li');
      if (!id) {
        el.className = 'empty';
        el.innerHTML = '<span class="unseen">Empty slot</span>';
        return el;
      }
      el.title = SKILLS[id].name;
      el.innerHTML = `<canvas role="img" aria-label="${SKILLS[id].name}"></canvas><i></i>`;
      keepDrawn(el.querySelector('canvas'), (icon) => drawSkillIcon(icon, id));
      plate.slots.push({ id, el, left: -1, lit: 0 });
      return el;
    }));
  }

  // The dark part shrinks like a clock while the skill recovers.
  function showCooldowns(plate, h) {
    for (const slot of plate.slots) {
      const left = Math.ceil(((h.cooldowns[slot.id] ?? 0) / SKILLS[slot.id].cd) * 60) / 60;
      if (left > slot.left && slot.left >= 0) slot.lit = performance.now() + 450; // just used
      if (left !== slot.left) slot.el.style.setProperty('--left', slot.left = left);
      const used = slot.lit > performance.now();
      if (used !== slot.used) slot.el.classList.toggle('used', slot.used = used);
    }
  }

  function news(e, game) {
    const name = e.hero && CLASSES[e.hero].name;
    if (e.type === 'unlock') {
      const worn = game.heroes.find((h) => h.cls === e.hero).equipped.includes(e.skill);
      return `${name} learned ${SKILLS[e.skill].name}${worn ? '' : '. Equip it in Characters'}.`;
    }
    if (e.type === 'fall') return `${name} fell over. Back in 8 seconds.`;
    if (e.type === 'stageclear') return `Stage ${stageName(e.stage)} cleared${e.time === null ? '' : ` in ${timeText(e.time)}`}${e.newBest ? ', a new best time' : ''}.`;
    if (e.type === 'enter') return `The squad starts stage ${stageName(e.stage)}.`;
    if (e.type === 'wipe') {
      return e.stage > 1 && e.wipes % STUCK === 0 ? `Down ${e.wipes} times in a row. Try an earlier stage on the Map.`
        : 'Everyone is down. The stage starts again.';
    }
    return null;
  }

  // Beside the fight: in the corner of the sky, above everything that moves.
  function showDrops(fresh) {
    const now = performance.now();
    if (fresh.length) {
      drops = now - lastDrop < GROUP_DROPS ? [...drops, ...fresh] : fresh;
      lastDrop = now;
      setText($('drops'), found(drops));
    }
    $('drops').hidden = !drops.length || now - lastDrop > SHOW_DROPS;
  }

  function showBag(game) {
    const full = bagFull(game);
    setText($('bag-count'), `${game.bag.length}/${BAG_SIZE}${full ? ' full' : ''}`);
    $('open-bag').classList.toggle('full', full);
  }

  // A different player's game starts: nothing from the last one may linger.
  function reset() { drops = []; }

  function update(game, events) {
    if (order !== game.heroes.map((h) => h.cls).join()) buildPlates(game);
    setText($('stage'), `Stage ${stageName(game.stage)}`);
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
      if (plates[h.cls].worn !== h.equipped.join()) buildIcons(plates[h.cls], h);
      showCooldowns(plates[h.cls], h);
      const part = h.hp / maxHp(h);
      setText(state, h.fallen ? `Back in ${Math.ceil(h.reviveIn)}s` : `Lv ${h.level}, ${Math.ceil(h.hp)}/${maxHp(h)}`);
      el.classList.toggle('down', h.fallen);
      meter.classList.toggle('low', part < 0.3);
      fill.style.transform = `scaleX(${part})`;
    }
    showBag(game);
    const fresh = events.filter((e) => e.type === 'drop');
    showDrops(fresh);
    // A boss drops its item in the same moment as the stage ends, so both go in one line.
    const words = events.map((e) => news(e, game)).filter(Boolean).slice(-1);
    if (fresh.length) words.push(found(drops));
    if (words.length) setText($('news'), words.join(' '));
  }

  return { update, reset };
}
