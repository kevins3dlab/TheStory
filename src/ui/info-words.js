// What the info cards say: a skill, an ultimate, a passive, a hero or an item, with the real numbers of right now. No page parts, see info-card.js.
// Every word comes from the data files. From an item only its numbers and known keys are used, never text.
import { CLASSES } from '../data/classes.js';
import { TOPPLE } from '../data/effects.js';
import { GEAR, GEAR_SLOTS, RANKS, TIERS } from '../data/gear.js';
import { HELPERS } from '../data/helpers.js';
import { CHANTS, CHOICE, PASSIVES } from '../data/passives.js';
import { WARRIORS } from '../data/siege.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATES } from '../data/ultimates.js';
import { LINES, SPECIALS } from '../data/gear-lines.js';
import { cooldownOf } from '../rules/combat.js';
import { canWear, compare, goldFor, placeFor } from '../rules/gear.js';
import { familyOf, isUseless, lineSums } from '../rules/gear-lines.js';
import { lightBack, litOf } from '../rules/kindle.js';
import { dustFor } from '../rules/reroll.js';
import { everyone } from '../rules/heroes.js';
import { heroStats } from '../rules/levels.js';
import { hasPassive } from '../rules/passives.js';
import { groupSize, newWarrior } from '../rules/siege.js';
import { ultimateOf } from '../rules/ultimates.js';
import { effectOf, exact, familyName, howMuch, lanternRow, lineList, percent, shortName, wearersOf } from './gear-parts.js';
import { listed } from './kingdom-words.js';
import { ITEMS } from './siege-words.js';

const number = (n) => Math.round(n).toLocaleString('en');
const short = (n, digits) => Number(n.toFixed(digits)); // 1.5, not 1.50


// What fills the ultimate of each class faster, see CHARGE.jobs in data/ultimates.js.
export const FILLS = {
  fighter: 'Faster for the fighter: taking hits, and catching them on the shield.',
  rogue: 'Faster for the rogue: critical hits and bleeding.',
  mage: 'Faster for the mage: healing, and bursting ice.',
  archer: 'Faster for the archer: hitting marked monsters.',
  berserker: 'Faster for the berserker: fighting with low HP.',
  witch: 'Faster for the witch: poison at work.',
  hunter: 'Faster for the hunter: traps that close, and the bites of Burr.',
  monk: 'Faster for the monk: every ring, and every monster that topples.',
  chanter: 'Faster for the Chanter: every skill of the squad, and every full Rhythm.',
};

// What each passive does, with its real numbers.
const BURR = HELPERS.badger;
export const PASSIVE_WORDS = {
  shieldWall: (p) => `${exact(p.chance)} of all hits land on the shield. Such a hit does ${exact(p.block)} less damage, on top of what the shoes take off, and gives ${exact(p.heal)} of the missing HP back, so it helps most when badly hurt, but never more than ${exact(p.healPerSecond)} of max HP in a second. During Stand Firm every hit lands on the shield.`,
  overflow: (p) => `Every heal by the mage's skills also gives a shield of light worth ${exact(p.gift)} of the heal, and all healing above full HP goes into it too. The shield takes damage before the HP does. It holds up to ${exact(p.most)} of max HP and fades after ${p.time} seconds. A tap on a healing skill also works at full HP. When a shield is used up or fades, it bursts and does ${exact(p.burst)} of the mage's attack to every monster close to whoever wore it.`,
  piercing: (p) => `An arrow that hits a monster flies on to the next one behind it and does ${exact(p.share)} of the damage there. Arrows that hit a whole group do not fly on.`,
  openWounds: (p) => `A critical hit makes the monster bleed: ${exact(p.perSecond)} of that damage again every second, for ${p.time} seconds. Up to ${p.wounds} wounds add up, and every new wound, by anybody, starts the time again for all.`,
  shadowTwin: (p) => `A shadow repeats every hit a moment later, for ${exact(p.share)} of the damage. Smoke Cloak makes it solid for ${SKILLS.smokeCloak.solid} seconds, and then it does ${exact(p.solidShare)}. It opens no wounds and heals nobody.`,
  slowVenom: (p) => `Every hit by the witch and her helpers leaves poison on the monster. One poison does ${exact(p.perSecond)} of her attack every second. Up to ${p.most} add up, for ${p.time} seconds, and every new one starts the time again. When the monster falls, half of its poison jumps to the ${p.to} closest ones. On a chilled or frozen monster it works ${exact(p.faster - 1)} faster. Every bite of a helper gives her ${exact(p.sip)} of her max HP back. A toadling that goes leaves ${HELPERS.toadling.bursts.poison} poison on everything nearby.`,
  huntingTogether: (p) => `Burr the badger is always there, with ${exact(BURR.hp)} of the hunter's HP and ${exact(BURR.atk)} of the attack. Every bite leaves a scent on the monster for ${p.time} seconds. The next bolt of a normal attack, Heavy Bolt or Barbed Bolts does ${exact(p.more)} more damage, gives ${exact(p.heal)} of max HP back to the hunter and ${exact(p.petHeal)} to Burr, and uses the scent up. When Burr falls, it comes back after ${BURR.back} seconds, but not while the hunter is down.`,
  offBalance: (p) => `Normal attacks are punch, punch, kick. The kick puts a ring under a normal monster, and so does every daze by a friend. With ${TOPPLE.rings} rings it topples: it lies there for ${TOPPLE.time} seconds, and the monk gets ${exact(p.heal)} of max HP back, but never more than ${exact(p.healPerSecond)} in a second. After that it stands firm for ${TOPPLE.rest} seconds: no ring, daze, ice, net or pin takes hold. On a boss every ring fills ${exact(p.boss)} of its stagger bar instead, less after every knockdown, and gives ${exact(p.bossHeal)} of max HP back.`,
  rhythm: (p) => `One chant always sounds for the four heroes while the Chanter stands. Wind: attacks are ${exact(CHANTS.wind.faster)} faster. Ember: ${exact(CHANTS.ember.more)} more damage. Stone: ${exact(CHANTS.stone.less)} less damage taken. With every new wave the Chanter begins Stone if the squad has less than ${exact(CHOICE.hurt)} of its HP, Ember for a boss, otherwise Wind. Change of Tune changes it in between, and on Manual only a tap on it does. Every skill of the squad is a beat. After ${p.beats} beats the chant is ${p.times} times as strong for ${p.time} seconds, and the count starts again.`,
  bloodThirst(p, { drain, drainRage, healPerSecond }) { return `${exact(drain)} of all damage comes back as HP, and up to ${exact(drain + drainRage)} when badly hurt, but never more than ${exact(healPerSecond)} of max HP in a second. Hits on a monster that already bleeds give ${exact(p.feeds - 1)} more back, and then the limit is ${exact(healPerSecond * p.limit)}. It does not matter who made it bleed.`; },
  bodyguard: (p) => `The fighter takes ${exact(p.share)} of every hit on the friend who is most hurt, as long as he has more than ${exact(p.least)} of his own HP. His shoes and his guard work on it. During Stand Firm all of it goes into the store, and comes out in the shock wave.`,
  steadyEye: (p) => `Each arrow on the same monster hits ${exact(p.each)} harder than the one before, up to ${p.steps} times. An eye over the monster shows it. When it is wide open, the next arrow is a careful shot: always critical, with all of its damage for everybody behind too. Then the eye closes. Another monster starts again, but if a marked one falls, the eye goes along with the mark. Arrows that hit a whole group do not count.`,
  flowingHands: (p) => `Each skill that is not the same as the last one is ${exact(p.each)} stronger, then ${exact(p.each * 2)} and ${exact(p.each * p.steps)}. The light around the fists shows it. The same skill twice in a row starts again. Healing gets stronger too.`,
  badLuck: (p) => `A monster with ${p.from} poisons or more misses ${exact(p.chance)} of its attacks and stumbles for ${p.stumble}s. A boss misses ${exact(p.boss)}. Each miss throws a poison on the monster beside it, or back on itself if nobody is close.`,
  easyPrey: (p) => `Whenever anybody stops a monster with ice, a net, a daze, a trap or by toppling it, Burr leaps on it and bites for ${exact(p.power)} of the hunter's attack. That leaves his scent, so the next bolt hits harder. On a boss a chill, a daze, a net or a knockdown does it. Once every ${p.wait}s, and not while Burr holds a monster.`,
  lastNote: (p) => `When a full Rhythm ends, one great note rings out and hits everybody ahead for ${exact(p.power + p.each)} of the Chanter's attack, and ${exact(p.each)} more for each further hero whose skill added a beat. With all four it is ${exact(p.power + p.each * 4)}.`,
  redHarvest: (p) => `A bleeding monster that falls bursts. That does ${exact(p.power)} of the berserker's attack to everybody close by, more with rage, and leaves a wound on them, ${exact(p.spread)} as deep as the deepest one it had. So one can set off the next. A bleeding boss bursts each time it has lost another ${exact(p.tenth)} of its HP, for ${exact(p.boss)} of the attack. It works for wounds by anybody, while the berserker stands.`,
};


// ---------- cards: { icon: [kind, id], name, sub, rank, about, rows: [[what, how much, 'better' or 'worse']], hint }
// An item also has gives: its main number, and lines: the list of its bonus lines. ----------

// The damage of one use against no armor, with the lines on the gear, without luck and rage. A skill that is always critical counts as such.
function hitRows(hero, { power, hits = 1, crit, kind, every, turns, ram, bounces, cuts, backs, rains, critsAdd }) {
  const { atk, critPower, skills } = heroStats(hero);
  const one = (times) => number(atk * times * (crit ? critPower : 1) * (kind ? 1 + skills : 1)); // a strong hit has no kind
  const rows = [];
  if (ram) rows.push(['Damage', one(ram.power)]);
  if (kind === 'field') {
    if (power) rows.push(['Damage', `${one(power)} ${every && every !== 1 ? `every ${every}s` : 'every second'}`]);
  } else if (power) rows.push([kind === 'counter' ? 'Answer' : 'Damage', hits > 1 ? `${hits} × ${one(power)}` : bounces ? `${1 + bounces.count} × ${one(power)}` : one(power)]);
  if (cuts) rows.push(['Bleeding', `${percent(cuts)} of it again in ${PASSIVES.openWounds.time}s`]);
  if (turns) rows.push(['More turns', `${turns.always ? '' : 'up to '}${turns.most} × ${one(turns.power)}`]);
  if (backs) rows.push(['On the way back', one(power * backs)]);
  if (rains) rows.push(['Keeps falling', `${Math.round(rains.time / rains.every)} × ${one(rains.power)}`]);
  if (critsAdd) rows.push(['More cuts', `up to ${critsAdd}, one for each critical cut`]);
  return rows;
}

function skillCard(hero, id) {
  const strong = CLASSES[hero.cls].strong.id === id;
  const skill = strong ? CLASSES[hero.cls].strong : SKILLS[id];
  const { maxHp, atk, healed, healing } = heroStats(hero);
  const rows = hitRows(hero, skill);
  if (skill.kind === 'heal' && skill.self) rows.push(['Heals', `${number(maxHp * skill.amount * (1 + healing) * (1 + healed))} HP${skill.crowd ? `, up to ${number(maxHp * (skill.amount + skill.crowd.each * skill.crowd.most) * (1 + healing) * (1 + healed))}` : ''}`]);
  else if (['heal', 'healAll'].includes(skill.kind)) rows.push(['Heals', `${percent(skill.amount * (1 + healing))} of max HP`]);
  if (skill.cost) rows.push(['Costs', `${number(maxHp * skill.cost)} HP`]);
  if (skill.helper) {
    const { hp, atk: part } = HELPERS[skill.helper];
    rows.push([skill.count > 1 ? 'Each has' : 'It has', `${number(maxHp * hp)} HP, ${number(atk * part)} attack`]);
  }
  rows.push(['Ready again', `every ${strong ? skill.cd : short(cooldownOf(hero, id), 1)}s`]);
  const locked = !strong && hero.level < skill.level;
  return {
    icon: ['skill', id], name: skill.name, sub: `${CLASSES[hero.cls].name}, ${strong ? 'strong hit' : 'skill'}`, about: strong ? `By itself, on Auto and on Manual: ${skill.about}.` : skill.about, rows,
    hint: locked ? `From level ${skill.level}.` : '',
  };
}

function ultimateCard(hero, id) {
  const { name, about, level, power, count, last } = ULTIMATES[id];
  const stats = heroStats(hero);
  const atk = stats.atk * (1 + stats.skills);
  const rows = [];
  if (count) rows.push(['Damage', count > 1 ? `${count} × ${number(atk * power)}` : number(atk * power)]);
  if (last) rows.push(['Last blow', `${number(atk * last.power)}${last.each ? ' for each cut' : ''}`]);
  return { icon: ['ultimate', id], name, sub: `${CLASSES[hero.cls].name}, ultimate`, about, rows, hint: ultimateOf(hero) === id ? `Fills up while you fight. ${FILLS[hero.cls]}` : `Learned at level ${level}.` };
}

// As strong as they are with the buildings of the kingdom right now.
function raidRows({ kingdom: { levels } }, kind) {
  const { hp, atk, every } = newWarrior(kind, { level: levels.hall, yard: levels.yard });
  const { breaks } = WARRIORS[kind];
  return [['In each group', number(groupSize(kind, levels.barracks))], ['HP', number(hp)], ['Damage', breaks ? `${number(atk)}, once` : `${number(atk)} every ${every}s`], breaks && ['On walls', number(atk * breaks)]].filter(Boolean);
}

const passiveCard = (hero, id) => ({
  icon: ['passive', id], name: PASSIVES[id].name, sub: `${CLASSES[hero.cls].name}, passive`, about: PASSIVE_WORDS[id](PASSIVES[id], heroStats(hero)), rows: [],
  hint: hasPassive(hero, id) ? 'Always on.' : `Learned at level ${PASSIVES[id].level}.`,
});

function heroCard(hero) {
  const { name, about, dodge, strong } = CLASSES[hero.cls];
  const { maxHp, atk, attackEvery, block, critChance, critPower } = heroStats(hero);
  return {
    icon: null, name, sub: `Level ${hero.level}`, about,
    rows: [
      ['HP', number(maxHp)], ['Attack', number(atk)], ['One attack every', `${attackEvery.toFixed(2)}s`], block && ['Damage taken', `${percent(block)} less`],
      dodge && ['Dodges', percent(dodge)], critChance && ['Critical hits', `${percent(critChance)}, ${short(critPower, 2)} × damage`], [strong.name, `${hitRows(hero, strong)[0][1]} every ${strong.cd}s`],
    ].filter(Boolean),
    hint: '',
  };
}

const wornBy = (game, item) => everyone(game).find((h) => Object.values(h.gear).some((one) => one?.id === item.id));
const STATS = [ // what changes on a hero, and how to write it. less: smaller is better
  ['HP', (s) => s.maxHp, number], ['Attack', (s) => s.atk, (n) => n.toFixed(1)], ['One attack every', (s) => s.attackEvery, (n) => `${n.toFixed(2)}s`, true], ['Less damage taken', (s) => s.block, exact],
];
// The lines that are not in there already, and the special ones.
const MORE = Object.entries(LINES).filter(([id]) => !['atk', 'speed', 'hp', 'block'].includes(id)).map(([id, { name }]) => [name, (s) => s[id], (n) => `+${exact(n)}`]);
const SPECIAL = Object.entries(SPECIALS).map(([id, { name }]) => [name, (s) => s[id], exact]);

// hero: whom it is compared with. What they wear now against how they would be with this item.
function itemCard(game, hero, item) {
  const here = everyone(game).filter(({ cls: one }) => familyOf(one) === item.family).map(({ cls: one }) => CLASSES[one].name);
  const by = wornBy(game, item);
  const slot = by?.cls === hero.cls ? Object.keys(hero.gear).find((one) => hero.gear[one]?.id === item.id) : placeFor(hero, item), { cls } = GEAR[item.type], { name } = GEAR_SLOTS[slot];
  const now = hero.gear[slot];
  const rows = [];
  const fits = canWear(hero.cls, item);
  if (fits) {
    const without = { ...hero.gear, [slot]: null }, withIt = { ...hero.gear, [slot]: item };
    const all = (gear) => ({ ...lineSums(gear), ...heroStats({ ...hero, gear }) });
    const before = all(by ? without : hero.gear), after = all(withIt);
    // Everything in one number, see worthOf. The words below say where it comes from.
    const more = howMuch(compare(hero, item));
    if (!by) rows.push(['Overall', more ? `${Math.abs(more)}%` : 'the same', more ? (more > 0 ? 'better' : 'worse') : '']);
    // What it adds by itself is in its lines already.
    for (const [what, read, write, less] of by ? STATS : [...STATS, ...MORE, ...SPECIAL]) {
      const [a, b] = [read(before), read(after)].map(write);
      if (a !== b) rows.push([what, `${a} → ${b}`, read(after) > read(before) !== !!less ? 'better' : 'worse']);
    }
  }
  if (!by) rows.push(['Dismantle', `${number(goldFor([item]) + lightBack([item]).gold)} gold, ${dustFor([item])} dust${lightBack([item]).oil ? `, ${lightBack([item]).oil} oil` : ''}`]);
  return {
    icon: ['gear', item.type], rank: item.rank, name: shortName(item), sub: `${RANKS[item.rank].name}, tier ${Number(item.tier)}, ${item.family ? `${familyName(item).toLowerCase()} armor` : name.toLowerCase()}`,
    gives: effectOf(item), lines: `${litOf(item) ? `<li>${lanternRow(item)}</li>` : ''}${lineList(item)}`,
    about: by ? `Worn by the ${CLASSES[by.cls].name}. This is what it adds:` : !fits ? (cls ? `Only for the ${CLASSES[cls].name}.` : `${familyName(item)} armor, for the ${listed(here.length ? here : wearersOf(item.family))}.`) : now ? `On the ${CLASSES[hero.cls].name}, instead of ${RANKS[now.rank].name} ${TIERS[now.tier - 1].name} ${GEAR[now.type].name}:` : `On the ${CLASSES[hero.cls].name}, where nothing is worn yet:`,
    rows, hint: fits ? (item.lines ?? []).filter((line) => isUseless(hero.cls, line)).map(({ id }) => `${LINES[id].name} does nothing for the ${CLASSES[hero.cls].name}.`).join(' ') : '',
  };
}

// what: "skill rogue flurry", "ultimate mage greatLantern", "passive monk offBalance", "hero witch", "item rogue 12", "raid militia", "raid lantern". Gives back a card, or null if there is none.
export function infoOf(game, what = '') {
  const [kind, cls, id] = what.split(' ');
  if (kind === 'raid') {
    const one = Object.hasOwn(WARRIORS, cls) ? WARRIORS[cls] : Object.hasOwn(ITEMS, cls) ? ITEMS[cls] : null;
    return one && { icon: null, name: one.name, sub: ITEMS[cls] ? 'To throw into the camp' : 'Warriors', about: one.about, rows: ITEMS[cls] ? [] : raidRows(game, cls), hint: '' };
  }
  const hero = everyone(game).find((h) => h.cls === cls);
  if (!hero) return null;
  if (kind === 'hero') return heroCard(hero);
  if (kind === 'skill' && (SKILLS[id]?.cls === cls || CLASSES[cls].strong.id === id)) return skillCard(hero, id);
  if (kind === 'ultimate' && ULTIMATES[id]?.cls === cls) return ultimateCard(hero, id);
  if (kind === 'passive' && PASSIVES[id]?.cls === cls) return passiveCard(hero, id);
  if (kind !== 'item') return null;
  const item = [...game.bag, ...everyone(game).flatMap((h) => Object.values(h.gear))].find((one) => one?.id === Number(id));
  return item ? itemCard(game, wornBy(game, item) ?? hero, item) : null;
}
