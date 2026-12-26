// How a weapon is held: over the arm and its shoulder, under the fingers. Never behind the arm that carries it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arm } from '../src/ui/hand/body.js';

test('whatever a hand holds lies before the arm and behind the fingers', () => {
  for (const near of [true, false]) {
    const order = [];
    const pen = { cel: (_, colour) => order.push(colour) };
    const says = (word) => () => order.push(word);
    arm(pen, [0, 0], [[4, 6], [8, 10], 0], { sleeve: 'arm', hand: 'fingers', cuff: says('cuff'), weapon: says('weapon'), over: says('over'), shoulder: says('shoulder') }, near);
    assert.deepEqual(order, ['arm', 'cuff', ...(near ? ['shoulder'] : []), 'weapon', 'fingers', 'over']);
  }
});
