// Rerolls of gear. The luck and the signature both come from a secret that never leaves this computer, so nobody can make up a lucky item.
// The luck belongs to the player, the item and how much was paid for it so far: asking again gives the same answer, and skipping ahead costs as much.
import { createHmac, randomBytes } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { luckFrom, packItem, unpackItem } from '../src/rules/gear-lines.js';
import { cleanWish, hasLines, itemOf, mostHits, reroll } from '../src/rules/reroll.js';
import { cleanItem } from '../src/save.js';

const FILE = 'reroll-secret.txt';

// The secret is made once and then stays. Without the old one, signed items could not be changed any more.
async function readSecret(dir) {
  const file = join(dir, FILE);
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(file, `${randomBytes(32).toString('hex')}\n`, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const secret = (await fs.readFile(file, 'utf8')).trim();
  if (!/^[0-9a-f]{64}$/.test(secret)) throw Object.assign(new Error('damaged'), { code: `${FILE} is damaged` });
  return secret;
}

export function createRolls(dir) {
  let secret = null;
  const hash = (...parts) => createHmac('sha256', secret).update(parts.join(' ')).digest('hex');
  const plain = ({ turns, sig, lit, ...item }) => `${packItem(item)} ${turns?.join() ?? ''}`;
  const sign = (player, item) => ({ ...item, sig: hash('item', player, plain(item)).slice(0, 16) });

  return {
    async prepare() { secret ??= await readSecret(dir); },
    // Was this item made by a reroll here, for this player?
    isSigned: (player, item) => !!item.turns && sign(player, item).sig === item.sig,
    // save: { nextItem, bag, heroes } as it was last written. text: the item as the page has it. Gives back null if that cannot be.
    roll(player, save, text, wish) {
      const item = typeof text === 'string' && text.length < 400 ? cleanItem(unpackItem(text)) : null;
      const asked = cleanWish(wish);
      if (!item || !asked) return null;
      // Only what is in the save, so nobody gets a signature for an item that they never found. The page saves first.
      // An item that was rerolled has its signature, and may be some rerolls further than the save. Any other one is exactly as it was saved.
      const saved = itemOf({ bag: save.bag, heroes: Object.values(save.heroes), bench: [] }, item.id);
      if (!saved || !hasLines(saved) || saved.type !== item.type || saved.tier !== item.tier) return null;
      if (item.turns ? !this.isSigned(player, item) : packItem({ ...saved, lit: 0 }) !== packItem({ ...item, lit: 0 })) return null;
      if (asked.want.length && asked.least > mostHits(item, asked.kind, asked.locks, asked.want)) return null; // would only burn gold
      const { keep, fresh, up, tries } = reroll(item, asked, (kind, paid) => luckFrom(hash('luck', player, item.id, kind, paid)));
      return { item: packItem(sign(player, keep)), fresh: fresh && packItem(sign(player, fresh)), up, tries };
    },
  };
}
