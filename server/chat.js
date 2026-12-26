// The chat: one world for everybody and private chats between two players. Kept in <dir>/chat.json, apart from accounts and saves.
// Who somebody is comes from the account that is logged in, never from the page. Others are only ever told names, not player ids.
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { isObject } from '../src/save.js';
import { createFiles } from './files.js';
import { PLAYER_ID, PlayerError } from './players.js';

const VERSION = 1;
export const MAX_TEXT = 200; // characters
export const KEEP = { world: 200, pair: 100, all: 5000 };
export const SPEED = [{ most: 5, time: 10_000 }, { most: 20, time: 60_000 }]; // messages of one player
const MAX_MUTED = 100;

// One line of plain text. Hidden characters are taken out, only the glue inside of emojis stays. Piles of accents are cut down.
export function cleanText(raw) {
  const text = (typeof raw === 'string' && raw.length <= MAX_TEXT * 20 ? raw : '').normalize('NFC')
    .replace(/[\s\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/(?<!\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu, '')
    .replace(/(?!\u200D)[\p{Cc}\p{Cf}\p{Cs}\p{Co}]/gu, '')
    .replace(/(\p{M}{3})\p{M}+/gu, '$1').trim();
  if (!/[^\s\p{M}\u115F\u1160\u2800\u3164\uFFA0]/u.test(text)) throw new PlayerError('bad', 'Write something first.');
  if ([...text].length > MAX_TEXT) throw new PlayerError('bad', `That is too long. A message has room for ${MAX_TEXT} characters.`);
  return text;
}

const isId = (v) => typeof v === 'string' && PLAYER_ID.test(v);
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
const isMessage = (m) => isObject(m) && isCount(m.id) && isCount(m.seq) && isCount(m.at) && isId(m.from) && typeof m.name === 'string'
  && (m.to === null || (isId(m.to) && typeof m.toName === 'string')) && typeof m.text === 'string';
const empty = () => ({ last: 0, messages: [], muted: {}, read: {} });

// last: the newest number. Every message has an id, and a seq that is new again when it is deleted, so pages that ask for news hear about it.
// muted: { [player]: [{ id, name }] }. read: { [player]: { [chat]: id of the last message seen } }, chat: 'world' or the other player.
function parseChat(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!isObject(raw) || raw.version !== VERSION || !Array.isArray(raw.messages) || !raw.messages.every(isMessage) || !isObject(raw.muted) || !isObject(raw.read)) return null;
  const mine = (group, fits) => Object.fromEntries(Object.entries(group).filter(([id, value]) => isId(id) && fits(value)));
  return {
    last: Math.max(isCount(raw.last) ? raw.last : 0, ...raw.messages.map((m) => m.seq)),
    messages: raw.messages,
    muted: mine(raw.muted, (list) => Array.isArray(list) && list.every((one) => isObject(one) && isId(one.id) && typeof one.name === 'string')),
    read: mine(raw.read, (chats) => isObject(chats) && Object.values(chats).every(isCount)),
  };
}

export async function createChat(dir, { now = Date.now, rename } = {}) {
  const { inTurn, readText, replaceFile } = createFiles({ rename });
  const file = join(dir, 'chat.json');
  const recent = new Map(); // when each player wrote, only for SPEED

  const text = await readText(file);
  let chat = text === null ? empty() : parseChat(text);
  if (!chat) {
    await fs.rename(file, join(dir, `chat.damaged-${now()}.json`)); // the game goes on without the old messages
    console.error('Game server: chat.json was damaged. It was put aside, and the chat starts empty.');
    chat = empty();
  }

  let changed = false;
  // Several changes at the same moment are written once.
  function keep() {
    changed = true;
    return inTurn('chat', async () => {
      if (!changed) return;
      changed = false;
      try {
        await replaceFile(file, `${JSON.stringify({ version: VERSION, ...chat })}\n`);
      } catch (error) {
        changed = true;
        throw error;
      }
    });
  }

  // It is out already, so whoever wrote it must not write it again. The next change writes both.
  const keepOrLater = () => keep().catch((error) => console.error('Game server: the chat could not be saved yet.', error.code ?? error.name));

  const other = (m, me) => (m.from === me ? m.to : m.from);
  const chatOf = (m, me) => (m.to === null ? 'world' : other(m, me));
  const concerns = (m, me) => m.to === null || m.from === me || m.to === me;
  const isMuted = (me, id) => !!chat.muted[me]?.some((one) => one.id === id);
  const sees = (m, me) => concerns(m, me) && !isMuted(me, m.from);
  // The newest number this player may know about. The newest of all would tell everybody when others write in private.
  const lastOf = (me) => chat.messages.reduce((last, m) => (concerns(m, me) ? Math.max(last, m.seq) : last), 0);

  function forgetOld() {
    const seen = new Map();
    const kept = [];
    for (const m of [...chat.messages].reverse()) { // the newest first
      const key = m.to === null ? 'world' : [m.from, m.to].sort().join();
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      if (n <= (m.to === null ? KEEP.world : KEEP.pair) && kept.length < KEEP.all) kept.push(m);
    }
    chat.messages = kept.reverse();
  }

  function slowDown(me) { // me: a player, or what else has to be slowed down
    const longest = Math.max(...SPEED.map(({ time }) => time));
    for (const [id, times] of recent) if (times.at(-1) + longest <= now()) recent.delete(id);
    const times = (recent.get(me) ?? []).filter((at) => at + longest > now());
    for (const { most, time } of SPEED) {
      const inside = times.filter((at) => at + time > now());
      if (inside.length < most) continue;
      const wait = Math.max(1, Math.ceil((inside.at(-most) + time - now()) / 1000));
      throw new PlayerError('slow', `Not so fast. Try again in ${wait} ${wait === 1 ? 'second' : 'seconds'}.`, { retryAfter: wait });
    }
    recent.set(me, [...times, now()]);
  }

  // What the page of this player is told about a message.
  const tell = (m, me) => ({
    id: m.id, at: m.at, from: m.name, mine: m.from === me, with: m.to === null ? null : m.from === me ? m.toName : m.name, text: m.gone ? '' : m.text, ...(m.gone ? { gone: true } : {}),
  });

  // me: { id, name, host } of the account that is logged in.
  return {
    // Everything new since after, a last from before. all: the page has to forget what it knew.
    news({ id: me, host }, after) {
      const last = lastOf(me);
      const all = !isCount(after) || after === 0 || after > last;
      const read = chat.read[me] ??= { world: chat.last }; // for somebody new, the old talk of the world is not news
      const messages = chat.messages.filter((m) => sees(m, me));
      const unread = new Map(); // by name, and a name can be 'constructor'
      for (const m of messages) {
        if (m.gone || m.from === me || m.id <= (read[chatOf(m, me)] ?? 0)) continue;
        const name = m.to === null ? null : m.name;
        unread.set(name, (unread.get(name) ?? 0) + 1);
      }
      return {
        last, all, host: !!host, unread: [...unread].map(([name, count]) => ({ with: name, count })),
        muted: (chat.muted[me] ?? []).map(({ name }) => name),
        messages: messages.filter((m) => all || m.seq > after).filter((m) => !(all && m.gone)).map((m) => tell(m, me)),
      };
    },

    // to: { id, name } of another account, or null for the world.
    async write(me, to, raw) {
      const words = cleanText(raw);
      if (to?.id === me.id) throw new PlayerError('bad', 'That is you.');
      if (to && isMuted(me.id, to.id)) throw new PlayerError('bad', `You muted ${to.name}. Unmute them first.`);
      slowDown(me.id);
      const id = ++chat.last;
      const message = { id, seq: id, at: now(), from: me.id, name: me.name, to: to?.id ?? null, ...(to ? { toName: to.name } : {}), text: words };
      chat.messages.push(message);
      forgetOld();
      await keepOrLater();
      return tell(message, me.id);
    },

    // The own ones, and for the host everything in the world. What somebody cannot see looks like it is not there.
    async remove(me, id) {
      const message = chat.messages.find((m) => m.id === id && !m.gone && concerns(m, me.id));
      if (!message) throw new PlayerError('missing', 'That message is not there any more.');
      if (message.from !== me.id && !(me.host && message.to === null)) throw new PlayerError('forbidden', 'You can only delete your own messages.');
      Object.assign(message, { seq: ++chat.last, gone: true, text: '' });
      await keepOrLater();
    },

    async mute(me, who, on) {
      if (who.id === me.id) throw new PlayerError('bad', 'That is you.');
      slowDown(`mute ${me.id}`);
      const list = (chat.muted[me.id] ?? []).filter((one) => one.id !== who.id);
      if (on && list.length >= MAX_MUTED) throw new PlayerError('full', 'You muted as many players as there is room for.');
      if (on) list.push({ id: who.id, name: who.name });
      if (list.length) chat.muted[me.id] = list; else delete chat.muted[me.id];
      await keep();
    },

    // Everything in this chat up to this message was seen.
    async seen(me, who, id) {
      const read = chat.read[me.id] ??= { world: chat.last };
      const key = who ? who.id : 'world';
      if (!isCount(id) || id > lastOf(me.id)) throw new PlayerError('bad', 'That is not a message.');
      if (id <= (read[key] ?? 0)) return;
      if (who && !chat.messages.some((m) => m.to !== null && concerns(m, me.id) && other(m, me.id) === who.id)) return;
      read[key] = id;
      await keep();
    },
  };
}
