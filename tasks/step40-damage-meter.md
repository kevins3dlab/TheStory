# Step 40: a damage meter
Wished for by the owner and the testers on 2026-12-26, to compare builds and to compete.
What other games do well: thin bars in the order of damage, with damage, damage per second and share (WoW add-ons); damage per second and how often for every skill (the battle analysis of MapleStory, but that window is too big for the owner).

## On the screen
- **Closed:** a small tab with an arrow (chevron) at the edge of the fight. It never covers the fight, faces or the numbers.
- **Open:** a small see-through panel. One thin row for each hero: icon of the class, a bar, damage per second, share in percent. The strongest is on top. Rows change places calmly, about twice a second.
- **A hero chosen:** the skills of that hero, the strongest first: icon, name, damage, share, how often it hit, and how many of those were critical. Normal attacks, bleeding, poison, helpers, the pet, passives and the ultimate each have their own row. Back is one press.
- **What is measured:** a choice of "This fight" (this run through the stage) and "Last boss". The last five boss fights stay to compare, with their time. They are gone when the page is closed. A button starts the measuring anew.
- It works in the fight and in boss raids, on a phone too. It remembers on this device whether it is open.

## Rules
- Only real damage counts: what a monster had left, nothing on top of that.
- Every hit says who did it and with what. That is also true for bleeding (rogue and berserker can share one monster), poison, broken ice, echoes, the arrow that blows up, traps, the bell, helpers and the pet.
- What the Chanter adds to others counts for the others for now. A row "helped with" is an idea for later.
- src/rules/meter.js only counts. It changes nothing in a fight: the same luck gives the same fight as before.
- Nothing in the save, nothing sent to the server.
