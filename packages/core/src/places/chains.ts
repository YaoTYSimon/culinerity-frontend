import { nameWords } from './nameTokens';

/** A curated list of fast-food chains. `starts` are the words a venue's name must begin with. */
export const CHAINS = [
  { name: "McDonald's", starts: ['mcdonalds', 'mccafe'] },
  { name: 'KFC', starts: ['kfc'] },
  { name: 'Subway', starts: ['subway'] },
  { name: "Hungry Jack's", starts: ['hungry jacks'] },
  { name: "Domino's", starts: ['dominos'] },
  { name: 'Pizza Hut', starts: ['pizza hut'] },
  { name: 'Red Rooster', starts: ['red rooster'] },
  { name: 'Oporto', starts: ['oporto'] },
  { name: "Nando's", starts: ['nandos'] },
  { name: 'Guzman y Gomez', starts: ['guzman y gomez'] },
  { name: "Grill'd", starts: ['grilld'] },
  { name: "Carl's Jr", starts: ['carls jr'] },
  { name: 'Taco Bell', starts: ['taco bell'] },
  { name: 'Zambrero', starts: ['zambrero'] },
  { name: 'Mad Mex', starts: ['mad mex'] },
] as const;
export type ChainName = (typeof CHAINS)[number]['name'];

/** Words after the chain name that mean it is somebody else's business ("Oporto Wine Bar"). */
const OTHER_BUSINESS = new Set(['cafe', 'bar', 'wine', 'butcher', 'butchery', 'deli', 'lounge', 'espresso', 'kebab', 'kebabs']);

/**
 * The chain a venue's name begins with, on whole words, or null. Conservative: a chain named later in the name
 * ("... korean foods KFC") is not matched.
 */
export function chainOf(name: string): ChainName | null {
  const words = nameWords(name);
  for (const chain of CHAINS) {
    for (const start of chain.starts) {
      const head = start.split(' ');
      if (head.every((w, i) => words[i] === w) && !words.slice(head.length).some((w) => OTHER_BUSINESS.has(w))) return chain.name;
    }
  }
  return null;
}
