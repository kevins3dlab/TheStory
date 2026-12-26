// No hero may look older than the others: everybody has own moves for every attack and skill, and something to see at the hero while casting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { SKILL_VISUALS } from '../src/data/skill-visuals.js';
import { SHAPES } from '../src/ui/effects.js';
import { MOVES, poseAt } from '../src/ui/hand/poses.js';

const skillsOf = (cls) => [CLASSES[cls].strong.id, ...Object.keys(SKILLS).filter((id) => SKILLS[id].cls === cls)];

test('every hero has a move of its own for every skill, and more than one normal attack', () => {
  for (const cls of Object.keys(CLASSES)) {
    assert.ok(MOVES[cls]?.combo.length > 1, `${cls}: normal attacks`);
    for (const id of skillsOf(cls)) assert.ok(MOVES[cls][id]?.length, `${cls}: ${id}`);
    assert.ok(new Set(skillsOf(cls).map((id) => MOVES[cls][id].join())).size >= 5, `${cls}: too many skills look the same`);
  }
});

test('every skill shows something at the hero when it is cast', () => {
  for (const cls of Object.keys(CLASSES)) for (const id of skillsOf(cls)) {
    const parts = SHAPES[SKILL_VISUALS[id].shape];
    assert.ok(parts.cast || parts.castUnder, id);
  }
});

test('a move goes from its first to its last drawing', () => {
  const seen = [0.95, 0.75, 0.5, 0.2].map((cast) => poseAt({ cls: 'mage', skill: 'emberRain', cast }));
  assert.deepEqual(seen, MOVES.mage.emberRain);
});
