// Whether a squad is strong enough for something, in words and a colour. The same everywhere: boss raids, camps and the map.
const FAR = 5; // more levels than this under what it is made for is far too low

// made: the hero level it is made for. The hero with the lowest level counts. kind: ok, low or far, also the class on the page.
export function fitOf(heroes, made) {
  const under = made - Math.min(...heroes.map((h) => h.level));
  if (under <= 0) return { kind: 'ok', words: 'OK for this level' };
  return under > FAR ? { kind: 'far', words: 'Far too low for this level' } : { kind: 'low', words: 'Too low for this level' };
}
export function showFit(el, { kind, words }) {
  if (el.textContent !== words) el.textContent = words;
  for (const one of ['ok', 'low', 'far']) el.classList.toggle(one, one === kind);
}
