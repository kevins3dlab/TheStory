// Helpers who fight along for a while. Numbers and names only. The rules are in rules/helpers.js.
// hp, atk: parts of the max HP and attack of whoever calls them, gear included.
// attackEvery: seconds between two blows. range: how far away it can strike. speed: how fast it runs to its place.
// time: seconds until it leaves by itself.
// stays: a pet. It is there from the start of a stage, never leaves, and does not count below. back: seconds until it returns after a fall.
// bursts: when it goes, it leaves this many poisons on every monster within reach.
// scents: its bites leave a scent, see Hunting Together in passives.js.
export const HELPERS = {
  toadling: { name: 'Toadling', hp: 0.85, atk: 0.4, attackEvery: 1.2, range: 36, speed: 190, time: 12, bursts: { poison: 2, reach: 80 } },
  croaker: { name: 'Old Croaker', hp: 1.6, atk: 0.6, attackEvery: 1.6, range: 60, speed: 130, time: 10 },
  badger: { name: 'Burr', hp: 1.1, atk: 0.4, attackEvery: 1.4, range: 75, speed: 210, stays: true, back: 10, scents: true },
};
// All of them together without the pets, so a phone screen stays readable. One more sends the oldest away.
export const MOST_HELPERS = 3;
// How far in front of the first hero the first helper walks, how much room each one takes, and how far ahead they run to a monster.
export const HELPER_PLACE = { ahead: 60, room: 26, leash: 170 };
