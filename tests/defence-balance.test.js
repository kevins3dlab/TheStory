// How good the player's own defence is, against a player at the same level of the Lantern Hall. All numbers: node tests/siege-measure.js home
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startLayout } from '../src/rules/kingdom.js';
import { CANNONS, RING, TOWERS, attacks, careless, good, homeOf, mean, scoreOf } from './siege-measure.js';

const FOUR = [0, 0.25, 0.5, 0.75].map((side) => side + 0.0625);
const lanterns = (list) => mean(list.map((one) => one.over.lanterns));
const share = (list) => mean(list.map((one) => one.over.share));
const only = (ids, level) => Object.fromEntries(ids.map((id) => [id, level]));

for (const hall of [1, 2, 3, 4, 5]) {
  test(`hall level ${hall}: a good ring holds a careless attack, and each kind of upgrade helps`, () => {
    const against = (camp, plan) => attacks(camp, hall, plan, FOUR);
    const ring = homeOf(RING, hall);
    const [bad, best] = [against(ring, careless), against(ring, good)];
    assert.ok(lanterns(bad) < 1, `careless: ${lanterns(bad)}`);
    assert.ok(lanterns(best) > 1.4 && lanterns(best) < 2.7, `good: ${lanterns(best)}`);
    const start = homeOf(startLayout(), hall);
    assert.ok(lanterns(against(start, good)) > 2.7, 'with the places of the first day the attacker wins');
    assert.ok(share(against(start, careless)) - share(bad) > 0.2, 'where things stand makes a clear difference');
    const score = (some) => mean(against(homeOf(RING, hall, hall - 1, some), careless).map(scoreOf));
    const under = score({});
    for (const [name, some] of Object.entries({ towers: only(TOWERS, hall), cannons: only(CANNONS, hall), ...(hall > 1 ? { walls: { wall: hall } } : {}) })) assert.ok(score(some) < under - 0.1, `${name}: ${score(some)}, without ${under}`);
  });
}
