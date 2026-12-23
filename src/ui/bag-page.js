// The Bag page: everything found, compared with what one hero wears.
import { CLASSES } from '../data/classes.js';
import { BAG_SIZE, GEAR, RANKS, TIERS } from '../data/gear.js';
import { bagFull, betterFor, bonusOf, byBest, canWear, compare, goldFor, isWeaker, slotOf, weakerItems } from '../rules/gear.js';
import { drawGearIcons, effectOf, iconOf, nameOf, percent, wornGear } from './gear-parts.js';

const $ = (id) => document.getElementById(id);
const goldText = (items) => `${goldFor(items).toLocaleString('en')} gold`;

// The handlers get what the player chose. onDismantle returns { count, gold }.
export function createBagPage({ onWear, onTakeOff, onWearBest, onDismantle }) {
  const root = $('bag');
  let chosen = Object.keys(CLASSES)[0];
  let order = []; // ids as shown. New finds go last, so nothing moves away under a finger.
  let shown = '';
  let game = null;

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button || !game) return;
    const { do: action, value } = button.dataset;
    const item = game.bag.find((one) => one.id === Number(value));
    let words = '';
    if (action === 'choose') chosen = value;
    if (action === 'sort') order = [];
    if (action === 'wear' && item && onWear(chosen, item.id)) words = `The ${CLASSES[chosen].name} now wears ${nameOf(item)}.`;
    if (action === 'takeOff' && onTakeOff(chosen, value)) words = 'Taken off. It is in the bag.';
    if (action === 'best') words = `The ${CLASSES[chosen].name} put on ${countOf(onWearBest(chosen))}.`;
    // The second click of a double-click would hit the item that moved up.
    if (action === 'dismantle' && item && event.detail < 2) words = dismantle([item], isWeaker(game, item) ? '' : `${nameOf(item)} is better than what somebody wears now. Dismantle it for ${goldText([item])}?`);
    if (action === 'weaker') {
      const items = weakerItems(game);
      words = dismantle(items, `Dismantle ${countOf(items.length)} for ${goldText(items)}?\n\nEverybody who could use them already wears something at least as good. Worn gear stays.`);
    }
    $('bag-note').textContent = words;
    update(game);
  });

  function dismantle(items, question) {
    if (!items.length || (question && !confirm(question))) return '';
    const { count, gold } = onDismantle(items.map((item) => item.id));
    return `Dismantled ${countOf(count)} for ${gold.toLocaleString('en')} gold.`;
  }

  const countOf = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;

  function row(hero, item) {
    const { cls, name } = GEAR[item.type];
    const fits = canWear(chosen, item);
    const more = compare(hero, item);
    const now = hero.gear[slotOf(item)];
    const versus = !fits ? `Only for the ${CLASSES[cls].name}`
      : `${more > 0 ? '▲ Better' : more < 0 ? '▼ Weaker' : '= The same'}: ${now ? `wears ${percent(bonusOf(now))}` : 'wears nothing here'}`;
    return `<li class="item" id="item-${item.id}" tabindex="-1" aria-label="${nameOf(item)}, tier ${item.tier}">${iconOf(item)}
      <span class="words"><strong>${TIERS[item.tier - 1].name} ${name}</strong><span class="rank rank-${item.rank}">${RANKS[item.rank].name}</span>
        <small>${effectOf(item)}</small><small class="${fits && more > 0 ? 'better' : ''}">${versus}</small></span>
      <span class="actions"><button type="button" id="wear-${item.id}" data-do="wear" data-value="${item.id}" aria-label="Wear ${nameOf(item)}"${fits ? '' : ' disabled'}${fits && more > 0 ? ' class="primary"' : ''}>Wear</button>
      <button type="button" id="dismantle-${item.id}" data-do="dismantle" data-value="${item.id}" aria-label="Dismantle ${nameOf(item)} for ${goldText([item])}">Dismantle</button></span></li>`;
  }

  function rebuild() {
    // Rebuilding replaces the buttons, so remember which one had keyboard focus, and in which row it was.
    const active = root.contains(document.activeElement) ? document.activeElement : null;
    const place = active?.closest('.item') ? [...$('bag-items').children].indexOf(active.closest('.item')) : -1;

    const known = new Map(game.bag.map((item) => [item.id, item]));
    const fresh = game.bag.filter((item) => !order.includes(item.id)).sort(byBest).map((item) => item.id);
    order = [...order.filter((id) => known.has(id)), ...fresh];

    const hero = game.heroes.find((h) => h.cls === chosen);
    const weaker = weakerItems(game);
    const better = betterFor(game, chosen).length;
    const full = bagFull(game);
    $('bag-title').textContent = `Bag ${game.bag.length}/${BAG_SIZE}`;
    $('bag-top').innerHTML = `
      ${full ? '<p class="warning">The bag is full. New finds are left behind until you dismantle something.</p>' : ''}
      <ul class="counts" aria-label="Items of each kind">${Object.entries(GEAR).map(([type, { many }]) =>
        `<li><canvas data-gear="${type}" aria-hidden="true"></canvas> ${many} <b>${game.bag.filter((item) => item.type === type).length}</b></li>`).join('')}</ul>
      <div class="choose" role="group" aria-label="Compare with">${Object.keys(CLASSES).map((cls) =>
        `<button type="button" id="bag-${cls}" data-do="choose" data-value="${cls}" aria-pressed="${cls === chosen}">${CLASSES[cls].name}</button>`).join('')}</div>
      ${wornGear(hero, 'bag', full)}
      <div class="choose">
        <button type="button" id="bag-best" data-do="best"${better ? ' class="primary"' : ' disabled'}>Wear best${better ? ` (${better})` : ''}</button>
        <button type="button" id="bag-sort" data-do="sort">Sort by best</button>
        <button type="button" id="bag-weaker" data-do="weaker"${weaker.length ? '' : ' disabled'}>Dismantle weaker gear${weaker.length ? ` (${weaker.length}, ${goldText(weaker)})` : ''}</button>
      </div>`;
    $('bag-items').innerHTML = order.map((id) => row(hero, known.get(id))).join('') || '<li class="none">Nothing here yet. Monsters sometimes drop gear, and a boss always does.</li>';
    drawGearIcons(root);

    if (!active) return;
    // A button that is gone or switched off cannot take focus. Then the row that moved up gets it, or the title.
    const again = $(active.id);
    const next = again && !again.disabled ? again : $('bag-items').querySelectorAll('.item')[Math.min(place, order.length - 1)] ?? $('bag-title');
    next.focus({ preventScroll: true });
  }

  function update(now) {
    game = now;
    if (root.hidden) return;
    const state = JSON.stringify([chosen, order.length, game.bag.map((item) => item.id), game.heroes.map((h) => Object.values(h.gear).map((item) => item?.id))]);
    if (state === shown) return;
    rebuild();
    shown = JSON.stringify([chosen, order.length, ...JSON.parse(state).slice(2)]);
  }

  // Every visit starts with the best on top.
  function open() {
    order = [];
    shown = '';
    $('bag-note').textContent = '';
  }

  return { update, open };
}
