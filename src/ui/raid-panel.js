// The part of the Kingdom page about boss raids. It is seen while a Boss Gate that is built is chosen.
import { RAIDS } from '../data/raids.js';
import { bagFull } from '../rules/gear.js';
import { isRaidOpen, openLevels } from '../rules/raid.js';
import { timeText } from '../rules/stages.js';
import { showFit } from './fit-words.js';
import { nameOf } from './kingdom-words.js';
import { givesWords, raidFit, raidTitle, readyWords, squadWords } from './raid-words.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
const ID = 'drownedBell'; // the only raid for now

// onStart(id, level) enters the raid.
export function createRaidPanel({ onStart }) {
  const { building, levels } = RAIDS[ID];
  let level = 0; // 0: not chosen yet, so the highest one that is open
  setText($('raid-name'), RAIDS[ID].name);
  $('raid-levels').innerHTML = levels.map((_, i) => `<button type="button" id="raid-level-${i + 1}" data-level="${i + 1}">${i + 1}<small id="raid-lock-${i + 1}">locked</small></button>`).join('');
  $('raid-levels').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-level]');
    if (button) level = Number(button.dataset.level);
  });
  $('raid-start').onclick = () => onStart(ID, level);

  // Called on every frame while the page is open. chosen: the building that is looked at.
  function show(game, chosen, moving) {
    const open = openLevels(game.kingdom, ID);
    const hidden = chosen !== building || !open || moving;
    if ($('raid').hidden !== hidden) $('raid').hidden = hidden;
    if (hidden) return;
    level ||= open;
    levels.forEach((_, i) => {
      const button = $(`raid-level-${i + 1}`);
      const name = `Level ${i + 1}${i < open ? '' : `, opens with ${nameOf(building)} level ${i + 1}`}`;
      if (button.dataset.name !== name) button.setAttribute('aria-label', button.dataset.name = name);
      const pressed = String(i + 1 === level);
      if (button.dataset.pressed !== pressed) button.setAttribute('aria-pressed', button.dataset.pressed = pressed);
      $(`raid-lock-${i + 1}`).hidden = i < open;
    });
    const mine = game.raids[ID];
    const best = mine.best[level];
    const wins = mine.wins[level] ?? 0;
    const can = isRaidOpen(game.kingdom, ID, level);
    setText($('raid-for'), can ? `Level ${level}, for heroes around level ${levels[level - 1].heroes}. Below that, it hits harder.` : `Level ${level} opens with ${nameOf(building)} level ${level}.`);
    setText($('raid-best'), wins ? `${best === undefined ? '' : `Best time ${timeText(best)}. `}Won ${wins === 1 ? 'once' : `${wins} times`}.` : 'Not won yet.');
    setText($('raid-gives'), givesWords(game.raids, ID, level));
    setText($('raid-ready'), readyWords(mine, bagFull(game)));
    $('raid-ready').classList.toggle('look', !!mine.owed || !(mine.wait > 0)); // something is waiting for the player
    setText($('raid-squad'), squadWords(game.heroes));
    showFit($('raid-fit'), raidFit(game.heroes, ID, level));
    setText($('raid-now'), game.raid ? `The squad is in a raid now: ${raidTitle(game.raid.id, game.raid.level)}.` : '');
    const off = !can || !!game.raid;
    if ($('raid-start').disabled !== off) $('raid-start').disabled = off;
  }

  return { show, reset() { level = 0; } };
}
