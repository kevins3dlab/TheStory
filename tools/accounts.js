// The owner's command, run on the PC itself:  npm run accounts -- <command>
import { pathToFileURL } from 'node:url';
import { createAccounts, easyCode } from '../server/accounts.js';
import { holdFolder, usersFolder } from '../server/files.js';
import { PlayerError, createPlayers } from '../server/players.js';
import { createSessions } from '../server/sessions.js';
import { CLASSES } from '../src/data/classes.js';
import { stageName } from '../src/rules/stages.js';

const HELP = `Use: npm run accounts -- <command>

  list                            accounts, and players without an account
  code                            show the invite code
  new-code                        make a new invite code, the old one stops working
  reset <user name>               give an account a temporary password and log it out everywhere
  adopt <user name> <player id>   give an account the progress of a player without an account
  host <user name>                this account may delete messages of others in the world chat
  no-host <user name>             take that back

The last five only work while the game server is stopped.`;

const about = (p) => p.problem
  ?? `stage ${stageName(p.stage)}, ${Object.keys(p.levels).map((cls) => `${CLASSES[cls].name} ${p.levels[cls]}`).join(', ')}, last saved ${p.savedAt ?? 'unknown'}`;

// Returns the exit code: 0 when it worked.
export async function runCommand([command, ...args], { dir, print = console.log, hashing }) {
  const players = createPlayers(dir);
  const accounts = createAccounts(dir, players, { hashing });
  const sessions = createSessions(dir);

  const reading = {
    async list() {
      const owned = await accounts.list();
      const all = await players.list();
      print(owned.length ? 'Accounts:' : 'No accounts yet.');
      for (const { name, playerId } of owned) {
        const player = all.find((p) => p.id === playerId);
        print(`  ${name}  ${playerId}  ${player ? about(player) : 'The save folder is missing.'}`);
      }
      const loose = all.filter((p) => !owned.some((a) => a.playerId === p.id));
      if (loose.length) print('Players without an account:');
      for (const player of loose) print(`  ${player.id}  "${player.name ?? 'unknown'}"  ${about(player)}`);
    },
    async code() { print(`Invite code: ${await accounts.inviteCode()}`); },
  };
  const writing = {
    async 'new-code'() { print(`New invite code: ${await accounts.newInviteCode()}\nThe old one no longer works. Existing accounts are not affected.`); },
    async reset(name) {
      const password = easyCode(4);
      const account = await accounts.setPassword(name, password);
      print(`Temporary password for ${account.name}: ${password}\nIt is shown only this once. Type it with the capitals and dashes. ${account.name} is logged out everywhere, and can pick a new password under "Change password" in the game.`);
      await sessions.endAll(name);
    },
    async host(name) { print(`${(await accounts.setHost(name, true)).name} is a host of the chat now.`); },
    async 'no-host'(name) { print(`${(await accounts.setHost(name, false)).name} is not a host of the chat any more.`); },
    async adopt(name, playerId) {
      const { name: owner, replaced } = await accounts.adopt(name, playerId);
      await sessions.endAll(name);
      print(`${owner} now plays as ${playerId}, and has to log in again.\nThe progress ${owner} had before is still there. To go back: npm run accounts -- adopt ${owner} ${replaced}`);
    },
  };
  const needs = { reset: 1, adopt: 2, host: 1, 'no-host': 1 };

  const known = [reading, writing].find((group) => Object.hasOwn(group, command ?? ''));
  if (!known || args.length !== (needs[command] ?? 0)) {
    print(HELP);
    return 1;
  }
  let letGo = null;
  try {
    if (known === writing) {
      letGo = await holdFolder(dir);
      if (!letGo) {
        print('The game server is running. Stop it first (Ctrl+C in its window), run this again, then start it.\nAnyone playing can keep going: their browser catches up when the server is back.');
        return 1;
      }
      await accounts.prepare();
    }
    await known[command](...args);
    return 0;
  } catch (error) {
    if (!(error instanceof PlayerError)) throw error;
    print(error.code === 'accounts' ? 'accounts.json is missing or damaged. Nothing was changed. See "If something breaks" in README.md.' : error.message);
    return 1;
  } finally {
    await letGo?.();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await runCommand(process.argv.slice(2), { dir: usersFolder() });
}
