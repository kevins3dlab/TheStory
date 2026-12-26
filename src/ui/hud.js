// The page parts around the fight: stage, wave gauge, HP plates, chest button and news. Also the gold in the bag.
import { CLASSES } from '../data/classes.js';
import { PASSIVES } from '../data/passives.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATES } from '../data/ultimates.js';
import { cooldownOf, maxHp, raidOver } from '../rules/combat.js';
import { chestPercent, chestState } from '../rules/chest.js';
import { rageOf } from '../rules/levels.js';
import { hasPassive, passivesOf } from '../rules/passives.js';
import { stageName, timeText } from '../rules/stages.js';
import { SLOTS, goesByItself } from '../rules/team.js';
import { inUltimate, isBig, isReady, ultimateOf, ultimateOfClass } from '../rules/ultimates.js';
import { createFindReveal } from './find-reveal.js';
import { found, nameOf } from './gear-parts.js';
import { builtWords, bundleWords, listed } from './kingdom-words.js';
import { expOf } from './heroes-page.js';
import { createRaidResult } from './raid-result.js';
import { gainedWords, lostWords, raidTitle, tipWords, wonWords } from './raid-words.js';
import { drawPassiveIcon, drawSkillIcon, drawUltIcon, keepDrawn } from './skill-icons.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

const SHOW_DROPS = 4000;
const STUCK = 3; // after every so many wipes in a row, point at the map
const LEVEL_GLOW = 1200;
const BIG_GLOW = 700; // the ultimates after a big moment
const GROUP_DROPS = 2000; // drops this close together share one message

// words: on the button. name: for screen readers, without the number, so it is not read out with every monster.
const CHEST_LOOK = {
  filling: { words: (game) => `Chest ${chestPercent(game)}%`, name: 'Chest, still filling', say: '' },
  ready: { words: () => 'Open chest', name: 'Open chest', say: 'The chest is ready.' },
  coming: { words: () => 'Chest is coming', name: 'Chest is coming', say: '' },
  bagfull: { words: () => 'Bag full', name: 'Bag full, the chest has to wait', say: 'The chest is full, but so is the bag.' },
};
// What the news line says to somebody who presses the button.
const chestReply = (state, percent) => ({
  filling: `The chest is ${percent}% full. Every monster that falls fills it a little.`,
  ready: 'The chest comes after the next fight you win.',
  coming: 'The chest is already on its way.',
  bagfull: 'The chest holds an item, but the bag is full. Make room first.',
})[state];

// onLeave() leaves a raid. onAgain and onBack: see raid-result.js.
export function createHud({ onRepeat, onSkillMode, onTap, onUltimate, onChest, onLeave, onAgain, onBack }) {
  const result = createRaidResult({ onAgain, onBack });
  const reveal = createFindReveal();
  $('gauge').innerHTML = '<li></li>'.repeat(9) + '<li class="boss">Boss</li>';
  const pips = [...$('gauge').children];
  $('repeat').onclick = onRepeat;
  $('skill-mode').onclick = onSkillMode;
  $('raid-leave').onclick = () => {
    onLeave();
    $('fight-title').focus({ preventScroll: true }); // the button goes away
  };
  // onChest tells what the button was when it was pressed.
  $('chest').onclick = () => { const reply = onChest(); if (reply) setText($('news'), chestReply(reply.state, reply.percent)); };
  $('plates').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-skill]');
    if (button) return onTap(button.dataset.cls, button.dataset.skill);
    const big = event.target.closest('button[data-ult]');
    if (big) onUltimate(big.dataset.ult);
  });
  let plates = {};
  let order = '';
  let drops = [];
  let lastDrop = 0;

  function buildPlates(game) {
    order = game.heroes.map((h) => h.cls).join();
    plates = {};
    // Last place first, so everybody stands where they walk in the fight: 1st place on the right.
    $('plates').replaceChildren(...[...game.heroes].reverse().map((h) => {
      const el = document.createElement('div');
      el.className = 'plate';
      el.innerHTML = `<div class="top"><strong data-info="hero ${h.cls}">${CLASSES[h.cls].name}</strong><span class="passive" hidden>${passivesOf(h.cls).map((id) => `<canvas aria-hidden="true" data-info="passive ${h.cls} ${id}" hidden></canvas>`).join('')}<span class="unseen"></span></span><span class="state"></span></div><div class="meter"><i></i><b></b></div><div class="meter exp"><i></i></div><span class="exp-say unseen"></span><ul class="icons" aria-label="${CLASSES[h.cls].name} skills">${skillSlot(h.cls).repeat(SLOTS)}</ul>${ultButton(h.cls)}`;
      const slots = [...el.querySelectorAll('.icons li')].map((li) => ({
        el: li, id: null, button: li.querySelector('button'), canvas: li.querySelector('canvas'), order: li.querySelector('b'), say: li.querySelector('.say'), empty: li.querySelector('.none'),
      }));
      slots.forEach((slot, i) => {
        slot.button.setAttribute('aria-describedby', slot.say.id = `say-${h.cls}-${i}`);
        slot.canvas.addEventListener('contextrestored', () => { if (slot.id) drawSkillIcon(slot.canvas, slot.id); });
      });
      const big = el.querySelector('.ult');
      if (big) keepDrawn(big.querySelector('canvas'), (c) => drawUltIcon(c, ultimateOfClass(h.cls)));
      plates[h.cls] = { ult: big && { button: big, time: big.querySelector('.time'), say: el.querySelector('.ult-say'), part: -1, state: '', litUntil: 0 }, slots, el, state: el.querySelector('.state'), meter: el.querySelector('.meter'), fill: el.querySelector('i'), light: el.querySelector('.meter b'), lit: '', passive: el.querySelector('.passive'), learned: null, exp: el.querySelector('.exp'), expFill: el.querySelector('.exp i'), expSay: el.querySelector('.exp-say'), glowUntil: 0, glows: false };
      return el;
    }));
  }

  // The buttons are made once for each place. Only what is on them changes, so a tap or the keyboard never loses its button.
  const skillSlot = (cls) => `<li class="empty"><button type="button" data-cls="${cls}" hidden><canvas aria-hidden="true"></canvas><i></i><b aria-hidden="true"></b><span class="hand" aria-hidden="true">M</span></button><span class="say" hidden></span><span class="none unseen">Empty slot</span></li>`;

  // The big button of the ultimate. It is there from the start, so everybody knows that something is coming.
  function ultButton(cls) {
    const id = ultimateOfClass(cls);
    if (!id) return '';
    return `<button type="button" class="ult" data-ult="${cls}" aria-label="${ULTIMATES[id].name}, ultimate" data-info="ultimate ${cls} ${id}" aria-describedby="ult-${cls}"><i></i><canvas aria-hidden="true"></canvas><span class="name" aria-hidden="true">${ULTIMATES[id].name}</span><b class="time" aria-hidden="true"></b></button><span id="ult-${cls}" class="ult-say" hidden></span>`;
  }

  // The gauge fills by fighting, see CHARGE in data/ultimates.js. In steps, so it is not touched on every frame. A big moment lights it up.
  function showUltimate({ ult }, h, game) {
    if (!ult) return;
    const { button, time, say } = ult;
    const learned = !!ultimateOf(h);
    const goes = inUltimate(game, h);
    const ready = isReady(h) && !h.fallen;
    const part = !learned || goes ? 0 : Math.floor(h.ult.charge * 100) / 100;
    if (part !== ult.part) button.style.setProperty('--full', ult.part = part);
    const at = ULTIMATES[ultimateOfClass(h.cls)].level;
    setText(time, !learned ? `Lv ${at}` : goes ? '' : ready ? (h.ult.wanted ? 'Next!' : 'Ready!') : `${Math.floor(h.ult.charge * 100)}%`);
    const lit = learned && !goes && !h.fallen && ult.litUntil > performance.now();
    const state = [learned, goes, ready, h.ult.wanted > 0, lit, h.fallen].join();
    if (state === ult.state) return;
    ult.state = state;
    button.classList.toggle('locked', !learned);
    button.classList.toggle('lit', lit);
    button.classList.toggle('goes', goes);
    button.classList.toggle('ready', ready);
    button.classList.toggle('wanted', h.ult.wanted > 0);
    button.setAttribute('aria-disabled', !ready);
    button.setAttribute('aria-pressed', h.ult.wanted > 0);
    say.textContent = !learned ? `Learned at level ${at}` : h.fallen ? 'Fallen' : goes ? 'Going off now' : h.ult.wanted ? 'Waiting to go off' : ready ? 'Ready' : 'Filling up while the squad fights';
  }

  function fillSlot(slot, id) {
    Object.assign(slot, { id, left: -1, lit: 0, state: '' });
    slot.el.className = id ? '' : 'empty';
    slot.used = false;
    slot.button.hidden = !id;
    slot.empty.hidden = !!id;
    if (!id) return delete slot.button.dataset.skill;
    slot.button.dataset.skill = id;
    slot.button.dataset.info = `skill ${slot.button.dataset.cls} ${id}`;
    drawSkillIcon(slot.canvas, id);
  }

  // The dark part shrinks like a clock while the skill recovers.
  function showSkills(plate, h, game) {
    h.equipped.forEach((id, i) => {
      const slot = plate.slots[i];
      if (slot.id !== id) fillSlot(slot, id);
      if (!id) return;
      const left = Math.ceil(Math.min(1, (h.cooldowns[id] ?? 0) / cooldownOf(h, id)) * 60) / 60;
      if (left > slot.left && slot.left >= 0) slot.lit = performance.now() + 450; // just used
      if (left !== slot.left) slot.button.style.setProperty('--left', slot.left = left);
      const used = slot.lit > performance.now();
      if (used !== slot.used) slot.el.classList.toggle('used', slot.used = used);

      // Only touched when something changed, so a screen reader is not told the same thing on every frame.
      const order = h.wanted.indexOf(id) + 1; // 0: not tapped
      const manual = !goesByItself(game, h, id);
      const state = [order, manual, left > 0, h.fallen].join();
      if (state === slot.state) return;
      slot.state = state;
      slot.button.setAttribute('aria-label', `${SKILLS[id].name}, ${manual ? 'Manual' : 'Auto'}`);
      slot.button.setAttribute('aria-pressed', order > 0);
      slot.button.setAttribute('aria-disabled', h.fallen);
      slot.el.classList.toggle('manual', manual);
      slot.el.classList.toggle('ready', !left && !h.fallen);
      slot.el.classList.toggle('wanted', order > 0);
      slot.order.textContent = order || '';
      slot.say.textContent = h.fallen ? 'Fallen' : `${order ? 'Waiting to go off. ' : ''}${left ? 'Recovering' : 'Ready'}`;
    });
  }

  // The shield of light: a pale piece after the HP, or over the end of the bar when there is no room. In steps, so it is not touched on every frame.
  function showLight(plate, h) {
    const steps = 50;
    const wide = Math.min(steps, Math.ceil(((h.shield?.amount ?? 0) / maxHp(h)) * steps));
    const from = Math.min(Math.round((h.hp / maxHp(h)) * steps), steps - wide);
    const lit = wide ? `translateX(${(from / steps) * 100}%) scaleX(${wide / steps})` : 'scaleX(0)';
    if (lit !== plate.lit) plate.light.style.transform = plate.lit = lit;
  }

  // Which passives the hero has. Only a picture: it cannot be pressed, and the fight shows when it does something.
  function showPassive(plate, h) {
    const ids = passivesOf(h.cls);
    const learned = ids.filter((id) => hasPassive(h, id));
    if (learned.join() === plate.learned) return;
    plate.learned = learned.join();
    plate.passive.hidden = !learned.length;
    const names = learned.map((id) => PASSIVES[id].name).join(', ');
    plate.passive.querySelector('.unseen').textContent = `${learned.length > 1 ? 'Passives' : 'Passive'}: ${names}`;
    plate.passive.querySelectorAll('canvas').forEach((canvas, i) => {
      canvas.hidden = !learned.includes(ids[i]);
      if (!canvas.hidden) keepDrawn(canvas, (c) => drawPassiveIcon(c, ids[i]));
    });
  }

  // Not a live region, so a screen reader finds the EXP but does not read out every monster.
  function showExp(plate, h) {
    const { words, part } = expOf(h);
    if (plate.expSay.textContent !== words) {
      plate.expSay.textContent = words;
      plate.expFill.style.transform = `scaleX(${part})`;
    }
    const glows = plate.glowUntil > performance.now();
    if (glows !== plate.glows) plate.exp.classList.toggle('up', plate.glows = glows);
  }

  function news(e, game) {
    const name = e.hero && CLASSES[e.hero].name;
    if (e.type === 'unlock') {
      const worn = game.heroes.find((h) => h.cls === e.hero).equipped.includes(e.skill);
      return `${name} learned ${SKILLS[e.skill].name}${worn ? '' : '. Put it on the bar in Heroes'}.`;
    }
    if (e.type === 'fall') return `${name} fell over. Back in 8 seconds.`;
    if (e.type === 'stageclear') return `Stage ${stageName(e.stage)} cleared${e.time === null ? '' : ` in ${timeText(e.time)}`}${e.newBest ? ', a new best time' : ''}.${e.gold ? ` First clear: +${e.gold.toLocaleString('en')} gold, +${e.oil} lamp oil.` : e.oil ? ` +${e.oil} lamp oil.` : ''}${e.waits ? ' Its reward waits on the Map.' : ''}`;
    if (e.type === 'lineup') return `New line-up: ${game.heroes.map((h) => CLASSES[h.cls].name).join(', ')}. The stage starts again.`;
    if (e.type === 'enter') return `The squad starts stage ${stageName(e.stage)}.`;
    if (e.type === 'raidstart') return `The raid begins: ${raidTitle(e.id, e.level)}.`;
    if (e.type === 'ringing') return 'It is about to ring! A daze or ice stops it.';
    if (e.type === 'stagger') return 'Staggered! It is down and takes more damage. Hit it now!';
    if (e.type === 'staggerend') return 'It is back up.';
    if (e.type === 'ringstop') return 'Stopped! It is dazed.';
    if (e.type === 'shell') return 'It rang and put on its shell. Cracks break it, poison and bleeding go through.';
    if (e.type === 'shellbreak') return 'The shell is broken. It takes more damage now.';
    if (e.type === 'raidwin') return `${wonWords(e)} ${gainedWords(e.reward)}`;
    if (e.type === 'raidlost') return `${lostWords(e)} ${tipWords(e, game.heroes, e.id)}`;
    if (e.type === 'raidleft') return 'The squad left the raid and goes back to its stage.';
    if (e.type === 'raiditem') return `There is room in the bag: your raid item is here, ${nameOf(e.item)}.`;
    if (e.type === 'chestaway') return 'The bag is full, so the chest waits until there is room.';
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

  // Only touched when something changed. The hidden line is read out when the state changes.
  let chestShown = '';
  function showChest(game) {
    const state = chestState(game);
    const words = CHEST_LOOK[state].words(game);
    if (words === chestShown) return;
    chestShown = words;
    const button = $('chest');
    setText($('chest-words'), words);
    $('chest-fill').style.transform = `scaleX(${state === 'coming' ? 0 : chestPercent(game) / 100})`; // used, so empty until the next one fills
    if (button.dataset.state === state) return;
    button.dataset.state = state;
    button.setAttribute('aria-label', CHEST_LOOK[state].name);
    button.setAttribute('aria-disabled', state !== 'ready');
    setText($('chest-say'), CHEST_LOOK[state].say);
  }

  // A different player's game starts: nothing from the last one may linger.
  function reset() {
    result.reset();
    reveal.reset();
    drops = [];
    chestShown = '';
    delete $('chest').dataset.state;
    setText($('chest-say'), '');
  }

  // seen: the fight is on the screen. If not, only the news and the gold are kept up to date.
  function update(game, events, seen = true) {
    setText($('gold'), game.gold.toLocaleString('en'));
    result.update(game, events);
    reveal.update(events, seen, game.camera);
    if (seen) showFight(game, events);
    showNews(game, events);
  }

  function showFight(game, events) {
    if (order !== game.heroes.map((h) => h.cls).join()) buildPlates(game);
    setText($('stage'), game.raid ? raidTitle(game.raid.id, game.raid.level) : `Stage ${stageName(game.stage)}`);
    // Repeat is about stages, so in a raid the way out takes its place.
    if (!$('raid-leave').hidden !== !!game.raid || $('repeat').hidden !== !!game.raid) {
      $('gauge').hidden = $('repeat').hidden = !!game.raid;
      if (!game.raid && document.activeElement === $('raid-leave')) $('fight-title').focus({ preventScroll: true }); // a hidden button cannot keep the focus
      $('raid-leave').hidden = !game.raid;
    }
    setText($('repeat'), `Repeat: ${game.repeat ? 'on' : 'off'}`);
    $('repeat').setAttribute('aria-pressed', game.repeat);
    setText($('skill-mode'), `Skills: ${game.auto ? 'Auto' : 'Manual'}`);
    $('skill-mode').setAttribute('aria-pressed', game.auto); // yellow while it is on, like Repeat
    $('skill-mode').classList.toggle('on', !game.auto);

    const now = String(game.fight);
    if ($('gauge').dataset.now !== now) {
      $('gauge').dataset.now = now;
      $('gauge').setAttribute('aria-label', game.fight === 9 ? 'Boss fight' : `Fight ${game.fight + 1} of 10, boss at the end`);
      pips.forEach((pip, i) => {
        pip.classList.toggle('done', i < game.fight);
        pip.classList.toggle('now', i === game.fight);
      });
    }

    for (const e of events) if (e.type === 'levelup' && plates[e.hero]) plates[e.hero].glowUntil = performance.now() + LEVEL_GLOW;
    if (events.some(isBig)) for (const { ult } of Object.values(plates)) if (ult) ult.litUntil = performance.now() + BIG_GLOW;
    for (const h of game.heroes) {
      const { el, state, meter, fill } = plates[h.cls];
      showSkills(plates[h.cls], h, game);
      showUltimate(plates[h.cls], h, game);
      showExp(plates[h.cls], h);
      showPassive(plates[h.cls], h);
      showLight(plates[h.cls], h);
      const part = h.hp / maxHp(h);
      setText(state, h.fallen ? (raidOver(game) ? 'Down' : `Back in ${Math.ceil(h.reviveIn)}s`) : `Lv ${h.level}, ${Math.ceil(h.hp)}/${maxHp(h)}`);
      el.classList.toggle('down', h.fallen);
      meter.classList.toggle('low', part < 0.3);
      fill.style.transform = `scaleX(${part})`;
      const rage = h.fallen ? 0 : Math.round(rageOf(h).anger * 20) / 20; // in steps, so the page is not touched on every frame
      if (rage !== plates[h.cls].rage) meter.style.setProperty('--rage', plates[h.cls].rage = rage);
    }
    showChest(game);
  }

  function showNews(game, events) {
    const fresh = events.filter((e) => e.type === 'drop');
    showDrops(fresh);
    // A boss drops its item in the same moment as the stage ends, so both go in one line.
    // A knockdown also stops a bell or breaks a shell, and it is the bigger news.
    const fell = events.filter((e) => e.type === 'stagger');
    const words = (fell.length ? fell : events).map((e) => news(e, game)).filter(Boolean).slice(-1);
    // Heroes with the same EXP learn theirs in the same moment, so all of them go in one line. It only comes once.
    const learned = events.filter((e) => e.type === 'passive').map((e) => PASSIVES[e.passive].name);
    if (learned.length) words.splice(0, words.length, `New ${learned.length > 1 ? 'passives' : 'passive'}: ${learned.join(', ')}. See Heroes.`);
    const bundle = events.find((e) => e.type === 'bundle');
    if (bundle) words.push(bundleWords(bundle));
    if (fresh.length) words.push(found(drops));
    const chest = events.find((e) => e.type === 'chestopen');
    if (chest) words.push(`Chest: ${chest.exp.toLocaleString('en')} EXP for each hero${game.bench.length ? ', half on the bench' : ''}. ${found([chest])}`);
    const built = events.filter((e) => e.type === 'built');
    words.push(...built.map(builtWords));
    // The biggest news there is, and long enough to fill the line alone.
    // With an old save up to four can join at once. Then it is said shorter, because a phone only shows two lines.
    const joined = events.filter((e) => e.type === 'join').map((e) => CLASSES[e.hero].name);
    if (joined.length > 2) words.splice(0, words.length, `The ${listed(joined)} joined. Open Heroes to meet them.`);
    else if (joined.length) words.splice(0, words.length, `The ${joined.join(' and the ')} joined. Open Heroes to bring them into the squad.`);
    if (words.length) {
      setText($('news'), words.join(' '));
      $('news').classList.toggle('look', built.length > 0 || joined.length > 0); // black on yellow until the next news
    }
  }

  return { update, reset };
}
