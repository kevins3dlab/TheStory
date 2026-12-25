// What the Map page says about the boss of a stage: its name, its level, its trick and what helps against it. The numbers come from the data, so they always match.
import { BOSSES, STAGE_BOSSES, TRICKS } from '../data/bosses.js';
import { BOSS_LEVELS } from '../data/monsters.js';

export const TRICK_WORDS = {
  none: { trick: 'None. It is just big.', counter: 'Hit it with all you have.' },
  quick: { trick: 'Attacks fast, but each hit is smaller.', counter: 'Healing.' },
  armor: { trick: 'Thick armor weakens every hit.', counter: 'Cracks.' },
  slam: { trick: 'Winds up and hits everybody.', counter: 'A daze or ice stops it.' },
  calls: { trick: 'Calls small ones when it is hurt.', counter: 'Hits on groups.' },
  swarm: { trick: 'Calls small ones again and again.', counter: 'Hits on groups and poison.' },
  rage: { trick: 'Attacks faster when it is badly hurt.', counter: 'Keep healing ready, or weaken it.' },
  mend: { trick: 'Heals slowly.', counter: `Bleeding, poison, ice, a daze or ${TRICKS.mend.cracks} cracks stop that.` },
  hide: { trick: 'Hides and takes much less damage.', counter: `${TRICKS.hide.cracks} cracks bring it out.` },
  heat: { trick: 'Gets faster and faster.', counter: 'Ice or Heavy Hex cools it down.' },
};

export function bossWords(stage) {
  const { name, trick } = BOSSES[STAGE_BOSSES[stage - 1]];
  return { name, level: `${BOSS_LEVELS[stage - 1]}. Each hero level above that softens its hits.`, ...TRICK_WORDS[trick ?? 'none'] };
}
