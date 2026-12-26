// For tests about something else: the same value, but items without the family, the bonus stats and the glow lines that a save gives them. Those are tested in gear-lines.test.js.
export const plain = (value) => {
  if (Array.isArray(value)) return value.map(plain);
  if (value === null || typeof value !== 'object') return value;
  const isItem = 'rank' in value && 'tier' in value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !isItem || (!['lines', 'glow', 'family'].includes(key))).map(([key, one]) => [key, plain(one)]));
};
