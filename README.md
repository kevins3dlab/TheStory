# TheStory

Lantern Squad, a small side-scrolling auto-battle game that runs in the browser.

- Play: double-click `Start game.cmd`. It opens the game and shows the link for friends, if Tailscale is set up. `Stop game.cmd` ends both. Closing the start window does the same.
- Only on this PC: `npm start`, then open http://127.0.0.1:8080/ (Ctrl+C stops it). It needs Node.js and nothing else.
- Accounts: the first visit asks you to log in or create an account. Creating one needs the invite code, see below. You stay logged in on that browser for 30 days.
- Saves: progress saves by itself to `users/<player-id>/save.json` on this computer, with one previous copy beside it. The browser keeps a spare copy, so the game carries on if the server stops and catches up when it returns.
- Gear: monsters sometimes drop it and bosses always do. Open Bag to wear or dismantle it.
- Map: Map shows 3 areas of 10 stages, named 1-1 to 3-10. Stuck? Enter any cleared stage again for gear and EXP.
- Monsters and bosses: every area has its own mix of small monsters, and every stage ends with a different boss. Most bosses have a trick, such as a slam that hits everybody or calling small ones. The Map page says for each stage who waits there and what helps.
- Pages: Fight, Heroes, Bag, Map, Kingdom and More, always in the same bar. The fight goes on behind them. Fight, Escape or the back button closes a page. Account, password and logging out are under More.
- Kingdom: camps make wood and stone while you play, and bosses leave some too. Upgrade the Lantern Hall, the camps and the Storehouse (up to 80 places in the bag). The work goes on while you are away. The land is open on every side: zoom and drag to look around, drag a chosen building to its new place, and draw walls all the way around. Buildings marked "Later" do nothing yet.
- Boss raid: build the Boss Gate in the kingdom, choose it and start the raid on the Drowned Bell, made for heroes around level 20 and up. A daze or ice stops its ringing, cracks break its shell. Trying costs nothing. The full reward comes once for every hour of play, a small one always.
- Skills: tap one under the fight to use it as soon as it can go off. The button beside Repeat switches the squad between "Skills: Auto" and "Skills: Manual". On Auto, a single skill can still be kept on Manual on the page of the hero. Each hero also has a strong hit that goes off by itself.
- Heroes: the Fighter, Mage, Archer and Rogue are there from the start. Clear 1-5 and the Witch joins, clear 1-10 and the Hunter joins, clear 2-3 and the Berserker joins, clear 2-5 and the Monk joins, clear 2-7 and the Chanter joins. Four heroes fight, the others wait on the bench and get half of the EXP. Weapons for heroes on the bench drop half as often. Change the line-up in Heroes, and tap a hero for gear and skills.
- Chest: the button under the fight fills with every monster that falls. Press it when it says "Open chest", and the squad breaks a chest for EXP and one item after the fight. It needs a free place in the bag.
- Test the rules: `npm test`
- See the balance numbers: `npm run simulate`. Days of play, for today's six line-ups: `npm run pace` (a few minutes). Every order of every squad: `node tests/pace.js orders 3`. Bringing somebody in: `node tests/pace.js witch 3` or `node tests/pace.js berserker 3`. Who falls how often: `node tests/pace.js falls 3`. All of these use 12 programs at once; set `WORKERS` for fewer
- First prototype: double-click `lantern-squad-v1.html`

## For the owner

Run these on the PC, in the game folder:

| Command | What it does |
| --- | --- |
| `npm run accounts -- list` | Accounts, and players without an account, with stage (such as 2-4) and levels |
| `npm run accounts -- code` | Shows the invite code to give to a friend |
| `npm run accounts -- new-code` | Makes a new invite code. The old one stops working |
| `npm run accounts -- reset <user name>` | Forgotten password: shows a temporary one, once, and logs that account out everywhere |
| `npm run accounts -- host <user name>` | Makes this account a host of the chat, who may delete messages of others in the world chat. `no-host` takes it back |
| `npm run accounts -- adopt <user name> <player id>` | Gives an account the progress of a player without an account, such as one from before accounts existed. The progress it had before is kept, and the command shows how to go back |

The last three need the game server to be stopped first, and say so if it is not. Friends who are playing can keep going, their browsers catch up afterwards.

Settings (environment variables): `PORT` changes the port. `USERS_DIR` changes the users folder. `Start game.cmd` sets the next two by itself. For another tunnel, set them yourself:

- `PUBLIC_ORIGIN`: the public address, such as `https://game.example.com`. The game refuses any address it does not know.
- `CLIENT_IP_HEADER`: the header in which the tunnel puts the visitor's address, such as `CF-Connecting-IP`. It is used to slow down password guessing for each address. The game does not start with `PUBLIC_ORIGIN` alone, because one stranger could then block log ins for everybody. Only set it if every visitor comes through that tunnel, because otherwise anyone can make the header up.

## Friends and phones

Friends use a link such as `https://my-pc.tail1234.ts.net/`, made by [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel). They install nothing, but need the invite code to create an account. The link works while the PC is awake and the game is started.

1. Install Tailscale on this PC and sign in.
2. Double-click `Start game.cmd`. The first time, Tailscale may show an address to open and approve Funnel.
3. Send the link and the invite code to friends, not in the same public place.

Anyone on the internet can open the link and see the log in page, so keep the invite code private.

## The users folder

`users/` holds the accounts (passwords only as slow, salted hashes), who is logged in, the invite code and all saves. It is never committed or served. Keep it and its backups private.

- Back up: stop the server and copy the whole folder. Do this before every update: an older game cannot read saves that a newer one has written. To restore, stop the server and copy it back. The game asks which save to use if a browser has a different one.

## If something breaks

- `accounts.json` is missing or damaged: the server does not start and nobody can log in, on purpose. Copy `accounts.previous.json` over it **and delete `sessions.json`**, so nobody who was logged out gets back in. That is the list from before the last change, so a password changed or an account created just then has to be done again.
- `sessions.json` is damaged: everyone just logs in again.
- "Too many tries" on a new device although the password is right: somebody is guessing at that account. Browsers that logged in before still work. Restarting the server clears the counts.
- A save is lost: `save.previous.json` is the copy before the last save. Copies that lost out to a newer one are in the browser's local storage, under `lantern-squad-aside-<player-id>` (newest five).
