// Joins everything up: log in, load the save, run the rules, draw, save again.
import { newGame, step, takeEvents, changeLineup, enterStage, progressOf, tapSkill } from './rules/combat.js';
import { callChest, chestPercent } from './rules/chest.js';
import { everyone } from './rules/heroes.js';
import { stageName } from './rules/stages.js';
import { equip, setManual, unequip } from './rules/team.js';
import { createGearActions } from './gear-actions.js';
import { createSaves } from './save.js';
import { createBagPage } from './ui/bag-page.js';
import { createFightView } from './ui/fight.js';
import { createHud } from './ui/hud.js';
import { createLanding, setUpForm } from './ui/landing.js';
import { createMapPage } from './ui/map-page.js';
import { createTeamPage } from './ui/team-page.js';

const $ = (id) => document.getElementById(id);
const AUTOSAVE = 3000;
const WELCOME = $('news').textContent;

let game = null; // null while nobody is playing
let playerName = '';
let nextFrame = 0;
let last = 0;
const heroOf = (cls) => everyone(game).find((h) => h.cls === cls);

const saves = createSaves({
  getStorage: () => window.localStorage,
  fetch: (...args) => window.fetch(...args),
  onNote(words) { if ($('save-note').textContent !== words) $('save-note').textContent = words; },
  pickBrowser({ name, server, browser }) {
    const about = (p) => `stage ${stageName(p.stage)} (${p.cleared ? `cleared up to ${stageName(p.cleared)}` : 'nothing cleared yet'}), ${p.gold} gold, ${p.bag.length} items in the bag, levels ${p.lineup.map((cls) => p.heroes[cls].level).join('/')}`;
    return confirm(`${name} has two different saves.\n\nThis browser's copy: ${about(browser)}\nThe game server's copy: ${about(server)}\n\nOK uses this browser's copy. Cancel uses the game server's copy, for example if you just restored a backup.\nThe other one is put aside, not deleted.`);
  },
  onStopped(words) { pauseGame(); game = null; landing.pause(words, 'Continue'); },
  onExpired(backedUp) {
    pauseGame();
    landing.forms(`Your log in has ended. Log in again to carry on where you were.${backedUp ? '' : ' Keep this page open until then: this browser could not keep a copy of your latest progress.'}`);
  },
});
const save = () => { if (game) saves.save(progressOf(game)); };

// ---------- the game page ----------

const view = createFightView($('view'));
const hud = createHud({
  onRepeat() { game.repeat = !game.repeat; save(); },
  onSkillMode() { game.auto = !game.auto; save(); },
  onChest: () => game && { state: callChest(game), percent: chestPercent(game) },
  onTap(cls, id) { if (game) tapSkill(game, cls, id); },
});
const gearActions = createGearActions(() => game, save);
const bagPage = createBagPage(gearActions);
const mapPage = createMapPage({
  onEnter(stage) {
    if (!game || !enterStage(game, stage)) return;
    save();
    togglePage('map');
    $('open-map').focus({ preventScroll: true });
    $('fight').scrollIntoView();
  },
});
const updateTeam = createTeamPage({
  ...gearActions,
  onLineup(change) { changeLineup(game, change(game.heroes.map((h) => h.cls))); save(); },
  onEquip(cls, id) { equip(heroOf(cls), id); save(); },
  onManual(cls, id, manual) { setManual(heroOf(cls), id, manual); save(); },
  onUnequip(cls, slot) { unequip(heroOf(cls), slot); save(); },
});

// One page at a time under the fight. The same button closes it again.
function togglePage(id) {
  for (const page of ['characters', 'bag', 'map']) {
    $(page).hidden = page !== id || !$(page).hidden;
    $(`open-${page}`).setAttribute('aria-expanded', !$(page).hidden);
  }
}
$('open-characters').onclick = () => togglePage('characters');
$('open-bag').onclick = () => {
  togglePage('bag');
  if ($('bag').hidden) return;
  bagPage.open();
  bagPage.update(game);
  $('bag-title').focus();
};
$('open-map').onclick = () => {
  togglePage('map');
  if ($('map').hidden) return;
  mapPage.open(game);
  $('map-title').focus();
};
$('reset').onclick = () => {
  if (!confirm(`Start over as ${playerName}? ${playerName}'s levels, gear, gold and stages will be lost.`)) return;
  if (!game) return; // another tab may have taken over while the question was open
  game = newGame();
  view.reset();
  hud.reset();
  bagPage.open(); // item numbers start again, so forget the old rows
  mapPage.open(game);
  save();
};
$('notice-ok').onclick = () => { $('notice').hidden = true; };

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  step(game, dt);
  const events = takeEvents(game);
  view.draw(game, events, dt);
  hud.update(game, events);
  updateTeam(game);
  bagPage.update(game);
  mapPage.update(game);
  nextFrame = requestAnimationFrame(frame);
  if (events.some((e) => ['levelup', 'stageclear', 'chestopen', 'join'].includes(e.type))) save();
}

// ---------- starting, pausing and logging out ----------

function notice(words) {
  $('notice-text').textContent = words;
  $('notice').hidden = !words;
}

function showGame() {
  landing.hide();
  $('app').hidden = false;
  $('game-title').focus();
  last = performance.now();
  cancelAnimationFrame(nextFrame);
  nextFrame = requestAnimationFrame(frame);
  save();
}

function pauseGame() {
  cancelAnimationFrame(nextFrame);
  $('app').hidden = true;
}

async function play() {
  // After logging in again the game is still here. Anything else starts from the saved progress.
  if (!game || !saves.isOpen()) {
    game = null;
    const { name, progress, news } = await saves.open();
    playerName = name;
    $('player-name').textContent = name;
    $('change').reset();
    $('change-name').value = name;
    $('password-box').open = false;
    notice(news);
    $('save-note').textContent = '';
    $('news').textContent = WELCOME;
    game = newGame(progress);
    view.reset();
    hud.reset();
    bagPage.open();
    mapPage.open(game);
  }
  showGame();
}

const landing = createLanding({ saves, onPlay: play });

$('log-out').onclick = async () => {
  if (!game) return;
  pauseGame();
  landing.wait();
  try {
    const words = await saves.logOut(progressOf(game));
    if (words === null) return; // the reason is already on the screen
    game = null;
    landing.forms(words);
  } catch (error) {
    showGame();
    notice(`You are still logged in. ${error.message} Try to log out again in a moment.`);
  }
};

setUpForm($('change'), async () => {
  await saves.changePassword($('change-current').value, $('change-new').value);
  $('password-box').open = false;
  notice('Your password is changed. Other browsers have to log in again.');
});

setInterval(save, AUTOSAVE);
// Closing usually fires both of these. The second finds nothing new to save.
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

$('boot').remove();
landing.start();
