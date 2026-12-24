// The Characters page: line-up, a card for every hero, equipped skills and the skill list.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { rangeIn } from '../rules/combat.js';
import { bagFull, betterFor } from '../rules/gear.js';
import { MAX_LEVEL, expNeeded, heroStats } from '../rules/levels.js';
import { everyone } from '../rules/heroes.js';
import { stageName } from '../rules/stages.js';
import { canUse, placeInLineup, skillsOf } from '../rules/team.js';
import { createSteady } from './steady.js';
import { drawPortrait } from './fight.js';
import { drawGearIcons, percent, wornGear } from './gear-parts.js';

const $ = (id) => document.getElementById(id);
const PLACES = ['1st', '2nd', '3rd'];

// Heroes who can still be earned: a dark shape and how to get them.
const unknownCard = (cls) => `<div class="unknown"><canvas id="shape-${cls}" aria-hidden="true"></canvas>Clear ${stageName(CLASSES[cls].unlock)} to meet the ${CLASSES[cls].name}</div>`;
const option = (cls, picked) => `<option value="${cls}"${picked ? ' selected' : ''}>${CLASSES[cls].name}</option>`;

// Says how it is now. A press changes it to the other one.
const modeButton = (hero, id) => {
  const manual = hero.manual.includes(id);
  const [now, other] = manual ? ['Manual', 'Auto'] : ['Auto', 'Manual'];
  return `<button type="button" class="mode${manual ? ' manual' : ''}" id="mode-${id}" data-do="${other.toLowerCase()}" data-value="${id}" aria-label="${now}: ${SKILLS[id].name}. Change to ${other}">${now}</button>`;
};

export function createTeamPage({ onLineup, onEquip, onUnequip, onManual, onTakeOff, onWearBest }) {
  const root = $('characters');
  let chosen = Object.keys(CLASSES)[0];
  let shown = '';
  let shownLineup = '';
  let offered = []; // the classes in the drop-downs
  const steady = createSteady(() => [$('detail'), ...$('detail').querySelectorAll('.worn, .columns')]);

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button) return;
    if (event.detail && !steady.look()) return; // the keyboard has no detail, and always knows its button
    const { do: action, value } = button.dataset;
    if (action === 'choose') chosen = value;
    if (action === 'equip') onEquip(chosen, value);
    if (action === 'takeOff') onTakeOff(chosen, value);
    if (action === 'best') onWearBest(chosen);
    if (action === 'auto' || action === 'manual') onManual(chosen, value, action === 'manual');
    if (action === 'unequip') onUnequip(chosen, Number(value));
    if (action === 'bring') onLineup((lineup) => placeInLineup(lineup, Number(value), chosen));
  });
  root.addEventListener('change', (event) => {
    if (event.target.dataset.place) onLineup((lineup) => placeInLineup(lineup, Number(event.target.dataset.place), event.target.value));
  });

  function rebuild(game) {
    // Rebuilding replaces the buttons, so remember which one had keyboard focus.
    const active = root.contains(document.activeElement) ? document.activeElement.id : '';

    const all = everyone(game);
    const here = Object.keys(CLASSES).filter((cls) => all.some((h) => h.cls === cls));
    const unknown = Object.keys(CLASSES).filter((cls) => !here.includes(cls));

    // Only when the order changed, so a level-up cannot close an open drop-down. Somebody new is added to the ones that are there.
    const lineup = game.heroes.map((h) => h.cls).join();
    if (lineup !== shownLineup || offered.some((cls) => !here.includes(cls))) {
      $('lineup').innerHTML = `<h3>Line-up</h3>${PLACES.map((place, i) =>
        `<label>${place} <select id="place-${i}" data-place="${i}">${here.map((cls) => option(cls, game.heroes[i].cls === cls)).join('')}</select></label>`).join('')}
        <p>1st place walks in front. Changing the line-up starts the stage again. Heroes on the bench get half of the EXP.</p>`;
    } else for (const cls of here.filter((one) => !offered.includes(one))) PLACES.forEach((_, i) => $(`place-${i}`).insertAdjacentHTML('beforeend', option(cls)));
    shownLineup = lineup;
    offered = here;

    // The squad first, in its order, then the bench.
    $('cards').innerHTML = all.map(({ cls, level }, i) => `<button type="button" id="card-${cls}" data-do="choose" data-value="${cls}" aria-pressed="${cls === chosen}"${PLACES[i] ? '' : ' class="bench"'}>
        <span class="place">${PLACES[i] ? `${PLACES[i]} place` : 'Bench'}</span><canvas aria-hidden="true"></canvas>
        <span class="name">${CLASSES[cls].name}</span> Level ${level}
        <span class="meter exp"><i></i></span><span class="exp-text"></span></button>`).join('') + unknown.map(unknownCard).join('');
    for (const cls of here) drawPortrait($(`card-${cls}`).querySelector('canvas'), cls);
    for (const cls of unknown) drawPortrait($(`shape-${cls}`), cls, true);

    const hero = all.find((h) => h.cls === chosen);
    const stats = heroStats(hero);
    const better = betterFor(game, chosen).length;
    const full = !hero.equipped.includes(null);
    $('detail').innerHTML = `
      <p class="stats">${CLASSES[chosen].about} HP ${stats.maxHp}, attack ${Math.round(stats.atk)}, one attack every ${stats.attackEvery.toFixed(2)}s, ${percent(stats.block)} less damage taken, range ${rangeIn(game.heroes, hero)}.${stats.critChance ? ` ${percent(stats.critChance)} of hits are critical. They do ${stats.critPower} times the damage${stats.critHeal ? ' and heal a little' : ''}.` : ''}${stats.rage ? ` Rage: up to ${percent(stats.rage)} more damage, the less HP is left.` : ''}${stats.drain ? ` Blood Thirst: ${percent(stats.drain)} of all damage comes back as HP, and up to ${percent(stats.drain + stats.drainRage)} when badly hurt, but never more than ${Math.round(stats.healPerSecond * 1000) / 10}% of max HP in a second.` : ''}</p>
      ${game.heroes.includes(hero) ? '' : `<div class="bring" role="group" aria-label="Bring the ${CLASSES[chosen].name} into the squad"><p>Bring into the squad instead of:</p>${game.heroes.map(({ cls }, i) =>
        `<button type="button" id="bring-${i}" data-do="bring" data-value="${i}">${CLASSES[cls].name}</button>`).join('')}</div>`}
      <div class="gear-head"><h3>Gear</h3>
        <button type="button" id="team-best" data-do="best"${better ? ' class="primary"' : ' disabled'}>${better ? `Wear best (${better} better in the bag)` : 'Nothing better in the bag'}</button></div>
      ${wornGear(hero, 'team', bagFull(game))}
      <div class="columns">
        <div><h3>Equipped skills</h3><ul class="equipped">${hero.equipped.map((id, i) => `<li>${id
          ? `<button type="button" class="slot" id="slot-${i}" data-do="unequip" data-value="${i}" aria-label="Remove ${SKILLS[id].name}">
              <span>${SKILLS[id].name}</span><small>Remove</small></button>${modeButton(hero, id)}`
          : `<div class="slot empty">Slot ${i + 1} is empty</div>`}</li>`).join('')}</ul>
          <p class="hint">Auto: goes off by itself. Manual: only when you tap it in the fight window. While that window says "Skills: Manual", every skill waits for your tap.</p></div>
        <div><h3>${CLASSES[chosen].name} skills</h3><ul>${skillsOf(chosen).map((id) => {
          const skill = SKILLS[id];
          const open = canUse(hero, id);
          const action = !open ? `<span class="tag">Unlocks at level ${skill.level}</span>`
            : hero.equipped.includes(id) ? '<span class="tag">Equipped</span>'
              : `<button type="button" id="equip-${id}" data-do="equip" data-value="${id}" aria-label="Equip ${skill.name}"${full ? ' disabled' : ' class="primary"'}>${full ? 'Slots full' : 'Equip'}</button>`;
          return `<li class="skill${open ? '' : ' locked'}"><div><strong>${skill.name}</strong><p>${skill.about} Every ${skill.cd}s.</p></div>${action}</li>`;
        }).join('')}</ul></div>
      </div>`;

    drawGearIcons($('detail'));

    const again = active && $(active);
    if (active) (again && !again.disabled ? again : $(`card-${chosen}`)).focus({ preventScroll: true });
  }

  return function update(game) {
    if (root.hidden) return steady.reset();
    if (!everyone(game).some((h) => h.cls === chosen)) chosen = game.heroes[0].cls; // another player, or a new start
    // Only rebuild when something other than EXP changed.
    const now = JSON.stringify([chosen, everyone(game).map((h) => [h.cls, h.level, h.equipped, h.manual, h.gear]), betterFor(game, chosen).length, bagFull(game)]);
    if (now !== shown) {
      shown = now;
      rebuild(game);
    }
    exp(game);
    steady.look();
  };

  function exp(game) {
    for (const h of everyone(game)) {
      const card = $(`card-${h.cls}`);
      const top = h.level >= MAX_LEVEL;
      const words = top ? 'Top level' : `EXP ${h.exp}/${expNeeded(h.level)}`;
      const el = card.querySelector('.exp-text');
      if (el.textContent === words) continue;
      el.textContent = words;
      card.querySelector('.meter i').style.transform = `scaleX(${top ? 1 : h.exp / expNeeded(h.level)})`;
    }
  }
}
