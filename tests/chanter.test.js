// The Chanter: the three chants, Rhythm, the seven skills, Fan Snap, The Last Verse, joining, saves, raids, and long random runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { CHANTS, CHOICE, PASSIVES } from '../src/data/passives.js';
import { SIEGE_CHANT } from '../src/data/siege.js';
import { SKILLS } from '../src/data/skills.js';
import { ULTIMATES } from '../src/data/ultimates.js';
import { chantBonus } from '../src/rules/chant.js';
import { changeLineup, maxHp, newGame, progressOf, restartStage, spawnFight, startRaid, step, takeEvents, tapSkill, tapUltimate } from '../src/rules/combat.js';
import { noEffects } from '../src/rules/effects.js';
import { rollDrop } from '../src/rules/gear.js';
import { heroStats } from '../src/rules/levels.js';
import { chantFor } from '../src/rules/siege-skills.js';
import { deploy, newSiege, replay, setAuto, stepSiege, takeSiegeEvents, useSkill, useUltimate } from '../src/rules/siege.js';
import { noStagger } from '../src/rules/stagger.js';
import { SLOTS, freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { noTricks } from '../src/rules/tricks.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { plain as bare } from './plain.js';
import { TABS } from '../src/ui/hero-page.js';
import { squadOf } from './siege-measure.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const { rhythm } = PASSIVES;
const { wind, ember, stone } = CHANTS;
const BOSS = 'oldStump';
const of = (events, type) => events.filter((e) => e.type === type);
const hits = (events, id) => of(events, 'damage').filter((e) => e.skill === id && e.monster);
const used = (events, id) => of(events, 'skill').filter((e) => e.skill === id).length;
const copy = (value) => JSON.parse(JSON.stringify(value));
const near = (a, b, what = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const everybody = (level) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));

// The Chanter and three friends in front of harmless monsters that stand still. Nobody does anything by themselves, and nobody is lucky.
function facing(bar = [], { kinds = ['mossling'], at = [40, 75, 110, 145], others = ['fighter', 'mage', 'archer'], hp = 1e9 } = {}) {
  const progress = sanitise({ stage: 10, cleared: 30, lineup: ['chanter', ...others], heroes: everybody(40) });
  for (const cls of ['chanter', ...others]) progress.heroes[cls].equipped = Array(SLOTS).fill(null);
  progress.heroes.chanter.equipped = [...bar, null, null, null, null].slice(0, SLOTS);
  progress.kingdom.levels.bossGate = 1;
  const game = newGame(progress, () => 0.99);
  const [hero, ...rest] = game.heroes;
  for (const h of game.heroes) Object.assign(h, { x: hero.x, attackIn: 1e9, strongIn: 1e9, castIn: 1e9 }); // all in one place, so everybody reaches the first monster
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => {
    const boss = !!MONSTERS[kind].boss;
    return { ...game.monsters[0], ...noEffects(), ...noTricks(kind), ...noStagger(boss), id: 500 + i, kind, boss, level: null, touch: boss ? 50 : 24, reach: boss ? 50 : 90, x: hero.x + at[i], hp, maxHp: hp, atk: 0, attackIn: 1e9, stunFor: 0 };
  });
  for (const helper of game.helpers) helper.attackIn = 1e9;
  run(game, DT);
  const castBy = (one, id, seconds = 0, byHand = true) => {
    Object.assign(one, { castIn: 0 });
    one.cooldowns[id] = 0;
    if (byHand) tapSkill(game, one.cls, id);
    const events = run(game, DT);
    one.castIn = 1e9;
    one.wanted = [];
    return [...events, ...run(game, seconds)];
  };
  return { game, hero, rest, monsters: game.monsters, first: game.monsters[0], castBy, cast: (...more) => castBy(hero, ...more) };
}
const atkOf = (hero) => heroStats(hero).atk;
const armorLeft = (m) => 1 - (MONSTERS[m.kind].armor ?? 0);
const sings = (game, id, more = {}) => Object.assign(game.chant, { id, old: null, beats: 0, full: 0, ...more });

// ---------- the words ----------

test('seven skills at the levels of everybody, and the words have the real numbers and fit a phone', () => {
  assert.deepEqual(skillsOf('chanter').map((id) => [id, SKILLS[id].level]), [['fanWave', 1], ['changeOfTune', 6], ['encore', 12], ['flyingFans', 16], ['bellOfEchoes', 20], ['secondVoice', 26], ['danceOfSilk', 30]]);
  const part = (n) => `${Math.round(n * 100)}%`;
  const says = (id, ...parts) => { for (const one of parts) assert.ok(SKILLS[id].about.includes(one), `${id}: ${one}`); assert.ok(SKILLS[id].about.length <= 125, `${id} ${SKILLS[id].about.length}`); };
  const { fanWave: wave, changeOfTune: tune, encore, flyingFans: fans, bellOfEchoes: bell, secondVoice: voice, danceOfSilk: dance } = SKILLS;
  says('fanWave', `${wave.power}x`, `${wave.chants.ember.cracks} crack`, part(wave.chants.stone.shield));
  says('changeOfTune', `${tune.old}s`);
  says('encore', `${encore.least}s or more`);
  says('flyingFans', `${fans.power}x`);
  says('bellOfEchoes', `${bell.time}s`, `${bell.power}x`);
  says('secondVoice', `${voice.time}s`, part(voice.share), part(voice.luck));
  says('danceOfSilk', `${dance.hits} hits`, `${dance.power}x`, `${dance.fullHits} hits`);
  assert.ok(rhythm.about.includes(`${rhythm.beats} beats`) && rhythm.about.includes(`${rhythm.time}s`) && ULTIMATES.lastVerse.about.includes(`${ULTIMATES.lastVerse.verse.time}s`));
  const words = TABS.passives.html({}, { cls: 'chanter', level: 1, gear: {}, hp: 1 });
  for (const one of [wind.faster, ember.more, stone.less, CHOICE.hurt].map(part).concat(`${rhythm.beats} beats`, `${rhythm.time} seconds`, 'Always on')) assert.ok(words.includes(one), one);
});

// ---------- the chants ----------

test('one chant always sounds while the Chanter stands: Wind for a group, Ember for a boss. Without the Chanter there is none', () => {
  const { game, hero } = facing();
  assert.deepEqual(game.chant, { id: 'wind', old: null, beats: 0, full: 0 });
  Object.assign(game, { waves: [[BOSS]], waveIn: 0 });
  assert.deepEqual(of(run(game, DT), 'chant').map((e) => e.id), ['ember'], 'with the wave of the boss');
  Object.assign(hero, { hp: 0 });
  game.verse = game.voice = 3;
  run(game, DT);
  assert.deepEqual([game.chant, game.verse, game.voice, hero.fallen], [null, 0, 0, true]);
  hero.reviveIn = 0;
  assert.equal(of(run(game, DT * 2), 'chant').length, 1);
  const other = newGame(sanitise({}), seeded(1));
  assert.ok(run(other, 20, () => assert.equal(other.chant, null)).every((e) => !['chant', 'beat', 'rhythm'].includes(e.type)));
});

test('Stone for a badly hurt squad, and it stays until the squad is well again, so it does not flicker', () => {
  const { game } = facing();
  const wave = (part) => {
    for (const h of game.heroes) h.hp = maxHp(h) * part;
    Object.assign(game, { waves: [['mossling']], waveIn: 0 });
    run(game, DT);
    return game.chant.id;
  };
  const between = (CHOICE.hurt + CHOICE.fine) / 2;
  assert.deepEqual([wave(between), wave(CHOICE.hurt - 0.05), wave(between), wave(CHOICE.fine + 0.05)], ['wind', 'stone', 'stone', 'wind']);
});

test('each chant does its part for all four heroes: faster attacks, more damage, less damage taken', () => {
  const { game, rest: [fighter], first } = facing([], { at: [20] });
  const blow = () => { fighter.attackIn = 0; return of(run(game, DT), 'damage').find((e) => e.monster).amount; };
  sings(game, 'stone');
  assert.equal(blow(), Math.round(atkOf(fighter)));
  near(fighter.attackIn, heroStats(fighter).attackEvery, 'without Wind');
  sings(game, 'ember');
  assert.equal(blow(), Math.round(atkOf(fighter) * (1 + ember.more)));
  sings(game, 'wind');
  blow();
  near(fighter.attackIn, heroStats(fighter).attackEvery / (1 + wind.faster), 'with Wind');
  const bite = () => { Object.assign(first, { atk: 100, attackIn: 0 }); const e = of(run(game, DT), 'damage').find((one) => one.hero); first.attackIn = 1e9; return e.amount; };
  const plain = bite();
  sings(game, 'stone');
  assert.ok(Math.abs(bite() - plain * (1 - stone.less)) <= 1);
});

// ---------- Rhythm ----------

test('every skill of anybody is a beat. 8 make the chant twice as strong for 5 seconds, then the count starts again', () => {
  const { game, rest: [fighter], castBy } = facing();
  fighter.equipped[0] = 'wideSweep';
  sings(game, 'ember');
  const events = [];
  for (let i = 0; i < rhythm.beats; i++) events.push(...castBy(fighter, 'wideSweep'));
  assert.deepEqual(of(events, 'beat').map((e) => e.beats), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(of(events, 'rhythm').length, 1);
  assert.equal(game.chant.beats, 0);
  near(chantBonus(game).more, ember.more * rhythm.times);
  assert.equal(of(castBy(fighter, 'wideSweep'), 'beat').length, 0, 'the count waits while it is full');
  run(game, rhythm.time);
  assert.deepEqual([game.chant.full, chantBonus(game).more], [0, ember.more]);
  assert.deepEqual(of(castBy(fighter, 'wideSweep'), 'beat').map((e) => e.beats), [1]);
});

test('normal attacks, strong hits, rings and echoes are no beats', () => {
  const { game, hero, rest, first } = facing(['bellOfEchoes'], { kinds: [BOSS] });
  for (const h of [hero, ...rest]) Object.assign(h, { attackIn: 0, strongIn: 0, castIn: 0 });
  game.auto = false;
  game.voices.push({ in: 0, target: first.id, damage: 10 });
  game.fields.push({ id: 1, kind: 'bell', skill: 'bellOfEchoes', target: first.id, x: first.x, radius: 90, left: 6, all: 6, rings: 3, damage: 5 });
  const events = run(game, 3);
  assert.ok(of(events, 'attack').length > 4 && of(events, 'strong').length === 4);
  assert.deepEqual([of(events, 'bell').length, of(events, 'echo').length, of(events, 'beat').length], [3, 1, 0]);
});

// ---------- the skills ----------

test('Fan Snap: two quick cuts by itself', () => {
  const { game, hero } = facing([], { kinds: [BOSS] });
  sings(game, 'stone');
  Object.assign(hero, { strongIn: 0, castIn: 0 });
  assert.equal(hits(run(game, 0.6), 'fanSnap').length, CLASSES.chanter.strong.hits);
});

test('Fan Wave: Wind pushes, Ember cracks, Stone shields the friend in front, and two chants do both', () => {
  const wave = (id, old = null, kinds = ['mossling', 'mossling']) => {
    const world = facing(['fanWave'], { kinds, at: [60, 90] });
    sings(world.game, id, { old });
    return { ...world, events: world.cast('fanWave', 0.4) };
  };
  const pushed = wave('wind');
  assert.equal(hits(pushed.events, 'fanWave').length, 2);
  assert.deepEqual([of(pushed.events, 'push').length, of(pushed.events, 'shield').length], [2, 0]);
  const cracked = wave('ember', null, [BOSS]);
  assert.deepEqual([cracked.first.cracks, of(cracked.events, 'push').length], [1, 0]);
  const { events, rest, game, cast } = wave('stone');
  const front = rest.reduce((a, b) => (b.x > a.x ? b : a));
  const most = maxHp(front) * SKILLS.fanWave.chants.stone.shield;
  assert.deepEqual(of(events, 'shield').map((e) => [e.hero, e.amount]), [[front.cls, Math.round(most)]]);
  sings(game, 'stone');
  cast('fanWave', 0.4);
  near(front.shield.amount, most, 'two never add up');
  const both = wave('ember', { id: 'stone', left: 4 }, [BOSS]);
  assert.deepEqual([both.first.cracks, of(both.events, 'shield').length], [1, 1]);
});

test('Change of Tune: a tap goes through the row, and the old chant sounds for 4 seconds more', () => {
  const { game, cast } = facing(['changeOfTune']);
  sings(game, 'wind');
  for (const [now, before] of [['ember', 'wind'], ['stone', 'ember'], ['wind', 'stone']]) {
    cast('changeOfTune');
    assert.deepEqual([game.chant.id, game.chant.old.id], [now, before]);
  }
  const sum = chantBonus(game);
  assert.deepEqual([sum.faster, sum.less, sum.more], [wind.faster, stone.less, 0]);
  run(game, SKILLS.changeOfTune.old);
  assert.deepEqual([game.chant.old, chantBonus(game).less], [null, 0]);
});

test('by itself Change of Tune takes what fits, and keeps Stone while the squad is hurt', () => {
  const auto = (id, kinds, part = 1) => {
    const { game, cast } = facing(['changeOfTune'], { kinds });
    sings(game, id);
    for (const h of game.heroes) h.hp = maxHp(h) * part;
    return [used(cast('changeOfTune', 0, false), 'changeOfTune'), game.chant.id];
  };
  assert.deepEqual([auto('wind', [BOSS]), auto('ember', [BOSS]), auto('stone', ['mossling']), auto('ember', [BOSS], 0.3), auto('stone', [BOSS], 0.3)],
    [[1, 'ember'], [1, 'wind'], [1, 'wind'], [1, 'stone'], [0, 'stone']]);
});

test('on Manual with Change of Tune on the bar only the player changes the chant. Without it the Chanter still chooses', () => {
  for (const [bar, id] of [[['changeOfTune'], 'stone'], [['fanWave'], 'ember']]) {
    const { game } = facing(bar);
    game.auto = false;
    sings(game, 'stone');
    Object.assign(game, { waves: [[BOSS]], waveIn: 0 });
    run(game, DT);
    assert.equal(game.chant.id, id);
  }
});

test('Encore: the longest wait of a friend is over. Never one of the Chanter, of the fallen or an ultimate, and by itself only if it is worth it', () => {
  const { game, hero, rest: [fighter, mage, archer], cast } = facing(['encore', 'danceOfSilk']);
  assert.equal(used(cast('encore'), 'encore'), 0, 'nobody waits');
  fighter.equipped[0] = 'groundShaker'; mage.equipped[0] = 'fallingStar'; archer.equipped[0] = 'moonArrow';
  hero.cooldowns.danceOfSilk = 16;
  fighter.cooldowns.groundShaker = 9; mage.cooldowns.fallingStar = 12; archer.cooldowns.moonArrow = 15;
  Object.assign(archer, { fallen: true, hp: 0, reviveIn: 1e9 });
  const charge = mage.ult.charge;
  assert.deepEqual(of(cast('encore', 0, false), 'encore').map(({ from, to, skill }) => [from, to, skill]), [['chanter', 'mage', 'fallingStar']]);
  assert.ok(mage.cooldowns.fallingStar === 0 && fighter.cooldowns.groundShaker > 8 && hero.cooldowns.danceOfSilk > 15 && mage.ult.charge - charge < 0.01);
  assert.ok(SKILLS.encore.cd - hero.cooldowns.encore < 0.1);
  fighter.cooldowns.groundShaker = SKILLS.encore.least - 1;
  assert.equal(used(cast('encore', 0, false), 'encore'), 0);
  assert.equal(used(cast('encore'), 'encore'), 1, 'a tap does not mind');
});

test('Flying Fans hit everybody there and back, also behind a boss. Each way that hits is one more beat', () => {
  const { game, first, cast } = facing(['flyingFans'], { kinds: ['mossling', BOSS, 'mossling'], at: [40, 70, 150] });
  sings(game, 'stone');
  const events = cast('flyingFans', 1);
  const [fans] = of(events, 'fans');
  assert.ok(fans.toX > first.x && fans.out < fans.back);
  assert.deepEqual(hits(events, 'flyingFans').map((e) => e.monster), [500, 501, 502, 500, 501, 502]);
  assert.equal(of(events, 'beat').length, 3, 'the skill and both ways');
  const gone = facing(['flyingFans'], { hp: 1 });
  sings(gone.game, 'stone');
  assert.equal(of(gone.cast('flyingFans', 1), 'beat').length, 2, 'nobody is left on the way back');
});

test('the bell hangs over the strongest one and follows it. Every skill rings it for everybody close by, and it goes with its monster', () => {
  const { game, hero, rest: [fighter], monsters, cast, castBy } = facing(['bellOfEchoes'], { kinds: ['mossling', BOSS, 'mossling'], at: [40, 80, 400] });
  sings(game, 'stone');
  assert.equal(of(cast('bellOfEchoes'), 'bell').length, 0, 'not by itself');
  const [bell] = game.fields;
  assert.deepEqual([bell.kind, bell.target], ['bell', 501]);
  monsters[1].x += 10;
  fighter.equipped[0] = 'standFirm';
  const events = castBy(fighter, 'standFirm');
  assert.deepEqual(of(events, 'bell').map(({ target, radius }) => [target, radius]), [[501, SKILLS.bellOfEchoes.radius]]);
  assert.ok(Math.abs(of(events, 'bell')[0].x - monsters[1].x) < 2, 'it followed');
  assert.deepEqual(of(events, 'damage').filter((e) => e.bell).map((e) => [e.monster, e.amount]), [0, 1].map((i) => [500 + i, Math.round(atkOf(hero) * SKILLS.bellOfEchoes.power * armorLeft(monsters[i]))]));
  run(game, SKILLS.bellOfEchoes.time);
  assert.equal(game.fields.length, 0);
  cast('bellOfEchoes');
  monsters[1].hp = 0;
  run(game, 2 * DT);
  assert.equal(game.fields.length, 0);
});

test('Second Voice: a critical hit does 30% again a moment later, once, and everybody is a little luckier', () => {
  const { game, rest: [fighter], first, cast } = facing(['secondVoice'], { at: [20] });
  cast('secondVoice');
  near(game.voice, SKILLS.secondVoice.time, 'voice');
  sings(game, 'stone');
  const blow = (luck) => { game.random = () => luck; fighter.attackIn = 0; return run(game, 0.5); };
  assert.equal(of(blow(0.5), 'echo').length, 0);
  const events = blow(SKILLS.secondVoice.luck - 0.01);
  const [hit] = of(events, 'damage');
  assert.deepEqual([hit.crit, of(events, 'echo').map(({ target, damage }) => [target, damage])], [true, [[first.id, Math.round(atkOf(fighter) * 2 * SKILLS.secondVoice.share)]]]);
  game.voice = 0;
  assert.equal(of(blow(0), 'echo').length, 0);
});

test('Dance of Silk: 6 hits for a whole group, 9 during a full Rhythm', () => {
  for (const [full, count] of [[0, SKILLS.danceOfSilk.hits], [5, SKILLS.danceOfSilk.fullHits]]) {
    const { game, cast } = facing(['danceOfSilk'], { kinds: ['mossling', 'mossling', 'mossling'] });
    sings(game, 'stone', { full });
    const events = cast('danceOfSilk', 2);
    for (const id of [500, 501, 502]) assert.equal(hits(events, 'danceOfSilk').filter((e) => e.monster === id).length, count);
  }
});

test('The Last Verse: all three chants for 8 seconds, and only the ultimates of the others fill faster', () => {
  const { game, hero, rest: [fighter] } = facing([], { kinds: [BOSS] });
  const { verse, time } = ULTIMATES.lastVerse;
  sings(game, 'wind');
  hero.ult.charge = 1;
  fighter.ult.charge = 0;
  hero.castIn = 0;
  assert.ok(tapUltimate(game, 'chanter'));
  run(game, time);
  assert.ok(game.verse > verse.time - 1);
  assert.deepEqual(chantBonus(game), { faster: wind.faster, more: ember.more, less: stone.less });
  const [mine, before] = [hero.ult.charge, fighter.ult.charge];
  run(game, 4);
  assert.ok(Math.abs(fighter.ult.charge - before - (hero.ult.charge - mine) - 4 * verse.fills) < 0.001);
  run(game, verse.time);
  assert.deepEqual([game.verse, chantBonus(game).more], [0, 0]);
});

test('nobody is ever healed by the Chanter', () => {
  const { game, cast } = facing(skillsOf('chanter').slice(0, 4), { kinds: [BOSS] });
  for (const h of game.heroes) h.hp = maxHp(h) / 2;
  const events = [];
  for (const id of skillsOf('chanter')) { game.heroes[0].equipped[0] = id; events.push(...cast(id, 1)); }
  assert.equal(of(events, 'heal').length, 0);
});

// ---------- joining, gear and saves ----------

test('clearing 2-7 brings the Chanter once, one level under the weakest, with fans', () => {
  const game = newGame(sanitise({ stage: 17, cleared: 16, fight: 9, heroes: everybody(24) }), seeded(1));
  assert.ok(!game.bench.some((h) => h.cls === 'chanter'));
  takeEvents(game);
  spawnFight(game);
  Object.assign(game, { waves: [] });
  game.monsters.length = 1;
  game.monsters[0].hp = 0;
  step(game, DT);
  assert.deepEqual(of(takeEvents(game), 'join').map((e) => e.hero), ['chanter']);
  const chanter = game.bench.find((h) => h.cls === 'chanter');
  assert.deepEqual([chanter.level, chanter.gear.weapon.type, chanter.gear.weapon.rank], [23, 'fans', 'rare']);
});

test('an older save keeps everything and gets the Chanter once if it is past 2-7. Before that the Chanter is taken out', () => {
  assert.equal(SAVE_VERSION, 28, 'an older page would throw the Chanter away');
  const { chanter, ...others } = everybody(30);
  const raw = { stage: 28, cleared: 27, gold: 5, lineup: ['berserker', 'monk', 'hunter', 'mage'], heroes: others, bag: [{ id: 3, type: 'hat', tier: 2, rank: 'epic' }], nextItem: 40 };
  const game = newGame(sanitise(copy(raw), NaN, 25));
  assert.deepEqual(takeEvents(game), [{ type: 'join', hero: 'chanter' }]);
  const after = progressOf(game);
  assert.deepEqual([after.lineup, bare(after.bag), after.gold, after.heroes.chanter.level], [raw.lineup, raw.bag, 5, 29]);
  for (const cls of Object.keys(others)) assert.deepEqual([after.heroes[cls].level, after.heroes[cls].equipped], [30, others[cls].equipped]);
  assert.deepEqual(copy(progressOf(newGame(sanitise(copy(after))))), copy(after), 'and reads back the same');
  assert.ok(!('chant' in after || 'verse' in after), 'nothing of the song is saved');
  const early = sanitise({ stage: 17, cleared: 16, heroes: { ...others, chanter: { ...chanter, gear: { weapon: { id: 5, type: 'fans', tier: 8, rank: 'rare' } } } } });
  assert.deepEqual([early.heroes.chanter, early.bag.map((i) => i.type)], [undefined, ['fans']]);
  for (const odd of [null, 7, 'x', [], { level: 'NaN', equipped: ['__proto__', 'fanWave', 'fanWave', {}], gear: { weapon: 'fans' } }]) {
    const run1 = newGame(sanitise({ stage: 28, cleared: 27, heroes: { chanter: odd } }), seeded(2));
    assert.ok([...run1.heroes, ...run1.bench].filter((h) => h.cls === 'chanter').length === 1);
  }
});

test('fans only drop once the Chanter is here', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(28, true, luck, joined).type).filter((type) => type === 'fans').length; };
  const before = Object.keys(CLASSES).filter((cls) => cls !== 'chanter');
  assert.equal(drops(before), 0);
  assert.ok(drops([...before, 'chanter']) > 3000 * 0.04);
});

// ---------- raids ----------

const camp = { id: 'test', level: 7, buildings: [{ kind: 'hall', x: 11, y: 11, level: 5 }], walls: [], army: {}, reward: {} };
function raid(skills, { squad = ['chanter', 'fighter'], auto = false } = {}) {
  const heroes = squadOf(squad, 40, 11).map((h) => ({ ...h, skills: h.cls === 'chanter' ? skills : ['wideSweep', 'groundShaker'] }));
  const setup = { camp, heroes, army: { militia: 10, slinger: 0, level: 1 }, items: [], seed: 1 };
  const siege = newSiege(setup);
  setAuto(siege, auto);
  deploy(siege, 'heroes', 5, 12);
  deploy(siege, 'militia', 5, 12);
  const go = (seconds) => { for (let t = 0; t < seconds; t += 0.05) stepSiege(siege, 0.05); return takeSiegeEvents(siege); };
  go(8);
  return { setup, siege, go, chanter: siege.units.find((u) => u.cls === 'chanter'), fighter: siege.units.find((u) => u.cls === 'fighter') };
}

test('in a raid: Ember for the Lantern Hall, all of it for heroes, half for warriors close by, and none once the Chanter is down', () => {
  const { siege, go, chanter, fighter } = raid(['fanWave', 'encore']);
  assert.equal(siege.chant.id, 'ember');
  const militia = siege.units.find((u) => u.kind === 'militia' && !u.down);
  Object.assign(militia, { x: chanter.x, y: chanter.y });
  assert.deepEqual([chantFor(siege, fighter).more, chantFor(siege, militia).more], [ember.more, ember.more * SIEGE_CHANT.warriors]);
  militia.x = chanter.x - SIEGE_CHANT.near - 0.1;
  assert.equal(chantFor(siege, militia).more, 0);
  chanter.down = true;
  go(0.1);
  assert.deepEqual([siege.chant, chantFor(siege, fighter).more], [null, 0]);
});

test('in a raid: Change of Tune, Encore, the bell, Second Voice and the verse do their work', () => {
  const tune = raid(['changeOfTune', 'encore']);
  assert.ok(useSkill(tune.siege, 'chanter', 0));
  assert.deepEqual([tune.siege.chant.id, tune.siege.chant.old.id], ['ember', 'wind']);
  assert.equal(useSkill(tune.siege, 'chanter', 1), false, 'nobody waits');
  assert.ok(useSkill(tune.siege, 'fighter', 1));
  assert.ok(useSkill(tune.siege, 'chanter', 1));
  assert.equal(tune.fighter.skills[1].left, 0);
  assert.equal(tune.siege.chant.beats, 3);

  const bell = raid(['bellOfEchoes', 'secondVoice']);
  assert.ok(useSkill(bell.siege, 'chanter', 0) && useSkill(bell.siege, 'chanter', 1));
  near(bell.siege.voice, SKILLS.secondVoice.time);
  bell.fighter.sure = true;
  const events = bell.go(1);
  assert.deepEqual([of(events, 'bell').length, of(events, 'echo').length >= 1], [1, true]);
  bell.go(SKILLS.bellOfEchoes.time);
  assert.deepEqual([bell.siege.bell, bell.siege.voice], [null, 0]);
  bell.chanter.ult.charge = 1;
  assert.ok(useUltimate(bell.siege, 'chanter'));
  near(bell.siege.verse, ULTIMATES.lastVerse.verse.time);
});

test('a raid with the Chanter on Auto plays again the same from its commands', () => {
  for (const skills of [['changeOfTune', 'encore'], ['bellOfEchoes', 'secondVoice'], ['flyingFans', 'danceOfSilk']]) {
    const { siege, setup } = raid(skills, { squad: ['chanter', 'fighter', 'rogue', 'mage'], auto: true });
    while (!siege.over) stepSiege(siege, 0.1);
    const again = replay({ ...setup, log: copy(siege.log) });
    assert.equal(JSON.stringify({ ...again, events: [], rest: 0 }), JSON.stringify({ ...siege, events: [], rest: 0 }));
  }
});

// ---------- ends in the middle, and long runs ----------

test('a restart, a new line-up and a raid leave nothing behind', () => {
  const ends = {
    restart: ({ game }) => restartStage(game),
    lineup: ({ game }) => changeLineup(game, [...game.heroes.map((h) => h.cls)].reverse()),
    raid: ({ game }) => assert.ok(startRaid(game, 'drownedBell', 1)),
  };
  for (const [name, end] of Object.entries(ends)) {
    const one = facing(['flyingFans'], { kinds: [BOSS] });
    one.cast('flyingFans');
    Object.assign(one.game, { verse: 5, voice: 5, voices: [{ in: 1, target: 500, damage: 1 }] });
    assert.equal(one.game.fans.length, 2);
    end(one);
    const { chant, verse, voice, fans, voices } = one.game;
    assert.deepEqual([chant, verse, voice, fans, voices], [null, 0, 0, [], []], name);
    run(one.game, 2);
  }
});

test('long random runs: every skill is used, Encore never helps one skill twice within its wait, and no number goes wrong', () => {
  const seen = new Set();
  const bars = [['fanWave', 'changeOfTune', 'encore', 'danceOfSilk'], ['flyingFans', 'bellOfEchoes', 'secondVoice', 'encore']];
  for (const [i, lineup] of [['fighter', 'chanter', 'mage', 'rogue'], ['berserker', 'monk', 'chanter', 'witch'], ['chanter', 'rogue', 'archer', 'hunter']].entries()) for (const stage of [26, 30]) {
    const heroes = everybody(34);
    heroes.chanter.equipped = bars[(i + stage / 2) % 2];
    const game = newGame(sanitise({ stage, cleared: 30, repeat: true, lineup, heroes }), seeded(i + stage));
    const taps = seeded(i + 50);
    const helped = {};
    for (let t = 0; t < 500; t += 1 / 30) {
      if (taps() < 0.02) tapSkill(game, 'chanter', heroes.chanter.equipped[Math.floor(taps() * 4)]);
      step(game, 1 / 30);
      for (const e of takeEvents(game)) {
        if (e.type === 'skill') seen.add(e.skill);
        if (['ultimate', 'rhythm', 'echo', 'bell'].includes(e.type)) seen.add(e.id ?? e.type);
        if (e.type === 'stageclear' || e.type === 'restart') for (const key in helped) delete helped[key]; // everything is ready again
        if (e.type !== 'encore') continue;
        assert.ok(e.to !== 'chanter' && !(t - helped[e.skill] < SKILLS.encore.cd - 0.1), `${e.skill} again after ${t - helped[e.skill]}`);
        helped[e.skill] = t;
      }
      assert.ok([...game.heroes, ...game.monsters, ...game.fields].every((one) => Number.isFinite(one.x) && Number.isFinite(one.hp ?? one.left)));
      const here = game.heroes.some((h) => h.cls === 'chanter' && !h.fallen);
      if (!here) assert.deepEqual([game.chant, game.verse, game.voice], [null, 0, 0]);
      else if (game.chant) assert.ok(game.chant.beats >= 0 && game.chant.beats < rhythm.beats && game.chant.full >= 0 && game.chant.full <= rhythm.time && game.verse >= 0);
    }
  }
  assert.ok([...skillsOf('chanter'), 'lastVerse', 'rhythm', 'echo', 'bell'].every((id) => seen.has(id)), [...seen].join());
});

test('in a raid: a Chanter who falls while the fans are still in the air stops nothing', () => {
  const { siege, chanter, go } = raid(['flyingFans', 'fanWave']);
  siege.due.push({ in: 0.2, at: chanter.id, x: chanter.x, y: chanter.y, damage: 1e9 }); // a shot of a tower that lands in the same step
  assert.ok(useSkill(siege, 'chanter', 0));
  go(1);
  assert.equal(siege.chant, null);
});

test('a new wave does not cut the two chants of Change of Tune short', () => {
  const { game, cast } = facing(['changeOfTune']);
  sings(game, 'wind');
  cast('changeOfTune');
  game.auto = true;
  game.heroes.find((h) => h.cls === 'chanter').equipped = ['fanWave', null, null, null];
  Object.assign(game, { waves: [['mossling']], waveIn: 0 });
  run(game, 1);
  assert.deepEqual([game.chant.id, game.chant.old?.id], ['ember', 'wind']);
});

test('on Manual the chant of the player comes back after a fall', () => {
  const { game, cast } = facing(['changeOfTune']);
  game.auto = false;
  sings(game, 'ember');
  cast('changeOfTune');
  assert.equal(game.chant.id, 'stone');
  const chanter = game.heroes.find((h) => h.cls === 'chanter');
  Object.assign(chanter, { fallen: true, hp: 0 });
  game.chant = null;
  run(game, DT);
  Object.assign(chanter, { fallen: false, hp: maxHp(chanter) });
  run(game, DT);
  assert.equal(game.chant?.id, 'stone');
});

test('Ember also makes poison and the bites of helpers stronger', () => {
  const poison = (id) => {
    const { game } = facing([], { others: ['fighter', 'mage', 'witch'] });
    sings(game, id);
    const witch = game.heroes.find((h) => h.cls === 'witch');
    witch.attackIn = 0;
    const events = run(game, 4);
    return of(events, 'poisontick')[0]?.amount;
  };
  const [plain, hot] = [poison('wind'), poison('ember')];
  assert.ok(plain && Math.abs(hot - plain * (1 + ember.more)) <= 1, `${plain} and ${hot}`);
});
