// Slows down guessing. Counts live in memory only, so restarting the server clears them.
import { PlayerError } from './players.js';

const WINDOW = 15 * 60 * 1000;
const MAX_KEYS = 10_000; // per kind, so a flood of made-up addresses cannot fill the memory
const TRIES = {
  // Wrong passwords by browsers that never logged in to that account:
  pair: 10, // for one user name from one address
  account: 50, // for one user name from everywhere. High, so one stranger cannot keep the owner's new phone out
  address: 30, // wrong passwords from one address
  device: 10, // wrong passwords from one browser that did log in to that account before
  signup: 10, // attempts to create an account from one address
  change: 10, // wrong current passwords while changing the password
};

export function createLimits(now = Date.now) {
  const kinds = Object.fromEntries(Object.keys(TRIES).map((kind) => [kind, new Map()]));

  function entry(kind, key) {
    const seen = kinds[kind];
    // Every window is equally long, so the oldest ones are always at the front.
    for (const [old, { start }] of seen) {
      if (start + WINDOW > now()) break;
      seen.delete(old);
    }
    return seen.get(key);
  }

  // Counts one try for every [kind, key], or throws if any of them has none left.
  // Counting happens before the password is checked, so many tries at once do not slip through.
  // Returns a function that takes the try back, for when it turned out not to be a wrong guess.
  function take(...wanted) {
    const waits = wanted.map(([kind, key]) => {
      const found = entry(kind, key);
      return found && found.count >= TRIES[kind] ? found.start + WINDOW - now() : 0;
    });
    const wait = Math.max(...waits);
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60_000);
      throw new PlayerError('slow', `Too many tries. Please wait ${minutes === 1 ? 'a minute' : `${minutes} minutes`}, then try again.`,
        { retryAfter: Math.ceil(wait / 1000) });
    }
    const taken = wanted.map(([kind, key]) => {
      const seen = kinds[kind];
      const counted = seen.get(key) ?? { start: now(), count: 0 };
      counted.count++;
      seen.set(key, counted);
      if (seen.size > MAX_KEYS) seen.delete(seen.keys().next().value);
      return () => {
        counted.count--;
        if (counted.count <= 0 && seen.get(key) === counted) seen.delete(key);
      };
    });
    return () => taken.forEach((undo) => undo());
  }

  return { take, size: () => Object.values(kinds).reduce((sum, seen) => sum + seen.size, 0) };
}
