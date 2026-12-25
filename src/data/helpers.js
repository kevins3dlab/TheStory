// Helpers who fight along for a while. Numbers and names only. The rules are in rules/helpers.js.
// hp, atk: parts of the max HP and attack of whoever calls them, gear included.
// attackEvery: seconds between two blows. range: how far away it can strike. speed: how fast it runs to its place.
// time: seconds until it leaves by itself.
export const HELPERS = {
  toadling: { name: 'Toadling', hp: 0.7, atk: 0.4, attackEvery: 1.2, range: 36, speed: 190, time: 12 },
  croaker: { name: 'Old Croaker', hp: 1.3, atk: 0.6, attackEvery: 1.6, range: 60, speed: 130, time: 10 },
};
// All of them together, so a phone screen stays readable. One more sends the oldest away.
export const MOST_HELPERS = 3;
// How far in front of the first hero the first helper walks, how much room each one takes, and how far ahead they run to a monster.
export const HELPER_PLACE = { ahead: 60, room: 26, leash: 170 };
