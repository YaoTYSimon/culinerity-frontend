// Builds packages/core/src/places/generated/register.generated.ts from the City of Melbourne CLUE cafe and restaurant register.
// Run: npm run build:places-register -- [--in <rows.ndjson>]   (without --in it fetches the 2024 census rows, text JSON only,
// 100 per page, seven fields, from data.melbourne.vic.gov.au and no other host).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { distanceMeters, namesAlike } from './lib/overtureFilter.mjs';
import { nameTokens } from './lib/placeQuality.mjs';

const root = new URL('../', import.meta.url);
export const OUT_PATH = fileURLToPath(new URL('packages/core/src/places/generated/register.generated.ts', root));
export const CELLS_DIR = fileURLToPath(new URL('public/places/cells/', root));
export const CHECKED_PATH = fileURLToPath(new URL('packages/core/src/places/generated/places.generated.ts', root));
export const DATASET = 'cafes-and-restaurants-with-seating-capacity';
export const API = `https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/${DATASET}/records`;
export const CENSUS_YEAR = 2024;
export const FETCHED_ON = '2026-12-06';
/** Metres within which a register entry is the same place as a checked or Overture place of a like name. */
export const DEDUPE_METERS = 50;
const FIELDS = 'trading_name,business_address,industry_anzsic4_description,longitude,latitude,census_year,property_id';
const KIND_BY_INDUSTRY = { 'Cafes and Restaurants': 0, 'Takeaway Food Services': 1 };
const BOX = { lat: [-38.6, -37.4], lng: [144.3, 145.8] };
const round5 = (n) => Math.round(n * 1e5) / 1e5;

/** Fetches every 2024 census row (about 3,200), paged. Stops on any non-200 answer; never retries around a 403 or 429. */
export async function fetchRows(fetchFn = fetch) {
  const rows = [];
  for (let offset = 0; ; offset += 100) {
    const u = new URL(API);
    u.search = new URLSearchParams({ where: `year(census_year)=${CENSUS_YEAR}`, select: FIELDS, order_by: 'property_id,trading_name', limit: '100', offset: String(offset) }).toString();
    const res = await fetchFn(u, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`register fetch stopped at offset ${offset}: HTTP ${res.status}`);
    const page = (await res.json()).results ?? [];
    rows.push(...page);
    if (page.length < 100) return rows;
  }
}

const SMALL = new Set(['and', 'of', 'the', 'on', 'at', 'in', 'for', 'to', 'a', 'an', 'by', 'with', 'or']);
const KEEP_UPPER = new Set(['BBQ', 'KFC', 'CBD', 'ATM', 'USA', 'UK', 'NYC', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII']);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

/**
 * Display name. The council records some names in capitals ("LYNS KITCHEN"); a name with no lower-case letter becomes title
 * case: small words stay lower (not first), "&" and known initialisms (BBQ, KFC, roman numerals) stay, "PAIK'S" is "Paik's",
 * "O'CONNELL" is "O'Connell", "PTY. LTD." is "Pty. Ltd.". One short single word ("KFC", "CDMX", "BKK") is a brand and is
 * left as recorded. A name with any lower-case letter is left exactly as the council wrote it.
 */
export function displayName(name) {
  if (!/[A-Z]/.test(name) || /[a-z]/.test(name)) return name;
  const words = name.split(' ');
  if (words.length === 1 && name.replace(/[^A-Za-z]/g, '').length <= 4) return name;
  return words.map((w, i) => {
    if (KEEP_UPPER.has(w)) return w;
    if (i > 0 && SMALL.has(w.toLowerCase())) return w.toLowerCase();
    return w.split(/([-/(])/).map((part) => part.split("'").map((seg, j) => (j > 0 && seg.length === 1 ? seg.toLowerCase() : cap(seg))).join("'")).join('');
  }).join(' ');
}

const ADDRESS = /^(.*?)\s+VIC\s+(\d{4})$/;

/**
 * Raw rows -> `{ places, counts }`. Keeps 2024 cafe, restaurant and takeaway rows with a name, an address in VIC and a point
 * in the Greater Melbourne box; one place per (name, address) because the register has a row per seating type.
 */
export function normaliseRows(rows) {
  const counts = { fetched: rows.length, otherYear: 0, otherIndustry: 0, unusable: 0, sameVenue: 0 };
  const seen = new Set();
  const kept = [];
  for (const r of rows) {
    if (String(r.census_year).slice(0, 4) !== String(CENSUS_YEAR)) { counts.otherYear++; continue; }
    const kind = KIND_BY_INDUSTRY[r.industry_anzsic4_description];
    if (kind === undefined) { counts.otherIndustry++; continue; }
    const name = String(r.trading_name ?? '').replace(/\s+/g, ' ').trim();
    const m = ADDRESS.exec(String(r.business_address ?? '').replace(/\s+/g, ' ').trim());
    const lat = round5(Number(r.latitude));
    const lng = round5(Number(r.longitude));
    const ok = name.length >= 2 && m && r.property_id && Number.isFinite(lat) && Number.isFinite(lng) && lat >= BOX.lat[0] && lat <= BOX.lat[1] && lng >= BOX.lng[0] && lng <= BOX.lng[1];
    if (!ok) { counts.unusable++; continue; }
    const key = `${name.toLowerCase()}|${m[1].toLowerCase()}`;
    if (seen.has(key)) { counts.sameVenue++; continue; }
    seen.add(key);
    kept.push({ property: String(r.property_id), name: displayName(name), address: m[1], postcode: m[2], lat, lng, kind });
  }
  kept.sort((a, b) => Number(a.property) - Number(b.property) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const perProperty = new Map();
  const places = kept.map((p) => {
    const n = (perProperty.get(p.property) ?? 0) + 1;
    perProperty.set(p.property, n);
    return { ...p, id: `${p.property}-${n}` };
  });
  counts.kept = places.length;
  return { places, counts };
}

/** True when two names are the same place's name: same words, or one is the other plus a few trailing words. */
const sameName = (a, b) => namesAlike(nameTokens(a), nameTokens(b)) !== null;

/** Drops register places that a checked place or an Overture place already covers (like name within `meters`, 50 by default). Pure. */
export function dedupeAgainst(places, others, meters = DEDUPE_METERS) {
  const kept = [];
  const dropped = [];
  // A cheap box before the real distance; wide enough for `meters` (a degree here is over 80 km) and never under 0.001.
  const near = Math.max(0.001, meters / 80_000);
  for (const p of places) {
    const twin = others.find((o) => Math.abs(o.lat - p.lat) < near && Math.abs(o.lng - p.lng) < near && distanceMeters(o, p) <= meters && sameName(o.name, p.name));
    if (twin) dropped.push({ id: p.id, name: p.name, of: twin.name, tier: twin.tier });
    else kept.push(p);
  }
  return { kept, dropped };
}

/** The council census places already shipped, for a later register to dedupe against. */
export function readCensus(path = OUT_PATH) {
  return readFileSync(path, 'utf8').split('\n').filter((l) => l.startsWith('  [')).map((l) => {
    const [, name, , , lat, lng] = JSON.parse(l.trim().replace(/,$/, ''));
    return { name, lat, lng, tier: 'census' };
  });
}

export function readChecked(path = CHECKED_PATH) {
  const text = readFileSync(path, 'utf8');
  const data = JSON.parse(text.slice(text.indexOf('{', text.indexOf('placeData')), text.lastIndexOf('}') + 1));
  return data.places.map((p) => ({ name: p.name, lat: p.lat, lng: p.lng, tier: 'checked' }));
}

export function readOverture(dir = CELLS_DIR) {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(readFileSync(dir + f, 'utf8')).places.map((p) => ({ name: p.name, lat: p.lat, lng: p.lng, postcode: p.postcode, tier: 'overture' })));
}

/** The generated TypeScript text. One compact row per place: [id, name, address, postcode, lat, lng, kind 0 cafe-restaurant or 1 takeaway]. */
export function render(places) {
  const rows = places.map((p) => `  ${JSON.stringify([p.id, p.name, p.address, p.postcode, p.lat, p.lng, p.kind])},`).join('\n');
  return `// GENERATED by scripts/build-places-register.mjs from the City of Melbourne CLUE register (${DATASET}), census year ${CENSUS_YEAR}.
// Generated, do not edit by hand; run \`npm run build:places-register\`. Licence: CC BY 4.0, attribution to City of Melbourne.
export const REGISTER_FETCHED = '${FETCHED_ON}';
/** [id (property id and ordinal), name, street address with suburb, postcode, lat, lng, kind: 0 cafe-restaurant, 1 takeaway] */
export const REGISTER_ROWS: readonly (readonly [string, string, string, string, number, number, 0 | 1])[] = [
${rows}
];
`;
}

async function main() {
  const i = process.argv.indexOf('--in');
  const rows = i > 0 ? readFileSync(process.argv[i + 1], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : await fetchRows();
  const { places, counts } = normaliseRows(rows);
  const checked = readChecked();
  const overture = readOverture();
  const a = dedupeAgainst(places, checked);
  const b = dedupeAgainst(a.kept, overture);
  const text = render(b.kept);
  writeFileSync(OUT_PATH, text);
  const stat = { ...counts, droppedAsChecked: a.dropped.length, droppedAsOverture: b.dropped.length, shipped: b.kept.length, bytes: Buffer.byteLength(text), gzip: gzipSync(Buffer.from(text)).length };
  console.log(JSON.stringify(stat));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
