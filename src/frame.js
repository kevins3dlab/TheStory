// One frame of the game. The rules always run at full speed. The fight is only drawn while it can be seen,
// so an open page makes the game lighter and not heavier.
import { step, takeEvents } from './rules/combat.js';
import { runKingdom } from './rules/kingdom.js';

// away: the squad is somewhere else, in a siege, so its stage waits. The kingdom goes on.
// open: the page on the screen, or 'fight'. pages: they only do something while they are open. now: the clock of the server.
// Gives back what happened.
export function playFrame(game, dt, { open, view, hud, nav, pages, now, away = false }) {
  if (!away) step(game, dt);
  const events = [...takeEvents(game), ...runKingdom(game.kingdom, dt, now)];
  if (open === 'fight') view.draw(game, events, dt);
  hud.update(game, events, open === 'fight');
  nav.update(game, events, open);
  for (const page of pages) page.update(game, events, dt);
  return events;
}
