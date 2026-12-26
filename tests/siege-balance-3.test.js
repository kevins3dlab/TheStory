// See siege-balance.js.
import { test } from 'node:test';
import { checkKinds } from './siege-balance.js';

test('militia and slingers are each the better choice in two camps', () => checkKinds(['militia', 'slinger']));
