// See siege-balance.js.
import { test } from 'node:test';
import { CAMPS } from '../src/data/siege.js';
import { checkCamps } from './siege-balance.js';

test('the other camps: good to win with a good plan, harder from one place, hard without skills', () => checkCamps(CAMPS.slice(6)));
