// Every hero who has joined, the squad first. In a file of its own, because the gear rules and rules/heroes.js both need it.
export const everyone = (game) => [...game.heroes, ...game.bench];
