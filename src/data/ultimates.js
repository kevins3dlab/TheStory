// The ultimate of each class: one huge moment that everybody waits for. Numbers and names only. The rules are in rules/ultimates.js.
// It is not a skill: it has its own button and never takes a place on the skill bar. Nothing of it is saved.
// ULTIMATE is for all of them. How it fills is in CHARGE. reach: how far from the hero it finds monsters.
//   group: on Auto it goes off for this many monsters, or for a boss. worth: and only while the HP of all of them together are at least
//   this many times the hero's attack, so none is spent on a nearly beaten rest.
//   almost: with the stagger bar of the boss this full, or while the boss hides, Auto waits for a better moment, but never longer than hold seconds.
// For each one:
// time:   seconds that all of it takes. Until then nobody can hurt or stop the hero.
// first, every, count: when the first blow lands, seconds between two blows, and how many there are.
// power:  damage of one blow, as a multiple of the hero's attack. stagger: what one blow adds to the stagger bar of a boss, instead of
//         what a daze, ice and cracks add otherwise. Damage counts for the bar as always.
// radius: such a blow hits everything this close. Without it a blow hits one monster, and all blows are shared between those who are there,
//         so a single monster or boss gets every one of them.
// last:   one more blow at the end, at this second. each: its power counts once for each blow that monster has had.
// stun, cracks, shatters, freeze, chill, onIce, poison, crit, rings, wounds: as in skills.js.
// letsOut: also lets out what Stand Firm has stored, this far around. more: a marked or cracked monster is chosen this many times as often.
// light:  heals this part of max HP every second, for the whole squad, for time seconds after the last blow.
// marks:  marks everything in reach at the start. calls: helpers that come at the end.
// rides:  the pet is a part of it, so it does nothing else and cannot be hurt. past: how far it runs past the last monster on each side.
// fury:   the hero goes on fighting meanwhile, can be hurt, but never falls. faster: attacks. rage: extra damage with all HP missing, evenly less with more HP.
// verse:  when the blow has landed, all chants sound at once for time seconds, and the ultimates of the others fill by this much more every second.
export const ULTIMATE = { reach: 320, group: 3, worth: 8, almost: 0.8, hold: 4 };

// The bar of the ultimate fills by fighting. 1 is a full bar. It counts what a hero does and never how much damage it was, so better gear does not fill it faster, only a line that says so.
// slow: seconds that it takes without doing anything but standing in the fight. skill: for each skill used. kill: for each beaten monster, for everybody.
// big: for everybody who stands, when a boss is knocked down or its big moment is stopped, see isBig in rules/ultimates.js.
// most: what a hero can earn in a second with everything but the big moments, and saved: for how many seconds of that there is room at once.
//   So a crowd never fills it in a moment.
// jobs: what a class earns for doing its own job.
export const CHARGE = {
  slow: 80, skill: 0.008, kill: 0.004, big: 0.08, most: 0.016, saved: 3,
  jobs: {
    fighter: { hurt: 0.004, block: 0.008 }, // is hit, and the hit lands on the shield
    rogue: { crit: 0.003, bleed: 0.001 }, // a critical hit, and every second that a monster bleeds
    mage: { mend: 0.01, burst: 0.02 }, // a hero healed by a skill, and ice that bursts
    archer: { marked: 0.0025 }, // hits a marked monster
    berserker: { rage: 0.018 }, // in a second with all HP missing, evenly less with more HP
    witch: { poison: 0.0015 }, // every second that a monster is poisoned
    hunter: { trap: 0.03, bite: 0.008 }, // a trap closes, and Burr bites
    monk: { ring: 0.008, topple: 0.012 }, // each ring, also on a boss, and each monster that topples
    chanter: { beat: 0.003, rhythm: 0.02 }, // each beat of anybody, and each full Rhythm
  },
};

export const ULTIMATES = {
  skyfallSlam: { cls: 'fighter', name: 'Skyfall Slam', level: 15, time: 1.3, first: 0.8, every: 1, count: 1, power: 23, radius: 200, stagger: 0.25, stun: 2, cracks: 3, letsOut: 200, about: 'Leaps into the sky and lands on a sword of light: 23x damage, a 2s daze and 3 cracks for everything close by. Lets out what Stand Firm has stored.' },
  thousandShadows: { cls: 'rogue', name: 'Thousand Shadows', level: 15, time: 2.2, first: 0.15, every: 0.16, count: 10, power: 2.6, wounds: 1, stagger: 0.02, more: 2, last: { at: 1.9, each: true, power: 1.4, stagger: 0.05 }, about: 'Ten cuts for 2.6x each, and every one opens a bleeding wound. All ten on a monster that is alone. At the end every cut lights up again for 1.4x.' },
  greatLantern: { cls: 'mage', name: 'The Great Lantern', level: 15, time: 1.6, first: 1.1, every: 1, count: 1, power: 21, radius: 170, stagger: 0.25, shatters: true, light: { part: 0.05, time: 5 }, about: 'A huge lantern falls on a group for 21x damage and bursts ice. Its light then heals the whole squad: 5% of max HP a second for 5s.' },
  moonfall: { cls: 'archer', name: 'Moonfall', level: 15, time: 3.1, first: 0.3, every: 0.2, count: 14, power: 1.9, stagger: 0.018, marks: true, about: 'Marks everything, then 14 arrows of light fall for 1.9x each, on marked monsters first. A single one gets all of them.' },
  bloodMoon: { cls: 'berserker', name: 'Blood Moon', level: 15, time: 8.3, first: 0, every: 1, count: 0, last: { at: 8, power: 15, radius: 130, stagger: 0.25 }, fury: { faster: 0.6, rage: 0.6 }, about: '8s of rage: 60% faster attacks, up to 60% more damage the more HP is missing, and no falling. Ends with one blow for 15x.' },
  frogRain: { cls: 'witch', name: 'Frog Rain', level: 15, time: 2.8, first: 0.2, every: 0.19, count: 12, power: 1.8, stagger: 0.012, poison: 1, last: { at: 2.5, power: 14, radius: 150, stagger: 0.1, poison: 2 }, calls: { helper: 'toadling', count: 2 }, about: '12 frogs fall for 1.8x and 1 poison each, all on one if it is alone. The last one is far too big: 14x for a whole group. Two toadlings stay.' },
  greatBadger: { cls: 'hunter', name: 'The Great Badger', level: 15, time: 2.5, first: 0.4, every: 0.45, count: 5, power: 5, radius: 320, stagger: 0.05, freeze: true, chill: 3, onIce: 0.3, rides: true, past: 90, about: 'Burr grows huge, and both run through everything 5 times for 5x each, also through a single boss. Freezes, and does 30% more on ice.' },
  stormOfFists: { cls: 'monk', name: 'Storm of Fists', level: 15, time: 2.8, first: 0.25, every: 0.15, count: 12, power: 1.7, stagger: 0.015, rings: 1, last: { at: 2.3, power: 12, radius: 150, stagger: 0.15, rings: 1 }, about: '12 blows for 1.7x and 1 ring each, all on one if it is alone. The last is an uppercut: 12x for a whole group.' },
  lastVerse: { cls: 'chanter', name: 'The Last Verse', level: 15, time: 1.4, first: 0.9, every: 1, count: 1, power: 8, radius: 200, stagger: 0.25, verse: { time: 8, fills: 0.01 }, about: 'A wave of sound for 8x damage. Then all three chants at once for 8s, and the ultimates of the others fill faster.' },
};
