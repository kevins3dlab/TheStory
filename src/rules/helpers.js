// Helpers: who fights along for a while, or always as the pet of a hero, where they stand and when they strike. rules/combat.js does the hits and tells the screen.
// They are not heroes: nothing here gives EXP, gear or healing. Nothing here knows the witch either, so others can call helpers too.
import { HELPERS, HELPER_PLACE, MOST_HELPERS } from '../data/helpers.js';

// owner: a class. stats: the maxHp and atk of whoever calls. venom: what one poison of the owner does in a second, or 0.
// The numbers are taken when it is called, so it also fights on when its owner has fallen.
// stays: a pet, which never runs out of time. luresFor: seconds in which monsters that can reach it go for it.
// holds: the id of the monster that a pet holds down, or null. Meanwhile it strikes every bitesEvery seconds.
export function newHelper(id, kind, owner, { maxHp, atk }, x, dir, venom = 0) {
  const { hp, atk: part, time = Infinity, stays = false } = HELPERS[kind];
  const own = Math.max(1, Math.round(maxHp * hp));
  return { id, kind, owner, x, dir, hp: own, maxHp: own, atk: atk * part, venom, left: time, stays, luresFor: 0, holds: null, attackIn: 0.3, moving: false };
}

// The numbers of a pet follow those of its hero. It keeps the part of its HP, so changing gear never heals or hurts it.
export function refit(helper, { maxHp, atk }) {
  const { hp, atk: part } = HELPERS[helper.kind];
  const own = Math.max(1, Math.round(maxHp * hp));
  Object.assign(helper, { hp: (helper.hp / helper.maxHp) * own, maxHp: own, atk: atk * part });
}

// Splits them into who stays and who has to make room, the oldest first. Pets do not count and never go.
export const makeRoom = (helpers) => {
  const called = helpers.filter((helper) => !helper.stays);
  const go = called.slice(0, Math.max(0, called.length - MOST_HELPERS));
  return { stay: helpers.filter((helper) => !go.includes(helper)), go };
};

// One step of one helper. target: the closest monster, or null. front: where the first hero stands. place: 0 for the helper in front.
// Close to the squad they run to the monster, also back to one that got past them. Without one they walk in front of the heroes.
// Returns true when it strikes the target now.
export function helperActs(helper, target, front, place, dt) {
  const { attackEvery, range, speed } = HELPERS[helper.kind];
  const { ahead, room, leash } = HELPER_PLACE;
  helper.left -= dt;
  helper.attackIn -= dt;
  helper.luresFor = Math.max(0, helper.luresFor - dt);
  const hunts = !!target && Math.abs(target.x - front) <= leash;
  const inReach = !!target && Math.abs(target.x - helper.x) <= range + place * room; // the ones behind strike past the first
  const way = (hunts ? target.x : front + ahead - place * room) - helper.x;
  helper.moving = !inReach && Math.abs(way) > 0.01 && (hunts || way > 0); // whoever is too far ahead waits for the squad
  if (helper.moving) {
    helper.dir = Math.sign(way);
    helper.x += helper.dir * Math.min(speed * dt, Math.abs(way));
  }
  if (!inReach) return false;
  if (target.x !== helper.x) helper.dir = Math.sign(target.x - helper.x);
  if (helper.attackIn > 0) return false;
  helper.attackIn = helper.holds ? helper.bitesEvery : attackEvery;
  return true;
}
