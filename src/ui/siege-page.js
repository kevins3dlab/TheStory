// The page of the raids on camps: first the choice of a camp and of two skills for each hero, then the fight from above, then what it brought.
// The rules are in rules/siege.js and rules/siege-reward.js, the picture is in siege-view.js.
import { CLASSES, SQUAD } from '../data/classes.js';
import { LAND } from '../data/kingdom.js';
import { lookAt } from '../data/looks.js';
import { CAMPS, HERO_SKILLS, SIEGE_OPENS, WARRIORS } from '../data/siege.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATES } from '../data/ultimates.js';
import { deploy, groupSize, isWaiting, leave, mayDeploy, setAuto, stepSiege, takeSiegeEvents, useItem, useSkill, useUltimate } from '../rules/siege.js';
import { HOME, campOf, isCampOpen, raidsOpen } from '../rules/siege-progress.js';
import { everyone } from '../rules/everyone.js';
import { armyChoice, groupsAllowed, itemsOpen, kindsOpen, siegeSquad } from '../rules/siege-reward.js';
import { siegeSkillsFor, siegeSkillsOf } from '../rules/siege-skills.js';
import { ultimateOf } from '../rules/ultimates.js';
import { ARMY_HURDLE, ITEMS, armyWords, clockWords, endWords, giftWords, gotWords, groupWords, hurdleWords, testWords, weakWords } from './siege-words.js';
import { drawPortrait } from './fight.js';
import { paintItem } from './hand/camp.js';
import { fitOf } from './fit-words.js';
import { createSiegeView } from './siege-view.js';
import { drawHero, drawWarrior } from './sprites.js';
import { drawSkillIcon, drawUltIcon, keepDrawn } from './skill-icons.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
const KINDS = Object.keys(WARRIORS), THROWN = Object.keys(ITEMS);
// A small picture for a button: a warrior, a thing to throw, or 'heroes'.
function drawPiece(canvas, what, look) {
  const dots = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = 48 * dots;
  const ctx = canvas.getContext('2d');
  ctx.scale(dots, dots);
  if (ITEMS[what]) { ctx.translate(...(what === 'horn' ? [22, 34] : [24, 42])); ctx.scale(...(what === 'horn' ? [0.48, 0.48] : [0.6, 0.6])); return paintItem(ctx, what); }
  if (what !== 'heroes') { ctx.translate(23, 45); ctx.scale(0.55, 0.55); return drawWarrior(ctx, what, { time: 0.1 }); }
  for (const [cls, x] of [['mage', 15], ['fighter', 31]]) { ctx.save(); ctx.translate(x, 45); ctx.scale(0.42, 0.42); drawHero(ctx, cls, { time: 0.5, look }); ctx.restore(); }
}
const STILL = 9; // a finger that moves less than this many dots is a tap
const STEPS = { ArrowUp: [-1, -1], ArrowDown: [1, 1], ArrowLeft: [-1, 1], ArrowRight: [1, -1] }; // as they look on the screen
const LANTERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="top" d="M8 5h8l1 3H7z"/><path class="glass" d="M7 8h10l-1 11H8z"/><path class="top" d="M8 19h8v2H8zM10 5a2 2 0 0 1 4 0"/></svg>';
const lanterns = (n) => `<span class="lanterns" role="img" aria-label="${n} of 3 lanterns">${[1, 2, 3].map((i) => LANTERN.replace('<svg', `<svg class="${i <= n ? 'lit' : ''}"`)).join('')}</span>`;

// onArmy(groups) keeps how many groups of each kind come along.
// onSquad(classes) keeps the four who go to the camps. onStart(camp, skills) gives back a siege or null. onPay(siege) pays it once, saves, and gives back what came. onBack() goes to the kingdom. onTested(weak): a test is over. weak: where the wall broke first, or null.
export function createSiegePage({ onSquad = () => {}, onArmy = () => {}, onStart, onPay, onTested = () => {}, onBack }) {
  const root = $('siege-page');
  const canvas = $('siege-view');
  const view = createSiegeView(canvas);
  let game = null;
  let siege = null;
  let paid = null;
  let told = false; // the end was shown and paid
  let camp = ''; // the camp that is chosen in the list
  let team = []; // the classes that are chosen, fewer than four while the player is choosing
  const skills = {}; // the skills that were chosen for each hero, in this order
  let group = null; // what a tap puts down
  let cursor = null; // the place of the keyboard
  let row = []; // everything in the row of groups: kinds of warriors, 'heroes', and things to throw
  let plates = {};
  let list = ''; // what the list was made from, so it is only made again when something changed

  const isHome = () => (siege?.camp ?? camp) === HOME;
  const isOpen = (id) => (id === HOME ? raidsOpen(game) : isCampOpen(game, id));

  // ---------- before the fight ----------

  function showList() {
    const best = game.kingdom.sieges.best;
    camp ||= (CAMPS.findLast(({ id }) => isCampOpen(game, id)) ?? CAMPS[0]).id;
    const looks = JSON.stringify([camp, best, game.kingdom.sieges.again, Math.ceil(game.kingdom.sieges.wait / 60), game.cleared >= SIEGE_OPENS.stage, game.kingdom.levels.hall, skills, team, armyChoice(game), groupsAllowed(game), kindsOpen(game), itemsOpen(game), everyone(game).map((h) => [h.cls, h.level])]);
    if (looks === list) return;
    list = looks;
    const last = CAMPS.findLastIndex(({ id }) => isCampOpen(game, id)); // everything that is open, and the next one
    const chosen = everyone(game).filter(({ cls }) => team.includes(cls)), fit = chosen.length && ((level) => fitOf(chosen, level));
    $('siege-camps').innerHTML = CAMPS.slice(0, last + 2).map(({ id, name, about, level }) => {
      const open = isCampOpen(game, id);
      return `<li><button type="button" id="siege-camp-${id}" data-camp="${id}" aria-pressed="${id === camp}" ${open ? '' : 'disabled'}><strong>${name}</strong>${open ? lanterns(best[id] ?? 0) : ''}
        <small>${open ? `For heroes around level ${level}.${id === camp ? ` ${about}` : ''}` : hurdleWords(game, id)}</small>${open && fit ? `<small class="fit ${fit(level).kind}">${fit(level).words}</small>` : ''}</button></li>`;
    }).join('');
    const open = isOpen(camp), home = isHome();
    for (const id of ['siege-camps', 'siege-robbers']) $(id).hidden = home;
    setText($('siege-title'), home ? 'Test my kingdom' : 'Raid a camp');
    setText($('siege-start'), home ? 'Attack my kingdom' : 'Go to the camp');
    $('siege-gives').textContent = home ? 'Attack your own kingdom with your own army and see how good your towers and walls are. Nothing is lost and nothing is won, as often as you like.' : open ? giftWords(game, camp) : '';
    const all = everyone(game), going = all.filter(({ cls }) => team.includes(cls)), short = SQUAD - team.length;
    $('siege-count').textContent = short ? `Choose ${short} more ${short === 1 ? 'hero' : 'heroes'}.` : 'Tap a hero to leave them at home and make room for another. The squad in your stages stays the same.';
    $('siege-team').innerHTML = all.map(({ cls, level }) => `<li><button type="button" id="siege-pick-${cls}" data-pick="${cls}" aria-pressed="${team.includes(cls)}" ${short || team.includes(cls) ? '' : 'disabled'}><canvas id="siege-face-${cls}" aria-hidden="true"></canvas><strong>${CLASSES[cls].name}</strong><small>Level ${level}</small></button></li>`).join('');
    for (const { cls } of all) drawPortrait($(`siege-face-${cls}`), cls, lookAt(game.cleared).id);
    $('siege-heroes').innerHTML = going.map((hero) => {
      const fit = siegeSkillsOf(hero), mine = chosenSkills(hero);
      return `<li><div><strong>${CLASSES[hero.cls].name}</strong> <small>${mine.map((id) => SKILLS[id].name).join(' + ') || 'No skill yet'}</small></div>
        <div class="siege-choose" role="group" aria-label="Skills of the ${CLASSES[hero.cls].name}">${fit.map((id) => `<button type="button" id="siege-skill-${id}" data-hero="${hero.cls}" data-skill="${id}" aria-pressed="${mine.includes(id)}" aria-label="${SKILLS[id].name}" data-info="skill ${hero.cls} ${id}"><canvas aria-hidden="true"></canvas></button>`).join('')}</div></li>`;
    }).join('');
    for (const hero of going) for (const id of siegeSkillsOf(hero)) { const icon = $(`siege-skill-${id}`).querySelector('canvas'); if (icon) keepDrawn(icon, (c) => drawSkillIcon(c, id)); }
    showArmy();
    $('siege-start').disabled = !open || short > 0;
  }
  // One line for each kind of warrior, with buttons for fewer and more.
  function showArmy() {
    const army = armyChoice(game), most = groupsAllowed(game), open = kindsOpen(game), all = KINDS.reduce((sum, kind) => sum + army[kind], 0);
    $('siege-army').textContent = armyWords(all, most);
    $('siege-kinds').innerHTML = KINDS.map((kind) => {
      const { name, about } = WARRIORS[kind], size = groupSize(kind, game.kingdom.levels.barracks), here = open.includes(kind);
      return `<li class="${here ? '' : 'closed'}"><canvas id="siege-kind-${kind}" aria-hidden="true"></canvas><div><strong>${name}</strong> <small>${here ? `${size} in a group. ${about}` : ARMY_HURDLE[kind]}</small></div>${here ? `<div class="siege-count"><button type="button" id="siege-less-${kind}" data-kind="${kind}" data-by="-1" aria-label="One group of ${name} less" ${army[kind] && all > 1 ? '' : 'disabled'}>&minus;</button><b aria-label="${army[kind]} groups">${army[kind]}</b><button type="button" id="siege-more-${kind}" data-kind="${kind}" data-by="1" aria-label="One group of ${name} more" ${all < most ? '' : 'disabled'}>+</button></div>` : ''}</li>`;
    }).join('');
    for (const kind of KINDS) keepDrawn($(`siege-kind-${kind}`), (c) => drawPiece(c, kind));
    const things = itemsOpen(game);
    $('siege-things').innerHTML = THROWN.map((item) => `<li class="${things.includes(item) ? '' : 'closed'}"><canvas id="siege-thing-${item}" aria-hidden="true"></canvas><div><strong>${ITEMS[item].name}</strong> <small>${things.includes(item) ? ITEMS[item].about : ITEMS[item].hurdle}</small></div></li>`).join('');
    for (const item of THROWN) keepDrawn($(`siege-thing-${item}`), (c) => drawPiece(c, item));
  }
  $('siege-kinds').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-kind]');
    if (!button || button.disabled) return;
    const { id, dataset: { kind, by } } = button, army = armyChoice(game);
    onArmy({ ...army, [kind]: army[kind] + Number(by) });
    showList();
    const again = $(id); // the button may have nothing more to do now, then the other one of the pair
    (again.disabled ? $(`siege-${by > 0 ? 'less' : 'more'}-${kind}`) : again).focus({ preventScroll: true });
  });
  // Exactly those that come along. What was chosen and does not fit any more is filled with the first ones that do.
  const chosenSkills = (hero) => siegeSkillsFor(hero, skills[hero.cls]);

  $('siege-camps').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-camp]');
    if (button) pressed(button.id, () => { camp = button.dataset.camp; });
  });
  $('siege-team').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-pick]');
    if (!button || button.disabled) return;
    pressed(button.id, () => {
      const { pick } = button.dataset;
      team = team.includes(pick) ? team.filter((cls) => cls !== pick) : [...team, pick];
      if (team.length === SQUAD) onSquad(team);
    });
  });
  $('siege-heroes').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-skill]');
    if (!button) return;
    const { hero: cls, skill: id } = button.dataset, mine = chosenSkills(everyone(game).find((hero) => hero.cls === cls));
    // The new one takes the place of the one that was tapped longer ago. A tap on a chosen one makes it the newer one.
    pressed(button.id, () => { skills[cls] = [...mine.filter((one) => one !== id), id].slice(-HERO_SKILLS.most); });
  });
  // The list is made again, so the keyboard needs its button back.
  function pressed(id, change) { change(); showList(); $(id).focus({ preventScroll: true }); }

  // ---------- the fight ----------

  function start() {
    const next = onStart(camp, Object.fromEntries(everyone(game).map((hero) => [hero.cls, chosenSkills(hero)])));
    if (!next) return;
    [siege, paid, group, cursor] = [next, null, null, null];
    buildRow();
    buildPlates();
    show();
    window.scrollTo(0, 0);
    say('Tap outside the red ground to send a group in.');
    $('siege-name').focus({ preventScroll: true });
  }

  const nameOf = (what) => (what === 'heroes' ? 'Squad' : ITEMS[what]?.name ?? WARRIORS[what].name);
  const leftOf = (what) => (ITEMS[what] ? siege.items?.[what] ?? 0 : siege.waiting[what]);
  function buildRow() {
    row = [...KINDS.filter((kind) => siege.waiting[kind]), 'heroes', ...THROWN.filter((item) => siege.items?.[item])];
    $('siege-groups').innerHTML = row.map((what) => `<button id="siege-put-${what}" type="button" data-what="${what}" ${what === 'heroes' ? '' : `data-info="raid ${what}"`}><canvas id="siege-piece-${what}" aria-hidden="true"></canvas><span class="unseen">${nameOf(what)}, </span><b id="siege-left-${what}"></b></button>`).join('');
    for (const what of row) keepDrawn($(`siege-piece-${what}`), (c) => drawPiece(c, what, lookAt(game.cleared).id));
  }

  function buildPlates() {
    plates = {};
    $('siege-squad').replaceChildren(...[...siege.squad].reverse().map(({ cls, level, skills: own }) => {
      const el = document.createElement('li'), ult = ultimateOf({ cls, level });
      el.innerHTML = `<button type="button" class="siege-send" data-send="${cls}" aria-pressed="false">${CLASSES[cls].name}</button><strong>${CLASSES[cls].name}</strong><span class="meter"><i></i></span>
        ${own.map((id, n) => `<button type="button" class="siege-skill" data-use="${cls}" data-n="${n}" aria-label="${SKILLS[id].name}" data-info="skill ${cls} ${id}"><canvas aria-hidden="true"></canvas><i></i></button>`).join('')}<button type="button" class="siege-ult" data-ult="${cls}" ${ult ? `aria-label="${ULTIMATES[ult].name}, ultimate" data-info="ultimate ${cls} ${ult}"` : 'disabled aria-label="No ultimate yet"'}><canvas aria-hidden="true"></canvas><i></i></button>`;
      const all = [...el.querySelectorAll('.siege-skill')].slice(0, own.length), two = el.querySelector('.siege-ult');
      all.forEach((one, n) => keepDrawn(one.querySelector('canvas'), (c) => drawSkillIcon(c, own[n])));
      if (ult) keepDrawn(two.querySelector('canvas'), (c) => drawUltIcon(c, ult));
      plates[cls] = { el, fill: el.querySelector('.meter i'), meter: el.querySelector('.meter'), all, ult: two, send: el.querySelector('.siege-send'), looks: '' };
      return el;
    }));
  }

  function showPlates() {
    for (const cls of Object.keys(plates)) {
      const { el, fill, meter, all, ult, send } = plates[cls], unit = siege.units.find((one) => one.cls === cls);
      const hp = unit ? unit.hp / unit.maxHp : 1;
      const lefts = all.map((_, n) => (unit ? unit.skills[n].left / unit.skills[n].all : 0)), charge = unit?.ult.charge ?? 0;
      const looks = `${hp.toFixed(3)} ${lefts.map((left) => left.toFixed(2))} ${charge.toFixed(2)} ${unit?.down} ${!!unit} ${group === cls} ${!!siege.over}`;
      if (looks === plates[cls].looks) continue;
      plates[cls].looks = looks;
      fill.style.transform = `scaleX(${hp})`;
      meter.classList.toggle('low', hp < 0.35);
      el.classList.toggle('down', !!unit?.down);
      el.classList.toggle('away', !unit);
      send.setAttribute('aria-pressed', String(group === cls));
      send.disabled = !!unit || !!siege.over;
      all.forEach((one, n) => {
        one.style.setProperty('--left', lefts[n].toFixed(2));
        one.classList.toggle('ready', !!unit && !unit.down && lefts[n] <= 0);
      });
      ult.style.setProperty('--full', charge.toFixed(2));
      ult.classList.toggle('ready', !!unit && !unit.down && charge >= 1);
    }
  }

  function showGroups() {
    if (siege.over || !(leftOf(group) || isWaiting(siege, group))) group = (!siege.over && row.find((one) => !ITEMS[one] && leftOf(one))) || null; // never a thing by itself: a tap must not throw it by accident
    for (const one of row) {
      const button = $(`siege-put-${one}`), n = leftOf(one), off = !n || !!siege.over || (!!ITEMS[one] && !siege.units.length); // things only once somebody is in the fight
      if (button.disabled !== off) button.disabled = off;
      const pressed = String(one === group);
      if (button.dataset.pressed !== pressed) button.setAttribute('aria-pressed', button.dataset.pressed = pressed);
      setText($(`siege-left-${one}`), String(n));
    }
  }

  // Which of the three parts can be seen: the list, the fight, and over the fight the result.
  function show() {
    $('siege-before').hidden = !!siege;
    $('siege-fight').hidden = !siege;
    $('siege-result').hidden = !paid;
    if (siege) { setText($('siege-name'), isHome() ? 'Your kingdom' : campOf(siege.camp).name); showTop(); showGroups(); showPlates(); } else { list = ''; showList(); }
  }
  function showTop() {
    setText($('siege-time'), clockWords(siege.left));
    setText($('siege-share'), `${Math.floor(siege.share * 100)}%`);
    if ($('siege-lanterns').dataset.n !== String(siege.lanterns)) { $('siege-lanterns').dataset.n = siege.lanterns; $('siege-lanterns').innerHTML = lanterns(siege.lanterns); }
    setText($('siege-auto'), siege.auto ? 'Skills: Auto' : 'Skills: Manual');
    $('siege-auto').setAttribute('aria-pressed', siege.auto);
    $('siege-leave').textContent = siege.units.length ? 'Give up' : 'Leave';
  }

  const say = (words) => setText($('siege-say'), words);

  function putDown(x, y) {
    if (!siege || siege.over || !group) return;
    const what = group;
    const onLand = (n) => Math.min(LAND - 0.4, Math.max(0.4, n)); // a tap into the woods means the edge of the land
    if (ITEMS[what]) {
      if (!useItem(siege, what, onLand(x), onLand(y))) return;
      showGroups(); showPlates();
      return say(ITEMS[what].used);
    }
    if (!deploy(siege, what, onLand(x), onLand(y))) return say('Too close. Tap outside the red ground.');
    // The next hero is ready at once, so the four can go in with four taps.
    if (Object.hasOwn(plates, what)) group = siege.squad.find(({ cls }) => isWaiting(siege, cls))?.cls ?? null;
    showGroups(); showPlates();
    say(groupWords(what, siege.waiting));
  }

  function finish() {
    told = true;
    const home = isHome();
    if (home) { const { wall } = siege.firsts; onTested(wall && [wall.x, wall.y]); }
    paid = home ? { lanterns: siege.over.lanterns } : onPay(siege);
    if (!paid) return;
    setText($('siege-done'), home ? 'To my kingdom' : 'To the camps');
    $('siege-result-name').textContent = home ? testWords(siege) : endWords(siege.over);
    $('siege-result-lanterns').innerHTML = lanterns(paid.lanterns);
    $('siege-result-got').textContent = home ? weakWords(siege) : gotWords(paid, campOf(paid.opens)?.name);
    $('siege-result').hidden = false;
    group = null;
    say('');
    showGroups(); showPlates(); showTop();
    $('siege-result-name').focus({ preventScroll: true }); // not a button: a key that was meant for a skill must not start anything
  }
  function stop() { told = false; [siege, paid, group, cursor] = [null, null, null, null]; view.forget(); }

  $('siege-start').onclick = start;
  $('siege-again').onclick = () => { camp = siege.camp; stop(); start(); };
  $('siege-done').onclick = () => {
    if (isHome()) { stop(); show(); return onBack(); }
    camp = paid?.opens ?? siege.camp; stop(); show(); $('siege-title').focus({ preventScroll: true });
  };
  $('siege-back').onclick = () => onBack();
  $('siege-auto').onclick = () => { if (siege) { setAuto(siege, !siege.auto); showTop(); } };
  $('siege-leave').onclick = () => {
    if (!siege || siege.over) return;
    if (!siege.units.length) { stop(); show(); $('siege-title').focus({ preventScroll: true }); } else leave(siege);
  };
  $('siege-groups').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-what]');
    if (!button || button.disabled || !siege) return;
    group = button.dataset.what;
    showGroups(); showPlates();
    say(ITEMS[group] ? `${ITEMS[group].name}: ${ITEMS[group].tap}` : `${nameOf(group)}: tap where they go in.`);
  });
  $('siege-squad').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !siege) return;
    if (button.dataset.send) { group = button.dataset.send; showGroups(); showPlates(); say(`${CLASSES[group].name}: tap where they go in.`); }
    if (button.dataset.use) useSkill(siege, button.dataset.use, Number(button.dataset.n));
    if (button.dataset.ult) useUltimate(siege, button.dataset.ult);
  });

  // ---------- fingers, mouse and keys on the picture ----------

  const fingers = new Map();
  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (!siege) return;
    try { canvas.setPointerCapture?.(event.pointerId); } catch { /* it is gone already */ }
    const at = [event.offsetX, event.offsetY];
    fingers.set(event.pointerId, at);
    drag = fingers.size > 1 ? null : { from: at, moved: false, still: event.button > 0 };
    cursor = null;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    const before = [...fingers.values()].slice(0, 2), old = fingers.get(event.pointerId), at = [event.offsetX, event.offsetY];
    if (fingers.size > 1) {
      fingers.set(event.pointerId, at);
      const after = [...fingers.values()].slice(0, 2);
      const far = ([a, b]) => Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const [m, n] = [mid(before), mid(after)];
      view.pan(n[0] - m[0], n[1] - m[1]);
      view.zoom(far(after) / far(before), ...n);
      return;
    }
    if (!drag || (!drag.moved && Math.hypot(at[0] - drag.from[0], at[1] - drag.from[1]) < STILL)) return;
    drag.moved = true;
    fingers.set(event.pointerId, at);
    view.pan(at[0] - old[0], at[1] - old[1]);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!fingers.delete(event.pointerId) || !drag) return;
    const { moved, still } = drag;
    drag = null;
    const at = !moved && !still && view.landAt(event.offsetX, event.offsetY);
    if (at) putDown(...at);
  });
  canvas.addEventListener('pointercancel', (event) => { fingers.delete(event.pointerId); drag = null; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    const by = Math.exp(-Math.max(-60, Math.min(60, event.deltaY * (event.deltaMode ? 20 : 1))) * 0.004);
    if (view.zoom(by, event.offsetX, event.offsetY)) event.preventDefault();
  }, { passive: false });
  $('siege-closer').onclick = () => view.zoom(1.35);
  $('siege-farther').onclick = () => view.zoom(1 / 1.35);
  canvas.addEventListener('keydown', (event) => {
    if (!siege || siege.over || event.altKey || event.ctrlKey || event.metaKey) return;
    if (STEPS[event.key]) {
      const [x, y] = STEPS[event.key], keep = (n) => Math.min(LAND - 0.5, Math.max(0.5, n));
      cursor = cursor ? { x: keep(cursor.x + x / 2), y: keep(cursor.y + y / 2) } : { x: LAND - 2.5, y: LAND - 2.5 }; // starts at the front corner
      view.show(cursor.x, cursor.y);
      say(ITEMS[group] || mayDeploy(siege, cursor.x, cursor.y) ? 'Free. Enter puts it down here.' : 'Too close.');
    } else if (event.key === '+' || event.key === '=') view.zoom(1.35);
    else if (event.key === '-') view.zoom(1 / 1.35);
    else if (event.key === 'Enter' && cursor && !event.repeat) putDown(cursor.x, cursor.y);
    else return;
    event.preventDefault();
  });

  // ---------- every frame ----------

  function update(current, _, dt = 0) {
    game = current;
    if (root.hidden) return;
    if (!siege) return showList();
    stepSiege(siege, dt);
    const events = takeSiegeEvents(siege);
    view.draw(siege, events, dt, { chosen: siege.over || ITEMS[group] ? null : group, cursor, cleared: game.cleared });
    showTop(); showPlates();
    if (siege.over && !told) finish();
  }

  return {
    update,
    open(current) { game = current; team = siegeSquad(game); fingers.clear(); drag = null; show(); },
    close: () => view.forget(), // the fight waits, only its pictures go
    // Which one the next visit is about: HOME, or the camps. A fight that goes on stays.
    choose(which) {
      if (siege?.over) stop();
      if (!siege && (which === HOME) !== (camp === HOME)) camp = which === HOME ? HOME : '';
    },
    // The stage waits while a siege goes on and can be seen.
    isFighting: () => !!siege && !siege.over && !root.hidden,
    isWaiting: () => !!siege && !siege.over,
    // The player goes away: lanterns that are already won are paid now, because a siege is not kept in the save.
    settle() { if (!isHome() && siege?.lanterns && !siege.over) { leave(siege); finish(); } },
    reset() { stop(); [camp, list] = ['', '']; for (const cls of Object.keys(skills)) delete skills[cls]; },
  };
}
