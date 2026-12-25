// The small panel over the fight after a raid: how it went, what was gained, and what to do next. It stays until the player chooses.
// The squad waits with it for a while: the button counts down. After that the squad fights on, and the panel can still be read.
import { choiceLeft } from '../rules/combat.js';
import { gainedWords, lostWords, raidTitle, tipWords, wonWords } from './raid-words.js';

const $ = (id) => document.getElementById(id);

// onAgain(id, level) starts the same raid again. onBack() goes on with the stage at once.
export function createRaidResult({ onAgain, onBack }) {
  let last = null; // the raid it is about
  const hide = () => { $('raid-result').hidden = true; };
  // The buttons go away, so the keyboard needs a new place.
  const leave = (then) => () => { hide(); $('fight-title').focus({ preventScroll: true }); then(); };
  $('raid-again').onclick = leave(() => onAgain(last.id, last.level));
  $('raid-back').onclick = leave(() => onBack());

  function count(game) {
    const left = choiceLeft(game);
    const name = left === null ? 'Close' : 'Back to the stage';
    const words = left === null ? name : `${name} (${Math.max(1, Math.ceil(left))})`;
    if ($('raid-back').textContent === words) return;
    $('raid-back').textContent = words;
    $('raid-back').setAttribute('aria-label', name); // so a screen reader does not read every second
  }

  function update(game, events) {
    for (const e of events) {
      if (['raidstart', 'raidleft', 'enter', 'lineup'].includes(e.type)) hide();
      if (e.type !== 'raidwin' && e.type !== 'raidlost') continue;
      last = e;
      $('raid-result-name').textContent = `${raidTitle(e.id, e.level)}:`;
      $('raid-result-how').textContent = e.type === 'raidwin' ? wonWords(e) : lostWords(e);
      $('raid-result-more').textContent = e.type === 'raidwin' ? gainedWords(e.reward) : tipWords(e, game.heroes, e.id);
      $('raid-result').hidden = false;
    }
    if (!$('raid-result').hidden) count(game);
  }

  return { update, reset: hide };
}
