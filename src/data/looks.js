// What a hero wears, as seen in the pictures. Looks only, no numbers. The last one whose stage is cleared is worn by everybody.
// from: the stage that has to be cleared. news: said once, when it is new.
export const LOOKS = [
  { id: 'simple', name: 'Starting gear', from: 0 },
  { id: 'lantern', name: 'Lantern gear', from: 10, news: 'New look: Lantern gear!' },
];
export const lookAt = (cleared = 0) => LOOKS.findLast((look) => cleared >= look.from);
