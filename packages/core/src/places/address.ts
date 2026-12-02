import { suburbCentroid, type CentroidTable } from './centroid';

/**
 * Typed-address matching, entirely on the device. The gazetteer is one static file that is the same for everybody
 * (street name, suburb and one point per street). Nothing here reads a network, a store or a log, and the typed text
 * only ever goes through these pure functions. Precision is street at best: never a house.
 */
export interface Gazetteer {
  v: 1;
  /** Coordinates are whole numbers in 1/unit of a degree. */
  unit: number;
  source: { publisher: string; title: string; url: string; licence: string; accessed: string };
  /** Per suburb and postcode: anchor [lat, lng] in units, and streets flat as name, dLat, dLng (offsets from the anchor). */
  suburbs: { n: string; p: string; a: [number, number]; s: (string | number)[] }[];
}

export type AddressPrecision = 'street' | 'suburb' | 'postcode';
export interface AddressMatch {
  label: string;
  lat: number;
  lng: number;
  precision: AddressPrecision;
}
export interface AddressResult {
  matches: AddressMatch[];
  /** The text had a street part, but the best answer is the suburb or postcode. */
  streetNotFound: boolean;
}

export const MAX_ADDRESS_MATCHES = 5;
export const GAZETTEER_PATH = '/addresses/gazetteer.json';

export function isGazetteer(x: unknown): x is Gazetteer {
  const g = x as Gazetteer | null;
  if (!g || g.v !== 1 || typeof g.unit !== 'number' || !Array.isArray(g.suburbs)) return false;
  return g.suburbs.every(
    (s) =>
      s && typeof s.n === 'string' && typeof s.p === 'string' && Array.isArray(s.a) && s.a.length === 2 &&
      Array.isArray(s.s) && s.s.length % 3 === 0 && s.s.every((v, i) => (i % 3 === 0 ? typeof v === 'string' : typeof v === 'number')),
  );
}

const TYPES: Record<string, string> = {
  rd: 'road', ave: 'avenue', av: 'avenue', cres: 'crescent', cr: 'crescent', pde: 'parade', hwy: 'highway', ct: 'court',
  dr: 'drive', pl: 'place', tce: 'terrace', blvd: 'boulevard', bvd: 'boulevard', ln: 'lane', cl: 'close', gr: 'grove',
  esp: 'esplanade', cct: 'circuit', pwy: 'parkway', fwy: 'freeway', sq: 'square', rdge: 'ridge', ctr: 'centre',
  mt: 'mount', sth: 'south', nth: 'north',
};
const TYPE_WORDS = new Set([
  'street', 'road', 'avenue', 'crescent', 'parade', 'highway', 'court', 'drive', 'place', 'terrace', 'boulevard', 'lane',
  'close', 'grove', 'esplanade', 'circuit', 'parkway', 'freeway', 'square', 'way', 'walk', 'rise', 'row', 'mews', 'track',
  'trail', 'grange', 'vale', 'view', 'crest', 'glade', 'gardens', 'loop', 'promenade', 'boulevarde', 'chase', 'rest', 'retreat',
]);
const NOISE = new Set(['vic', 'victoria', 'australia', 'au']);
const UNIT_WORDS = /^(?:unit|flat|apt|apartment|shop|suite|level|lot|u)$/;

const fold = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Words of the text: lower case, no accents or punctuation, street types spelled out, "st" before the name as Saint. */
function words(text: string): string[] {
  let t = fold(String(text ?? ''));
  t = t.replace(/\b\d+[a-z]?\s*\/\s*(?=\d)/g, ' ').replace(/^\s*[\w-]+\s*\/\s*/, ' '); // "3/12 ..." -> "12 ..."
  const w = t.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean).filter((x) => !NOISE.has(x));
  const out: string[] = [];
  w.forEach((x, i) => {
    if (x !== 'st') { out.push(TYPES[x] ?? x); return; }
    const prev = out[i - 1];
    // "st" opens a name (Saint) at the start, after a number or unit word, or right after a street type; else it is Street.
    const saint = i === 0 || /^\d+[a-z]?$/.test(prev) || UNIT_WORDS.test(prev) || TYPE_WORDS.has(prev);
    out.push(saint ? 'saint' : 'street');
  });
  return out;
}

/** Drops unit words and house numbers from the front. */
function stripFront(w: string[]): string[] {
  const out = [...w];
  while (out.length > 1) {
    if (UNIT_WORDS.test(out[0]) && out.length > 2 && /^\d/.test(out[1])) out.splice(0, 2);
    else if (/^\d+[a-z]?$/.test(out[0]) && !(out.length === 1)) out.shift();
    else break;
  }
  return out;
}

interface Entry { key: string; bare: string; label: string; suburb: string; code: string; lat: number; lng: number }
interface Index { entries: Entry[]; byKey: Map<string, Entry[]>; byBare: Map<string, Entry[]>; groups: Map<string, number[]>; sub: { name: string; key: string; code: string }[] }
const cache = new WeakMap<Gazetteer, Index>();

const bareOf = (key: string) => {
  const w = key.split(' ');
  return w.length > 1 && TYPE_WORDS.has(w[w.length - 1]) ? w.slice(0, -1).join(' ') : key;
};
const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };

function indexOf(g: Gazetteer): Index {
  const hit = cache.get(g);
  if (hit) return hit;
  const entries: Entry[] = [];
  const byKey = new Map<string, Entry[]>();
  const byBare = new Map<string, Entry[]>();
  const groups = new Map<string, number[]>();
  const sub: Index['sub'] = [];
  g.suburbs.forEach((s) => {
    const skey = words(s.n).join(' ');
    sub.push({ name: s.n, key: skey, code: s.p });
    for (let i = 0; i < s.s.length; i += 3) {
      const name = s.s[i] as string;
      const key = words(name).join(' ');
      const e: Entry = {
        key, bare: bareOf(key), label: `${name}, ${s.n}`, suburb: skey, code: s.p,
        lat: (s.a[0] + (s.s[i + 1] as number)) / g.unit, lng: (s.a[1] + (s.s[i + 2] as number)) / g.unit,
      };
      push(groups, skey, entries.length);
      entries.push(e);
      push(byKey, key, e);
      push(byBare, e.bare, e);
    }
  });
  const idx = { entries, byKey, byBare, groups, sub };
  cache.set(g, idx);
  return idx;
}

function within(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length] <= max;
}

/** Streets for one typed street part, within the allowed entries. Exact first, then a partly typed name, then one typo if unambiguous. */
function streetsFor(q: string, pool: Entry[] | null, idx: Index, code: string): Entry[] {
  const ok = (e: Entry) => !code || e.code === code;
  const bareQ = bareOf(q);
  const inPool = (e: Entry) => ok(e) && (!pool || poolSet(pool).has(e));
  const exact = [...(idx.byKey.get(q) ?? []), ...(q === bareQ ? idx.byBare.get(q) ?? [] : [])].filter(inPool);
  if (exact.length) return [...new Set(exact)];
  const list = pool ?? idx.entries;
  if (q.length >= 4) {
    const pre = list.filter((e) => ok(e) && (e.key.startsWith(q) || e.bare.startsWith(q)));
    if (pre.length) return pre;
  }
  if (q.length >= 5) {
    const near = list.filter((e) => ok(e) && (within(q, e.key, 1) || within(q, e.bare, 1)));
    const keys = new Set(near.map((e) => e.bare === bareQ || within(bareQ, e.bare, 1) ? e.bare : e.key));
    if (near.length && keys.size === 1 && new Set(near.map((e) => e.key)).size === 1) return near;
  }
  return [];
}
const poolSets = new WeakMap<Entry[], Set<Entry>>();
const poolSet = (p: Entry[]) => { let s = poolSets.get(p); if (!s) { s = new Set(p); poolSets.set(p, s); } return s; };

const byLabel = (a: Entry, b: Entry) => a.label.localeCompare(b.label);
const toMatch = (e: Entry): AddressMatch => ({ label: e.label, lat: e.lat, lng: e.lng, precision: 'street' });

/** The suburb groups a typed suburb part can mean: exact name, or a partly typed one of three letters or more. */
function suburbKeys(part: string, idx: Index, code: string): string[] {
  const names = idx.sub.filter((s) => (!code || s.code === code));
  const exact = names.filter((s) => s.key === part).map((s) => s.key);
  if (exact.length) return [...new Set(exact)];
  if (part.length < 3) return [];
  return [...new Set(names.filter((s) => s.key.startsWith(part)).map((s) => s.key))];
}

function suburbMatches(text: string, table: CentroidTable | undefined): AddressMatch[] {
  const r = suburbCentroid(text, table);
  if (r.kind === 'match') return [{ label: r.label, lat: r.lat, lng: r.lng, precision: /^postcode /i.test(r.label) ? 'postcode' : 'suburb' }];
  if (r.kind === 'suggest') {
    return r.options.flatMap((name) => {
      const x = suburbCentroid(name, table);
      return x.kind === 'match' ? [{ label: x.label, lat: x.lat, lng: x.lng, precision: 'suburb' as const }] : [];
    });
  }
  return [];
}

/** Candidates (at most five) for typed address text. Pure and synchronous; pass null before the street file has loaded. */
export function matchAddress(text: string, gazetteer: Gazetteer | null, centroids?: CentroidTable): AddressResult {
  try {
    const all = words(text);
    if (!all.length) return { matches: [], streetNotFound: false };
    let w = stripFront(all);
    let code = '';
    if (w.length > 1 && /^\d{4}$/.test(w[w.length - 1])) code = w.pop() as string;
    else if (w.length === 1 && /^\d{4}$/.test(w[0])) return { matches: suburbMatches(w[0], centroids).slice(0, MAX_ADDRESS_MATCHES), streetNotFound: false };
    if (!w.length || w.every((x) => /^\d+$/.test(x))) return { matches: [], streetNotFound: false };

    const hasStreetCue = w.some((x) => TYPE_WORDS.has(x)) || all.length !== w.length;
    const idx = gazetteer ? indexOf(gazetteer) : null;
    const found: Entry[] = [];
    if (idx) {
      // Street part first, suburb part after it; the longest street part wins, then the next.
      for (let i = w.length; i >= 1 && found.length < MAX_ADDRESS_MATCHES; i--) {
        const q = w.slice(0, i).join(' ');
        if (i === w.length) {
          found.push(...streetsFor(q, null, idx, code).sort(byLabel));
        } else {
          const keys = suburbKeys(w.slice(i).join(' '), idx, code);
          if (!keys.length) continue;
          const pool = keys.flatMap((k) => (idx.groups.get(k) ?? []).map((n) => idx.entries[n]));
          found.push(...streetsFor(q, pool, idx, code).sort(byLabel));
        }
      }
    }
    const streets = [...new Map(found.map((e) => [e.label, e])).values()].map(toMatch);

    // The suburb read from the end of the text, or the whole text, as a fallback or as the main answer.
    let suburbs: AddressMatch[] = [];
    let at = -1; // where in the words the suburb was read from; 0 is the whole text
    const tailStart = (n: number) => w.slice(n).join(' ');
    const tries = [0, ...Array.from({ length: Math.max(w.length - 1, 0) }, (_, i) => i + 1)];
    for (const n of tries) {
      const part = tailStart(n);
      const withCode = code ? `${part} ${code}` : part;
      const r = suburbMatches(withCode, centroids);
      if (r.length) { suburbs = r; at = n; break; }
      if (code && !n) {
        const rc = suburbMatches(code, centroids);
        if (rc.length && w.length === 0) { suburbs = rc; break; }
      }
    }
    if (!suburbs.length && code) suburbs = suburbMatches(code, centroids);

    const streetFirst = hasStreetCue || streets.length > 0 && w.length > 1;
    const matches = (streetFirst ? (streets.length ? streets : suburbs) : [...suburbs, ...streets]).slice(0, MAX_ADDRESS_MATCHES);
    return { matches: dedupe(matches), streetNotFound: streets.length === 0 && matches.length > 0 && (hasStreetCue || at !== 0) };
  } catch {
    return { matches: [], streetNotFound: false };
  }
}

function dedupe(m: AddressMatch[]): AddressMatch[] {
  return [...new Map(m.map((x) => [`${x.label}|${x.precision}`, x])).values()];
}
