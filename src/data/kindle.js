// The gear level: every item has a row of lanterns, and each lit one makes its own stat stronger. Numbers and names only.
// An item with lanterns has lit: from 1 to MOST. Without it none is lit. The rules are in rules/kindle.js.
export const LANTERNS = {
  most: 10,
  power: 0.04, // each one adds this part of the own stat of the item. The lines stay as they are
  two: 0.1, // how often two light up at once
  back: 0.5, // the part of their gold and oil that comes back when the item is dismantled
  glow: 5, // from here on the weapon glows in a fight
  shines: 10, // and here it shines brightly, with small stars
};
// Minutes of farming that the next lantern costs. The first number is for +1.
export const MINUTES = [1, 1, 2, 3, 5, 7, 10, 14, 19, 28];
// Gold of one minute, for each tier of an item. Measured with a squad that dismantles everything it finds.
export const MINUTE_GOLD = [500, 1000, 2000, 6000, 18000, 100000, 380000, 1800000];
// boss: for clearing a stage. raid: with the full reward of a boss raid. next: what each lantern costs, like MINUTES. gift: for everybody who played before there was any.
export const OIL = { name: 'Lamp oil', boss: 1, raid: 5, next: [0, 0, 0, 0, 0, 3, 4, 6, 8, 12], gift: 20 };
