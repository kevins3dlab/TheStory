// The Lanterns tab of the page where an item is improved: what the next lantern costs and what it does. The rules are in rules/kindle.js.
import { LANTERNS, OIL } from '../data/kindle.js';
import { helpsToKindle } from '../rules/gear.js';
import { canKindle, kindlePrice, litOf, withLight } from '../rules/kindle.js';
import { effectOf, lanternRow, percent } from './gear-parts.js';

const number = (n) => Math.floor(n).toLocaleString('en');
const oilWords = (oil) => (oil ? ` and ${number(oil)} lamp oil` : '');

// fresh: how many were lit by the last press, so they flare up. words: what that press did, also read out in #reroll-say.
export function kindlePanel(game, item, fresh = 0, words = '') {
  const lit = litOf(item), price = kindlePrice(item), more = helpsToKindle(item);
  const next = price && withLight(item, lit + 1);
  const missing = price ? [game.gold < price.gold && `${number(Math.ceil(price.gold - game.gold))} more gold`, game.oil < price.oil && `${number(price.oil - game.oil)} more lamp oil`].filter(Boolean) : [];
  const steps = Array.from({ length: LANTERNS.most }, (_, i) => {
    const { gold, oil } = kindlePrice(item, i);
    return `<li class="${i < lit ? 'done' : ''}"><span>+${i + 1}</span> <b>${number(gold)} gold${oilWords(oil)}</b></li>`;
  }).join('');
  return `<div class="kindle-row">${lanternRow(item, fresh)}</div>
    <p class="kindle-gives">${price ? `<span>${effectOf(item)}</span> <span aria-hidden="true">→</span><span class="unseen">, with one more</span> <b class="${more ? 'better' : ''}">${effectOf(next)}</b>` : `<b class="better">${effectOf(item)}</b>`}</p>
    ${price ? `<button type="button" id="kindle-go" class="primary" data-do="kindle"${canKindle(game, item) && more ? '' : ' disabled'}>Kindle to +${lit + 1}<small>${number(price.gold)} gold${oilWords(price.oil)}</small></button>` : '<p class="better">All lanterns are lit!</p>'}
    <p class="${missing.length && more ? 'warning' : 'hint'}">${words ? `<b class="better" aria-hidden="true">${words}</b> ` : ''}${!price ? '' : !more ? 'This item is at its limit, so another lantern would do nothing.' : missing.length ? `Needs ${missing.join(' and ')}.${game.oil < price.oil ? ` Lamp oil comes from clearing stages (${OIL.boss} each) and from boss raids (${OIL.raid}).` : ''}` : `It always works. In ${percent(LANTERNS.two)} of all tries two light up at once.`}</p>
    <p class="hint">Each lantern makes this number ${percent(LANTERNS.power)} stronger. Lanterns stay on this item for good. If you dismantle it, half of their gold and oil comes back. So choose: light it now, or save for a better find.</p>
    <details id="kindle-prices"><summary>All prices</summary><ul class="odds">${steps}</ul></details>`;
}
