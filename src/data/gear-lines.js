// The lines on gear, on top of the main number of an item (see gear.js), and the three families of armor. Every line can be a bonus stat or, stronger, a glow line (see reroll.js). Numbers and names only.
// The rules are in rules/gear-lines.js. An item only keeps which lines it has and how good each roll is, so every number here can change later.

// Which family a class wears is `family` in classes.js. A weapon leans like the family of its class.
// leans: these lines come LEAN times as often. Every family can still roll every line.
export const FAMILIES = {
  heavy: { name: 'Heavy', leans: ['hp', 'block'] },
  light: { name: 'Light', leans: ['speed', 'crit', 'critPower'] },
  cloth: { name: 'Cloth', leans: ['skills', 'sooner', 'healing', 'healed'] },
};
export const LEAN = 2;

// How many bonus stats each rank has.
export const LINE_RANKS = {
  common: { lines: 0, power: 1 },
  rare: { lines: 1, power: 1 },
  epic: { lines: 2, power: 1 },
  unique: { lines: 3, power: 1 },
  legendary: { lines: 4, power: 1.1 },
};
// A line of tier 1 has its numbers below. Every tier after that adds this part of them, and the rank has its power on top.
export const LINE_GROWS = 0.1;

// min, max: the worst and the best roll at tier 1, as parts (0.03 is 3%). most: the limit for one hero with everything worn, or for the whole squad.
// kind: what it is good for. name: on a card. short: where there is little room. raids: what it does in a raid on a camp, if that is something else.
export const LINES = {
  atk: { kind: 'damage', name: 'Attack', short: 'Attack', min: 0.02, max: 0.04 },
  speed: { kind: 'damage', name: 'Attack speed', short: 'Speed', min: 0.0175, max: 0.035, most: 0.2 },
  crit: { kind: 'damage', name: 'Critical chance', short: 'Crit', min: 0.015, max: 0.03, most: 0.6 }, // most: with the chance of the class
  critPower: { kind: 'damage', name: 'Critical damage', short: 'Crit damage', min: 0.08, max: 0.16 },
  skills: { kind: 'damage', name: 'Skills and ultimates', short: 'Skills', min: 0.03, max: 0.06 },
  boss: { kind: 'damage', name: 'Damage to bosses', short: 'Bosses', min: 0.03, max: 0.06, raids: 'counts against the Lantern Hall' },
  hp: { kind: 'tank', name: 'HP', short: 'HP', min: 0.03, max: 0.06 },
  block: { kind: 'tank', name: 'Less damage taken', short: 'Block', min: 0.01, max: 0.02, most: 0.16 }, // on top of the shoes
  healed: { kind: 'tank', name: 'Healing received', short: 'Healed', min: 0.05, max: 0.1 },
  healing: { kind: 'support', name: 'Healing and shields given', short: 'Healing', min: 0.05, max: 0.1 },
  sooner: { kind: 'support', name: 'Skills ready sooner', short: 'Ready', min: 0.015, max: 0.03, most: 0.25 },
  ult: { kind: 'support', name: 'Ultimate fills faster', short: 'Ultimate', min: 0.04, max: 0.08, most: 0.5 },
  exp: { kind: 'farming', name: 'EXP', short: 'EXP', min: 0.015, max: 0.03, most: 1, squad: true, raids: 'does nothing' },
  gold: { kind: 'farming', name: 'Gold from monsters', short: 'Gold', min: 0.05, max: 0.1, most: 1, squad: true, raids: 'does nothing' },
  drop: { kind: 'farming', name: 'Drop chance', short: 'Drops', min: 0.04, max: 0.08, most: 1, squad: true, raids: 'does nothing' },
};

// Special lines. They only come as glow lines. min, max: from when they had rolls. Now a line gives max, or a bit more, see GLOW.specialPower. They do not grow with the tier. most: the limit with everything worn.
// about: one sentence, # is the number of this item. The effects are the wounds, ice and cracks there already are, see effects.js and passives.js.
export const SPECIALS = {
  // A wound does this part of the critical hit again over its full time. crit: critical chance that comes with it, so it also works for heroes without any.
  bleed: { name: 'Bleed', min: 0.3, max: 0.6, most: 1.2, crit: 0.04, about: 'Critical chance +4%, and every critical hit opens a wound that does # of it again.', raids: 'a wound hurts a building at once' },
  // time: seconds a monster is slower by CHILL.slower. rest: seconds until the same one can be chilled by gear again. longer: how many times as long ice lasts on it.
  frost: { name: 'Frost', min: 0.04, max: 0.08, most: 0.25, time: 3, rest: 5, longer: 1.4, about: '# of all hits chill a monster for 3s, and ice on a chilled monster lasts 40% longer.', raids: 'a chilled tower shoots more slowly' },
  // The strong hit makes a crack this often. Above 1: one for sure, and a second one now and then.
  breaker: { name: 'Breaker', min: 0.5, max: 1, most: 2, about: '# of strong hits make one more crack in the armor of an armored target.', raids: 'there are no strong hits, so skills make the crack' },
  // after: seconds until it goes off again. kinds: of skills that can, see skills.js. No helpers, pets, traps, fields or guards, and never an ultimate.
  echo: { name: 'Echo', min: 0.08, max: 0.15, most: 0.4, after: 0.35, kinds: ['strike', 'area', 'flight', 'echo', 'heal', 'healAll', 'fans'], about: '# chance that a skill that hits or heals goes off twice.' },
};

// What a hero is played for: how much a bit more of each number is worth, the main numbers of the slots too. See worthOf in rules/gear.js.
// Until every hero can have a build of its own, START_GOAL decides. Classes that are not in it deal damage.
export const GOALS = {
  damage: { atk: 1, speed: 0.6, crit: 0.8, critPower: 0.12, skills: 0.45, boss: 0.4, hp: 0.4, block: 0.4, healed: 0.08, healing: 0.04, sooner: 0.45, ult: 0.25, exp: 0.12, gold: 0.06, drop: 0.08 },
  tank: { atk: 0.55, speed: 0.35, crit: 0.45, critPower: 0.06, skills: 0.3, boss: 0.25, hp: 1, block: 1, healed: 0.35, healing: 0.12, sooner: 0.4, ult: 0.2, exp: 0.12, gold: 0.06, drop: 0.08 },
  support: { atk: 0.6, speed: 0.3, crit: 0.45, critPower: 0.06, skills: 0.35, boss: 0.25, hp: 0.5, block: 0.5, healed: 0.12, healing: 0.7, sooner: 0.9, ult: 0.35, exp: 0.12, gold: 0.06, drop: 0.08 },
};
// How much a special line is worth for everybody, times its number.
export const SPECIAL_WORTH = { bleed: 0.15, frost: 1.5, breaker: 0.12, echo: 0.8 };
export const START_GOAL = { fighter: 'tank', mage: 'support', chanter: 'support' };
// Lines that do nothing for a class. Its own weapon never rolls them, and a card says so.
export const NO_USE = { archer: ['healing'] };
