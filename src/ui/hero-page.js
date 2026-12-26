// The page of one hero: who they are, a way into the squad, and tabs. Only the open tab is built.
import { lookAt } from '../data/looks.js';
import { CLASSES } from '../data/classes.js';
import { TOPPLE } from '../data/effects.js';
import { HELPERS } from '../data/helpers.js';
import { PASSIVES } from '../data/passives.js';
import { ULTIMATES } from '../data/ultimates.js';
import { SKILLS } from '../data/skills.js';
import { rangeIn } from '../rules/combat.js';
import { bagFull, betterFor } from '../rules/gear.js';
import { heroStats } from '../rules/levels.js';
import { everyone } from '../rules/heroes.js';
import { hasPassive, passivesOf } from '../rules/passives.js';
import { ultimateOf } from '../rules/ultimates.js';
import { canUse, placeInLineup, skillsOf } from '../rules/team.js';
import { createSteady } from './steady.js';
import { drawPortrait } from './fight.js';
import { drawGearIcons, percent, wornGear } from './gear-parts.js';
import { PLACES, expOf } from './heroes-page.js';
import { drawPassiveIcon, drawSkillIcon, drawUltIcon, keepDrawn } from './skill-icons.js';

const $ = (id) => document.getElementById(id);

// Says how it is now. A press changes it to the other one.
const modeButton = (hero, id) => {
  const manual = hero.manual.includes(id);
  const [now, other] = manual ? ['Manual', 'Auto'] : ['Auto', 'Manual'];
  return `<button type="button" class="mode${manual ? ' manual' : ''}" id="mode-${id}" data-do="${other.toLowerCase()}" data-value="${id}" aria-label="${now}: ${SKILLS[id].name}. Change to ${other}">${now}</button>`;
};
const skillIcon = (id) => `<canvas class="skill-icon" data-skill="${id}" aria-hidden="true"></canvas>`;

const exact = (part) => `${Math.round(part * 1000) / 10}%`; // 3.5%

// What fills the ultimate of each class faster, see CHARGE.jobs in data/ultimates.js.
const FILLS = {
  fighter: 'Faster for the fighter: taking hits, and catching them on the shield.',
  rogue: 'Faster for the rogue: critical hits and bleeding.',
  mage: 'Faster for the mage: healing, and bursting ice.',
  archer: 'Faster for the archer: hitting marked monsters.',
  berserker: 'Faster for the berserker: fighting with low HP.',
  witch: 'Faster for the witch: poison at work.',
  hunter: 'Faster for the hunter: traps that close, and the bites of Burr.',
  monk: 'Faster for the monk: every ring, and every monster that topples.',
};
function ultimateCard(hero, id) {
  const { name, level, about } = ULTIMATES[id];
  const learned = ultimateOf(hero) === id;
  return `<li class="skill${learned ? '' : ' locked'}"><canvas class="skill-icon" data-ultimate="${id}" aria-hidden="true"></canvas>
    <div class="grow"><strong>${name}</strong><p>${about}</p><p>Fills up while you fight, with every skill and every beaten monster. ${FILLS[hero.cls]} Knocking a boss down or stopping its big moment fills it for the whole squad.</p><p class="when">${learned ? 'It has its own button in the fight.' : `Learned at level ${level}.`}</p></div></li>`;
}

const ultimatesOf = (cls) => Object.keys(ULTIMATES).filter((id) => ULTIMATES[id].cls === cls); // one for now, more may come

// What each passive does, with its real numbers.
const BURR = HELPERS.badger;
const PASSIVE_WORDS = {
  shieldWall: (p) => `${exact(p.chance)} of all hits land on the shield. Such a hit does ${exact(p.block)} less damage, on top of what the shoes take off, and gives ${exact(p.heal)} of the missing HP back, so it helps most when badly hurt, but never more than ${exact(p.healPerSecond)} of max HP in a second. During Stand Firm every hit lands on the shield.`,
  overflow: (p) => `Every heal by the mage's skills also gives a shield of light worth ${exact(p.gift)} of the heal, and all healing above full HP goes into it too. The shield takes damage before the HP does. It holds up to ${exact(p.most)} of max HP and fades after ${p.time} seconds. A tap on a healing skill also works at full HP. When a shield is used up or fades, it bursts and does ${exact(p.burst)} of the mage's attack to every monster close to whoever wore it.`,
  piercing: (p) => `An arrow that hits a monster flies on to the next one behind it and does ${exact(p.share)} of the damage there. Arrows that hit a whole group do not fly on.`,
  openWounds: (p) => `A critical hit makes the monster bleed: ${exact(p.perSecond)} of that damage again every second, for ${p.time} seconds. Up to ${p.wounds} wounds add up, and every new critical hit starts the time again for all.`,
  shadowTwin: (p) => `A shadow repeats every hit a moment later, for ${exact(p.share)} of the damage. Smoke Cloak makes it solid for ${SKILLS.smokeCloak.solid} seconds, and then it does ${exact(p.solidShare)}. It opens no wounds and heals nobody.`,
  slowVenom: (p) => `Every hit by the witch and her helpers leaves poison on the monster. One poison does ${exact(p.perSecond)} of her attack every second. Up to ${p.most} add up, for ${p.time} seconds, and every new one starts the time again. When the monster falls, half of its poison jumps to the ${p.to} closest ones. On a chilled or frozen monster it works ${exact(p.faster - 1)} faster. Every bite of a helper gives her ${exact(p.sip)} of her max HP back. A toadling that goes leaves ${HELPERS.toadling.bursts.poison} poison on everything nearby.`,
  huntingTogether: (p) => `Burr the badger is always there, with ${exact(BURR.hp)} of the hunter's HP and ${exact(BURR.atk)} of the attack. Every bite leaves a scent on the monster for ${p.time} seconds. The next bolt of a normal attack, Heavy Bolt or Barbed Bolts does ${exact(p.more)} more damage, gives ${exact(p.heal)} of max HP back to the hunter and ${exact(p.petHeal)} to Burr, and uses the scent up. When Burr falls, it comes back after ${BURR.back} seconds, but not while the hunter is down.`,
  offBalance: (p) => `Normal attacks are punch, punch, kick. The kick puts a ring under a normal monster, and so does every daze by a friend. With ${TOPPLE.rings} rings it topples: it lies there for ${TOPPLE.time} seconds, and the monk gets ${exact(p.heal)} of max HP back, but never more than ${exact(p.healPerSecond)} in a second. After that it stands firm for ${TOPPLE.rest} seconds: no ring, daze, ice, net or pin takes hold. On a boss every ring fills ${exact(p.boss)} of its stagger bar instead, less after every knockdown, and gives ${exact(p.bossHeal)} of max HP back.`,
  bloodThirst(p, { drain, drainRage, healPerSecond }) { return `${exact(drain)} of all damage comes back as HP, and up to ${exact(drain + drainRage)} when badly hurt, but never more than ${exact(healPerSecond)} of max HP in a second.`; },
};

// Every tab: its name, what it depends on (it is built again when that changes), and what is in it.
// A new tab, such as looks, is one more entry here.
export const TABS = {
  gear: {
    name: 'Gear',
    key: (game, hero) => [hero.gear, betterFor(game, hero.cls).length, bagFull(game)],
    html(game, hero) {
      const better = betterFor(game, hero.cls).length;
      const full = bagFull(game);
      return `<div class="gear-head"><button type="button" id="hero-best" data-do="best"${better ? ' class="primary"' : ' disabled'}>${better ? `Wear best (${better} better in the bag)` : 'Nothing better in the bag'}</button></div>
        ${full ? '<p class="warning">The bag is full, so nothing can be taken off.</p>' : ''}
        ${wornGear(hero, 'hero', full)}`;
    },
  },
  skills: {
    name: 'Skills',
    key: (game, hero) => [hero.level, hero.equipped, hero.manual],
    html(game, hero) {
      const full = !hero.equipped.includes(null);
      return `<div class="columns">
        <div><h3>Skill bar</h3><ul class="equipped">${hero.equipped.map((id, i) => `<li>${id
          ? `<button type="button" class="slot" id="slot-${i}" data-do="unequip" data-value="${i}" aria-label="Remove ${SKILLS[id].name}">
              ${skillIcon(id)}<span class="grow">${SKILLS[id].name}</span><small>Remove</small></button>${modeButton(hero, id)}`
          : `<div class="slot empty">Place ${i + 1} is empty</div>`}</li>`).join('')}</ul>
          <p class="hint">Auto: goes off by itself. Manual: only when you tap it in the fight. While the fight says "Skills: Manual", every skill waits for your tap.</p></div>
        <div><h3>All skills</h3><ul>${skillsOf(hero.cls).map((id) => {
          const skill = SKILLS[id];
          const open = canUse(hero, id);
          const action = !open ? `<span class="tag">From level ${skill.level}</span>`
            : hero.equipped.includes(id) ? '<span class="tag">On the bar</span>'
              : `<button type="button" id="equip-${id}" data-do="equip" data-value="${id}" aria-label="Equip ${skill.name}"${full ? ' disabled' : ' class="primary"'}>${full ? 'Bar full' : 'Equip'}</button>`;
          return `<li class="skill${open ? '' : ' locked'}">${skillIcon(id)}<div class="grow"><strong>${skill.name}</strong><p>${skill.about} Every ${skill.cd}s.</p></div>${action}</li>`;
        }).join('')}</ul></div>
      </div>`;
    },
  },
  ultimates: {
    name: 'Ultimates',
    key: (game, hero) => [ultimateOf(hero)],
    html: (game, hero) => `<ul class="passives">${ultimatesOf(hero.cls).map((id) => ultimateCard(hero, id)).join('')}</ul>
      <p class="hint">The biggest moment of a hero. It has its own bar and takes no place on the skill bar.</p>`,
  },
  passives: {
    name: 'Passives',
    key: (game, hero) => [...passivesOf(hero.cls).filter((id) => hasPassive(hero, id))],
    html(game, hero) {
      const one = (id) => {
        const { name, level } = PASSIVES[id];
        const learned = hasPassive(hero, id);
        return `<li class="skill${learned ? '' : ' locked'}"><canvas class="skill-icon" data-passive="${id}" aria-hidden="true"></canvas>
          <div class="grow"><strong>${name}</strong><p>${PASSIVE_WORDS[id](PASSIVES[id], heroStats(hero))}</p><p class="when">${learned ? 'Always on.' : `Learned at level ${level}.`}</p></div></li>`;
      };
      return `<ul class="passives">${passivesOf(hero.cls).map(one).join('')}</ul>
        <p class="hint">A passive works by itself and takes no place on the skill bar.</p>`;
    },
  },
};

function aboutText(game, hero) {
  const { about, strong, dodge, stand } = CLASSES[hero.cls];
  const stats = heroStats(hero);
  return [
    `${about} HP ${stats.maxHp}, attack ${Math.round(stats.atk)}, one attack every ${stats.attackEvery.toFixed(2)}s, ${percent(stats.block)} less damage taken, range ${rangeIn(game.heroes, hero)}.`,
    `Every ${strong.cd} seconds comes a strong hit by itself, ${strong.name}: ${strong.about}.`,
    dodge && `Dodges ${percent(dodge)} of all hits.`,
    stats.critChance && `${percent(stats.critChance)} of hits are critical. They do ${stats.critPower} times the damage${stats.critHeal ? ' and heal a little' : ''}.`,
    stats.rage && `Rage: up to ${percent(stats.rage)} more damage, the less HP is left.`,
    stand && `Last stand: a hit that would be the last gives ${percent(stand.heal)} of max HP back instead, and nothing can beat this hero for ${stand.time} seconds. At most every ${stand.every} seconds.`,
  ].filter(Boolean).join(' ');
}

export function createHeroPage({ onSwitch, onLineup, onEquip, onUnequip, onManual, onTakeOff, onWearBest, onBack }) {
  const root = $('hero-page');
  let chosen = null;
  let tab = Object.keys(TABS)[0]; // stays the same when another hero is opened, which helps with comparing
  let game = null;
  let shownSwitch = '';
  let marked = null; // whose portrait is marked in the row
  let shownHead = '';
  let shownTab = '';
  let drawn = null; // whose portrait it is
  const steady = createSteady(() => [$('hero-tab'), ...$('hero-tab').querySelectorAll('.worn, .columns')]);

  $('hero-tabs').innerHTML = Object.entries(TABS).map(([id, { name }]) => `<button type="button" role="tab" id="tab-${id}" data-tab="${id}" aria-controls="hero-tab">${name}</button>`).join('');

  function choose(id) {
    tab = id;
    update(game);
  }
  $('hero-tabs').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tab]');
    if (button) choose(button.dataset.tab);
  });
  $('hero-tabs').addEventListener('keydown', (event) => {
    const all = Object.keys(TABS);
    const next = { ArrowRight: all.indexOf(tab) + 1, ArrowLeft: all.indexOf(tab) - 1, Home: 0, End: all.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(all.at(next % all.length));
    $(`tab-${tab}`).focus();
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button) return;
    const { do: action, value } = button.dataset;
    if (action === 'back') return onBack();
    if (action === 'switch') return onSwitch(value);
    if (event.detail && !steady.look()) return; // the keyboard has no detail, and always knows its button
    if (action === 'equip') onEquip(chosen, value);
    if (action === 'takeOff') onTakeOff(chosen, value);
    if (action === 'best') onWearBest(chosen);
    if (action === 'auto' || action === 'manual') onManual(chosen, value, action === 'manual');
    if (action === 'unequip') onUnequip(chosen, Number(value));
    if (action === 'bring') onLineup((lineup) => placeInLineup(lineup, Number(value), chosen));
  });

  // Rebuilding replaces the buttons, so the one with the keyboard focus is looked up again.
  function replace(el, html, otherwise) {
    const active = el.contains(document.activeElement) ? document.activeElement.id : '';
    el.innerHTML = html;
    if (!active) return;
    const again = $(active);
    (again && !again.disabled ? again : $(otherwise)).focus({ preventScroll: true });
  }

  // One small portrait for everybody who has joined, the squad first. So nobody has to go back to the list to look at the next one.
  function showSwitch() {
    const all = everyone(game).map((h) => h.cls);
    const look = lookAt(game.cleared).id;
    const now = [look, ...all].join();
    if (now !== shownSwitch) {
      shownSwitch = now;
      replace($('hero-switch'), all.map((cls) => `<li><button type="button" id="switch-${cls}" data-do="switch" data-value="${cls}"><canvas id="switch-face-${cls}" aria-hidden="true"></canvas><span class="unseen">${CLASSES[cls].name}</span><span id="switch-better-${cls}" class="better" hidden><span aria-hidden="true">▲</span><span class="unseen">, better gear in the bag</span></span></button></li>`).join(''), 'hero-title');
      marked = null;
      for (const cls of all) drawPortrait($(`switch-face-${cls}`), cls, look);
    }
    for (const cls of all) {
      const none = !betterFor(game, cls).length;
      if ($(`switch-better-${cls}`).hidden !== none) $(`switch-better-${cls}`).hidden = none;
      const here = cls === chosen;
      if ((marked === cls) === here) continue;
      if (here) {
        $(`switch-${cls}`).setAttribute('aria-current', 'true');
        const row = $('hero-switch'); // on a small phone the row is wider than the screen
        const { offsetLeft, offsetWidth } = $(`switch-${cls}`);
        if (offsetLeft < row.scrollLeft || offsetLeft + offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = offsetLeft - row.clientWidth / 2;
      }
      else $(`switch-${cls}`).removeAttribute('aria-current');
    }
    marked = chosen;
  }

  function showHead(hero) {
    const place = game.heroes.indexOf(hero);
    $('hero-title').textContent = CLASSES[chosen].name;
    $('hero-level').textContent = `Level ${hero.level}, ${place < 0 ? 'on the bench' : `${PLACES[place]} place`}`;
    $('hero-about').textContent = aboutText(game, hero);
    replace($('hero-bring'), place < 0 ? `<p>Bring into the squad instead of:</p>${game.heroes.map(({ cls }, i) =>
      `<button type="button" id="bring-${i}" data-do="bring" data-value="${i}">${CLASSES[cls].name}</button>`).reverse().join('')}` : '', 'hero-title');
    $('hero-bring').hidden = place >= 0;
    const look = lookAt(game.cleared).id;
    if (drawn !== `${chosen} ${look}`) drawPortrait($('hero-portrait'), chosen, look);
    drawn = `${chosen} ${look}`;
  }

  function showTab(hero) {
    for (const id of Object.keys(TABS)) {
      $(`tab-${id}`).setAttribute('aria-selected', id === tab);
      $(`tab-${id}`).setAttribute('tabindex', id === tab ? 0 : -1);
    }
    $('hero-tab').setAttribute('aria-labelledby', `tab-${tab}`);
    replace($('hero-tab'), TABS[tab].html(game, hero), `tab-${tab}`);
    drawGearIcons($('hero-tab'));
    for (const canvas of $('hero-tab').querySelectorAll('canvas[data-skill]')) keepDrawn(canvas, (c) => drawSkillIcon(c, c.dataset.skill));
    for (const canvas of $('hero-tab').querySelectorAll('canvas[data-ultimate]')) keepDrawn(canvas, (c) => drawUltIcon(c, c.dataset.ultimate));
    for (const canvas of $('hero-tab').querySelectorAll('canvas[data-passive]')) keepDrawn(canvas, (c) => drawPassiveIcon(c, c.dataset.passive));
  }

  function update(now) {
    game = now;
    if (root.hidden) return steady.reset();
    const hero = everyone(game).find((h) => h.cls === chosen);
    if (!hero) return onBack(); // a new start: this hero has not joined yet
    showSwitch();
    const head = JSON.stringify([chosen, hero.level, hero.gear, game.heroes.map((h) => h.cls)]);
    if (head !== shownHead) {
      shownHead = head;
      showHead(hero);
    }
    const inside = JSON.stringify([chosen, tab, TABS[tab].key(game, hero)]);
    if (inside !== shownTab) {
      shownTab = inside;
      showTab(hero);
    }
    const { words, part } = expOf(hero);
    if ($('hero-exp').textContent !== words) {
      $('hero-exp').textContent = words;
      $('hero-exp-fill').style.transform = `scaleX(${part})`;
    }
    steady.look();
  }

  // Shows this hero from now on.
  function open(cls, now) {
    chosen = cls;
    steady.reset();
    update(now);
  }

  return { update, open };
}
