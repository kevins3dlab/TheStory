# Step 1d: Play from a phone and with friends
Status: in progress (plan approved 2026-12-23). The security re-check must pass before the link goes live.
Goal: friends and the owner's phone can open the game with one link, and the owner can turn it on and off easily.

## Proposed plan
- Two files to double-click: "Start game" and "Stop game". Start opens the game and shows the link for friends. Stop turns off both the public link and the server.
- Nothing runs in the background after Stop, and nothing starts by itself with Windows.
- Public link through Tailscale Funnel: a fixed https address, no router changes, and friends install nothing. The owner installs Tailscale and signs in themselves.
- PUBLIC_ORIGIN and CLIENT_IP_HEADER are set by the start file.
- Phone check: layout, touch, text size, saving when the browser goes to the background.
- A simple way for friends to give feedback, to be agreed (a shared chat is enough to begin with).

## Alternatives considered
- Cloudflare Quick Tunnel: no account needed, but the address changes on every start and it is meant for testing.
- Cloudflare named tunnel: a fixed address, but needs a domain of our own.
- Opening a port on the router: shows the home address to everybody. Not recommended.

## Done when
- The owner logs in from a phone on mobile data, and one friend plays from their own home.
- Stop makes the link stop working.
- Tested through the real tunnel: cookies, per-visitor rate limits, two people at once.
