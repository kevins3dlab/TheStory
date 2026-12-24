// Every skill, grouped by class. Numbers and names only.
// kind:   strike  - hits the nearest monster (hits: how many times)
//         area    - hits every monster within radius of the target
//         heal    - heals the most hurt hero (self: only the caster)
//         healAll - heals every standing hero
//         guard   - caster takes less damage for a while
// power:  damage, as a multiple of the hero's attack
// amount: part of max HP healed, or part of damage blocked
// below:  only heal when somebody is under this part of their HP
// stun:   seconds the monster is dazed
// crit:   always a critical hit
// cost:   part of max HP the caster pays for it. Never the last HP: without enough the skill waits
// above:  by itself it only goes off with more than this part of HP. A tap does not mind
// speed:  how fast it flies, for skills that should be slower than a normal shot
export const SKILLS = {
  heavySwing: { cls: 'fighter', name: 'Heavy Swing', level: 1, cd: 4, kind: 'strike', power: 2, about: 'One big hit.' },
  shieldBump: { cls: 'fighter', name: 'Shield Bump', level: 3, cd: 8, kind: 'strike', power: 1.2, stun: 1.2, about: 'A bonk that dazes.' },
  standFirm: { cls: 'fighter', name: 'Stand Firm', level: 6, cd: 12, kind: 'guard', amount: 0.5, time: 4, about: 'Take half damage for 4 seconds.' },
  wideSweep: { cls: 'fighter', name: 'Wide Sweep', level: 12, cd: 7, kind: 'area', power: 1.8, radius: 90, about: 'Hits everything nearby.' },
  secondWind: { cls: 'fighter', name: 'Second Wind', level: 20, cd: 16, kind: 'heal', self: true, amount: 0.35, below: 0.5, about: 'Heals the fighter when badly hurt.' },
  groundShaker: { cls: 'fighter', name: 'Ground Shaker', level: 30, cd: 14, kind: 'area', power: 3.5, radius: 140, stun: 0.8, about: 'Shakes and dazes a whole group.' },

  emberToss: { cls: 'mage', name: 'Ember Toss', level: 1, cd: 5, kind: 'strike', power: 2.2, speed: 430, about: 'A hot little fireball.' },
  warmGlow: { cls: 'mage', name: 'Warm Glow', level: 1, cd: 6, kind: 'heal', amount: 0.2, below: 0.7, about: 'Heals whoever is most hurt.' },
  sparkRing: { cls: 'mage', name: 'Spark Ring', level: 6, cd: 8, kind: 'area', power: 1.6, radius: 80, about: 'Sparks hit a small group.' },
  lanternCircle: { cls: 'mage', name: 'Lantern Circle', level: 12, cd: 14, kind: 'healAll', amount: 0.18, below: 0.65, about: 'Heals the whole squad.' },
  frostNap: { cls: 'mage', name: 'Frost Nap', level: 20, cd: 15, kind: 'area', power: 1, radius: 110, stun: 2, about: 'Chills a group to sleep.' },
  fallingStar: { cls: 'mage', name: 'Falling Star', level: 30, cd: 16, kind: 'area', power: 4.5, radius: 130, speed: 260, about: 'Drops a star on a group.' },

  twinArrows: { cls: 'archer', name: 'Twin Arrows', level: 1, cd: 4, kind: 'strike', power: 1.1, hits: 2, about: 'Two quick arrows.' },
  longShot: { cls: 'archer', name: 'Long Shot', level: 3, cd: 7, kind: 'strike', power: 2.6, about: 'One careful, strong arrow.' },
  arrowRain: { cls: 'archer', name: 'Arrow Rain', level: 8, cd: 9, kind: 'area', power: 1.5, radius: 100, speed: 420, about: 'Arrows fall on a group.' },
  pinningShot: { cls: 'archer', name: 'Pinning Shot', level: 14, cd: 10, kind: 'strike', power: 1.4, stun: 1.5, about: 'Sticks a monster in place.' },
  fireflyVolley: { cls: 'archer', name: 'Firefly Volley', level: 22, cd: 11, kind: 'strike', power: 0.8, hits: 5, about: 'Five glowing arrows.' },
  moonArrow: { cls: 'archer', name: 'Moon Arrow', level: 32, cd: 16, kind: 'strike', power: 6, speed: 460, about: 'An arrow of moonlight.' },

  quickCuts: { cls: 'rogue', name: 'Quick Cuts', level: 1, cd: 4, kind: 'strike', power: 0.9, hits: 2, about: 'Two fast cuts.' },
  weakSpot: { cls: 'rogue', name: 'Weak Spot', level: 3, cd: 8, kind: 'strike', power: 1.6, crit: true, about: 'One hit that is always critical.' },
  smokeCloak: { cls: 'rogue', name: 'Smoke Cloak', level: 6, cd: 12, kind: 'guard', amount: 0.6, time: 3, about: 'Take 60% less damage for 3 seconds.' },
  bladeSpin: { cls: 'rogue', name: 'Blade Spin', level: 12, cd: 8, kind: 'area', power: 1.4, radius: 80, about: 'Hits everything nearby.' },
  flurry: { cls: 'rogue', name: 'Flurry', level: 20, cd: 12, kind: 'strike', power: 0.8, hits: 5, about: 'Five cuts in a row, each can be critical.' },
  lightsOut: { cls: 'rogue', name: 'Lights Out', level: 30, cd: 16, kind: 'strike', power: 3.5, crit: true, about: 'One huge hit, always critical.' },

  bigChop: { cls: 'berserker', name: 'Big Chop', level: 1, cd: 5, kind: 'strike', power: 2.4, about: 'One very heavy hit.' },
  wildSwing: { cls: 'berserker', name: 'Wild Swing', level: 3, cd: 8, kind: 'area', power: 1.4, radius: 80, about: 'Hits a small group.' },
  hotSoup: { cls: 'berserker', name: 'Hot Soup', level: 8, cd: 14, kind: 'heal', self: true, amount: 0.25, below: 0.4, about: 'Heals the berserker when badly hurt.' },
  roar: { cls: 'berserker', name: 'Roar', level: 12, cd: 12, kind: 'area', power: 1, radius: 100, stun: 1.2, about: 'Hurts and dazes everything nearby.' },
  recklessBlow: { cls: 'berserker', name: 'Reckless Blow', level: 20, cd: 12, kind: 'strike', power: 4, cost: 0.12, above: 0.3, about: 'A giant hit that costs 12% of max HP, but never the last of it.' },
  redStorm: { cls: 'berserker', name: 'Red Storm', level: 30, cd: 16, kind: 'area', power: 3.6, radius: 120, about: 'Spins through a whole group.' },
};
