// See siege-balance.js.
import { test } from 'node:test';
import { checkKinds } from './siege-balance.js';

test('shieldbearers and wallbreakers are each the better choice in two camps', () => checkKinds(['shieldbearer', 'wallbreaker']));
