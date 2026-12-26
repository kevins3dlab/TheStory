// The passives of each class: talents that are always on. A class can have several. Numbers and names only. The rules are in rules/passives.js.
// level: learned at this level. Nothing is saved, because the level decides.
// chance: part of all hits that land on the shield. While the fighter is on guard (Stand Firm) every hit does.
// block:  the part of such a hit that it takes away, on top of shoes and guard
// heal:   part of the missing HP back for each hit on the shield, so it does little for a fighter with a healer. healPerSecond: the most
//         of that within any second, as a part of max HP
// most:   the biggest shield of light, as a part of the max HP of whoever wears it. time: seconds until it fades
// gift:   part of every heal that comes on top as a shield. Without it a mage on Auto, who only heals the badly hurt, would hardly make any
// burst:  damage of a shield of light when it is used up or fades, as a multiple of the mage's attack. burstReach: how close to its wearer
// share:  part of the damage that goes to the next monster
// perSecond: part of the damage of a critical hit that its wound does again every second. time: seconds until the wounds are gone.
//         Every new critical hit starts the time again for all of them
// reach:  how far behind the first monster the next one may be. wounds: how many one monster can have
// Slow Venom: perSecond: what one poison does every second, as a part of the witch's attack. most: how many one monster can have.
//         time: seconds until all of it is gone. Every new one starts the time again
// spread: the part of the poison that jumps on when the monster falls, rounded down. to: to how many monsters. reach: how far away they may be
// faster: how many times as fast it works on a chilled or frozen monster
// Hunting Together: more: how much more damage the next bolt does to a monster with the scent of the pet on it. time: seconds until the scent is gone.
//   heal, petHeal: the part of max HP that such a bolt gives back to the hunter and to the pet.
// Slow Venom: sip: the part of her max HP that every bite of one of her helpers gives back to the witch.
// Shadow Twin: share: the part of each of her hits that the shadow repeats. after: seconds later.
//   solidShare: the part it repeats while it is solid, see Smoke Cloak in skills.js
// Off Balance: every: each so many normal attacks the kick of the combo adds a ring under a normal monster. How many topple it is in TOPPLE in effects.js.
//   daze: rings for each daze by somebody else, while the monk stands. boss: what each ring adds to the stagger bar of a boss instead.
//   heal: part of max HP the monk gets back for each monster that topples. bossHeal: for each ring on a boss. healPerSecond: the most of that within any second
// Blood Thirst: feeds: how many times as much a hit on a bleeding monster gives back. limit: how many times as high the limit is then.
// Red Harvest: power: of the burst, as a multiple of the attack, with the rage of that moment. boss: the same for a boss. reach: how far it goes.
//   spread: how strong the wound is that it leaves, as a part of the deepest one of the monster that burst. tenth: a boss bursts after each such part of its HP
// Bodyguard: share: the part of every hit on the most hurt friend that the fighter takes instead. least: only with more than this part of his own HP.
// Steady Eye: each: how much harder an arrow hits for each step the eye is open. steps: then the next arrow is the careful shot. reach: how far that flies on.
// Flowing Hands: each: how much stronger a skill of the monk is for each step. steps: the most
// Bad Luck: from: so many poisons. chance, boss: how often such a monster misses, and a boss. stumble: seconds a normal monster is dazed by it.
//   reach: how far away the monster may be that gets a poison
// Easy Prey: power: of the bite. reach: how far from the hunter. wait: seconds until Burr can do it again
// Last Note: power: what the note does, as a multiple of the attack. each: more for each different hero who added a beat. reach: how far ahead.
//   stagger: what it adds to the stagger bar of a boss
// Rhythm: beats: so many beats make it full. Every skill of the squad is one. times: how many times as strong the chants are then, for time seconds
export const PASSIVES = {
  shieldWall: { cls: 'fighter', name: 'Shield Wall', level: 10, chance: 0.35, block: 0.2, heal: 0.2, healPerSecond: 0.12, about: 'Some hits land on the shield. They hurt less and give HP back.' },
  bodyguard: { cls: 'fighter', name: 'Bodyguard', level: 14, share: 0.25, least: 0.3, about: 'Takes a quarter of every hit on the most hurt friend. During Stand Firm all of that is stored.' },
  overflow: { cls: 'mage', name: 'Overflow', level: 10, gift: 0.25, most: 0.15, time: 6, burst: 0.8, burstReach: 90, about: 'Healing above full HP becomes a shield of light. When it goes, it bursts.' },
  piercing: { cls: 'archer', name: 'Piercing', level: 10, share: 0.6, reach: 150, about: 'An arrow flies on to the next monster behind.' },
  steadyEye: { cls: 'archer', name: 'Steady Eye', level: 14, each: 0.08, steps: 5, reach: 260, about: 'Each arrow on the same monster hits harder. After five comes a careful shot: critical, and through everybody behind.' },
  openWounds: { cls: 'rogue', name: 'Open Wounds', level: 10, perSecond: 0.15, time: 10, wounds: 5, about: 'Critical hits make a monster bleed.' },
  shadowTwin: { cls: 'rogue', name: 'Shadow Twin', level: 14, share: 0.2, after: 0.25, solidShare: 0.65, about: 'A shadow repeats every hit. Smoke Cloak makes it solid.' },
  // Its numbers are the drain and healPerSecond of the berserker in classes.js.
  bloodThirst: { cls: 'berserker', name: 'Blood Thirst', level: 1, feeds: 1.5, limit: 1.2, about: 'Dealing damage gives HP back, and more of it from bleeding monsters.' },
  redHarvest: { cls: 'berserker', name: 'Red Harvest', level: 14, power: 2, boss: 5, reach: 120, spread: 0.5, tenth: 0.1, about: 'A bleeding monster that falls bursts and makes the ones beside it bleed. A boss bursts again and again.' },
  huntingTogether: { cls: 'hunter', name: 'Hunting Together', level: 1, more: 0.4, time: 6, heal: 0.03, petHeal: 0.06, about: 'Burr the badger is always there. A bolt on a monster that Burr has bitten does more damage and heals them both.' },
  easyPrey: { cls: 'hunter', name: 'Easy Prey', level: 14, power: 1.2, reach: 230, wait: 3, about: 'When anybody stops a monster, Burr leaps on it at once and bites. That leaves his scent for the next bolt.' },
  slowVenom: { cls: 'witch', name: 'Slow Venom', level: 1, perSecond: 0.1, most: 10, time: 10, spread: 0.5, to: 2, reach: 150, faster: 1.5, sip: 0.008, about: 'Hits by the witch and her helpers add poison. It jumps on when a monster falls. Bites of her helpers heal her a little.' },
  badLuck: { cls: 'witch', name: 'Bad Luck', level: 14, from: 5, chance: 0.3, boss: 0.08, stumble: 0.6, reach: 150, about: 'Monsters with 5 poisons or more sometimes miss and stumble. Each miss throws a poison on the one beside them.' },
  offBalance: { cls: 'monk', name: 'Off Balance', level: 1, every: 3, daze: 1, boss: 0.04, heal: 0.05, bossHeal: 0.015, healPerSecond: 0.1, about: 'Every third blow is a kick that puts a ring under a monster. With 5 rings it topples, and the monk gets HP back.' },
  flowingHands: { cls: 'monk', name: 'Flowing Hands', level: 14, each: 0.2, steps: 3, about: 'Each skill that is not the same as the last one is stronger, up to three steps. The same one twice starts again.' },
  rhythm: { cls: 'chanter', name: 'Rhythm', level: 1, beats: 8, times: 2, time: 5, about: 'One chant always sounds: Wind, Ember or Stone. Every skill of the squad adds a beat. 8 beats make the chant twice as strong for 5s.' },
  lastNote: { cls: 'chanter', name: 'Last Note', level: 14, power: 1.5, each: 0.75, reach: 280, stagger: 0.15, about: 'When a full Rhythm ends, one great note hits everybody ahead, harder for each different hero who added a beat.' },
};

// The chants of the Chanter, for the four heroes. The order is the one in which a tap on Change of Tune goes through them.
// faster: attacks. more: damage of every hit. less: damage taken. All as parts.
export const CHANTS = {
  wind: { name: 'Wind', faster: 0.2 },
  ember: { name: 'Ember', more: 0.15 },
  stone: { name: 'Stone', less: 0.3 },
};
// When the squad counts as badly hurt: with less than this part of its HP left on average. With Stone it is fine again above the second number.
export const CHOICE = { hurt: 0.7, fine: 0.9 };
