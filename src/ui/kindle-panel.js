// The Lanterns tab of the page where an item is improved: what the next lantern costs and what it does. The rules are in rules/kindle.js.
import { LANTERNS, OIL } from '../data/kindle.js';
import { helpsToKindle } from '../rules/gear.js';
import { canKindle, kindlePrice, litOf, withLight } from '../rules/kindle.js';
import { effectOf, lanternRow, percent } from './gear-parts.js';

const number = (n) => Math.floor(n).toLocaleString('en');
const oilWords = (oil) => (oil ? ` and ${number(oil)} lamp oil` : '');

// fresh: how many were lit by the last press, so they flare up.
export function kindlePanel(item, fresh = 0) {
  const lit = litOf(item), price = kindlePrice(item), more = helpsToKindle(item);
  const next = price && withLight(item, lit + 1); // nothing here depends on the gold, or the page would be made anew after every monster
  const steps = Array.from({ length: LANTERNS.most }, (_, i) => {
    const { gold, oil } = kindlePrice(item, i);
    return `<li class="${i < lit ? 'done' : ''}"><span>+${i + 1}</span> <b>${number(gold)} gold${oilWords(oil)}</b></li>`;
  }).join('');
  return `<div class="kindle-row">${lanternRow(item, fresh)}</div>
    <p class="kindle-gives">${price ? `<span>${effectOf(item)}</span> <span aria-hidden="true">→</span><span class="unseen">, with one more</span> <b class="${more ? 'better' : ''}">${effectOf(next)}</b>` : `<b class="better">${effectOf(item)}</b>`}</p>
    ${price ? `<button type="button" id="kindle-go" class="primary" data-do="kindle">Kindle to +${lit + 1}<small>${number(price.gold)} gold${oilWords(price.oil)}</small></button>` : '<p class="better">All lanterns are lit!</p>'}
    <p id="kindle-need"></p>
    <p class="hint">Each lantern makes this number ${percent(LANTERNS.power)} stronger. Lanterns stay on this item for good. If you dismantle it, half of their gold and oil comes back. So choose: light it now, or save for a better find.</p>
    <details id="kindle-prices"><summary>All prices</summary><ul class="odds">${steps}</ul></details>`;
}

// Whether it can be paid now, and what is missing. words: what the last press did, also read out in #reroll-say.
export function kindleNeed(game, item, words = '') {
  const price = kindlePrice(item), more = helpsToKindle(item);
  const missing = price ? [game.gold < price.gold && `${number(Math.ceil(price.gold - game.gold))} more gold`, game.oil < price.oil && `${number(price.oil - game.oil)} more lamp oil`].filter(Boolean) : [];
  const about = !price ? '' : !more ? 'This item is at its limit, so another lantern would do nothing.'
    : missing.length ? `Needs ${missing.join(' and ')}.${game.oil < price.oil ? ` Lamp oil comes from clearing stages (${OIL.boss} each, more the first time) and from boss raids (${OIL.raid}).` : ''}`
      : `It always works. In ${percent(LANTERNS.two)} of all tries two light up at once.`;
  return { can: canKindle(game, item) && more, look: missing.length && more ? 'warning' : 'hint', html: `${words ? `<b class="better" aria-hidden="true">${words}</b> ` : ''}${about}` };
}
