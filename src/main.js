// Joins everything up: load the save, run the rules, draw, save again.
import { newGame, step, takeEvents, changeLineup, progressOf } from './rules/combat.js';
import { equip, unequip } from './rules/team.js';
import { load, store } from './save.js';
import { createFightView } from './ui/fight.js';
import { createHud } from './ui/hud.js';
import { createTeamPage } from './ui/team-page.js';

const $ = (id) => document.getElementById(id);
const storage = () => window.localStorage;

let game = newGame(load(storage));
const heroOf = (cls) => game.heroes.find((h) => h.cls === cls);

$('boot').remove();
$('app').hidden = false;

const save = () => {
  $('save-note').textContent = store(storage, progressOf(game)) ? '' : 'This browser is blocking saves, so progress will be lost when you close the page.';
};

const drawFight = createFightView($('view')).draw;
const updateHud = createHud({ onRepeat() { game.repeat = !game.repeat; save(); } });
const updateTeam = createTeamPage({
  onLineup(change) { changeLineup(game, change(game.heroes.map((h) => h.cls))); save(); },
  onEquip(cls, id) { equip(heroOf(cls), id); save(); },
  onUnequip(cls, slot) { unequip(heroOf(cls), slot); save(); },
});

$('open-characters').onclick = () => {
  const page = $('characters');
  page.hidden = !page.hidden;
  $('open-characters').setAttribute('aria-expanded', !page.hidden);
};
$('reset').onclick = () => {
  if (!confirm('Start over? Levels, gold and stages will be lost.')) return;
  game = newGame();
  save();
};

setInterval(save, 3000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  step(game, dt);
  const events = takeEvents(game);
  drawFight(game, events, dt);
  updateHud(game, events);
  updateTeam(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
