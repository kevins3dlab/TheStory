import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { FIGHTS, MAX_STAGE, MONSTERS } from '../src/data/monsters.js';
import { MAX_LEVEL, expNeeded, gainExp } from '../src/rules/levels.js';
import { kindAt } from '../src/rules/stages.js';
import { canUse, equip, freshHero, isValidLineup, placeInLineup, skillsOf, unequip, unlockSkills } from '../src/rules/team.js';

test('data makes sense: a strong hit and 7 skills per class, 10 fights with a boss only at the end', () => {
  for (const cls of Object.keys(CLASSES)) {
    assert.equal(skillsOf(cls).length, 7);
    assert.ok(skillsOf(cls).some((id) => SKILLS[id].level === 1), `${cls} has something to press from the start`);
    const { id, name, cd, power, about } = CLASSES[cls].strong;
    assert.ok(!Object.hasOwn(SKILLS, id) && name && about && cd > 0 && power > 0, `${cls}: the strong hit is not a skill`);
  }
  assert.ok(Object.values(SKILLS).every((s) => s.level >= 1 && s.level <= MAX_LEVEL && s.cd > 0));
  for (const plan of FIGHTS) {
    assert.equal(plan.length, 10);
    plan.forEach((fight, i) => assert.equal(fight.flat().filter((job) => job === 'boss').length, i === 9 ? 1 : 0));
    for (let stage = 1; stage <= MAX_STAGE; stage++) for (const job of plan.flat(2)) assert.equal(!!MONSTERS[kindAt(job, stage)].boss, job === 'boss', `${job} on ${stage}`);
  }
});

test('line-ups need four different heroes who have joined', () => {
  const joined = ['fighter', 'rogue', 'mage', 'archer'];
  assert.ok(isValidLineup(['archer', 'fighter', 'mage', 'rogue'], joined));
  assert.equal(isValidLineup(['archer', 'fighter', 'rogue', 'witch'], joined), false);
  assert.ok(isValidLineup(['archer', 'fighter', 'rogue', 'witch'], [...joined, 'witch']));
  for (const bad of [null, 'abcd', [], ['fighter', 'mage', 'rogue'], ['fighter', 'mage', 'mage', 'archer'], ['fighter', 'rogue', 'mage', 'toString'], [1, 2, 3, 4], [...joined, 'fighter']]) {
    assert.equal(isValidLineup(bad, joined), false);
  }
});

test('picking a class for a place swaps the two heroes, or sends one to the bench', () => {
  assert.deepEqual(placeInLineup(['fighter', 'mage', 'archer'], 1, 'rogue'), ['fighter', 'rogue', 'archer']);
  assert.deepEqual(placeInLineup(['fighter', 'mage', 'archer'], 0, 'archer'), ['archer', 'mage', 'fighter']);
  assert.deepEqual(placeInLineup(['fighter', 'mage', 'archer'], 0, 'wizard'), ['fighter', 'mage', 'archer']);
});

test('skills unlock by level and only for their own class', () => {
  const hero = freshHero('fighter');
  assert.deepEqual(hero.equipped, ['shieldBump', null, null, null]);
  assert.equal(equip(hero, 'standFirm'), false);
  hero.level = 6;
  assert.equal(equip(hero, 'standFirm'), true);
  assert.equal(equip(hero, 'standFirm'), false, 'not twice');
  assert.equal(equip(hero, 'heavySwing'), false, 'a strong hit is not a skill');
  assert.equal(equip(hero, 'warmGlow'), false, 'not a mage skill');
  assert.equal(canUse(hero, 'constructor'), false);
});

test('only four skills fit; one must come off first', () => {
  const hero = { ...freshHero('fighter'), level: MAX_LEVEL };
  ['standFirm', 'wideSweep', 'groundShaker'].forEach((id) => assert.ok(equip(hero, id)));
  assert.equal(equip(hero, 'secondWind'), false);
  assert.ok(unequip(hero, 1));
  assert.ok(equip(hero, 'secondWind'));
  assert.deepEqual(hero.equipped, ['shieldBump', 'secondWind', 'wideSweep', 'groundShaker']);
});

test('newly unlocked skills fill free slots', () => {
  const hero = freshHero('archer');
  hero.level = 8;
  assert.deepEqual(unlockSkills(hero, 1), ['pinningShot']);
  assert.deepEqual(hero.equipped, ['longShot', 'pinningShot', null, null]);
});

test('one big reward can give several levels, and level 60 is the top', () => {
  const hero = freshHero('mage');
  assert.equal(gainExp(hero, expNeeded(1) + expNeeded(2) + 5), 2);
  assert.equal(hero.level, 3);
  assert.equal(hero.exp, 5);
  gainExp(hero, 1e9);
  assert.equal(hero.level, MAX_LEVEL);
  assert.equal(hero.exp, 0);
  assert.equal(gainExp(hero, 100), 0);
});
