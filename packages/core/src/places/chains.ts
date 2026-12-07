import { centroidTable } from './generated/centroids.generated';
import { nameWords } from './nameTokens';

/** A curated list of fast-food chains. `brand` are the whole words that name each one. */
export const CHAINS = [
  { name: "McDonald's", brand: ['mcdonalds', 'mcdonaldss', 'mccafe'] },
  { name: 'KFC', brand: ['kfc'] },
  { name: 'Subway', brand: ['subway'] },
  { name: "Hungry Jack's", brand: ['hungry jacks'] },
  { name: "Domino's", brand: ['dominos'] },
  { name: 'Pizza Hut', brand: ['pizza hut'] },
  { name: 'Red Rooster', brand: ['red rooster'] },
  { name: 'Oporto', brand: ['oporto'] },
  { name: "Nando's", brand: ['nandos'] },
  { name: 'Guzman y Gomez', brand: ['guzman y gomez'] },
  { name: "Grill'd", brand: ['grilld'] },
  { name: "Carl's Jr", brand: ['carls jr'] },
  { name: 'Taco Bell', brand: ['taco bell'] },
  { name: 'Zambrero', brand: ['zambrero'] },
  { name: 'Mad Mex', brand: ['mad mex'] },
] as const;
export type ChainName = (typeof CHAINS)[number]['name'];

/** Words anywhere else in the name that mean it is somebody else's business ("Oporto Wine Bar", "McDonald's Pharmacy"). */
const OTHER_BUSINESS = new Set([
  'cafe', 'bar', 'wine', 'butcher', 'butchery', 'deli', 'lounge', 'espresso', 'kebab', 'kebabs',
  'pharmacy', 'chemist', 'medical', 'clinic', 'florist', 'newsagency', 'ramen', 'noodle', 'noodles', 'sushi',
]);
/** A "subway" followed by one of these is a way under the road, not the sandwich shop. */
const UNDERPASS = new Set(['station', 'entrance']);
/** Words that say where an outlet is, not whose it is. */
const PLACE_WORDS = new Set([
  'north', 'south', 'east', 'west', 'central', 'centre', 'center', 'city', 'cbd', 'plaza', 'mall', 'westfield', 'shopping',
  'village', 'square', 'station', 'airport', 'drive', 'thru', 'through', 'dt',
]);

let suburbs: Set<string> | null = null;
const suburbNames = () => (suburbs ??= new Set(centroidTable.suburbs.map((s) => nameWords(s.name).join(' '))));
const LONGEST_SUBURB = 4;

/** True when the words are all suburbs and place words, with at least one real suburb ("Narre Warren South"). */
function onlyLocality(words: string[]): boolean {
  let sawSuburb = false;
  for (let i = 0; i < words.length; ) {
    let n = Math.min(LONGEST_SUBURB, words.length - i);
    while (n > 0 && !suburbNames().has(words.slice(i, i + n).join(' '))) n--;
    if (n > 0) sawSuburb = true;
    else if (!PLACE_WORDS.has(words[i])) return false;
    i += n || 1;
  }
  return sawSuburb;
}

// Every count and filter asks again for every venue on the page, so each name is worked out once.
const chains = new Map<string, ChainName | null>();

/**
 * The chain a venue's name states, on whole words, or null. Conservative: at the start of the name unless the rest
 * says it is another business; later in the name only when everything else is a locality ("Rosebud KFC", but not
 * "Ramen Subway" or "... korean foods KFC").
 */
export function chainOf(name: string): ChainName | null {
  let found = chains.get(name);
  if (found === undefined) chains.set(name, (found = findChain(name)));
  return found;
}

function findChain(name: string): ChainName | null {
  const words = nameWords(name);
  for (const chain of CHAINS) {
    for (const brand of chain.brand) {
      const parts = brand.split(' ');
      const at = words.findIndex((_, i) => parts.every((w, j) => words[i + j] === w));
      if (at < 0) continue;
      const before = words.slice(0, at);
      const after = words.slice(at + parts.length);
      if ([...before, ...after].some((w) => OTHER_BUSINESS.has(w))) continue;
      if (chain.name === 'Subway' && UNDERPASS.has(after[0])) continue;
      if (at === 0 || onlyLocality([...before, ...after])) return chain.name;
    }
  }
  return null;
}
