// Player storage: one folder per player, <dir>/<player-id>/save.json, plus one previous copy.
// Only this file knows that saves are files, so a database could replace it later.
import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { ENERGY } from '../src/data/energy.js';
import { SAVE_VERSION, isObject, looksLikeProgress, sanitise } from '../src/save.js';
import { afterSave, cleanEnergy, farm, halvesAway, spend } from './away.js';
import { createFiles } from './files.js';
import { cleanBudget, judge } from './guard.js';
import { createRolls } from './rolls.js';

export const PLAYER_ID = /^p-[0-9a-f]{16}$/;
const TAB_ID = /^[\w-]{8,64}$/;
const MAX_NAME = 20;

// An error the player can be told about. The code is for programs, the message is for people.
export class PlayerError extends Error {
  constructor(code, message, { name = null, retryAfter } = {}) {
    super(message);
    this.code = code;
    this.playerName = name;
    this.retryAfter = retryAfter; // seconds, for "try again later"
  }
}

const isCount = (v, min) => Number.isSafeInteger(v) && v >= min;

export function cleanName(raw) {
  const name = typeof raw === 'string' ? raw.normalize('NFC').trim() : '';
  const length = [...name].length;
  if (length < 1 || length > MAX_NAME) throw new PlayerError('name', `A name needs 1 to ${MAX_NAME} characters.`);
  // Control characters, invisible characters, line separators and broken halves of emoji.
  // The last five are blank: they look like no name at all.
  if (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cs}\u115F\u1160\u2800\u3164\uFFA0]/u.test(name)) throw new PlayerError('name', 'That name has hidden characters in it. Please type it again.');
  return name;
}

const nameOrNull = (raw) => {
  try { return cleanName(raw); } catch { return null; }
};

// Works out whether the text of a save file can be used.
function parseSave(text, now) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { problem: 'damaged' }; }
  if (!isObject(raw)) return { problem: 'damaged' };
  const name = nameOrNull(raw.name);
  if (isCount(raw.version, SAVE_VERSION + 1)) return { problem: 'newer', name };
  if (!isCount(raw.version, 1) || !isCount(raw.revision, 1) || !name || !looksLikeProgress(raw.progress)) return { problem: 'damaged', name };
  const writer = isObject(raw.writer) && TAB_ID.test(raw.writer.tab) && isCount(raw.writer.seq, 1)
    ? { tab: raw.writer.tab, seq: raw.writer.seq } : null;
  const movedFrom = typeof raw.movedFrom === 'string' ? raw.movedFrom : undefined;
  const savedAt = typeof raw.savedAt === 'string' ? raw.savedAt : null;
  return { text, was: raw.version, save: { version: SAVE_VERSION, name, revision: raw.revision, savedAt, writer, movedFrom, budget: cleanBudget(raw.budget), energy: cleanEnergy(raw.energy), progress: sanitise(raw.progress, now, raw.version) } };
}

// rename can be swapped by tests to act like a busy disk, and now to act like another time.
// fair: refuse saves that cannot be true, see guard.js. farming: plays the fights of the time away, see away.js.
export function createPlayers(dir, { rename, now = Date.now, fair = true, farming = farm } = {}) {
  const { inTurn, readText, replaceFile } = createFiles({ rename });
  const rolls = createRolls(dir);
  const mainFile = (id) => join(dir, id, 'save.json');
  const previousFile = (id) => join(dir, id, 'save.previous.json');

  function checkId(id) {
    if (typeof id !== 'string' || !PLAYER_ID.test(id)) throw new PlayerError('missing', 'That player does not exist.');
  }

  async function readCopy(file) {
    const text = await readText(file);
    return text === null ? { problem: 'missing' } : parseSave(text, now());
  }

  async function readPlayer(id) {
    const main = await readCopy(mainFile(id));
    if (main.save) return { ...main, recovered: false };
    const previous = main.problem === 'newer' ? main : await readCopy(previousFile(id));
    if (previous.save) return { ...previous, recovered: true };
    const name = main.name ?? previous.name ?? null;
    if (previous.problem === 'newer') {
      throw new PlayerError('newer', 'This save was made by a newer version of the game. Update the game to play it. Nothing was changed.', { name });
    }
    if (main.problem === 'missing' && previous.problem === 'missing') throw new PlayerError('missing', 'That player does not exist.');
    throw new PlayerError('damaged', `Both copies of this save are damaged. Nothing was overwritten. The files are in the players folder, under ${id}.`, { name });
  }

  // The time is part of the revision, so a number is not used twice even after falling back to an older copy.
  const nextRevision = (last) => Math.max(last + 1, Date.now());
  // movedFrom: some step 1b players have it. Nothing uses it any more, but it is kept as it was.
  const envelope = (name, last, writer, movedFrom, progress, budget, energy) => ({
    version: SAVE_VERSION, name, revision: nextRevision(last), savedAt: new Date(now()).toISOString(), writer, movedFrom, budget: budget ?? undefined, energy: cleanEnergy(energy), progress: sanitise(progress, now()),
  });
  const toText = (save) => `${JSON.stringify(save, null, 2)}\n`;

  // Every player on disk, for the owner's command.
  async function list() {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
    const ids = entries.filter((e) => e.isDirectory() && PLAYER_ID.test(e.name)).map((e) => e.name);
    const players = await Promise.all(ids.map(async (id) => {
      try {
        const { save } = await inTurn(id, () => readPlayer(id));
        const levels = Object.fromEntries(Object.entries(save.progress.heroes).map(([cls, hero]) => [cls, hero.level]));
        return { id, name: save.name, savedAt: save.savedAt, stage: save.progress.stage, levels };
      } catch (error) {
        if (error.code === 'missing') return null; // an empty folder
        const known = error instanceof PlayerError;
        return { id, name: known ? error.playerName : null, problem: known ? error.message : 'This save cannot be read right now.' };
      }
    }));
    // Last played first. Players with a problem go to the end.
    return players.filter(Boolean).sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
  }

  async function create(rawName) {
    const name = cleanName(rawName);
    const id = `p-${randomBytes(8).toString('hex')}`;
    const save = envelope(name, 0, null, undefined, undefined);
    await fs.mkdir(join(dir, id), { recursive: true });
    await replaceFile(previousFile(id), toText(save)); // so there is a spare from the very start
    await replaceFile(mainFile(id), toText(save));
    return { id, ...save };
  }

  async function load(id) {
    checkId(id);
    const { save: { budget, energy, ...save }, recovered } = await inTurn(id, () => readPlayer(id));
    return { id, ...save, recovered, energy: shown(energy), waiting: halvesAway(energy, now() - Date.parse(save.savedAt)), report: energy.report };
  }
  const shown = ({ count, part }) => ({ count, part });

  // The squad farmed while the game was closed, for as long as there is energy. The page asks for it before it starts, if load says that
  // half hours are waiting. The new progress is saved here at once, so nothing can be asked for twice.
  async function away(id, { version, baseRevision } = {}) {
    checkId(id);
    if (version !== SAVE_VERSION) throw new PlayerError('version', 'The game was updated. Reload the page to carry on where you were.');
    return inTurn(id, async () => {
      const { save, text, recovered } = await readPlayer(id);
      if (baseRevision !== save.revision) throw new PlayerError('conflict', 'This save was changed from another tab or browser.');
      const { halves, used, energy } = spend(save.energy, now() - Date.parse(save.savedAt));
      const minutes = halves * ENERGY.minutes;
      const farmed = used ? await farming(save.progress, used * ENERGY.minutes) : { progress: save.progress, report: {} };
      energy.report = halves ? { ...farmed.report, minutes, used } : null;
      const next = envelope(save.name, save.revision, null, save.movedFrom, farmed.progress, save.budget, energy);
      if (!recovered) await replaceFile(previousFile(id), text);
      await replaceFile(mainFile(id), toText(next));
      return { revision: next.revision, savedAt: next.savedAt, progress: next.progress, report: energy.report, energy: shown(energy) };
    });
  }

  // A reroll of an item. Nothing is written: the page pays and saves, and then the cheat check looks at both. See rolls.js and src/rules/reroll.js.
  async function roll(id, { version, item, ...wish } = {}) {
    checkId(id);
    if (version !== SAVE_VERSION) throw new PlayerError('version', 'The game was updated. Reload the page to carry on where you were.');
    await rolls.prepare();
    const { save } = await inTurn(id, () => readPlayer(id));
    const answer = rolls.roll(id, save.progress, item, wish);
    if (!answer) throw new PlayerError('bad', 'That item cannot be rerolled. Reload the page and try again.');
    return answer;
  }

  // tab and seq say which browser tab is saving, and count its saves.
  async function write(id, { version, tab, seq, baseRevision, progress } = {}) {
    checkId(id);
    // A page that was open during an update does not know the new parts of a save and would wipe them.
    if (isCount(version, 1) && version < SAVE_VERSION) throw new PlayerError('version', 'The game was updated. Reload the page to carry on where you were.');
    if (version !== SAVE_VERSION) throw new PlayerError('version', 'This page is from a different version of the game. Reload the page.');
    if (typeof tab !== 'string' || !TAB_ID.test(tab) || !isCount(seq, 1) || !isCount(baseRevision, 1) || !looksLikeProgress(progress)) {
      throw new PlayerError('bad', 'That save cannot be read.');
    }
    await rolls.prepare();
    return inTurn(id, async () => {
      const { save, text, was, recovered } = await readPlayer(id);
      const sameTab = save.writer?.tab === tab;
      // The same save sent twice, or an older one arriving late: the file is already up to date.
      if (sameTab && seq <= save.writer.seq) return { revision: save.revision, savedAt: save.savedAt, energy: shown(save.energy) };
      // A tab may follow its own last save even if it never heard back about it.
      if (baseRevision !== save.revision && !sameTab) {
        throw new PlayerError('conflict', 'This save was changed from another tab or browser.');
      }
      const next = envelope(save.name, save.revision, { tab, seq }, save.movedFrom, progress, undefined, afterSave(save.energy, now() - Date.parse(save.savedAt), sameTab));
      const { budget, problem } = judge(save.progress, next.progress, save.budget, Date.parse(save.savedAt), now(), was, (item) => rolls.isSigned(id, item));
      if (problem && fair) {
        console.error(`Game server: a save of ${id} (${save.name}) cannot be true: ${problem}. It was put aside.`);
        const aside = join(dir, id, 'save.refused.json'); // the last five, the newest one last
        let list = [];
        try { list = JSON.parse(await fs.readFile(aside, 'utf8')); } catch (error) { if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error; }
        await replaceFile(aside, toText([...(Array.isArray(list) ? list : []), { why: problem, before: save.budget, ...next }].slice(-5)));
        throw new PlayerError('impossible', 'The game server did not take the latest progress, because it cannot have happened in that time. Reload the page to go on from the last good save. If you played as always, tell the owner of the game: nothing is lost.');
      }
      next.budget = problem ? save.budget : budget;
      if (!recovered) await replaceFile(previousFile(id), text); // a damaged file never replaces the good copy
      await replaceFile(mainFile(id), toText(next));
      return { revision: next.revision, savedAt: next.savedAt, energy: shown(next.energy) };
    });
  }

  return { list, create, load, write, roll, away };
}
