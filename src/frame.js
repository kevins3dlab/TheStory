// One frame of the game. The rules always run at full speed. The fight is only drawn while it can be seen,
// so an open page makes the game lighter and not heavier.
import { MAX_DT, step, takeEvents } from './rules/combat.js';
import { runKingdom } from './rules/kingdom.js';

// away: the squad is somewhere else, in a siege, so its stage waits. The kingdom goes on.
// open: the page on the screen, or 'fight'. pages: they only do something while they are open. now: the clock of the server.
// meter: the damage meter, which counts every step, seen or not.
// seen: false for frames nobody can see, for example in a hidden tab. Gives back what happened.
export function playFrame(game, dt, { open, view, hud, nav, pages, meter, now, away = false, seen = true }) {
  if (!away) step(game, dt);
  const events = [...takeEvents(game), ...runKingdom(game.kingdom, dt, now)];
  if (open === 'fight' && seen) view.draw(game, events, dt);
  meter?.update(game, events, away ? 0 : dt, open === 'fight' && seen);
  hud.update(game, events, open === 'fight');
  nav.update(game, events, open);
  for (const page of pages) page.update(game, events, dt);
  return events;
}

// Any stretch of time, in steps the rules can take. Only the last one is drawn. parts(): what playFrame needs, asked again for every step.
export function playTime(game, seconds, parts) {
  const events = [];
  let left = seconds;
  for (; left > MAX_DT; left -= MAX_DT) events.push(...playFrame(game, MAX_DT, { ...parts(), seen: false }));
  events.push(...playFrame(game, left, parts()));
  return events;
}
