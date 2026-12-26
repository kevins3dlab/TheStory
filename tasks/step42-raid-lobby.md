# Step 42: the lobby of the Boss Gate, and practice
Wish of the owner (2026-12-26), approved. Today a raid takes whoever fights on the stage, and nobody sees who goes in.

## What the player gets
- A tap on the Boss Gate opens a page of its own (the way there: the Kingdom page. Back leads there).
- Four big places with the heroes drawn in full, in their gear. A tap on a place swaps in any hero the player has. The order counts, as on the stage.
- **A raid squad of its own.** It is saved. The squad on the stage stays as it is, before, during and after a raid. Until somebody chooses, it is the squad of the stage.
- **Skills for the raid:** the four places of the bar and Auto or Manual for each hero, saved apart from the stage. Until somebody chooses, those of the stage.
- **The boss card:** what the boss does, and which heroes of this squad stop the bell or break its shell with the skills they have on. Says plainly when nobody does.
- The levels with the hero level they are made for and the fit words, the reward, when the full reward is ready, best time and wins.
- Two buttons: **Start** and **Practice**.

## Practice
- Every raid level that is open, every stage boss that has been beaten, and a training dummy that never falls and never hits. As often as one likes.
- Gives nothing and costs nothing: no reward, EXP, finds, chest, energy, best time, win or wait. The cheat check never sees a difference.
- The damage meter works in it, so builds can be compared. The dummy has a way to stop and to measure anew.
- The screen says "Practice" clearly. Afterwards the squad goes back to its stage, which waited untouched.

## Built with others in mind
- The four places are data: `{ owner, cls }`, owner is always yourself for now. No invite button yet, nothing that does not work is shown.

## Rules for the build
Rules in src/rules, words and drawing in src/ui, numbers in src/data. Save version 32 (step 43 changes the save in the same version). Pressed buttons never move. Works at 1280, 844x390, 390 and 320.
