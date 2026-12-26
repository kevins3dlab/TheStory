// Opens and closes the pages that cover the fight, and keeps the browser's back button in step with them. No game rules in here.
// A place is a list of steps: [] is the fight, ['bag'] is a page, ['heroes', 'mage'] is the page of one hero on top of the list,
// ['kingdom', 'siege'] are the raids on camps on top of the kingdom, and 'reroll' can be on top of the bag or of a hero.
// Every step is one entry in the browser's history, so going back closes one page at a time.
const $ = (id) => document.getElementById(id);

export const PAGES = ['heroes', 'bag', 'map', 'kingdom', 'more'];
export const nameOf = (place) => (place.length > 1 && place.at(-1) === 'reroll' ? 'reroll' : place.length > 1 ? (place[0] === 'kingdom' ? 'siege' : 'hero') : place[0] ?? 'fight');
const same = (a, b) => a.join() === b.join();

// isHero(cls): whether this hero is here. onShow(name, step): called when a page is about to be seen, with the last step of the place.
export function createPages({ isHero, onShow = () => {} }) {
  let place = [];
  let playing = false; // between logging out and in again nothing opens
  let anew = false; // somebody logged out, so entries from before do not count any more
  let travelling = false; // the browser is on its way to an older entry, which takes a moment
  const openers = []; // what had the focus before each step
  const scrolled = []; // how far down each step was

  history.scrollRestoration = 'manual'; // the pages share one scroll bar, so the browser cannot know

  // Only places that exist. An entry from an older visit may name anything.
  const check = (steps) => {
    if (!Array.isArray(steps) || !PAGES.includes(steps[0])) return [];
    if (steps[0] === 'bag' && steps[1] === 'reroll') return ['bag', 'reroll'];
    if (steps[0] === 'kingdom' && steps[1] === 'siege') return ['kingdom', 'siege'];
    return steps[0] === 'heroes' && typeof steps[1] === 'string' && isHero(steps[1]) ? ['heroes', steps[1], ...(steps[2] === 'reroll' ? ['reroll'] : [])] : [steps[0]];
  };
  const inHistory = () => (Array.isArray(history.state?.place) ? history.state.place : []);

  // Makes the browser's history match the place on the screen. Going back is slow, so the rest follows when that has arrived.
  function write() {
    const old = inHistory();
    if (travelling || same(old, place)) return;
    if (old.length > place.length) {
      travelling = true;
      return history.go(place.length - old.length);
    }
    if (old.length) history.replaceState({ place: place.slice(0, old.length) }, '');
    for (let step = old.length + 1; step <= place.length; step++) history.pushState({ place: place.slice(0, step) }, '');
  }

  const canFocus = (el) => el && !el.hidden && !el.disabled && !el.closest?.('[hidden]');

  function show(next) {
    const before = place;
    const inwards = next.length >= before.length && next.length > 0;
    const sideways = nameOf(before) === 'hero' && nameOf(next) === 'hero'; // from hero to hero: scrolling and focus stay
    if (inwards && !sideways) {
      openers[next.length] = document.activeElement?.id ?? '';
      if (next.length > before.length) scrolled[before.length] = window.scrollY;
    }
    place = next;
    const name = nameOf(place);
    for (const each of ['fight', 'hero', 'siege', 'reroll', ...PAGES]) $(`${each}-page`).hidden = each !== name;
    $('strip').hidden = name === 'fight' || name === 'siege'; // a siege has a squad of its own on the screen
    for (const each of ['fight', ...PAGES]) {
      if ((place[0] ?? 'fight') === each) $(`open-${each}`).setAttribute('aria-current', 'page');
      else $(`open-${each}`).removeAttribute('aria-current');
    }
    onShow(name, place.at(-1));
    if (sideways) return;
    window.scrollTo(0, inwards ? 0 : scrolled[place.length] ?? 0);
    const opener = !inwards && before.length ? $(openers[place.length + 1] || `open-${name}`) : null;
    if (canFocus(opener)) opener.focus({ preventScroll: true });
    else focus();
  }

  // The title of what is on the screen, so the keyboard and screen readers start there.
  const focus = () => {
    const name = nameOf(place);
    $(name === 'siege' && !$('siege-fight').hidden ? 'siege-name' : `${name}-title`).focus({ preventScroll: true });
  };

  function open(...steps) {
    const next = check(steps);
    if (!playing || same(next, place)) return;
    show(next);
    write();
  }

  addEventListener('popstate', () => {
    if (travelling) {
      travelling = false;
      return write();
    }
    if (!playing) return;
    const next = check(inHistory());
    if (!same(next, place)) show(next);
    write(); // the entry may name a hero who is not here any more
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) back();
  });

  const back = () => open(...place.slice(0, -1));

  return {
    open, back, focus,
    close: () => open(),
    now: () => nameOf(place),
    // The game is on the screen. After a reload the browser still knows which page was open.
    start() {
      playing = true;
      show(anew ? [] : check(inHistory()));
      anew = false;
      write();
    },
    // Somebody logged out: the next one starts at the fight.
    stop() {
      open();
      playing = false;
      anew = true;
    },
  };
}
