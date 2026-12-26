// The part of the Kingdom page with words and numbers: what there is, what waits, and the upgrade of the chosen building.
import { WORKERS } from '../data/kingdom.js';
import { GOODS, WORKING, buildingOf, freeWorkers, hireHurdle, hurdle, nextOf, readyToUpgrade, storeHolds, worksOf } from '../rules/kingdom.js';
import { HIRED, amount, doesWords, freeWords, goodsWords, hireWords, listed, nameOf, namesOf, opensWords, timeWords, whyWords } from './kingdom-words.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

const NOTHING = 'Nothing is waiting at the camps yet.';

// What collect in rules/kingdom.js gave back, in words.
function cameWords({ came, stays }) {
  const [some, rest] = [goodsWords(came), goodsWords(stays)];
  return [some && `Came in: ${some}.`, rest && `No room for ${rest}, which stays at the camps.`].filter(Boolean).join(' ') || NOTHING;
}

// The one line that says what to do next.
function nextWords(game, works) {
  const going = works.length ? `Now working on: ${listed(works.map(({ id, left }) => `${nameOf(id)} (${timeWords(left)} left)`))}. ${works.length > 1 ? 'They go' : 'It goes'} on while you are away.` : '';
  return [going, freeWorkers(game.kingdom) && adviceWords(game)].filter(Boolean).join(' ');
}
function adviceWords(game) {
  const ready = readyToUpgrade(game);
  const now = ready.filter((id) => !hurdle(game, id));
  if (now.length) return `You can upgrade: ${namesOf(now)}.`;
  if (ready.length) return `Collect first, then you can upgrade: ${namesOf(ready)}.`;
  // The one that needs the least more wood and stone.
  const { kingdom } = game;
  const all = WORKING.map((id) => ({ id, why: hurdle(game, id) }));
  const short = all.filter(({ why }) => why.kind === 'short');
  if (!short.length) return all.every(({ why }) => why.kind === 'top') ? 'Every building has its highest level.' : all.some(({ why }) => why.kind === 'hall') ? `The other buildings wait for the ${nameOf('hall')}.` : '';
  const missing = ({ why }) => (why.missing.wood ?? 0) + (why.missing.stone ?? 0);
  const { id, why } = short.reduce((a, b) => (missing(b) < missing(a) ? b : a));
  return `Next: ${nameOf(id)}, level ${kingdom.levels[id] + 1}. ${whyWords(why)}`;
}

// now(): the clock of the server. onCollect() gives back what came in, onUpgrade(id) whether it has started, onHire() whether a worker came.
// say: the line beside the chosen building. News about the whole kingdom has its own line at the top.
export function createKingdomPanel({ now, onCollect, onUpgrade, onHire, say }) {
  let chosen = 'hall';
  let costs = '';
  let workers = 1;
  let hats = '';
  let worked = []; // the buildings that were in work a moment ago
  // big: worth a look, so black on yellow.
  const tell = (words, big = false) => { setText($('kingdom-news'), words); $('kingdom-news').classList.toggle('look', big); };
  const collectNow = () => tell(cameWords(onCollect()));

  $('kingdom-collect').onclick = collectNow;
  $('kingdom-upgrade').onclick = () => {
    if (!onUpgrade(chosen)) return;
    $('kingdom-name').focus({ preventScroll: true }); // the button is switched off now and cannot keep the focus
    say(`The work on the ${nameOf(chosen)} has started.`);
  };

  $('kingdom-hire').onclick = () => {
    if (!onHire()) return;
    $('kingdom-title').focus({ preventScroll: true }); // the button goes away and cannot keep the focus
    tell(HIRED, true);
  };

  // One little helmet for each place: green is free, yellow is at work, and an empty one can still be hired.
  function showWorkers(game) {
    const { kingdom } = game, free = freeWorkers(kingdom), why = hireHurdle(game), all = why?.kind === 'top';
    workers = kingdom.workers;
    const html = WORKERS.map((_, i) => `<svg class="${i >= workers ? 'none' : i < workers - free ? 'busy' : 'free'}" viewBox="0 0 24 24"><path d="M4.500 15.500V13a7.500 7.500 0 0 1 15 0v2.500zM1.500 15.500h21v2.500q-10.500 2.500-21 0zM9.500 15.500V5h5v10.500"/></svg>`).join('');
    if (html !== hats) $('kingdom-hats').innerHTML = hats = html;
    setText($('kingdom-free'), freeWords(workers, free));
    $('kingdom-free').classList.toggle('enough', free > 0);
    $('kingdom-hire').hidden = all || why?.kind === 'hall';
    $('kingdom-hire').disabled = !!why;
    $('kingdom-hire').classList.toggle('primary', !why);
    if (!all) setText($('kingdom-hire'), hireWords(WORKERS[workers].gold));
    setText($('kingdom-hire-why'), !why || all ? '' : why.kind === 'hall' ? opensWords(why.level) : whyWords(why));
  }

  function showStock({ kingdom, gold }) {
    const most = storeHolds(kingdom);
    for (const good of Object.keys(GOODS)) setText($(`kingdom-${good}`), `${amount(kingdom.stock[good])}/${amount(most)}`);
    setText($('kingdom-gold'), amount(gold));
    setText($('kingdom-collect'), `Collect ${goodsWords(Object.fromEntries(Object.keys(GOODS).map((good) => [good, Math.floor(kingdom.camps[good])]))) || '(nothing yet)'}`);
    const full = Object.keys(GOODS).filter((good) => kingdom.stock[good] >= most);
    const more = full.some((good) => kingdom.camps[good] >= 1);
    setText($('kingdom-full'), full.length ? `Storehouse full of ${full.join(' and ')}.${more ? ' More of it waits at the camps.' : ''}` : '');
    if ($('kingdom-news').textContent === NOTHING && Object.values(kingdom.camps).some((n) => n >= 1)) tell('');
  }

  // A tick or a cross in front of each, so it is not only a colour.
  function showCosts({ kingdom, gold }, next) {
    const html = Object.entries({ ...kingdom.stock, gold }).map(([what, have]) => {
      const enough = have >= next[what];
      return `<li class="${enough ? 'enough' : 'warning'}">${enough ? '&#10003;' : '&#10007;'} ${what[0].toUpperCase()}${what.slice(1)} ${amount(have)}/${amount(next[what])}${enough ? '' : ' (not enough)'}</li>`;
    }).join('');
    if (html !== costs) $('kingdom-costs').innerHTML = costs = html;
  }

  function showUpgrade(game, works, ready) {
    const { kingdom } = game;
    const level = kingdom.levels[chosen]; // undefined: comes later. 0: not built yet
    const later = level === undefined;
    const next = nextOf(kingdom, chosen);
    const work = works.find(({ id }) => id === chosen);
    const busy = !!work;
    setText($('kingdom-level'), later ? 'Later' : level ? `Level ${level} of ${buildingOf(chosen).levels.length}` : 'Not built yet');
    $('kingdom-level').classList.toggle('later', !level);
    $('kingdom-now').hidden = !level;
    $('kingdom-gives').hidden = $('kingdom-price').hidden = !next;
    $('kingdom-upgrade').hidden = !next || busy;
    $('kingdom-work').hidden = !busy;
    if (level) setText($('kingdom-now'), `Now: ${doesWords(chosen, level)}.`);
    if (busy) {
      setText($('kingdom-left'), `Level ${level + 1} is ready in ${timeWords(work.left)}.`);
      $('kingdom-part').style.transform = `scaleX(${Math.round(work.part * 100) / 100})`;
    }
    const why = hurdle(game, chosen);
    setText($('kingdom-why'), busy || later || !why ? '' : ready.includes(chosen) ? 'Collect first. Enough is waiting at the camps.' : whyWords(why, works));
    $('kingdom-upgrade').disabled = !!why;
    if (!next) return;
    setText($('kingdom-gives'), `${level ? 'Next' : 'Then'}: ${doesWords(chosen, level + 1)}.`);
    $('kingdom-price').hidden = busy; // it is paid
    showCosts(game, next);
    setText($('kingdom-time'), `Takes ${timeWords(next.seconds * 1000)}.`);
    setText($('kingdom-upgrade'), level ? `Upgrade to level ${level + 1}` : 'Build');
  }

  // Called on every frame while the page is open. Only what has changed is touched.
  function show(game, id) {
    chosen = id;
    const works = worksOf(game.kingdom, now());
    showStock(game);
    showWorkers(game);
    setText($('kingdom-next'), nextWords(game, works));
    const ready = readyToUpgrade(game);
    showUpgrade(game, works, ready);
    if (worked.some((id) => !works.some((work) => work.id === id))) say(''); // "has started" is old news now
    worked = works.map(({ id }) => id);
    for (const one of WORKING) setText($(`kingdom-tag-${one}`), `${game.kingdom.levels[one] ? `Level ${game.kingdom.levels[one]}` : 'Not built'}${worked.includes(one) ? ', in work' : ready.includes(one) ? ', ready ▲' : ''}`);
  }

  return { show, tell, collectNow };
}
