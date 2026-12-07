// Builds public/places/liquor/ (cell shards and a manifest) from the Liquor Control Victoria "liquor licences by location"
// workbook. Run: npm run build:places-liquor -- --in <file.xlsx>
// It never downloads: fetch the monthly file by hand (about 4 MB) from the dataset page, keep it outside the repo, and
// update RELEASE_FILE_URL. Licence: CC BY 4.0. The licensee and postal columns are read only to leave out rows and are
// never written.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { dedupeAgainst, displayName, readCensus, readChecked, readOverture } from './build-places-register.mjs';
import { cellKey } from './lib/cells.mjs';
import { distanceMeters } from './lib/overtureFilter.mjs';
import { stableJson } from './lib/stableJson.mjs';
import { BULK_BOX } from './lib/validateBulk.mjs';
import { readSheet } from './lib/xlsx.mjs';

export const LIQUOR_DIR = fileURLToPath(new URL('../public/places/liquor/', import.meta.url));
export const DATASET_URL = 'https://discover.data.vic.gov.au/dataset/victorian-liquor-licences-by-location';
export const RELEASE_FILE_URL = 'https://www.vic.gov.au/sites/default/files/2026-10/Current_Victorian_Licences_By_Location_30_September_2026.xlsx';
export const LICENCE = 'Creative Commons Attribution 4.0 International (CC BY 4.0), as shown on the DataVic dataset page, checked 2026-12-07. Source: Liquor Control Victoria.';

/** The one licence category that is a place people eat. Bars, packaged liquor, producers, clubs and the rest are left out. */
const DINING = 'Restaurant and cafe Licence';
const COLUMNS = {
  id: 'Licence Number', licensee: 'Licensee', trading: 'Trading As', category: 'Licence Category', street: 'Street Address',
  suburb: 'Suburb', postcode: 'Postcode', lat: 'Latitude', lng: 'Longitude',
};
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const round5 = (n) => Math.round(n * 1e5) / 1e5;

/** The day the stocktake is for, from the sheet's title: "... as of 30/09/2026". */
export function releaseOf(sheet) {
  for (const row of sheet.slice(0, 6)) {
    const m = /as (?:of|at) (\d{2})\/(\d{2})\/(\d{4})/i.exec(row.A ?? '');
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  }
  throw new Error('no "as of" date in the sheet title');
}

/** The workbook cuts "Trading As" at this length, so the last word of a name this long is part of a word. */
const CUT_AT = 50;
const ENTITY = /\b(?:PTY|LTD|LIMITED|INC|INCORPORATED|NOMINEES|CORPORATION|TRUSTEE|UNIT TRUST|FAMILY TRUST)\b|\bP\/L\b|\bTRUST$/i;

/** The licence's capitals as a name: the census title-casing, plus "McKinnon" and dotted initials ("D.O.C."). */
const titled = (s) => displayName(s)
  .replace(/\bMc([a-z])/g, (_, c) => `Mc${c.toUpperCase()}`)
  .replace(/(?<![\p{L}])(?:\p{L}\.){2,}/gu, (m) => m.toUpperCase());

/** The name to show, or null when the row has no trading name of its own (blank, or a company or trust). */
export function tradingName(raw) {
  let s = clean(raw);
  if (s.length >= CUT_AT) s = s.replace(/\s*\S*$/, '').replace(/\s+(?:AND|&|OF|THE)$/i, '');
  const after = /(?:\bT\/A\b|\bTRADING AS\b)\s*(.+)$/i.exec(s);
  if (after) s = after[1];
  s = s.split(';')[0].replace(/\s*\((?:VIC|SAME AS COMPANY NAME)\)/gi, '').replace(/[\s,]*\bVIC\b\.?$/i, '').replace(/[\s,;-]+$/, '').trim();
  if (s.length < 2 || ENTITY.test(s)) return null;
  return titled(s);
}

const NOT_DINING = /\b(?:CATERING|CATERERS|COLLEGE|SCHOOL|TAFE|ACADEMY)\b/i;
const VENUE_WORD = /\b(?:CAFE|RESTAURANT|KITCHEN|BISTRO|BAKERY|EATERY|PIZZA|GRILL|SWEETS|HOUSE|STREET|PLACE|BAR)\b/i;
const COMPANY = /\b(?:PTY|LTD|LIMITED|INC|TRUST|ASSOCIATION|SOCIETY|CLUB|INSTITUTE)\b|\bP\/L\b/i;
const words = (s) => clean(s).toUpperCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** A "trading name" that is only a part of an individual licensee's own name ("CHARNTRA" for "KLAYWONG CHARNTRA"). */
function isPersonsName(trading, licensee) {
  if (COMPANY.test(licensee) || VENUE_WORD.test(trading)) return false;
  const own = new Set(words(licensee));
  return words(trading).every((w) => own.has(w));
}

const streetCase = (s) => s.split(' ').map((w) => (/\d/.test(w) ? w : titled(w.length <= 4 ? `${w} X` : w).replace(/ [Xx]$/, ''))).join(' ');

/**
 * Sheet rows -> `{ places, counts }`. Keeps restaurant and cafe licences that have a trading name, a street address and the
 * register's own geocode inside the app's area; one place per (name, address). Nothing is geocoded here.
 */
export function normaliseLicences(sheet) {
  const at = sheet.findIndex((r) => r.A === COLUMNS.id);
  const letter = Object.fromEntries(Object.entries(COLUMNS).map(([key, title]) => {
    const found = Object.entries(sheet[at] ?? {}).find(([, v]) => clean(v) === title);
    if (!found) throw new Error(`the sheet has no "${title}" column`);
    return [key, found[0]];
  }));
  const counts = { read: 0, otherLicence: 0, noTradingName: 0, notDining: 0, personalName: 0, noGeocode: 0, outsideArea: 0, noAddress: 0, sameVenue: 0, kept: 0 };
  const seen = new Set();
  const places = [];
  for (const row of sheet.slice(at + 1)) {
    const get = (key) => clean(row[letter[key]]);
    if (!get('id')) continue;
    counts.read++;
    const drop = (why) => { counts[why]++; };
    if (get('category') !== DINING) { drop('otherLicence'); continue; }
    const name = tradingName(get('trading'));
    if (!name) { drop('noTradingName'); continue; }
    if (NOT_DINING.test(name) && !VENUE_WORD.test(name)) { drop('notDining'); continue; }
    if (isPersonsName(get('trading'), get('licensee'))) { drop('personalName'); continue; }
    const lat = get('lat') ? round5(Number(get('lat'))) : NaN;
    const lng = get('lng') ? round5(Number(get('lng'))) : NaN;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0) { drop('noGeocode'); continue; }
    if (lat < BULK_BOX.lat[0] || lat > BULK_BOX.lat[1] || lng < BULK_BOX.lng[0] || lng > BULK_BOX.lng[1]) { drop('outsideArea'); continue; }
    const street = get('street');
    const suburb = get('suburb');
    const postcode = get('postcode');
    if (!street || !suburb || !/^3\d{3}$/.test(postcode)) { drop('noAddress'); continue; }
    const address = `${streetCase(street)} ${suburb.toUpperCase()}`;
    const key = `${name.toLowerCase()}|${address.toLowerCase()}`;
    if (seen.has(key)) { drop('sameVenue'); continue; }
    seen.add(key);
    places.push({ id: get('id'), name, address, postcode, lat, lng });
  }
  places.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  counts.kept = places.length;
  return { places, counts };
}

/** A register point further than this from every known place in its own postcode is taken to be wrong. */
export const PLAUSIBLE_METERS = 1000;

/**
 * The published geocode is wrong for many rows (a Bourke Street address placed 20 km away, one point shared by unrelated
 * suburbs). A row is kept only when a known place with the same postcode is within `meters` of the register's own point.
 * This only ever drops a row: no coordinate is looked up, moved or filled in. Pure.
 */
export function plausibleGeocode(places, anchors, meters = PLAUSIBLE_METERS) {
  const byPostcode = new Map();
  for (const a of anchors) if (a.postcode) byPostcode.set(a.postcode, [...(byPostcode.get(a.postcode) ?? []), a]);
  const kept = [];
  const dropped = [];
  for (const p of places) (byPostcode.get(p.postcode)?.some((a) => distanceMeters(a, p) <= meters) ? kept : dropped).push(p);
  return { kept, dropped };
}

/** Licence points often sit 50 to 200 m from the same venue's point elsewhere, so the shared dedupe looks this far. */
export const SAME_VENUE_METERS = 200;

/** The files to publish, by path under `public/places/liquor/`. A shard row is [licence number, name, address, postcode, lat, lng]. */
export function renderFiles(places, release) {
  const byCell = new Map();
  for (const p of places) {
    const key = cellKey(p.lat, p.lng);
    byCell.set(key, [...(byCell.get(key) ?? []), [p.id, p.name, p.address, p.postcode, p.lat, p.lng]]);
  }
  const files = {};
  for (const [key, rows] of byCell) files[`cells/${key}.json`] = stableJson({ release, places: rows });
  files['manifest.json'] = stableJson({
    release, count: places.length, licence: LICENCE, dataset: DATASET_URL, source: RELEASE_FILE_URL,
    cells: Object.fromEntries([...byCell].map(([key, rows]) => [key, rows.length])),
  }, 2);
  return files;
}

function main() {
  const i = process.argv.indexOf('--in');
  if (i < 0 || !process.argv[i + 1]) throw new Error('usage: npm run build:places-liquor -- --in <licences.xlsx>');
  const sheet = readSheet(readFileSync(process.argv[i + 1]));
  const release = releaseOf(sheet);
  const { places, counts } = normaliseLicences(sheet);
  const known = readOverture();
  const located = plausibleGeocode(places, known);
  const checked = dedupeAgainst(located.kept, readChecked(), SAME_VENUE_METERS);
  const overture = dedupeAgainst(checked.kept, known, SAME_VENUE_METERS);
  const census = dedupeAgainst(overture.kept, readCensus(), SAME_VENUE_METERS);
  const files = renderFiles(census.kept, release);
  rmSync(LIQUOR_DIR, { recursive: true, force: true });
  mkdirSync(`${LIQUOR_DIR}cells`, { recursive: true });
  let bytes = 0;
  let gzip = 0;
  let largest = 0;
  for (const [path, text] of Object.entries(files)) {
    writeFileSync(LIQUOR_DIR + path, text);
    const z = gzipSync(Buffer.from(text)).length;
    bytes += Buffer.byteLength(text);
    gzip += z;
    if (path !== 'manifest.json') largest = Math.max(largest, z);
  }
  console.log(JSON.stringify({
    release, ...counts, droppedAsImplausiblePoint: located.dropped.length, droppedAsChecked: checked.dropped.length, droppedAsOverture: overture.dropped.length, droppedAsCensus: census.dropped.length,
    shipped: census.kept.length, cells: Object.keys(files).length - 1, bytes, gzip, largestCellGzip: largest, manifestGzip: gzipSync(Buffer.from(files['manifest.json'])).length,
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(e.message); process.exit(1); }
}
