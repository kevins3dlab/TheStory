// Every skill for the skill bar, grouped by class. Numbers and names only. Every class has one from level 1.
// kind:   strike  - hits the nearest monster (hits: how many times)
//         area    - hits every monster within radius of the target
//         heal    - heals the most hurt hero (self: only the caster)
//         healAll - heals every standing hero
//         guard   - caster takes less damage for a while
//         call    - helpers come (helper: which one in helpers.js, count: how many). With radius it lands on a group and hits it with power
//         boil    - the poison of the target goes off at once: as much as in this many seconds. stays: the part that stays, rounded down.
//                   from: by itself only with this many poisons. A tap does not mind
//         trap    - lies on the ground for time seconds, up to before in front of the closest monster. The first monster that comes
//                   within step of it sets it off, for everything within radius. One at a time
//         field   - lies on the road or hangs over it for time seconds at the closest monster and hits everything within radius with power,
//                   every second or every so many seconds. Without power it does not
//         pet     - the pet of the caster jumps on the strongest monster within reach and hits it with power. For lures seconds
//                   monsters that can reach the pet go for it. A pet that is away comes back instead
// power:  damage, as a multiple of the hero's attack
// amount: part of max HP healed, or part of damage blocked
// below:  only heal when somebody is under this part of their HP
// stun:   seconds the monster is dazed
// crit:   always a critical hit
// cost:   part of max HP the caster pays for it. Never the last HP: without enough the skill waits
// above:  by itself it only goes off with more than this part of HP. A tap does not mind
// feast:  part of max HP the caster gets back, once for each use. With below it only goes off by itself under that part of HP.
//         A tap does not mind
// speed:  how fast it flies, for skills that should be slower than a normal shot
// cracks: how many cracks it makes in the armor of a monster. mark: the monster takes more damage for a while.
// freeze: turns monsters to ice, and a boss gets slower. By itself such a skill waits until ice does something, see worthIce in combat.js.
//         chill: seconds a boss is chilled, if not as long as usual. shatters: bursts that ice. For all four see effects.js
// onIce:  how much more damage it does to a frozen or chilled monster
// hex:    the monster does less damage for a while, see effects.js
// What works together, see also rules/pairs.js:
// stores: a guard keeps the damage it held back, up to this part of max HP, for keeps seconds after the last of it.
// back:   how much damage each stored HP does when it is let out
// wave:   lets that out as a shock wave, this far around the caster. By itself it waits until the guard is over
// seeks:  goes for marked monsters first
// pull:   how far it pulls normal monsters towards the caster. A boss stands firm
// turns:  goes on spinning, one more turn every seconds with this power each. most: how many with all HP missing, evenly less with more HP.
//         always: all of them, however much HP is missing
// ambush: the next hit of the caster is critical and opens this many wounds, see Open Wounds in passives.js
// solid:  seconds the shadow of the caster is solid, see Shadow Twin in passives.js
// poison: how many poisons each hit adds. Every other hit of the witch adds one, see Slow Venom in passives.js
// Since level 16:
// far:    finds its target this far away, not only as far as the hero can strike
// group:  by itself it waits for this many monsters within radius, or for a boss
// flies:  what a hero throws who otherwise only strikes close up
// bounces: goes on to count more monsters, each within reach of the one before, to whoever was hit least. So a single one gets every hit,
//         again after wait seconds. cracks: the most it makes in one monster
// slow:   how much slower a monster is near a field. bossSlow: the same for a boss. Of several slows only the strongest counts
// holds:  seconds a monster cannot walk. It still hits whoever is in reach. A boss is slower instead, see HOLD in effects.js
// wounds: each hit opens this many wounds, also without being critical, see Open Wounds in passives.js
// cuts:   each hit opens a wound in everybody it reaches, which does this part of the damage again until it closes. In a raid on a camp at once
// leaps:  the hero jumps into the middle of the group, but never back, never past a boss and never off the screen
// frog:   seconds. Aims at the strongest normal monster and turns it into a frog, or weakens a boss, see FROG in effects.js
// gathers: pulls normal monsters together, onto a trap this close to where it lands, or to the middle of the group
// stagger: what it adds to the stagger bar of a boss, if it does not daze, chill or crack. As much as one daze for a hold, a frog or a pull
// Since level 26:
// worth:  by itself only while the monsters there have at least this many times the hero's attack in HP, so nothing is spent on a nearly beaten rest
// ram:    the one hit when a field is set up, with a power and a radius of its own. before: it stands this far in front of the monster
// shelters: the part of every hit that friends within radius do not take. Of this and a guard only the stronger counts
// sticks: the arrow stays in the strongest monster in reach, a boss first, for time seconds and collects this share of all that monster loses,
//         at most so many times the hero's attack. Then it blows up within radius, with power and what it has collected. Earlier if the monster falls
// trades: the hero runs through the group to the other side and back at once, past the last monster by this much, and never past a boss.
// twin:   the shadow repeats this much of the hit, instead of its usual share, see Shadow Twin in passives.js
// oath:   for time seconds the hero attacks this much faster, and only the own hits heal. Shields still work
// pins:   the pet holds the monster for this many seconds and bites it every so many. It can neither walk nor hit. A boss is slower instead, see PIN in effects.js
// Of the monk:
// rings:  how many rings each hit adds, see Off Balance in passives.js. topples: those with at least this many topple at once
// both:   heals the caster and the most hurt friend
// crowd:  heals this much more for each monster within reach, at most for so many. boss: as many as a boss counts for
// rains:  goes on for time seconds after it lands, with this power every so many seconds, and walks to a marked monster within reach at this pace
// backs:  the part of the damage on the way back of what flies out and returns
// critsAdd: every critical hit adds one more, up to so many
// spree:  if it beats its monster it is ready again at once, up to so many times in a row
// deepens: the wounds of a bleeding monster bleed this much more, once for each wound
// Three more kinds: flight - flies through everybody up to far away, never past a boss, hits each once and is back at once. dodges: seconds nothing hits the caster
//         echo    - one hit on the closest monster, and the same for everybody up to reach behind it. ring: more damage for each ring. boss: as many rings a boss counts for
//         counter - for time seconds every hit on the caster does nothing and is answered with power and rings
// Of the Chanter, see also CHANTS in passives.js:
// chants: what each chant that sounds adds to the skill. shield: part of max HP, for the friend in front
// fullHits: how many hits it has during a full Rhythm
// Five more kinds: tune   - the next chant begins, and the old one goes on for old seconds
//         encore - the friend's skill with the longest wait is ready again. least: by itself only if that wait is at least this long
//         fans   - fly through everybody up to far away and back, a hit each way, and each way that hits is a beat. out, back: seconds until each hits
//         bell   - hangs over the strongest monster in reach for time seconds. Every skill of the squad rings it: power for everybody within radius
//         voice  - for time seconds every critical hit of the squad does this share again. luck: more chance of critical hits meanwhile, for everybody
export const SKILLS = {
  shieldBump: { cls: 'fighter', name: 'Shield Bump', level: 1, cd: 8, kind: 'strike', power: 1.2, stun: 1.2, cracks: 2, about: 'Dazes for 1.2s and makes 2 cracks. Bosses have 25% armor or more. Each crack removes 5% for 10s, up to 5 cracks.' },
  standFirm: { cls: 'fighter', name: 'Stand Firm', level: 6, cd: 12, kind: 'guard', amount: 0.5, time: 4, stores: 0.25, keeps: 8, back: 2, about: 'Take half damage for 4s and store the rest for 8s, up to 25% of max HP. Wide Sweep or Ground Shaker lets it out, doubled.' },
  wideSweep: { cls: 'fighter', name: 'Wide Sweep', level: 12, cd: 7, kind: 'area', power: 1.8, radius: 90, wave: 150, about: 'Hits everything nearby. Lets out what Stand Firm has stored as a shock wave.' },
  shieldThrow: { cls: 'fighter', name: 'Shield Throw', level: 16, cd: 10, kind: 'strike', power: 1, cracks: 1, far: 200, flies: 'shield', speed: 480, bounces: { count: 2, reach: 140, cracks: 2, wait: 0.25 }, about: 'The shield hits 3 monsters close together, 1 crack each. A single one is hit 3 times and gets 2 cracks.' },
  secondWind: { cls: 'fighter', name: 'Second Wind', level: 20, cd: 16, kind: 'heal', self: true, amount: 0.35, below: 0.5, crowd: { each: 0.05, most: 4, boss: 3, reach: 130 }, about: 'Heals the fighter by 35% of max HP when badly hurt, and 5% more for each monster close by, up to 4. A boss counts as 3.' },
  lanternBanner: { cls: 'fighter', name: 'Lantern Banner', level: 26, cd: 16, kind: 'field', radius: 200, time: 8, before: 40, shelters: 0.25, ram: { power: 2.2, radius: 120 }, stagger: 0.1, group: 3, worth: 25, about: 'Rams a banner into the ground and hurts everything around it. For 8s friends near it take 25% less damage.' },
  groundShaker: { cls: 'fighter', name: 'Ground Shaker', level: 30, cd: 14, kind: 'area', power: 3.5, radius: 140, stun: 0.8, wave: 150, about: 'Shakes and dazes a whole group. Lets out what Stand Firm has stored as a shock wave.' },

  warmGlow: { cls: 'mage', name: 'Warm Glow', level: 1, cd: 6, kind: 'heal', amount: 0.2, below: 0.7, about: 'Heals whoever is most hurt.' },
  sparkRing: { cls: 'mage', name: 'Spark Ring', level: 6, cd: 6, kind: 'area', power: 1.6, radius: 80, shatters: true, about: 'Sparks hit a small group. Bursts ice: 100% of the hit again for everything close by. A chilled boss takes it too.' },
  frostNap: { cls: 'mage', name: 'Frost Nap', level: 12, cd: 12, kind: 'area', power: 1, radius: 110, freeze: true, about: 'Freezes a group for 3s. A boss is chilled: 40% slower for 8s. Spark Ring and other big hits burst the ice.' },
  iceLantern: { cls: 'mage', name: 'Ice Lantern', level: 16, cd: 14, kind: 'field', power: 0.25, radius: 120, time: 8, slow: 0.3, bossSlow: 0.12, stagger: 0.02, group: 2, about: 'Hangs over the road for 8s. Monsters near it are 30% slower, a boss 12%, and it hurts them every second.' },
  lanternCircle: { cls: 'mage', name: 'Lantern Circle', level: 20, cd: 14, kind: 'healAll', amount: 0.18, below: 0.65, about: 'Heals the whole squad.' },
  emberRain: { cls: 'mage', name: 'Ember Rain', level: 26, cd: 14, kind: 'field', power: 0.6, radius: 100, time: 5, every: 0.5, group: 2, worth: 15, about: 'Embers fall on a group for 5s. The ground burns and hurts twice a second. It does not melt ice.' },
  fallingStar: { cls: 'mage', name: 'Falling Star', level: 30, cd: 16, kind: 'area', power: 4.5, radius: 130, speed: 260, shatters: true, about: 'Drops a star on a group. Bursts ice: 100% of the hit again for everything close by.' },

  longShot: { cls: 'archer', name: 'Long Shot', level: 1, cd: 7, kind: 'strike', power: 2.6, shatters: true, about: 'One careful, strong arrow. Bursts ice: 100% of the hit again for everything close by.' },
  pinningShot: { cls: 'archer', name: 'Pinning Shot', level: 8, cd: 10, kind: 'strike', power: 1.4, stun: 1.5, mark: true, about: 'Dazes for 1.5s and marks the monster: it takes 20% more damage from everybody for 8s. When it falls, the mark jumps on.' },
  arrowRain: { cls: 'archer', name: 'Arrow Rain', level: 14, cd: 9, kind: 'area', power: 1.5, radius: 100, speed: 420, rains: { time: 3, every: 0.6, power: 0.3, pace: 140, reach: 260 }, about: 'Arrows fall on a group and keep falling for 3s, 0.3x every 0.6s. The rain follows the marked monster.' },
  netArrow: { cls: 'archer', name: 'Net Arrow', level: 16, cd: 13, kind: 'area', power: 1.5, radius: 85, speed: 460, holds: 2.5, stagger: 0.25, group: 2, about: 'A net holds a small group in place for 2.5s. They still hit whoever is close. A boss is 25% slower instead.' },
  fireflyVolley: { cls: 'archer', name: 'Firefly Volley', level: 22, cd: 11, kind: 'strike', power: 0.8, hits: 5, seeks: true, about: 'Five glowing arrows. They fly to a marked monster first, see Pinning Shot.' },
  whistlingArrow: { cls: 'archer', name: 'Whistling Arrow', level: 26, cd: 14, kind: 'strike', power: 0.6, speed: 460, sticks: { time: 3, share: 0.25, most: 8, power: 1.4, radius: 90 }, worth: 10, about: 'Sticks in the strongest monster and collects 25% of all damage to it, up to 8x attack. After 3s it blows up with all of it.' },
  moonArrow: { cls: 'archer', name: 'Moon Arrow', level: 32, cd: 16, kind: 'fans', power: 6, stagger: 0.1, far: 300, out: 0.4, back: 0.95, backs: 0.5, about: 'An arrow of moonlight flies through everybody ahead for 6x damage and comes back for half of it.' },

  weakSpot: { cls: 'rogue', name: 'Weak Spot', level: 1, cd: 8, kind: 'strike', power: 1.6, crit: true, cracks: 1, shatters: true, about: 'Always critical. Makes 1 crack: 5% armor gone for 10s, up to 5 cracks. Bursts ice for 100% of the hit.' },
  smokeCloak: { cls: 'rogue', name: 'Smoke Cloak', level: 6, cd: 12, kind: 'guard', amount: 0.6, time: 3, ambush: 2, solid: 4, about: 'Take 60% less damage for 3s. The next hit is critical. With Open Wounds it opens 2 wounds, and Shadow Twin gets solid for 4s.' },
  bladeSpin: { cls: 'rogue', name: 'Blade Spin', level: 12, cd: 8, kind: 'area', power: 1.4, radius: 80, turns: { most: 7, always: true, power: 1.2, every: 0.42 }, about: 'Hits everything nearby for 1.4x and keeps spinning for 3s: 7 more turns with 1.2x each. Each turn can be critical.' },
  fanOfKnives: { cls: 'rogue', name: 'Fan of Knives', level: 16, cd: 9, kind: 'area', power: 1.4, radius: 100, wounds: 1, about: 'Knives fly at a whole group. With Open Wounds each hit opens a wound, also without being critical.' },
  flurry: { cls: 'rogue', name: 'Flurry', level: 20, cd: 12, kind: 'strike', power: 0.8, hits: 5, critsAdd: 5, about: 'Five cuts in a row, 0.8x each. Every critical one adds a cut, up to 5 more.' },
  tradePlaces: { cls: 'rogue', name: 'Trade Places', level: 26, cd: 12, kind: 'area', power: 2, radius: 90, trades: 35, twin: 1, about: 'She and her shadow swap places. Both cut everything between them, the shadow as hard as she does.' },
  lightsOut: { cls: 'rogue', name: 'Lights Out', level: 30, cd: 16, kind: 'strike', power: 3.5, crit: true, spree: 3, about: 'One huge hit, always critical. If it beats the monster, it is ready again at once, up to 3 times in a row.' },

  wildSwing: { cls: 'berserker', name: 'Wild Swing', level: 1, cd: 8, kind: 'area', power: 1.4, radius: 80, cuts: 0.8, about: 'Hits a small group and makes everybody in it bleed.' },
  bloodFeast: { cls: 'berserker', name: 'Blood Feast', level: 8, cd: 14, kind: 'strike', power: 1.8, feast: 0.25, below: 0.4, about: 'A heavy hit that gives back 25% of max HP. By itself only when badly hurt.' },
  roar: { cls: 'berserker', name: 'Roar', level: 12, cd: 12, kind: 'area', power: 1, radius: 100, stun: 1.2, pull: 60, about: 'Hurts and dazes a group for 1.2s and pulls it closer, together for the next swing. A boss does not move.' },
  leap: { cls: 'berserker', name: 'Leap', level: 16, cd: 11, kind: 'area', power: 1.6, radius: 90, far: 220, stun: 1, leaps: true, group: 2, about: 'Jumps into the middle of a group, hurts it and dazes it for 1s. Never past a boss.' },
  recklessBlow: { cls: 'berserker', name: 'Reckless Blow', level: 20, cd: 12, kind: 'strike', power: 4, cost: 0.12, above: 0.3, cracks: 2, shatters: true, about: 'A giant hit. Costs 12% of max HP, but never the last of it. 2 cracks: 10% armor gone for 10s. Bursts ice for 100% of the hit.' },
  bloodOath: { cls: 'berserker', name: 'Blood Oath', level: 26, cd: 16, kind: 'strike', power: 2.2, oath: { time: 6, faster: 0.5 }, above: 0.4, group: 3, radius: 100, worth: 25, about: 'Cuts a group, then 50% faster attacks for 6s. In that time only the own hits heal. By itself only above 40% HP.' },
  redStorm: { cls: 'berserker', name: 'Red Storm', level: 30, cd: 16, kind: 'area', power: 3.6, radius: 120, cuts: 0.6, turns: { most: 4, power: 0.7, every: 0.35 }, about: 'Spins through a group and makes it bleed. The more HP is missing, the longer: up to 4 more turns with 0.7x each.' },

  frostTrap: { cls: 'hunter', name: 'Frost Trap', level: 1, cd: 14, kind: 'trap', power: 0.8, radius: 90, time: 10, before: 40, step: 22, freeze: true, about: 'Waits on the ground for up to 10s. The first monster on it freezes for 3s, with everything close by. A boss is chilled.' },
  powderFlask: { cls: 'hunter', name: 'Powder Flask', level: 6, cd: 8, kind: 'area', power: 1.5, radius: 85, speed: 420, shatters: true, about: 'A small bomb hits a group. Bursts ice: 100% of the hit again for everything close by.' },
  getThemBurr: { cls: 'hunter', name: 'Get Them, Burr!', level: 12, cd: 12, kind: 'pet', power: 2.2, reach: 230, lures: 4, deepens: 0.5, about: 'Burr bites the strongest monster, and its wounds bleed 50% more. Monsters go for Burr for 4s. Calls him back if away.' },
  netSnare: { cls: 'hunter', name: 'Net Snare', level: 16, cd: 10, kind: 'area', power: 1.4, radius: 120, speed: 460, gathers: 150, stagger: 0.25, group: 2, about: 'Pulls a group together, onto the Frost Trap if one lies there. A boss does not move. By itself it waits for 2 monsters.' },
  barbedBolts: { cls: 'hunter', name: 'Barbed Bolts', level: 20, cd: 11, kind: 'strike', power: 1.1, hits: 3, onIce: 0.3, about: 'Three heavy bolts. They do 30% more damage to a frozen or chilled monster.' },
  goodBadger: { cls: 'hunter', name: 'Good Badger', level: 26, cd: 13, kind: 'pet', power: 1.8, reach: 230, pins: { time: 3, every: 0.7 }, stagger: 0.25, worth: 8, about: 'Burr holds the strongest monster down for 3s and bites. It cannot walk or hit. A boss is 30% slower. Calls Burr back if away.' },
  winterGround: { cls: 'hunter', name: 'Winter Ground', level: 30, cd: 20, kind: 'area', power: 3, radius: 130, freeze: true, chill: 3, about: 'Ice breaks out under a whole group: damage, and it freezes for 3s. A boss is chilled: 40% slower for 3s.' },

  callToadlings: { cls: 'witch', name: 'Call Toadlings', level: 1, cd: 12, kind: 'call', helper: 'toadling', count: 2, about: 'Two toadlings fight along for 12s, with 85% of her HP and 40% of her attack. When one goes, it bursts: 2 poison on all nearby.' },
  bubblingBrew: { cls: 'witch', name: 'Bubbling Brew', level: 6, cd: 8, kind: 'area', power: 1.3, radius: 90, speed: 420, poison: 2, about: 'A flask bursts over a group: damage and 2 poison each.' },
  heavyHex: { cls: 'witch', name: 'Heavy Hex', level: 12, cd: 12, kind: 'strike', power: 0.8, hex: true, about: 'A small hit. The monster does 25% less damage for 6s, a boss too. When it falls, the hex jumps on.' },
  smallAndGreen: { cls: 'witch', name: 'Small and Green', level: 16, cd: 12, kind: 'strike', power: 0.8, far: 230, frog: 4, stagger: 0.25, about: 'The strongest normal monster is a frog for 4s: slow, and it cannot attack. A boss does 35% less damage instead.' },
  boilOver: { cls: 'witch', name: 'Boil Over', level: 20, cd: 12, kind: 'boil', seconds: 8, stays: 0.5, from: 6, about: 'All poison on a monster goes off at once, worth 8s of it. Half of it stays. By itself only with 6 poison or more.' },
  swampGround: { cls: 'witch', name: 'Swamp', level: 26, cd: 15, kind: 'field', power: 0.3, radius: 110, time: 7, every: 1.4, slow: 0.35, bossSlow: 0.15, stagger: 0.03, group: 2, worth: 15, about: 'The road turns to swamp for 7s: 5 times a small hit and 1 poison. Monsters in it are 35% slower, a boss 15%.' },
  oldCroaker: { cls: 'witch', name: 'Old Croaker', level: 30, cd: 20, kind: 'call', helper: 'croaker', count: 1, power: 3, radius: 120, about: 'A giant toad jumps on a group and stays for 10s as a wall, with 160% of her HP.' },

  risingFist: { cls: 'monk', name: 'Rising Fist', level: 1, cd: 8, kind: 'strike', power: 2.5, stun: 0.8, rings: 2, about: 'An uppercut for 2.5x damage. Dazes for 0.8s and adds 2 rings. A normal monster with 5 rings topples.' },
  lowSweep: { cls: 'monk', name: 'Low Sweep', level: 6, cd: 7, kind: 'area', power: 1.6, radius: 90, rings: 1, about: 'A low kick trips a whole group: 1.6x damage and 1 ring each.' },
  flyingKick: { cls: 'monk', name: 'Flying Kick', level: 12, cd: 11, kind: 'flight', power: 2.5, far: 230, dodges: 0.6, stagger: 0.08, group: 2, about: 'Flies through all monsters ahead for 2.5x damage and comes back. Nothing hits the monk for 0.6s. Never past a boss.' },
  echoFist: { cls: 'monk', name: 'Echo Fist', level: 16, cd: 9, kind: 'echo', power: 2.7, reach: 180, ring: 0.2, boss: 2, stagger: 0.08, about: 'Hits a monster and everybody behind it for 2.7x damage. 20% more for each ring on it. A boss counts as 2 rings.' },
  deepBreath: { cls: 'monk', name: 'Deep Breath', level: 20, cd: 14, kind: 'heal', both: true, amount: 0.15, below: 0.6, about: 'Heals the monk and the most hurt friend by 15% of max HP each.' },
  counterStance: { cls: 'monk', name: 'Counter Stance', level: 26, cd: 15, kind: 'counter', time: 3, power: 1.1, rings: 1, radius: 100, worth: 12, about: 'For 3s every hit on the monk does nothing. Close ones are answered with 1.1x damage and 1 ring.' },
  mountainBreaker: { cls: 'monk', name: 'Mountain Breaker', level: 30, cd: 16, kind: 'area', power: 4.2, radius: 130, topples: 3, stagger: 0.2, group: 2, about: 'Stone breaks out under a group for 4.2x damage. Everybody with 3 rings or more topples at once.' },

  fanWave: { cls: 'chanter', name: 'Fan Wave', level: 1, cd: 8, kind: 'area', power: 1.2, radius: 90, stagger: 0.18, chants: { wind: { push: 45 }, ember: { cracks: 1 }, stone: { shield: 0.1 } }, about: 'Hits a group for 1.2x. Wind pushes it back, Ember makes 1 crack, Stone gives the friend in front a shield of 10% max HP.' },
  changeOfTune: { cls: 'chanter', name: 'Change of Tune', level: 6, cd: 10, kind: 'tune', old: 4, about: 'The next chant begins, the old one goes on for 4s. By itself it takes what fits, a tap goes Wind, Ember, Stone.' },
  encore: { cls: 'chanter', name: 'Encore', level: 12, cd: 14, kind: 'encore', least: 6, about: 'The friend with the longest wait can use that skill again at once. By itself only if the wait is 6s or more.' },
  flyingFans: { cls: 'chanter', name: 'Flying Fans', level: 16, cd: 10, kind: 'fans', power: 1.1, hits: 2, stagger: 0.18, far: 230, out: 0.35, back: 0.8, about: 'Both fans fly through everybody and come back, 1.1x damage each way. Each way that hits adds a beat.' },
  bellOfEchoes: { cls: 'chanter', name: 'Bell of Echoes', level: 20, cd: 14, kind: 'bell', time: 6, power: 0.5, radius: 90, worth: 12, about: 'A bell hangs over the strongest monster for 6s. Every skill of the squad rings it: 0.5x damage to all close by.' },
  secondVoice: { cls: 'chanter', name: 'Second Voice', level: 26, cd: 15, kind: 'voice', time: 6, share: 0.3, luck: 0.05, worth: 12, about: 'For 6s every critical hit of the squad does 30% of its damage again, and everybody has 5% more chance of one.' },
  danceOfSilk: { cls: 'chanter', name: 'Dance of Silk', level: 30, cd: 16, kind: 'area', power: 0.6, radius: 120, hits: 6, fullHits: 9, stagger: 0.15, about: 'A whirl of cloth through a whole group: 6 hits for 0.6x each. During a full Rhythm it is 9 hits.' },
};
