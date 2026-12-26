// How hard the camps are, for the four siege-balance tests. They are apart from each other so they can run at the same time: together they take two minutes.
import assert from 'node:assert/strict';
import { CAMPS } from '../src/data/siege.js';
import { EIGHT, SQUADS, careless, fourOf, good, mean, mostGroups, play, scoreOf, TYPICAL, typical } from './siege-measure.js';

// At its level each camp is good to win with a good plan, harder from one place, and hard without skills.
export function checkCamps(camps) {
  for (const camp of camps) {
    const all = (plan) => SQUADS.flatMap((squad) => { const setup = typical(camp, squad); return EIGHT.map((side) => play({ ...setup, plan: plan(side, setup.groups) })); });
    const lanterns = (list) => mean(list.map((one) => one.over.lanterns));
    const [bad, auto, best] = [all(careless), all((side, groups) => ({ ...careless(side, groups), auto: true })), all(good)];
    assert.ok(lanterns(bad) < 1.9, `${camp.id} careless: ${lanterns(bad)}`);
    assert.ok(lanterns(best) > 2.5, `${camp.id} good: ${lanterns(best)}`);
    if (CAMPS.indexOf(camp) > 1) assert.ok(lanterns(best) - lanterns(auto) >= 0.25, `${camp.id}: ${lanterns(auto)} from one place, ${lanterns(best)} with a plan`);
    const seconds = mean(best.map((one) => one.time));
    assert.ok(seconds > 60 && seconds < 150, `${camp.id}: ${seconds} s`);
  }
}

// Each kind of warrior is the better choice for four groups in at least two camps.
export function checkKinds(kinds) {
  const best = { militia: ['woodcutters', 'tollBend'], slinger: ['powderRow', 'brambleMaze'], shieldbearer: ['crowhold', 'longLane'], wallbreaker: ['thornring', 'foxfireKeep'] };
  for (const kind of kinds) for (const id of best[kind]) {
    const camp = CAMPS.find((one) => one.id === id);
    const score = (one) => mean(SQUADS.flatMap((squad) => {
      const groups = fourOf(one, mostGroups(TYPICAL[id].camp));
      return EIGHT.map((side) => scoreOf(play({ ...typical(camp, squad, { groups }), plan: good(side, groups) })));
    }));
    const other = kind === 'militia' ? 'slinger' : 'militia';
    assert.ok(score(kind) > score(other), `${id}: ${kind} ${score(kind)}, ${other} ${score(other)}`);
  }
}
