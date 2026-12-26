// The Bag page: everything found, compared with what one hero wears.
import { CLASSES } from '../data/classes.js';
import { GEAR, RANKS } from '../data/gear.js';
import { SPECIALS } from '../data/gear-lines.js';
import { bagFull, betterFor, byBest, canWear, compare, goldFor, isWeaker, placeFor, weakerItems, weakerSpecials } from '../rules/gear.js';
import { specialOf } from '../rules/gear-lines.js';
import { everyone } from '../rules/heroes.js';
import { lightBack, litOf } from '../rules/kindle.js';
import { dustFor } from '../rules/reroll.js';
import { bagSize, nextOf } from '../rules/kingdom.js';
import { SETTLE, createSteady } from './steady.js';
import { drawGearIcons, effectOf, familyName, howMuch, iconOf, linesInShort, nameOf, shortName, wornGear } from './gear-parts.js';

const $ = (id) => document.getElementById(id);
const MOST_NAMES = 5; // in one question
const withSpecial = (item) => `${nameOf(item)} (${SPECIALS[specialOf(item).id].name})`;
const number = (n) => n.toLocaleString('en');
// What dismantling these gives, with what comes back for their lanterns.
function goldText(items) {
  const { gold, oil } = lightBack(items);
  return `${number(goldFor(items) + gold)} gold${oil ? `, ${number(oil)} lamp oil` : ''} and ${number(dustFor(items))} dust`;
}

// The handlers get what the player chose. onDismantle returns { count, gold, dust }. onReroll(id, cls) opens the page to improve an item.
export function createBagPage({ onWear, onTakeOff, onWearBest, onDismantle, onReroll, onFilter }) {
  const root = $('bag-page');
  let chosen = Object.keys(CLASSES)[0];
  // Ids as shown. Nothing may move under a finger: new finds go last, and an item that left the bag
  // leaves an empty row until the next sort.
  let order = [];
  let shown = '';
  let arrived = { ids: [], at: 0 }; // on a phone a new row pushes the menu down, and lands where a finger may be aiming
  let game = null;
  let open = 'weapon'; // which place of the hero is open
  const steady = createSteady(() => [$('bag-top'), $('bag-items')]);

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button || !game) return;
    if (event.detail && !steady.look()) return; // the keyboard has no detail, and always knows its button
    const { do: action, value } = button.dataset;
    if (event.detail && arrived.ids.includes(Number(value)) && performance.now() - arrived.at < SETTLE) return;
    const item = game.bag.find((one) => one.id === Number(value));
    let words = '';
    if (action === 'reroll') return onReroll(Number(value), chosen);
    if (action === 'choose') chosen = value;
    if (action === 'slot') open = value;
    if (action === 'sort') sort();
    if (action === 'wear' && item && onWear(chosen, item.id)) words = `The ${CLASSES[chosen].name} now wears ${nameOf(item)}.`;
    if (action === 'takeOff' && onTakeOff(chosen, value)) words = 'Taken off. It is in the bag.';
    if (action === 'best') words = `The ${CLASSES[chosen].name} put on ${countOf(onWearBest(chosen))}.`;
    if (action === 'dismantle' && item) words = dismantle([item], doubts(item));
    if (action === 'weaker') {
      const items = weakerItems(game);
      const specials = weakerSpecials(game); // asked for by themselves, so a yes to the others never takes one
      words = [
        dismantle(items, `Dismantle ${countOf(items.length)} for ${goldText(items)}?\n\nEverybody who could use them already wears something that helps at least as much. Worn gear stays, and so do items with a special line or lit lanterns.`),
        dismantle(specials, `${countOf(specials.length)} with a special line ${specials.length === 1 ? 'is' : 'are'} weaker too: ${specials.slice(0, MOST_NAMES).map(withSpecial).join(', ')}${specials.length > MOST_NAMES ? ` and ${specials.length - MOST_NAMES} more` : ''}.\n\nDismantle for ${goldText(specials)}?`),
      ].filter(Boolean).join(' ');
      if (words) sort();
    }
    $('bag-note').textContent = words;
    update(game);
  });
  $('bag-filter').onchange = () => { if (game) onFilter({ upTo: $('filter-up').value, keep: $('filter-keep').checked }); };

  // Why it is better to ask before this one goes. '': no reason.
  function doubts(item) {
    if (litOf(item)) return `${nameOf(item)} has ${litOf(item)} lit ${litOf(item) === 1 ? 'lantern' : 'lanterns'}. Half of their gold and oil comes back. Dismantle it for ${goldText([item])}?`;
    const reason = !isWeaker(game, item) ? 'helps somebody more than what they wear now' : specialOf(item) ? `has a special line, ${SPECIALS[specialOf(item).id].name}` : '';
    return reason && `${nameOf(item)} ${reason}. Dismantle it for ${goldText([item])}?`;
  }

  function dismantle(items, question) {
    if (!items.length || (question && !confirm(question))) return '';
    const { count, gold, dust, oil } = onDismantle(items.map((item) => item.id));
    return `Dismantled ${countOf(count)} for ${gold.toLocaleString('en')} gold${oil ? `, ${number(oil)} lamp oil` : ''} and ${dust.toLocaleString('en')} glow dust.`;
  }

  const countOf = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;

  // An item that was put on or dismantled just now.
  function emptyRow(id) {
    const by = everyone(game).find((h) => Object.values(h.gear).some((item) => item?.id === id));
    return `<li class="item gone" id="item-${id}" tabindex="-1">${by ? `Worn by the ${CLASSES[by.cls].name}` : 'Dismantled'}</li>`;
  }

  function row(hero, item) {
    const { cls } = GEAR[item.type];
    const family = familyName(item);
    const fits = canWear(chosen, item);
    const more = compare(hero, item);
    const now = hero.gear[placeFor(hero, item)];
    const versus = !fits ? `${cls ? CLASSES[cls].name : family} only`
      : !now ? '▲ Better: slot empty' : more ? `${more > 0 ? '▲' : '▼'} ${Math.abs(howMuch(more))}% ${more > 0 ? 'better' : 'weaker'}` : '= Same';
    return `<li class="item" id="item-${item.id}" data-info="item ${chosen} ${item.id}" tabindex="-1" aria-label="${nameOf(item)}, tier ${item.tier}${family && `, ${family} armor`}">${iconOf(item)}
      <span class="words"><strong>${shortName(item)}</strong><span class="rank rank-${item.rank}">${RANKS[item.rank].name}${family && ` · ${family}`}</span>
        <small>${effectOf(item)}</small><small class="${!fits || !more ? '' : more > 0 ? 'better' : 'worse'}">${versus}</small></span>
      <span class="actions"><button type="button" id="wear-${item.id}" data-do="wear" data-value="${item.id}" aria-label="Wear ${nameOf(item)}"${fits ? '' : ' disabled'}${fits && more > 0 ? ' class="primary"' : ''}>Wear</button>
      <button type="button" id="dismantle-${item.id}" data-do="dismantle" data-value="${item.id}" aria-label="Dismantle ${nameOf(item)} for ${goldText([item])}">Dismantle</button>
      <button type="button" id="reroll-${item.id}" data-do="reroll" data-value="${item.id}" aria-label="Improve ${nameOf(item)}">Improve</button></span>${linesInShort(item)}</li>`;
  }

  function rebuild() {
    // Rebuilding replaces the buttons, so remember which one had keyboard focus, and in which row it was.
    const active = root.contains(document.activeElement) ? document.activeElement : null;
    const place = active?.closest('.item') ? [...$('bag-items').children].indexOf(active.closest('.item')) : -1;

    const known = new Map(game.bag.map((item) => [item.id, item]));
    const fresh = game.bag.filter((item) => !order.includes(item.id)).sort(byBest).map((item) => item.id);
    if (order.length) arrived = { ids: fresh, at: performance.now() };
    order = [...order, ...fresh];

    const here = Object.keys(CLASSES).filter((cls) => everyone(game).some((h) => h.cls === cls));
    const kinds = Object.entries(GEAR).filter(([type, { cls }]) => !cls || here.includes(cls) || game.bag.some((item) => item.type === type));
    const hero = everyone(game).find((h) => h.cls === chosen);
    const weaker = [...weakerItems(game), ...weakerSpecials(game)];
    const better = betterFor(game, chosen).length;
    const full = bagFull(game);
    $('bag-full').textContent = full ? `Full: new finds are left behind.${nextOf(game.kingdom, 'store') ? ' A better Storehouse in the Kingdom gives more places.' : ''}` : '';
    $('dust').textContent = number(game.dust);
    $('oil').textContent = number(game.oil);
    $('bag-title').textContent = `Bag ${game.bag.length}/${bagSize(game)}`;
    $('bag-top').innerHTML = `
      <ul class="counts" aria-label="Items of each kind">${kinds.map(([type, { many }]) =>
        `<li><canvas data-gear="${type}" aria-hidden="true"></canvas><span class="many"> ${many}</span> <b>${game.bag.filter((item) => item.type === type).length}</b></li>`).join('')}</ul>
      <div class="choose" role="group" aria-label="Compare with">${here.map((cls) =>
        `<button type="button" id="bag-${cls}" data-do="choose" data-value="${cls}" aria-pressed="${cls === chosen}">${CLASSES[cls].name}</button>`).join('')}</div>
      ${wornGear(hero, 'bag', full, open)}
      <div class="bulk">
        <button type="button" id="bag-best" data-do="best"${better ? ' class="primary"' : ' disabled'}>Wear best${better ? ` (${better})` : ''}</button>
        <button type="button" id="bag-sort" data-do="sort">Sort by best</button>
        <button type="button" id="bag-weaker" data-do="weaker"${weaker.length ? '' : ' disabled'}>Dismantle weaker gear${weaker.length ? ` (${weaker.length}, ${goldText(weaker)})` : ''}</button>
      </div>`;
    $('bag-items').innerHTML = order.map((id) => (known.has(id) ? row(hero, known.get(id)) : emptyRow(id))).join('') || '<li class="none">Nothing here yet. Monsters sometimes drop gear, and a boss always does.</li>';
    drawGearIcons(root);

    if (!active) return;
    // A button that is gone or switched off cannot take focus. Then its row gets it, or the title.
    const again = $(active.id);
    const next = again && !again.disabled ? again : $('bag-items').querySelectorAll('.item')[Math.min(place, order.length - 1)] ?? $('bag-title');
    next.focus({ preventScroll: true });
  }

  function update(now) {
    game = now;
    if (root.hidden) return steady.reset();
    if (!everyone(game).some((h) => h.cls === chosen)) chosen = game.heroes[0].cls; // another player, or a new start
    const { upTo, keep } = game.filter;
    if ($('filter-up').value !== upTo) $('filter-up').value = upTo;
    if ($('filter-keep').checked !== keep) $('filter-keep').checked = keep;
    $('filter-keep').disabled = upTo === 'off';
    const state = JSON.stringify([chosen, open, bagSize(game), [...game.bag, ...everyone(game).flatMap((h) => Object.values(h.gear))].map((item) => item && [item.id, item.turns, item.sig, item.lit]), game.bag.length]);
    if (state !== shown) {
      shown = state;
      rebuild();
    }
    steady.look();
  }

  function sort() {
    arrived.ids = [];
    order = [];
    shown = '';
  }

  // Every visit starts with the best on top.
  function begin() {
    sort();
    $('bag-note').textContent = '';
  }

  return { update, open: begin };
}
