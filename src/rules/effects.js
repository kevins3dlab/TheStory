// Armor, cracks in it, the mark of the archer, the scent of a pet, and ice. rules/combat.js decides when they happen.
import { CHILL, CRACKS, FREEZE, FROG, HEX, HOLD, MARK, PIN, SHATTER, TOPPLE } from '../data/effects.js';
import { SPECIALS } from '../data/gear-lines.js';
import { TRICKS } from '../data/bosses.js';
import { PASSIVES } from '../data/passives.js';
import { MONSTERS } from '../data/monsters.js';
import { SHELL } from '../data/raids.js';
import { STAGGER } from '../data/stagger.js';
import { isDown } from './stagger.js';

// How a monster starts a fight. For the screen, all in seconds: heldFor: in a net, a boss too, which is only slower. frogFor: a frog, never a boss.
// weakFor: a boss that does less damage instead. slowFor: close to an Ice Lantern or in a swamp, slowBy: how much slower that makes it.
// pinnedFor: held down by the pet, a boss too, which is only slower. arrow: the Whistling Arrow in it, or null, see rules/combat.js.
// rings: under a normal monster, see Off Balance. toppledFor, toppledAll: how long it still lies there, and altogether. firmFor: nothing can hold it, see TOPPLE.
// chillRest: until gear can chill it again, see gearChill.
export const noEffects = () => ({ cracks: 0, cracksFor: 0, markedFor: 0, frozenFor: 0, chilledFor: 0, chillBurst: false, hexFor: 0, freezeRest: 0, scentFor: 0, poison: null, shell: null, openFor: 0, heldFor: 0, frogFor: 0, weakFor: 0, slowFor: 0, slowBy: 0, pinnedFor: 0, arrow: null, rings: 0, toppledFor: 0, toppledAll: 0, firmFor: 0, chillRest: 0 });

const fullArmor = (monster) => MONSTERS[monster.kind].armor ?? 0;
// The part of every hit that the armor takes away right now, with the shell of a raid boss if it wears one.
// past: goes right through that shell, as poison and bleeding do.
export function armorOf(monster, past = false) {
  const shell = past ? null : monster.shell;
  return Math.max(0, fullArmor(monster) + (shell ? SHELL.armor : 0) - monster.cracks * CRACKS.each * (shell ? SHELL.crackTimes : 1));
}

// A boss that lies open takes more, and one that is down too, and a normal monster that has toppled. They do not add up.
const helpless = (monster) => Math.max(monster.openFor > 0 ? SHELL.more : 0, isDown(monster) ? STAGGER.more : 0, isToppled(monster) ? TOPPLE.more : 0);

// What is left of a hit. The armor also holds back a part of the extra damage of the mark, and of a boss that lies open or is down.
// A boss that hides takes less, but not from poison and bleeding: those go past, as with the shell of a raid.
export const getsThrough = (monster, damage, past = false) =>
  damage * (1 + (monster.markedFor > 0 ? MARK.more : 0)) * (1 + helpless(monster)) * (!past && monster.hiding > 0 ? 1 - TRICKS.hide.less : 1) * (1 - armorOf(monster, past));

// Returns false if there is no armor to crack. One more crack than possible still starts the time again.
export function crack(monster, count) {
  if (!count || !fullArmor(monster)) return false;
  monster.cracks = Math.min(CRACKS.most, monster.cracks + count);
  monster.cracksFor = CRACKS.time;
  return true;
}

// The shell closes all cracks, so it has to be cracked from the start.
export function putOnShell(monster) {
  Object.assign(monster, { shell: { left: SHELL.time, all: SHELL.time }, openFor: 0, cracks: 0, cracksFor: 0 });
}

// After a crack: whether that is enough to break the shell.
export const breaksShell = (monster) => !!monster.shell && monster.cracks >= SHELL.breaks;

// The shell is broken, and the monster lies open for a while.
export function openShell(monster) {
  Object.assign(monster, { shell: null, openFor: SHELL.open });
}

export function mark(monster) {
  monster.markedFor = MARK.time;
}

// Doing it again only starts the time again.
export function hex(monster) {
  monster.hexFor = HEX.time;
}
// The part of its damage that a monster does right now.
export const forceOf = (monster) => 1 - Math.max(monster.hexFor > 0 ? HEX.less : 0, monster.weakFor > 0 ? FROG.less : 0);

// After it has toppled nothing takes hold of a monster for a moment. Never a boss.
export const standsFirm = (monster) => monster.firmFor > 0;
export function daze(monster, time) {
  if (!standsFirm(monster)) monster.stunFor = Math.max(monster.stunFor, time);
}
export const isToppled = (monster) => monster.toppledFor > 0;
// Returns false if no ring takes hold.
export function addRings(monster, count) {
  if (standsFirm(monster)) return false;
  monster.rings = Math.min(TOPPLE.rings, monster.rings + count);
  return true;
}
// It stands firm from now on, and for a while after everything that holds it already.
export function topple(monster) {
  const { time, rest } = TOPPLE;
  const held = Math.max(time, monster.stunFor, monster.frozenFor, monster.heldFor, monster.pinnedFor);
  Object.assign(monster, { rings: 0, toppledFor: time, toppledAll: time, firmFor: held + rest });
}

export const hold = (monster, time) => { if (!standsFirm(monster)) monster.heldFor = Math.max(monster.heldFor, time); };
export const cannotWalk = (monster) => monster.heldFor > 0 && !monster.boss;
export const isPinned = (monster) => monster.pinnedFor > 0 && !monster.boss;
export function makeFrog(monster, time) {
  const what = monster.boss ? 'weakFor' : 'frogFor';
  monster[what] = Math.max(monster[what], time);
}
// Again in every step while it is near, so it only has to last until the next one.
const NEAR = 0.1;
export function slowDown(monster, by) {
  if (!(monster.slowFor > 0 && monster.slowBy > by)) Object.assign(monster, { slowFor: NEAR, slowBy: by });
}

export function scent(monster) {
  monster.scentFor = PASSIVES.huntingTogether.time;
}
// Uses the scent up. Gives back how many times as hard the hit is.
export function follow(monster) {
  if (!(monster.scentFor > 0)) return 1;
  monster.scentFor = 0;
  return 1 + PASSIVES.huntingTogether.more;
}

export const onIce = (monster) => monster.frozenFor > 0 || monster.chilledFor > 0;
// Chilled by the Frost line of somebody's gear. Real ice always brings a rest with it, this chill never does: it must not keep a skill from working.
const gearChilled = (monster) => monster.chilledFor > 0 && !(monster.freezeRest > 0);
// Normal monsters too. Not on ice, nor while a monster rests from it. Returns false if it does nothing.
export function gearChill(monster) {
  if (onIce(monster) || standsFirm(monster) || monster.freezeRest > 0 || monster.chillRest > 0) return false;
  const { time, rest } = SPECIALS.frost;
  Object.assign(monster, { chilledFor: time, chillBurst: false, chillRest: time + rest });
  return true;
}
// Whether ice does something to it that it does not have already.
export const iceTakes = (monster) => (!onIce(monster) || gearChilled(monster)) && !standsFirm(monster) && !(monster.freezeRest > 0);

// Whole ice around a normal monster, which also dazes it. A boss only gets slower. Doing it again renews both.
// Whoever has thawed cannot be frozen or chilled again for a short time. That is counted from the end of the full time, also if the ice burst earlier.
// chill: how long a boss is slower.
export function freeze(monster, chill = CHILL.time) {
  if (standsFirm(monster) || (monster.freezeRest > 0 && !onIce(monster))) return monster;
  const longer = gearChilled(monster) ? SPECIALS.frost.longer : 1;
  if (monster.boss) { // a short chill never cuts a longer one
    const left = Math.max(monster.chilledFor, chill * longer);
    return Object.assign(monster, { chilledFor: left, chillBurst: false, freezeRest: left + CHILL.rest });
  }
  const time = FREEZE.time * longer;
  return Object.assign(monster, { frozenFor: time, freezeRest: time + FREEZE.rest, stunFor: Math.max(monster.stunFor, time) });
}

// How fast it walks and attacks. Slows do not add up.
export const paceOf = (monster) => 1 - Math.max(monster.chilledFor > 0 ? CHILL.slower : 0, monster.slowFor > 0 ? monster.slowBy : 0, monster.boss && monster.heldFor > 0 ? HOLD.slower : 0, monster.boss && monster.pinnedFor > 0 ? PIN.slower : 0);

// Breaks the ice of the monsters that one hit reached. The daze stays. Gives back whose ice burst, and who is hurt by it:
// a Map from monster to the part of the hit. Nobody is in it twice, so many blocks of ice together do not hurt more than one.
// A boss that is hurt by the ice of somebody else keeps the burst of its own chill for later.
export function shatter(hit, monsters) {
  const burst = hit.filter((m) => m.frozenFor > 0);
  const hurt = new Map(monsters.filter((m) => burst.some((ice) => Math.abs(ice.x - m.x) <= SHATTER.reach)).map((m) => [m, SHATTER.share]));
  for (const ice of burst) ice.frozenFor = 0;
  for (const boss of hit.filter((m) => m.chilledFor > 0 && !m.chillBurst && !hurt.has(m))) {
    boss.chillBurst = true;
    burst.push(boss);
    hurt.set(boss, SHATTER.boss);
  }
  return { burst, hurt };
}

export function fadeEffects(monster, dt) {
  monster.frozenFor = Math.max(0, monster.frozenFor - dt);
  monster.chilledFor = Math.max(0, monster.chilledFor - dt);
  monster.markedFor = Math.max(0, monster.markedFor - dt);
  monster.hexFor = Math.max(0, monster.hexFor - dt);
  monster.freezeRest = Math.max(0, monster.freezeRest - dt);
  monster.scentFor = Math.max(0, monster.scentFor - dt);
  monster.cracksFor = Math.max(0, monster.cracksFor - dt);
  monster.openFor = Math.max(0, monster.openFor - dt);
  for (const time of ['heldFor', 'frogFor', 'weakFor', 'slowFor', 'pinnedFor', 'toppledFor', 'firmFor', 'chillRest']) monster[time] = Math.max(0, monster[time] - dt);
  if (monster.shell && (monster.shell.left -= dt) <= 0) monster.shell = null;
  if (!monster.cracksFor) monster.cracks = 0;
}
