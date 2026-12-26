// The damage meter beside the fight: a small tab, and the panel it opens. What is counted is in rules/meter.js.
// Every button is made once and stays. Only words, bars and places change, so the keyboard never loses its place.
import { CLASSES } from '../data/classes.js';
import { GEAR } from '../data/gear.js';
import { HELPERS } from '../data/helpers.js';
import { lookAt } from '../data/looks.js';
import { MONSTERS } from '../data/monsters.js';
import { PASSIVES } from '../data/passives.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATES } from '../data/ultimates.js';
import { KEPT, allDamage, heroRows, measureAnew, newMeter, perSecond, skillRows, take, tick } from '../rules/meter.js';
import { stageName, timeText } from '../rules/stages.js';
import { drawPortrait } from './fight.js';
import { BACK, drawGearIcon, drawPassiveIcon, drawSkillIcon, drawUltIcon } from './skill-icons.js';
import { SETTLE } from './steady.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
const EVERY = 500; // milliseconds between two looks at the numbers
const REACT = 350; // whoever presses this soon after a change still meant what was there before
const OPEN_KEY = 'lantern-meter-open';
const PLACES = 4; // in the squad
const count = (n) => [...Array(n).keys()];

const wasOpen = () => {
  try { return localStorage.getItem(OPEN_KEY) === '1'; } catch { return false; }
};
const remember = (open) => {
  try { localStorage.setItem(OPEN_KEY, open ? '1' : '0'); } catch { /* only a convenience */ }
};

// 1,234, then 12.3k, then 4.56M.
export function short(n) {
  if (n < 9999.5) return Math.round(n).toLocaleString('en');
  return n < 999_950 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(2)}M`;
}
const percent = (part) => `${Math.round(part * 100)}%`;

const weaponOf = (cls) => Object.keys(GEAR).find((type) => GEAR[type].slot === 'weapon' && GEAR[type].cls === cls);
const STRONG = Object.fromEntries(Object.values(CLASSES).map(({ strong }) => [strong.id, strong]));
// What is no skill, strong hit, passive or ultimate: its name and whose picture it borrows.
const OTHERS = {
  attack: (cls) => ['Normal attacks', drawGearIcon, weaponOf(cls)],
  bleed: () => ['Bleeding', drawPassiveIcon, 'openWounds'],
  poison: () => ['Poison', drawPassiveIcon, 'slowVenom'],
  ice: () => ['Broken ice', drawSkillIcon, 'frostNap'],
  shockwave: () => ['Shock wave', drawSkillIcon, 'standFirm'],
  toadling: () => ['Toadlings', drawSkillIcon, 'callToadlings'],
  croaker: () => [`${HELPERS.croaker.name}'s hits`, drawSkillIcon, 'oldCroaker'],
  badger: () => [`${HELPERS.badger.name}'s bites`, drawPassiveIcon, 'huntingTogether'],
};
// Name and picture for the from of dealt, see rules/combat.js: [name, draw, id].
export function sourceOf(cls, from) {
  if (OTHERS[from]) return OTHERS[from](cls);
  if (ULTIMATES[from]) return [ULTIMATES[from].name, drawUltIcon, from];
  if (PASSIVES[from]) return [PASSIVES[from].name, drawPassiveIcon, from];
  return [(SKILLS[from] ?? STRONG[from]).name, drawSkillIcon, from];
}

const bossName = ({ kind }) => MONSTERS[kind].name;
const placeName = ({ stage, raid }) => (raid ? `level ${raid.level}` : stageName(stage));
const fightWords = (fight) => `${timeText(fight.time)}, ${fight.result ?? 'now'}`;

const PANEL = `<button type="button" id="meter-tab" aria-label="Damage meter" aria-expanded="false" aria-controls="meter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>
  <div id="meter" role="group" aria-label="Damage meter" hidden>
    <div id="meter-top"><button type="button" id="meter-run" aria-pressed="true">This fight</button><button type="button" id="meter-last" aria-pressed="false">Last boss</button><button type="button" id="meter-anew" aria-label="Measure this fight anew"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5"/></svg></button></div>
    <div id="meter-line"><button type="button" id="meter-back" hidden></button><button type="button" id="meter-choose" aria-expanded="false" aria-controls="meter-bosses" hidden></button><span id="meter-about"></span></div>
    <div id="meter-body"><ul id="meter-heroes">${count(PLACES).map((i) => `<li id="meter-place-${i}" hidden><button type="button" id="meter-hero-${i}" aria-describedby="meter-say-${i}"><i id="meter-bar-${i}"></i><span class="face"><canvas id="meter-face-${i}" aria-hidden="true"></canvas></span><b id="meter-name-${i}"></b><span id="meter-dps-${i}"></span><span id="meter-share-${i}" class="share"></span></button><span id="meter-say-${i}" hidden></span></li>`).join('')}</ul>
      <ul id="meter-skills" tabindex="0" aria-label="Skills" hidden></ul>
      <ul id="meter-bosses" aria-label="The last boss fights" hidden>${count(KEPT + 1).map((i) => `<li id="meter-fight-${i}" hidden><button type="button" id="meter-pick-${i}"><b id="meter-boss-${i}"></b><span id="meter-dealt-${i}"></span><small id="meter-when-${i}"></small></button></li>`).join('')}</ul></div>
  </div>`;
const skillRow = (i) => `<li id="meter-skill-${i}"><i id="meter-part-${i}"></i><canvas id="meter-icon-${i}" aria-hidden="true"></canvas><b id="meter-what-${i}"></b><span id="meter-did-${i}"></span><small id="meter-hits-${i}"></small><small id="meter-of-${i}" class="share"></small></li>`;

export function createMeterPanel() {
  $('scene').insertAdjacentHTML('beforeend', PANEL);
  const lessMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let meter = newMeter();
  let playing = null; // the game, for who is in the squad and what they wear
  let open = wasOpen();
  let boss = false; // the boss fights are looked at, not this run
  let picked = null; // the id of a boss fight, or null for the newest that has ended
  let squad = []; // who was in the last run
  let hero = null; // whose skills are shown
  let choosing = false; // the list of boss fights is open
  let shownAt = -Infinity; // when the numbers were last looked at
  let settledAt = -Infinity; // until then the second half of a double tap does nothing
  let sorted = { at: -Infinity, before: [] }; // when the rows last changed places, and which class was where before
  let missed = false; // the press began just after that
  let down = false; // a finger or the mouse is on the panel right now
  let places = []; // which class each row belongs to. A row keeps its class, only its order changes
  let order = '';
  let drawn = {};
  let skillsMade = 0;

  const fights = () => (meter.boss ? [meter.boss, ...meter.bosses] : meter.bosses);
  // A result stays to read while the next boss already fights.
  const measured = () => (boss ? fights().find((one) => one.id === picked) ?? meter.bosses[0] ?? meter.boss : meter.run);
  const hide = (id, hidden) => { if ($(id).hidden !== hidden) $(id).hidden = hidden; };

  function drawIcon(id, what, draw) {
    if (drawn[id]?.what === what) return;
    if (!drawn[id]) $(id).addEventListener('contextrestored', () => drawn[id].draw($(id)));
    drawn[id] = { what, draw };
    draw($(id));
  }

  // The rows slide to their new places, but never while something is pressed.
  function reorder(rows) {
    const now = rows.map(({ cls }) => cls).join();
    if (now === order || (order && down)) return;
    const same = order.split(',').sort().join() === [...places].sort().join();
    const items = places.map((_, i) => $(`meter-place-${i}`));
    const before = items.map((el) => [el.offsetLeft, el.offsetTop]);
    rows.forEach(({ cls }, i) => { items[places.indexOf(cls)].style.order = i; });
    sorted = { at: same ? performance.now() : -Infinity, before: order.split(',') };
    order = now;
    if (!same || lessMotion?.matches) return;
    items.forEach((el, i) => {
      const [x, y] = [before[i][0] - el.offsetLeft, before[i][1] - el.offsetTop];
      if (x || y) el.animate?.([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });
    });
  }

  function showHeroes(now) {
    if (!meter.over) squad = playing.heroes.map(({ cls }) => cls);
    const look = lookAt(playing.cleared).id;
    const rows = now ? heroRows(now, now === meter.run ? squad : []).slice(0, PLACES) : [];
    if (rows.map(({ cls }) => cls).sort().join() !== [...places].sort().join()) {
      if (down) return; // other heroes would come under the finger
      if (places.length) settledAt = performance.now() + SETTLE;
      places = rows.map(({ cls }) => cls);
      order = '';
    }
    count(PLACES).forEach((i) => hide(`meter-place-${i}`, !places[i]));
    reorder(rows);
    rows.forEach(({ cls, perSecond: dps, share, bar }) => {
      const i = places.indexOf(cls);
      const { name } = CLASSES[cls];
      if ($(`meter-name-${i}`).textContent !== name) {
        setText($(`meter-name-${i}`), name);
        $(`meter-hero-${i}`).setAttribute('aria-label', `${name}, show the skills`);
        $(`meter-bar-${i}`).style.backgroundColor = BACK[cls];
      }
      drawIcon(`meter-face-${i}`, `${cls} ${look}`, (canvas) => drawPortrait(canvas, cls, look));
      $(`meter-bar-${i}`).style.transform = `scaleX(${bar.toFixed(3)})`;
      setText($(`meter-dps-${i}`), short(dps));
      setText($(`meter-share-${i}`), percent(share));
      setText($(`meter-say-${i}`), `${short(dps)} damage per second, ${percent(share)}`);
    });
  }

  function showSkills(now) {
    const rows = now ? skillRows(now, hero) : [];
    for (; skillsMade < rows.length; skillsMade++) $('meter-skills').insertAdjacentHTML('beforeend', skillRow(skillsMade));
    count(skillsMade).forEach((i) => hide(`meter-skill-${i}`, !rows[i]));
    rows.forEach(({ id, damage, hits, crits, share, bar }, i) => {
      const [name, draw, picture] = sourceOf(hero, id);
      setText($(`meter-what-${i}`), name);
      drawIcon(`meter-icon-${i}`, `${draw.name} ${picture}`, (canvas) => draw(canvas, picture));
      $(`meter-part-${i}`).style.backgroundColor = BACK[hero];
      $(`meter-part-${i}`).style.transform = `scaleX(${bar.toFixed(3)})`;
      setText($(`meter-did-${i}`), short(damage));
      setText($(`meter-of-${i}`), percent(share));
      setText($(`meter-hits-${i}`), `${hits.toLocaleString('en')} ${hits === 1 ? 'hit' : 'hits'}${crits ? `, ${crits.toLocaleString('en')} critical` : ''}`);
    });
  }

  function showBosses(now) {
    if (down) return;
    const all = fights();
    count(KEPT + 1).forEach((i) => {
      const fight = all[i];
      const el = $(`meter-pick-${i}`);
      hide(`meter-fight-${i}`, !fight);
      if (!fight) return;
      if (el.dataset.fight !== String(fight.id)) {
        if (el.dataset.fight) settledAt = performance.now() + SETTLE; // a new fight moves all the others down
        el.dataset.fight = String(fight.id);
      }
      el.setAttribute('aria-pressed', fight === now);
      setText($(`meter-boss-${i}`), bossName(fight));
      setText($(`meter-dealt-${i}`), short(perSecond(allDamage(fight), fight)));
      setText($(`meter-when-${i}`), `${placeName(fight.place)}, ${fightWords(fight)}`);
    });
  }

  function show() {
    if (!playing) return; // nobody has played yet
    shownAt = performance.now();
    const now = measured();
    const list = boss && choosing && !hero;
    $('meter-run').setAttribute('aria-pressed', !boss);
    $('meter-last').setAttribute('aria-pressed', boss);
    if ($('meter-anew').disabled !== boss) $('meter-anew').disabled = boss;
    hide('meter-back', !hero);
    hide('meter-choose', !boss || !!hero || !now);
    hide('meter-heroes', !!hero || list);
    hide('meter-skills', !hero);
    hide('meter-bosses', !list);
    $('meter-choose').setAttribute('aria-expanded', list);
    if (hero) setText($('meter-back'), `‹ ${CLASSES[hero].name}`);
    else if (boss && now) setText($('meter-choose'), `${bossName(now)} ${fightWords(now)}`);
    const all = now && (hero ? now.heroes[hero]?.damage ?? 0 : allDamage(now));
    setText($('meter-about'), hero ? `${short(all)} in ${timeText(now.time)}` : !now ? 'No boss fight yet.' : boss ? '' : `Per second of fighting, ${timeText(now.time)}`);
    if (list) showBosses(now);
    else if (hero) showSkills(now);
    else showHeroes(now);
  }

  function showOpen() {
    hide('meter', !open);
    $('meter-tab').setAttribute('aria-expanded', open);
    if (open) show();
  }

  // covers: something else to press comes under the finger.
  function go(change, focus, covers = false) {
    change();
    show();
    if (covers) settledAt = performance.now() + SETTLE;
    if (focus) $(focus).focus({ preventScroll: true });
  }
  // The keyboard has no detail, and always means what it presses.
  const meant = (event) => !event?.detail || performance.now() >= settledAt;
  const heroAt = (i, event) => (event?.detail && missed ? sorted.before[order.split(',').indexOf(places[i])] : places[i]);

  $('meter-tab').onclick = () => { open = !open; remember(open); showOpen(); };
  $('meter-run').onclick = () => go(() => { boss = choosing = false; hero = null; });
  $('meter-last').onclick = () => go(() => { boss = true; choosing = false; hero = picked = null; });
  $('meter-anew').onclick = () => { measureAnew(meter); show(); };
  $('meter-back').onclick = () => {
    const i = places.indexOf(hero);
    go(() => { hero = null; }, i < 0 ? 'meter-run' : `meter-hero-${i}`, true);
  };
  $('meter-choose').onclick = (event) => { if (meant(event)) go(() => { choosing = !choosing; }); };
  count(PLACES).forEach((i) => { $(`meter-hero-${i}`).onclick = (event) => { if (places[i] && meant(event)) go(() => { hero = heroAt(i, event); }, 'meter-back'); }; });
  count(KEPT + 1).forEach((i) => {
    $(`meter-pick-${i}`).onclick = (event) => { if (meant(event)) go(() => { picked = Number($(`meter-pick-${i}`).dataset.fight); choosing = false; }, 'meter-choose', true); };
  });
  $('meter').addEventListener('pointerdown', () => { down = true; missed = performance.now() - sorted.at < REACT; });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => { down = false; });

  showOpen();
  return {
    // After every step of the game. seen: the fight is on the screen. It counts either way.
    update(game, events, dt, seen) {
      tick(meter, dt, game.monsters.length > 0 && !(game.wipeIn > 0));
      take(meter, events, game);
      playing = game;
      if (open && seen && performance.now() - shownAt >= EVERY) show();
    },
    // Another game than before.
    reset() {
      meter = newMeter();
      hero = picked = null;
      choosing = false;
      shownAt = -Infinity;
    },
  };
}
