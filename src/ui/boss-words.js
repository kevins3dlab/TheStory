// What the Map page says about the boss of a stage: its name, what it does and what helps. The numbers come from the data, so they always match.
import { BOSSES, STAGE_BOSSES, TRICKS } from '../data/bosses.js';

export const TRICK_WORDS = {
  none: 'No tricks. Just big.',
  quick: 'Attacks fast, but each hit is smaller. Healing helps.',
  armor: 'Thick armor weakens every hit. Cracks help.',
  slam: 'Winds up and hits everybody. A daze or ice stops it.',
  calls: 'Calls small ones when it is hurt. Hits on groups help.',
  swarm: 'Calls small ones again and again. Hits on groups and poison help.',
  rage: 'Attacks faster when it is badly hurt. Keep healing ready, or weaken it.',
  mend: `Heals slowly. Bleeding, poison, ice, a daze or ${TRICKS.mend.cracks} cracks stop that.`,
  hide: `Hides and takes much less damage. ${TRICKS.hide.cracks} cracks bring it out.`,
  heat: 'Gets faster and faster. Ice or Heavy Hex cools it down.',
};

export function bossWords(stage) {
  const { name, trick } = BOSSES[STAGE_BOSSES[stage - 1]];
  return `Boss: ${name}. ${TRICK_WORDS[trick ?? 'none']}`;
}
