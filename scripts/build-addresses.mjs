// Builds public/addresses/gazetteer.json: one entry per street and suburb in Greater Melbourne, with one point
// (the mean of the sampled address points on that street in that suburb). Street level only, never house level.
// Source: Vicmap Address, State of Victoria (Department of Transport and Planning), CC BY 4.0, read from the open
// ArcGIS service Vicmap_Address on services-ap1.arcgis.com (the only host contacted).
// Run by hand: npm run build:addresses [-- <scratch dir>]. Never run by the app. Raw pages go to the scratch dir
// (default: a temp dir outside the repo) and are never committed. Only the small generated file is.
// Load: it asks for every 30th address record by id (about 140 000 of 4.2 million), 2000 per request, one request
// at a time, and stops at once on any HTTP error (no retry on 403 or 429) or when the compressed download passes the cap.
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import https from 'node:https';

export const OUT_PATH = fileURLToPath(new URL('../public/addresses/gazetteer.json', import.meta.url));
const HOST = 'services-ap1.arcgis.com';
const PATH = '/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_Address/FeatureServer/0/query';
export const SOURCE = {
  publisher: 'State of Victoria (Department of Transport and Planning)',
  title: 'Vicmap Address',
  url: 'https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_Address/FeatureServer/0',
  licence: 'CC BY 4.0',
  accessed: '2026-12-02',
};

const STEP = 30; // every 30th record id
const WINDOW = 2000 * STEP; // 2000 sampled rows per request, the service's page limit
const MAX_ID = 4_300_000;
export const WIRE_CAP = 12 * 1024 * 1024; // compressed bytes, well under the 15 MB limit

// Greater Melbourne box (same as the places dataset).
const LAT = [-38.6, -37.4];
const LNG = [144.3, 145.8];
const SUFFIX = { N: 'North', S: 'South', E: 'East', W: 'West', NE: 'North East', NW: 'North West', SE: 'South East', SW: 'South West', EX: 'Extension', CN: 'Central', UP: 'Upper', LR: 'Lower' };
const UNIT = 1e3; // coordinates are stored in 1e-3 degrees (about 100 m, as precise as the origin is rounded)

const title = (s) => s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

/** Turns sampled address rows into the gazetteer. Pure. */
export function buildGazetteer(rows) {
  const groups = new Map();
  for (const r of rows) {
    const a = r.attributes ?? {};
    const g = r.geometry;
    if (!a.road_name || !a.locality_name || !g) continue;
    if (!(g.y >= LAT[0] && g.y <= LAT[1] && g.x >= LNG[0] && g.x <= LNG[1])) continue;
    const name = [a.road_name, a.road_type, a.road_suffix ? SUFFIX[a.road_suffix] ?? a.road_suffix : ''].filter(Boolean).join(' ');
    const key = `${a.locality_name}|${a.postcode ?? ''}|${name}`;
    const e = groups.get(key) ?? { suburb: a.locality_name, code: a.postcode ?? '', name, n: 0, lat: 0, lng: 0 };
    e.n += 1;
    e.lat += g.y;
    e.lng += g.x;
    groups.set(key, e);
  }
  const bySuburb = new Map();
  for (const e of groups.values()) {
    const k = `${e.suburb}|${e.code}`;
    if (!bySuburb.has(k)) bySuburb.set(k, { n: title(e.suburb), p: e.code, streets: [] });
    bySuburb.get(k).streets.push({ name: title(e.name), lat: e.lat / e.n, lng: e.lng / e.n });
  }
  const suburbs = [...bySuburb.values()]
    .map((s) => {
      s.streets.sort((a, b) => a.name.localeCompare(b.name));
      const lat0 = Math.round((s.streets.reduce((t, x) => t + x.lat, 0) / s.streets.length) * UNIT);
      const lng0 = Math.round((s.streets.reduce((t, x) => t + x.lng, 0) / s.streets.length) * UNIT);
      // s: [name, dLat, dLng, ...] flat, three entries per street, offsets from the suburb anchor.
      const flat = s.streets.flatMap((x) => [x.name, Math.round(x.lat * UNIT) - lat0, Math.round(x.lng * UNIT) - lng0]);
      return { n: s.n, p: s.p, a: [lat0, lng0], s: flat };
    })
    .sort((a, b) => a.n.localeCompare(b.n) || a.p.localeCompare(b.p));
  return { v: 1, unit: UNIT, source: SOURCE, suburbs };
}

/** Validates a built gazetteer; returns a list of problems. */
export function validateGazetteer(g) {
  const errs = [];
  if (g?.v !== 1) errs.push('v must be 1');
  for (const k of ['publisher', 'title', 'licence', 'accessed']) if (!g?.source?.[k]) errs.push(`source ${k} is required`);
  for (const s of g?.suburbs ?? []) {
    if (!s.n) errs.push('suburb name is required');
    if (s.s.length % 3 !== 0) errs.push(`${s.n} street list is not in threes`);
    for (let i = 0; i < s.s.length; i += 3) {
      const lat = (s.a[0] + s.s[i + 1]) / UNIT;
      const lng = (s.a[1] + s.s[i + 2]) / UNIT;
      if (!(lat >= LAT[0] && lat <= LAT[1] && lng >= LNG[0] && lng <= LNG[1])) errs.push(`${s.s[i]}, ${s.n} is outside the box`);
    }
  }
  return errs;
}

/** One GET over node:https, counting the compressed bytes that crossed the wire. */
function get(query) {
  return new Promise((resolve, reject) => {
    const req = https.get({ host: HOST, path: `${PATH}?${query}`, headers: { 'accept-encoding': 'gzip', 'user-agent': 'culinerity-build-addresses (by hand, one request at a time)' } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const wire = Buffer.concat(chunks);
        const body = res.headers['content-encoding'] === 'gzip' ? gunzipSync(wire) : wire;
        resolve({ status: res.statusCode, wire: wire.length, text: body.toString('utf8') });
      });
    });
    req.setTimeout(60_000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

export async function fetchSample(scratch) {
  mkdirSync(scratch, { recursive: true });
  let wire = 0;
  const rows = [];
  for (let lo = 1; lo <= MAX_ID; lo += WINDOW) {
    const file = join(scratch, `page-${lo}.json`);
    let text;
    if (existsSync(file)) text = readFileSync(file, 'utf8');
    else {
      const q = new URLSearchParams({
        where: `OBJECTID>=${lo} AND OBJECTID<${lo + WINDOW} AND MOD(OBJECTID,${STEP})=0`,
        outFields: 'road_name,road_type,road_suffix,locality_name,postcode',
        outSR: '4326',
        geometryPrecision: '5',
        resultRecordCount: '2000',
        f: 'json',
      }).toString();
      const res = await get(q);
      if (res.status !== 200) throw new Error(`HTTP ${res.status} at id ${lo}; stopped, nothing retried`);
      wire += res.wire;
      if (wire > WIRE_CAP) throw new Error(`Download passed the cap (${wire} bytes); stopped`);
      text = res.text;
      if (JSON.parse(text).error) throw new Error(`Service error at id ${lo}: ${text.slice(0, 200)}; stopped`);
      writeFileSync(file, text);
    }
    rows.push(...JSON.parse(text).features);
  }
  return { rows, wire };
}

async function main() {
  const scratch = process.argv[2] ?? join(tmpdir(), 'culinerity-addresses');
  const { rows, wire } = await fetchSample(scratch);
  const g = buildGazetteer(rows);
  const errs = validateGazetteer(g);
  if (errs.length) throw new Error(`Invalid gazetteer:\n- ${errs.slice(0, 20).join('\n- ')}`);
  const json = JSON.stringify(g);
  mkdirSync(new URL('../public/addresses/', import.meta.url), { recursive: true });
  writeFileSync(OUT_PATH, json);
  const streets = g.suburbs.reduce((t, s) => t + s.s.length / 3, 0);
  console.log(`${rows.length} sampled rows, ${wire} compressed bytes downloaded this run; ${g.suburbs.length} suburbs, ${streets} streets; ${json.length} bytes, ${gzipSync(json).length} gzip.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
