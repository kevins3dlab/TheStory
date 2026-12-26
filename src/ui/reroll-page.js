// The page to improve one item: its lanterns (see kindle-panel.js), new glow lines or new bonus stats. What comes out is decided by the server, see main.js and server/rolls.js.
import { CLASSES } from '../data/classes.js';
import { RANKS } from '../data/gear.js';
import { LINES, SPECIALS } from '../data/gear-lines.js';
import { BONUS_TIERS, GLOW, RANK_ORDER } from '../data/reroll.js';
import { canWear, worthOf } from '../rules/gear.js';
import { isSpecial } from '../rules/gear-lines.js';
import { everyone } from '../rules/heroes.js';
import { canPay, hasLines, chancesOf, itemOf, mostHits, priceOf, rankUpOf, turnsOf } from '../rules/reroll.js';
import { litOf, withLight } from '../rules/kindle.js';
import { kindleNeed, kindlePanel } from './kindle-panel.js';
import { drawGearIcons, effectOf, exact, howMuch, iconOf, lineWords, nameOf } from './gear-parts.js';

const $ = (id) => document.getElementById(id);
const number = (n) => Math.floor(n).toLocaleString('en');
const TRIES = [10, 25, 50, 100];
const CHOOSE = 'Keep current, or take new? Until you choose, your current lines stay on.';
const lineName = (id) => (LINES[id] ?? SPECIALS[id]).name;
const KEYHOLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="bow" d="M8 11V8a4 4 0 0 1 8 0v3"/><path class="body" d="M5.500 11h13v9h-13z"/></svg>';

// onReroll(item, wish) asks the server, pays, and gives back { fresh, up, tries } or { error }. onTake(fresh) puts the new lines on.
// onKindle(id) lights the next lantern and gives back how many.
export function createRerollPage({ onReroll, onTake, onKindle, onBack }) {
  const root = $('reroll-page');
  let game = null, id = 0, hero = null; // hero: whom it is for, a class
  let kind = 'kindle', flare = 0, locks = [], fresh = null, rolling = false, sure = false, words = '';
  let want = [], least = 1, most = TRIES[1];
  let shown = '';
  const waitingFor = new Map(); // new lines that are paid but not chosen yet: from the number of the item and the kind to the item with them, and the game it was in
  const nameFor = (one, what) => `${one} ${what}`;
  // They are only good as long as the item was not rerolled again.
  function waitingOn(one, what) {
    const { lines, of } = waitingFor.get(nameFor(one, what)) ?? {};
    const now = itemOf(game, one);
    return lines && of === game && now?.turns?.join() === lines.turns.join() ? withLight(lines, litOf(now)) : null; // it may have more lanterns by now
  }

  // The same game was loaded again: what is not chosen yet still waits.
  function goOn(from, to) {
    for (const one of waitingFor.values()) if (from && one.of === from) one.of = to;
  }

  // Opens on this item. cls: the hero it was looked at with.
  function choose(item, cls) {
    [id, hero, locks, fresh, sure, words, want, least, shown, flare] = [item, cls, [], waitingOn(item, 'glow'), false, '', [], 1, '', 0]; // the tab stays the one that was used last
    if (fresh) kind = 'glow';
    else if (waitingOn(item, 'bonus')) [kind, fresh] = ['bonus', waitingOn(item, 'bonus')];
    if (fresh) words = CHOOSE;
  }
  const wearerOf = (item) => everyone(game).find((one) => Object.values(one.gear).some((worn) => worn?.id === item.id))?.cls;
  const money = ({ gold, dust }, times = 1) => `${number(gold * times)} gold${dust ? ` and ${number(dust * times)} dust` : ''}`;
  const betterBy = (item, lines = fresh) => (lines && hero ? worthOf(lines, hero) - worthOf(item, hero) : 0);

  root.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-do]');
    if (!button || !game || rolling) return;
    const { do: action, value } = button.dataset;
    if (action === 'back') return onBack();
    const item = itemOf(game, id);
    if (!item) return;
    if (action === 'kindle') {
      flare = onKindle(id);
      words = !flare ? 'That did not work. Nothing was paid.' : `${flare > 1 ? 'Two lanterns at once! ' : ''}It is +${litOf(itemOf(game, id))} now.`;
      return draw();
    }
    flare = 0;
    if (action === 'kind' && value !== kind) [kind, locks, fresh, want, least, sure, words] = [value, [], waitingOn(id, value), [], 1, false, waitingOn(id, value) ? CHOOSE : ''];
    if (action === 'lock') {
      const at = Number(value);
      if (locks.includes(at)) locks = locks.filter((one) => one !== at);
      else if (locks.length < GLOW.lines - 1) locks = [...locks, at].sort();
      sure = false;
    }
    if (action === 'want') want = want.includes(value) ? want.filter((one) => one !== value) : [...want, value];
    if (action === 'least') least = Number(value);
    if (action === 'most') most = Number(value);
    if (action === 'keep' || action === 'take') waitingFor.delete(nameFor(id, kind));
    if (action === 'keep' && fresh) [fresh, sure, words] = [null, false, 'Kept your current lines.'];
    if (action === 'take' && fresh) {
      words = onTake(fresh) ? 'The new lines are on.' : 'This item has changed. Nothing was done.';
      [fresh, locks, sure] = [null, [], false];
    }
    if (action === 'roll' || action === 'search') {
      const other = waitingOn(id, kind === 'glow' ? 'bonus' : 'glow');
      if ((betterBy(item) > 0 || betterBy(item, other) > 0) && !sure) {
        [sure, words] = [true, `The new ${fresh ? '' : kind === 'glow' ? 'bonus stats ' : 'glow '}lines are better than your current ones. Press again if you really want to throw them away.`.replace('stats lines', 'stats')];
      } else return roll(item, action === 'search');
    }
    draw();
  });

  async function roll(item, search) {
    const active = document.activeElement?.id;
    [rolling, sure, fresh, words] = [true, false, null, search ? 'Rerolling until they come…' : ''];
    draw();
    const from = item.rank;
    const wish = { kind, locks, ...(search ? { count: Math.min(most, canPay(game, item, kind, locks)), want, least } : { count: 1 }) };
    const answer = await onReroll(item, wish);
    rolling = false;
    if (answer.fresh) waitingFor.set(nameFor(item.id, wish.kind), { lines: answer.fresh, of: game });
    if (item.id !== id) return draw(); // another item was opened in the meantime
    fresh = waitingOn(id, kind);
    if (answer.error !== undefined) words = answer.error;
    else {
      fresh = answer.fresh;
      const tries = `${answer.tries} ${answer.tries === 1 ? 'reroll' : 'rerolls'}`;
      const now = itemOf(game, id);
      if (answer.up) words = `It is ${RANKS[now.rank].name} now, up from ${RANKS[from].name}! That stays, and it has one more bonus stat.${search ? ` It took ${tries}.` : ''}`;
      else if (search) words = fresh ? `Found after ${tries}.` : `${tries}, and they did not come. Your current lines are still on.`;
      else words = CHOOSE;
    }
    draw();
    if (active && document.activeElement === document.body && !root.hidden && !$(active)?.disabled) $(active)?.focus({ preventScroll: true }); // it was switched off while waiting
  }

  // ---------- the pieces ----------

  function rows(item, from) {
    const list = kind === 'glow' ? from.glow : from.lines;
    const old = kind === 'glow' ? item.glow : item.lines;
    return list.map((line, at) => {
      const { name, value, mark, tone } = lineWords(from, line);
      const locked = kind === 'glow' && locks.includes(at);
      const lock = kind === 'glow' && from === item
        ? `<button type="button" id="reroll-lock-${at}" class="lock" data-do="lock" data-value="${at}" aria-pressed="${locked}" aria-label="Lock line ${at + 1}, ${name}"${rolling || (!locked && locks.length >= GLOW.lines - 1) ? ' disabled' : ''}>${KEYHOLE}</button>` : '';
      const same = from !== item && old[at]?.id === line.id && old[at]?.rank === line.rank && old[at]?.roll === line.roll;
      return `<li class="${tone}${isSpecial(line) ? ' star' : ''}${same ? ' same' : ''}">${lock}<span class="what"><b>${isSpecial(line) ? '★ ' : ''}${name} ${value}</b><small>${mark}</small></span></li>`;
    }).join('');
  }
  const waiting = (count) => `<li class="wait"><span class="what"><b>?</b><small>&nbsp;</small></span></li>`.repeat(count);

  function doing(item) {
    const price = priceOf(item, kind, locks), can = canPay(game, item, kind, locks);
    const more = betterBy(item), much = howMuch(more);
    const times = kind === 'glow' ? ` (price ×${GLOW.locks[locks.length]})` : '';
    const missing = [game.gold < price.gold && `${number(Math.ceil(price.gold - game.gold))} more gold`, game.dust < price.dust && `${price.dust - game.dust} more dust`].filter(Boolean);
    return `<button type="button" id="reroll-go" class="${fresh && much ? '' : 'primary'}" data-do="roll"${rolling || can < 1 ? ' disabled' : ''}>${sure ? 'Throw them away and reroll' : 'Reroll'}<small>${money(price)}${times}</small></button>
      <button type="button" id="reroll-keep" class="${much < 0 && fresh ? 'primary' : ''}" data-do="keep"${rolling || !fresh ? ' disabled' : ''}>Keep current<small>costs nothing</small></button>
      <button type="button" id="reroll-take" class="${more > 0 ? 'primary' : ''}" data-do="take"${rolling || !fresh ? ' disabled' : ''}>Take new<small class="${!fresh || !much ? '' : much > 0 ? 'better' : 'worse'}">${!fresh ? '&nbsp;' : !much ? 'just as good' : `${much > 0 ? '▲' : '▼'} ${Math.abs(much)}% ${much > 0 ? 'better' : 'weaker'} for the ${CLASSES[hero].name}`}</small></button>
      <p class="${missing.length ? 'warning' : 'hint'}">${missing.length ? `Needs ${missing.join(' and ')}.` : `Enough for ${can}${can === 100 ? ' or more' : ''}.`}${missing.some((one) => one.endsWith('dust')) ? ' Dust comes from dismantling gear.' : ''}</p>`;
  }

  function rankUp(item) {
    const next = rankUpOf(item);
    if (!next) return `<p class="hint">${RANKS[item.rank].name} is the highest rank.</p>`;
    const tries = turnsOf(item)[2], all = tries + next.at;
    return `<p>Next rank: <b class="tone rank-${next.rank}">${RANKS[next.rank].name}</b>, ${exact(next.chance)} with every reroll. Certain in ${next.at} ${next.at === 1 ? 'reroll' : 'rerolls'} at the latest.</p>
      <span class="meter exp"><i data-part="${tries / all}"></i></span>`;
  }

  function searching(item) {
    const ids = (kind === 'glow' ? [...new Set([...chancesOf(item, 'glow', item.rank)].map((one) => one.id))] : chancesOf(item, 'bonus').map((one) => one.id));
    const lines = kind === 'glow' ? item.glow.length : item.lines.length;
    const price = priceOf(item, kind, locks), can = canPay(game, item, kind, locks), tries = Math.min(most, can);
    const likely = !want.length || least <= mostHits(item, kind, locks, want);
    const press = (action, value, on, text, off = false) => `<button type="button" id="reroll-${action}-${value}" data-do="${action}" data-value="${value}" aria-pressed="${on}"${rolling || off ? ' disabled' : ''}>${text}</button>`;
    return `<p class="hint">Choose the lines you want. It stops as soon as they come${kind === 'glow' ? ', or when the rank goes up. Locked lines count too' : ''}.</p>
      <div class="chips" role="group" aria-label="Wanted lines">${ids.map((one) => press('want', one, want.includes(one), `${SPECIALS[one] ? '★ ' : ''}${lineName(one)}`)).join('')}</div>
      <div class="chips" role="group" aria-label="How many of them">${[1, 2, 3].map((n) => press('least', n, least === n, `At least ${n}`, n > lines)).join('')}</div>
      <div class="chips" role="group" aria-label="How often at most">${TRIES.map((n) => press('most', n, most === n, `Up to ${n} times`)).join('')}</div>
      <button type="button" id="reroll-search" class="primary" data-do="search"${rolling || !want.length || !tries || !likely ? ' disabled' : ''}>Reroll until they come<small>${!likely ? `at least ${least} of these can never come together` : tries ? `at most ${money(price, tries)}` : 'not enough gold or dust'}</small></button>`;
  }

  function chances(item) {
    const list = (all) => `<ul class="odds">${all.map(({ id: one, chance }) => `<li><span>${SPECIALS[one] ? '★ ' : ''}${lineName(one)}</span> <b>${exact(chance)}</b></li>`).join('')}</ul>`;
    if (kind === 'bonus') {
      return `<p>Every bonus stat gets a tier: ${BONUS_TIERS.map((n, i) => `tier ${i + 1} ${n}%`).join(', ')}. No stat comes twice. All of them change together.</p><p>How often a stat is the first one:</p>${list(chancesOf(item, 'bonus'))}`;
    }
    const lower = RANK_ORDER[Math.max(0, RANK_ORDER.indexOf(item.rank) - 1)];
    const ranks = [...new Set([item.rank, lower])];
    return `<p>The first line is always ${RANKS[item.rank].name}.${ranks.length > 1 ? ` The other two are ${RANKS[item.rank].name} ${exact(GLOW.same)} of the time, or else ${RANKS[lower].name}.` : ''} The same line can come more than once, but no special line (★) twice.</p>
      ${ranks.map((rank) => `<p>On ${rank === item.rank ? 'a line that is' : 'one that is'} <b class="tone rank-${rank}">${RANKS[rank].name}</b>:</p>${list(chancesOf(item, 'glow', rank, locks))}`).join('')}`;
  }

  function put(el, html) {
    if (el.dataset.html === html) return;
    const active = document.activeElement?.id;
    el.innerHTML = html;
    el.dataset.html = html;
    if (active && el.contains($(active)) && !$(active).disabled) $(active).focus({ preventScroll: true });
  }

  function draw() {
    const item = itemOf(game, id), lanterns = kind === 'kindle';
    $('reroll-body').hidden = !item;
    $('reroll-none').hidden = !!item;
    $('reroll-gold').textContent = number(game.gold);
    $('reroll-dust').textContent = number(game.dust);
    $('reroll-oil').textContent = number(game.oil);
    if (!item) $('reroll-none').textContent = id ? 'This item is not here any more. Go back and choose another one.' : 'Go back, and choose an item to improve.';
    if (!item) return;
    const by = wearerOf(item);
    if (by) hero = by;
    if (!hero || !canWear(hero, item)) hero = everyone(game).find((one) => canWear(one.cls, item))?.cls ?? game.heroes[0].cls;
    put($('reroll-item'), `${iconOf(item)}<span class="words"><strong>${nameOf(item)}</strong><small>${effectOf(item)}${by ? ` · worn by the ${CLASSES[by].name}` : ' · in the bag'}</small></span>`);
    drawGearIcons($('reroll-item'));
    for (const one of ['kindle', 'glow', 'bonus']) { $(`reroll-kind-${one}`).setAttribute('aria-pressed', String(kind === one)); $(`reroll-kind-${one}`).disabled = rolling; }
    for (const part of ['reroll-lines', 'reroll-do', 'reroll-auto', 'reroll-chances']) $(part).hidden = lanterns;
    $('reroll-up').hidden = kind !== 'glow';
    $('kindle-box').hidden = !lanterns;
    $('reroll-say').classList.toggle('unseen', lanterns);
    if ($('reroll-say').textContent !== words) $('reroll-say').textContent = words;
    if (lanterns) {
      const { can, look, html } = kindleNeed(game, item, words);
      put($('kindle-box'), kindlePanel(item, flare));
      put($('kindle-need'), html);
      $('kindle-need').className = look;
      if ($('kindle-go')) $('kindle-go').disabled = !can;
      return;
    }
    if (!hasLines(item)) {
      for (const part of ['reroll-lines', 'reroll-do', 'reroll-auto', 'reroll-chances', 'reroll-up']) $(part).hidden = true;
      $('kindle-box').hidden = false;
      return put($('kindle-box'), '<p class="hint">Common gear has no glow lines and no bonus stats. Every find from a monster is Rare or better and has both.</p>');
    }
    put($('reroll-now'), rows(item, item));
    put($('reroll-new'), fresh ? rows(item, fresh) : waiting(kind === 'glow' ? GLOW.lines : item.lines.length));
    root.classList.toggle('rolling', rolling);
    put($('reroll-do'), doing(item));
    put($('reroll-up'), rankUp(item));
    for (const bar of $('reroll-up').querySelectorAll('i')) bar.style.transform = `scaleX(${bar.dataset.part})`; // not in the HTML: the page allows no styles there
    put($('reroll-search-box'), searching(item));
    put($('reroll-odds'), chances(item));
  }

  // Called on every frame. The fight goes on, so gold and dust change.
  function update(current) {
    game = current;
    if (root.hidden) return;
    const item = itemOf(game, id);
    const state = [id, item?.turns, item?.lit, Math.floor(game.gold), game.dust, game.oil, item && wearerOf(item)].join();
    if (state === shown) return;
    shown = state;
    draw();
  }

  return { choose, update, goOn, forget: () => waitingFor.clear(), isRolling: () => rolling };
}
