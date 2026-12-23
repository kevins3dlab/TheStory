# Step 1c: Accounts and log in
Status: built and security-reviewed 2026-12-23. Review findings fixed and tested. Re-check the fixes before going online (step 1d).
Goal: friends can play on the owner's PC over the internet, and only the right person can open each account.

## Requested by the owner
- No "switch player" list. Nobody sees anyone else's account.
- First visit: a landing page asking to create an account or log in.
- User name and password. Only that person can reach that account.

## Proposed plan
- Landing page with Log in and Create account. The "Who's playing?" list and the API that lists players are removed.
- Create account asks for a user name, a password (at least 10 characters, typed twice) and the invite code. The owner sets the invite code, so strangers who find the address cannot sign up.
- Stay logged in on that browser for 30 days. The side menu gets Log out, which saves first.
- Existing progress: a player made in step 1b can be moved into an account once, with a command the owner runs on the PC. The step 1 browser save is no longer moved (the owner chose a fresh start), so that code is removed.
- The storage, backups, revisions and two-tab protection from step 1b stay as they are.

## Safety
- Store only a salted, slow hash of each password (built into Node, nothing to install). Never log or save the password itself.
- Log in creates a random session token in an HttpOnly, SameSite cookie, marked Secure over HTTPS. Store only a hash of the token on the server.
- The server takes the player from the session, never from an id the browser sends.
- Slow down repeated wrong passwords per account and per address, without letting a stranger lock someone out for good. Limit sign-ups too.
- Same reply for "wrong password" and "no such user".
- Browser backups are per account, and not offered to a different account on the same browser.
- Forgotten password: the owner runs a reset command on the PC. No email needed. A reset logs out all of that account's sessions.
- Allow one configured public address in the Host and Origin checks. The server still listens on 127.0.0.1 only.

## Not included
- Putting it on the internet. That is its own task, step 1d, and must not happen before this one passes review.
- Cheating: the browser runs the fights, so a determined player could edit their own progress. It cannot affect anyone else's. Matters only if we add rankings or trading.

## Done when
- Two accounts cannot read or change each other's save, tested directly against the API.
- Logged-out requests get nothing. Wrong passwords are slowed down.
- A step 1b player can be moved into an account.
- Checker says PASS, with a security review.
