// Joins everything up: log in, load the save, run the rules, draw, save again.
import { newGame, changeGear, changeLineup, enterStage, leaveRaid, progressOf, startRaid, tapSkill, tapUltimate } from './rules/combat.js';
import { callChest, chestPercent } from './rules/chest.js';
import { everyone } from './rules/heroes.js';
import { collect, hireWorker, startUpgrade } from './rules/kingdom.js';
import { paySiege, setArmy, setSiegeSquad, startSiege, startTest } from './rules/siege-reward.js';
import { stageName } from './rules/stages.js';
import { equip, setManual, unequip } from './rules/team.js';
import { packItem, unpackItem } from './rules/gear-lines.js';
import { itemOf, swapItem, takeReroll } from './rules/reroll.js';
import { createGearActions } from './gear-actions.js';
import { playFrame } from './frame.js';
import { createSaves } from './save.js';
import { createChatBox } from './ui/chat-box.js';
import { createBagPage } from './ui/bag-page.js';
import { createFightView, drawWelcome } from './ui/fight.js';
import { createHeroPage } from './ui/hero-page.js';
import { createHeroesPage } from './ui/heroes-page.js';
import { createHud } from './ui/hud.js';
import { createInfoCard } from './ui/info-card.js';
import { createKingdomPage } from './ui/kingdom-page.js';
import { createLanding, setUpForm } from './ui/landing.js';
import { createMapPage } from './ui/map-page.js';
import { createNav } from './ui/nav.js';
import { createPages } from './ui/pages.js';
import { createRerollPage } from './ui/reroll-page.js';
import { createSiegePage } from './ui/siege-page.js';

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
  packs: true,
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
const save = (how) => { if (game) saves.save(progressOf(game), how); }; // how: see save.js

// ---------- the fight and the pages over it ----------

const view = createFightView($('view'));
const hud = createHud({
  onRepeat() { game.repeat = !game.repeat; save(); },
  onSkillMode() { game.auto = !game.auto; save(); },
  onChest: () => game && { state: callChest(game), percent: chestPercent(game) },
  onTap(cls, id) { if (game) tapSkill(game, cls, id); },
  onUltimate(cls) { if (game) tapUltimate(game, cls); },
  onLeave() { if (game && leaveRaid(game)) save(); },
  onAgain(id, level) { if (game) startRaid(game, id, level); },
  onBack() { if (game) leaveRaid(game); },
});
const gearActions = createGearActions(() => game, save);
const onLineup = (change) => { changeLineup(game, change(game.heroes.map((h) => h.cls))); save(); };
const toReroll = (id, cls, ...from) => { rerollPage.choose(id, cls); openPage(...from, 'reroll'); };
const bagPage = createBagPage({ ...gearActions, onReroll: (id, cls) => toReroll(id, cls, 'bag') });
const rerollPage = createRerollPage({
  // The server says what comes out, for an item it has in the save. It is paid at once, and the current lines stay on until onTake.
  async onReroll(item, wish) {
    const now = game;
    let answer;
    await saves.save(progressOf(game));
    if (now !== game) return { error: '' };
    try { answer = await saves.reroll(packItem(item), wish); } catch (error) { return { error: error.message }; }
    const [keep, fresh] = [answer.item, answer.fresh].map((text) => text && unpackItem(text));
    if (now !== game || !changeGear(game, () => takeReroll(game, item, keep))) return { error: 'Nothing was paid: the item or the gold for it is gone.' };
    save();
    return { fresh, up: answer.up, tries: answer.tries };
  },
  onTake(fresh) {
    if (itemOf(game, fresh.id)?.turns?.join() !== fresh.turns.join()) return false;
    changeGear(game, () => swapItem(game, fresh));
    save();
    return true;
  },
  onBack: () => pages.back(),
});
const mapPage = createMapPage({
  onEnter(stage) {
    if (!game || !enterStage(game, stage)) return;
    save();
    pages.close();
  },
});
const kingdomPage = createKingdomPage({
  now: saves.now,
  onLayout(layout) { game.kingdom.layout = layout; save(); },
  onCollect() { const what = collect(game.kingdom); save(); return what; },
  onHire() { const hired = hireWorker(game); save(); return hired; },
  onUpgrade(id) { const started = startUpgrade(game, id, saves.now()); save(); return started; },
  onSiege() { siegePage.choose('camp'); openPage('kingdom', 'siege'); },
  onTest() { siegePage.choose('home'); openPage('kingdom', 'siege'); },
  isSiegeWaiting: () => siegePage.isWaiting(),
  onRaid(id, level) {
    if (!game || !startRaid(game, id, level)) return;
    save();
    pages.close();
  },
});
const siegePage = createSiegePage({
  onSquad(squad) { if (game && setSiegeSquad(game, squad)) save(); },
  onArmy(groups) { if (game && setArmy(game, groups)) save(); },
  onStart: (camp, skills) => game && (camp === 'home' ? startTest(game, skills) : startSiege(game, camp, skills)),
  onPay(siege) { const paid = game && paySiege(game, siege); save(); return paid; },
  onTested: (weak) => kingdomPage.mark(weak),
  onBack: () => pages.back(),
});
const heroesPage = createHeroesPage({ onLineup, onHero: (cls) => openPage('heroes', cls) });
const heroPage = createHeroPage({
  ...gearActions, onLineup,
  onSwitch: (cls) => openPage('heroes', cls),
  onBack: () => pages.back(),
  onReroll: (id, cls) => toReroll(id, cls, 'heroes', cls),
  onEquip(cls, id) { equip(heroOf(cls), id); save(); },
  onManual(cls, id, manual) { setManual(heroOf(cls), id, manual); save(); },
  onUnequip(cls, slot) { unequip(heroOf(cls), slot); save(); },
});

// What a page does when it is opened. The fight was not drawn for a while, so nothing old may be left in it.
const pages = createPages({
  isHero: (cls) => !!game && !!heroOf(cls),
  onShow(name, step) {
    if (!game) return;
    if (name === 'siege') siegePage.open(game); else siegePage.close();
    if (name === 'fight') view.reset();
    if (name === 'heroes') heroesPage.update(game);
    if (name === 'hero') heroPage.open(step, game);
    if (name === 'bag') { bagPage.open(); bagPage.update(game); }
    if (name === 'reroll') rerollPage.update(game);
    if (name === 'map') mapPage.open(game);
    if (name === 'kingdom') kingdomPage.open(game);
  },
});
const infoCard = createInfoCard(() => game);
const nav = createNav({ onGo: (name) => chat.leave(() => (name === 'fight' ? pages.close() : pages.open(name))) });
const chat = createChatBox({ fetch: (...args) => window.fetch(...args) });
const openPage = (...steps) => chat.leave(() => pages.open(...steps));

$('reset').onclick = () => {
  if (!confirm(`Start over as ${playerName}? ${playerName}'s levels, gear, gold, stages and kingdom will be lost.`)) return;
  if (!game) return; // another tab may have taken over while the question was open
  game = newGame();
  startScreen();
  pages.close();
  save();
};
$('notice-ok').onclick = () => { $('notice').hidden = true; };

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const events = playFrame(game, dt, { now: saves.now(), open: pages.now(), away: siegePage.isFighting(), view, hud, nav, pages: [heroesPage, heroPage, bagPage, mapPage, kingdomPage, siegePage, rerollPage] });
  nextFrame = requestAnimationFrame(frame);
  if (events.some((e) => ['levelup', 'stageclear', 'chestopen', 'join', 'built', 'raidwin', 'raiditem'].includes(e.type))) save();
}

// ---------- starting, pausing and logging out ----------

function notice(words) {
  $('notice-text').textContent = words;
  $('notice').hidden = !words;
}

// Another game than before: nothing of the last one may be left on the screen.
function startScreen() {
  view.reset();
  hud.reset();
  nav.reset();
  bagPage.open(); // item numbers may start again, so forget the old rows
  kingdomPage.reset();
  siegePage.reset();
}

function showGame() {
  landing.hide();
  $('app').hidden = false;
  pages.start();
  chat.start(playerName);
  last = performance.now();
  cancelAnimationFrame(nextFrame);
  nextFrame = requestAnimationFrame(frame);
  save();
}

function pauseGame() {
  infoCard.hide();
  chat.stop();
  cancelAnimationFrame(nextFrame);
  $('app').hidden = true;
}

async function play() {
  // After logging in again the game is still here. Anything else starts from the saved progress.
  if (!game || !saves.isOpen()) {
    game = null;
    const { name, progress, news } = await saves.open();
    if (playerName && name !== playerName) pages.stop(); // somebody else starts at the fight
    playerName = name;
    $('player-name').textContent = name;
    $('change').reset();
    $('change-name').value = name;
    $('password-box').open = false;
    notice(news);
    $('save-note').textContent = '';
    $('news').textContent = WELCOME;
    game = newGame(progress);
    startScreen();
  }
  showGame();
}

const landing = createLanding({ saves, onPlay: play, paint: drawWelcome });

$('log-out').onclick = async () => {
  if (!game) return;
  siegePage.settle();
  pauseGame();
  landing.wait();
  try {
    const words = await saves.logOut(progressOf(game));
    if (words === null) return; // the reason is already on the screen
    pages.stop();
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

setInterval(() => save({ calm: true }), AUTOSAVE);
// Closing usually fires both of these. The second finds nothing new to save.
addEventListener('pagehide', () => { if (game) siegePage.settle(); save({ closing: true }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save({ closing: true }); });

$('boot').remove();
landing.start();
