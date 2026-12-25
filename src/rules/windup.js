// Winding up for one big hit, so the player sees it coming and can stop it. The bell of a raid and the slam of a boss both work like this.

// what: the field of the boss that tells the screen about it, { left, all } or null. wait: the field with the seconds until the next one.
// time, every: seconds, see RING in data/raids.js. hurry: how many times as fast the wait goes by.
// One moment of a boss that is close to the squad and not dazed. Gives back 'start' when it starts to wind up, 'busy' while it does,
// 'hit' when the hit comes, and null in between. The winding up never gets shorter, so there is always time to stop it.
export function wind(boss, what, wait, { time, every }, dt, hurry = 1) {
  if (!boss[what]) {
    boss[wait] -= dt * hurry;
    if (boss[wait] > 0) return null;
    boss[what] = { left: time, all: time };
    return 'start';
  }
  boss[what].left -= dt;
  if (boss[what].left > 0) return 'busy';
  Object.assign(boss, { [what]: null, [wait]: every });
  return 'hit';
}

export function stopWind(boss, what, wait, { every, daze }) {
  Object.assign(boss, { [what]: null, [wait]: every, stunFor: Math.max(boss.stunFor, daze) });
}

export const windsUp = (monster) => !!(monster.ringing || monster.slamming);
