// Against wrong buttons: a click or tap does not count just after the page moved under the finger.
export const SETTLE = 700; // slower than a double tap

// spots() gives a few elements to watch. Call look() on every frame and before using a click.
// It returns false while a move is too fresh. Scrolling is not a move.
export function createSteady(spots) {
  let last = '';
  let until = 0;
  return {
    look() {
      const now = spots().map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY)).join();
      if (last && now !== last) until = performance.now() + SETTLE;
      last = now;
      return performance.now() >= until;
    },
    reset() { last = ''; until = 0; }, // the page was closed, so there was nothing to aim at
  };
}
