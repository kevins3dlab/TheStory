# Step 28: chat

Idea of the owner, OK on 2026-12-25: a world chat and private chats with emojis.

- **Chat** is the seventh button in the bar, so it can be reached on every page and in raids. It opens over the game and the squad keeps fighting. A number on the button counts what was not read yet, on every device of a player.
- **World:** everybody with an account reads and writes there. **Private:** tap a name, or type the name of a friend.
- **Emojis:** a small row to tap, and everything the keyboard of the phone has.
- **New messages** come by themselves: the page asks every 2 seconds while the chat is open and every 10 while it is closed. No extra kind of connection, so it works through the tunnel and after a phone was asleep.
- **Kept:** the last 200 messages of the world and the last 100 of each private chat, in `users/chat.json`. A damaged file is put aside and the chat starts empty. The chat can never stop the game or touch a save.

## Safe for everybody

- Only for accounts. Only plain text, up to 200 characters, one line. Links are text and cannot be tapped. Hidden characters are taken out.
- At most 5 messages in 10 seconds and 20 in a minute.
- **Mute:** nothing of that player is shown any more, in the world and in private. They are not told.
- **Delete:** everybody their own messages, the host also every message in the world.
- **What others can find out:** messages have running numbers, so a gap tells that somebody wrote something somewhere in private. Not who, to whom or what.
- **Host:** `npm run accounts -- host <user name>`, `no-host` takes it back.
- The page says that the owner of the game keeps private messages on the PC and could read them, and to write no passwords, addresses or phone numbers.
- Later, if it is needed: a list of words that are not allowed, keeping a player from writing, friends, groups.

Done when: several players can write to each other in real browsers, nobody can read or delete what is not theirs, it fits 320 px and the keyboard of a phone, all tests pass, and the checker passes it.
