// The Characters page: line-up, three cards, equipped skills and the skill list.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { bagFull, betterFor } from '../rules/gear.js';
import { MAX_LEVEL, expNeeded, heroStats } from '../rules/levels.js';
import { canUse, placeInLineup, skillsOf } from '../rules/team.js';
import { createSteady } from './steady.js';
import { drawPortrait } from './fight.js';
import { drawGearIcons, percent, wornGear } from './gear-parts.js';

const $ = (id) => document.getElementById(id);
const PLACES = ['1st', '2nd', '3rd'];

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
  });
  root.addEventListener('change', (event) => {
    if (event.target.dataset.place) onLineup((lineup) => placeInLineup(lineup, Number(event.target.dataset.place), event.target.value));
  });

  function rebuild(game) {
    // Rebuilding replaces the buttons, so remember which one had keyboard focus.
    const active = root.contains(document.activeElement) ? document.activeElement.id : '';

    // Only when the order changed, so a level-up cannot close an open drop-down.
    const lineup = game.heroes.map((h) => h.cls).join();
    if (lineup !== shownLineup) $('lineup').innerHTML = `<h3>Line-up</h3>${PLACES.map((place, i) => `
      <label>${place} <select id="place-${i}" data-place="${i}">${Object.keys(CLASSES).map((cls) =>
        `<option value="${cls}"${game.heroes[i].cls === cls ? ' selected' : ''}>${CLASSES[cls].name}</option>`).join('')}</select></label>`).join('')}
      <p>1st place walks in front. Changing the line-up starts the stage again.</p>`;
    shownLineup = lineup;

    $('cards').innerHTML = Object.keys(CLASSES).map((cls) => {
      const hero = game.heroes.find((h) => h.cls === cls);
      return `<button type="button" id="card-${cls}" data-do="choose" data-value="${cls}" aria-pressed="${cls === chosen}">
        <canvas aria-hidden="true"></canvas>
        <span class="name">${CLASSES[cls].name}</span> Level ${hero.level}
        <span class="meter exp"><i></i></span><span class="exp-text"></span></button>`;
    }).join('');
    for (const cls of Object.keys(CLASSES)) drawPortrait($(`card-${cls}`).querySelector('canvas'), cls);

    const hero = game.heroes.find((h) => h.cls === chosen);
    const stats = heroStats(hero);
    const better = betterFor(game, chosen).length;
    const full = !hero.equipped.includes(null);
    $('detail').innerHTML = `
      <p class="stats">${CLASSES[chosen].about} HP ${stats.maxHp}, attack ${Math.round(stats.atk)}, one attack every ${stats.attackEvery.toFixed(2)}s, ${percent(stats.block)} less damage taken, range ${CLASSES[chosen].range}.</p>
      <div class="gear-head"><h3>Gear</h3>
        <button type="button" id="team-best" data-do="best"${better ? ' class="primary"' : ' disabled'}>${better ? `Wear best (${better} better in the bag)` : 'Nothing better in the bag'}</button></div>
      ${wornGear(hero, 'team', bagFull(game))}
      <div class="columns">
        <div><h3>Equipped skills</h3><ul class="equipped">${hero.equipped.map((id, i) => `<li>${id
          ? `<button type="button" class="slot" id="slot-${i}" data-do="unequip" data-value="${i}" aria-label="Remove ${SKILLS[id].name}">
              <span>${SKILLS[id].name}</span><small>Remove</small></button>${modeButton(hero, id)}`
          : `<div class="slot empty">Slot ${i + 1} is empty</div>`}</li>`).join('')}</ul>
          <p class="hint">Auto: goes off by itself. Manual: only when you tap it in the fight window. While that window says "Skills: all auto", every skill goes off by itself.</p></div>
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
    // Only rebuild when something other than EXP changed.
    const now = JSON.stringify([chosen, game.heroes.map((h) => [h.cls, h.level, h.equipped, h.manual, h.gear]), betterFor(game, chosen).length, bagFull(game)]);
    if (now !== shown) {
      shown = now;
      rebuild(game);
    }
    exp(game);
    steady.look();
  };

  function exp(game) {
    for (const h of game.heroes) {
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
