// Builds the road and suburb names behind the Nearby map:
//   public/map/base.json            main roads (freeway to sub-arterial), suburb names, and which squares have streets
//   public/map/streets/<x>_<y>.json every open road in one square of about 9 km, read only when zoomed in
// Roads: Vicmap Transport, layer 1 "Road Network" (State of Victoria, Department of Transport and Planning, CC BY 4.0).
// Suburb names: the ABS suburb centroids already in docs/superpowers/research (CC BY 4.0), ordered by how many
// streets each has in public/addresses/gazetteer.json (Vicmap Address, CC BY 4.0). Nothing new is downloaded for them.
// Run by hand: npm run build:streets [-- <scratch dir>]. Never run by the app. Raw pages go to the scratch dir
// (default: a temp dir outside the repo) and are never committed. The only host contacted is services-ap1.arcgis.com,
// one request at a time (about 640, 2000 record ids each); it stops at once on any HTTP error.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
export const OUT_DIR = root('public/map');
const HOST = 'services-ap1.arcgis.com';
const PATH = '/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_Transport/FeatureServer/1/query';
export const SOURCE = {
  roads: {
    publisher: 'State of Victoria (Department of Transport and Planning)',
    title: 'Vicmap Transport, Road Network (TR_ROAD)',
    url: `https://${HOST}${PATH.replace(/\/query$/, '')}`,
    licence: 'CC BY 4.0',
    accessed: '2026-12-08',
  },
  suburbs: {
    publisher: 'Australian Bureau of Statistics',
    title: 'ASGS Edition 3 (2021) Suburbs and Localities, derived centroids',
    url: 'https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs-edition-3/jul2021-jun2026/access-and-downloads/digital-boundary-files',
    licence: 'CC BY 4.0',
    accessed: '2026-10-27',
  },
};

// The map box and the street squares. A test pins these to packages/core/src/map/streets.ts.
export const BOUNDS = { west: 144.5, east: 145.9, south: -38.5, north: -37.3 };
export const CELL = { lng: 0.1, lat: 0.08 };
export const BASE_UNIT = 1e-4; // about 9 to 11 m
export const STREET_UNIT = 1e-5; // about 1 m
/** Vicmap class codes: 0 freeway, 1 highway, 2 arterial, 3 sub-arterial, 4 collector, 5 local. */
const MAIN_CLASS = 3;
const LAST_CLASS = 5;
const KINDS = new Set(['road', 'bridge', 'tunnel', 'connector', 'ford', 'roundabout']);
const BASE_TOLERANCE_M = 15;
const STREET_TOLERANCE_M = 2;
const ID_WINDOW = 2000; // one page, so a window never overflows
const M_PER_LAT = 111_000;
const M_PER_LNG = 111_000 * Math.cos((37.9 * Math.PI) / 180);

/** The record's short endings, written out. */
const SUFFIX = { N: 'North', S: 'South', E: 'East', W: 'West', Ex: 'Extension', Ml: 'Mall', Dv: 'Deviation' };

/** "Mccrae Road" -> "McCrae Road", "Bourke Street Ml" -> "Bourke Street Mall"; "Unnamed" and a freeway ramp's record label are no name. */
export function roadName(label) {
  const s = String(label ?? '').trim().replace(/\s+/g, ' ');
  if (!s || /^unnamed\b| - .*\bramp\b|\bramp( on| off?)?$/i.test(s)) return '';
  return s.replace(/ (N|S|E|W|Ex|Ml|Dv)$/, (_, c) => ` ${SUFFIX[c]}`).replace(/\bMc([a-z])/g, (_, c) => `Mc${c.toUpperCase()}`).replace(/\bO'([a-z])/g, (_, c) => `O'${c.toUpperCase()}`);
}

/** Joins pieces that share an end into long lines, only where exactly two ends meet. */
export function joinLines(lines) {
  const key = (p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;
  const ends = new Map();
  lines.forEach((l, i) => {
    for (const p of [l[0], l[l.length - 1]]) ends.set(key(p), [...(ends.get(key(p)) ?? []), i]);
  });
  const used = new Set();
  const out = [];
  const extend = (chain) => {
    for (;;) {
      const at = key(chain[chain.length - 1]);
      const here = ends.get(at) ?? [];
      if (here.length !== 2) return chain;
      const next = here.find((i) => !used.has(i));
      if (next === undefined) return chain;
      used.add(next);
      const l = key(lines[next][0]) === at ? lines[next] : [...lines[next]].reverse();
      chain.push(...l.slice(1));
    }
  };
  lines.forEach((l, i) => {
    if (used.has(i)) return;
    used.add(i);
    const forward = extend([...l]);
    out.push(extend(forward.reverse()));
  });
  return out;
}

/** Douglas-Peucker on [lng, lat] points, tolerance in metres. */
export function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const m = points.map((p) => [p[0] * M_PER_LNG, p[1] * M_PER_LAT]);
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const dx = m[b][0] - m[a][0];
    const dy = m[b][1] - m[a][1];
    const len = dx * dx + dy * dy;
    let far = -1;
    let at = tolerance * tolerance;
    for (let i = a + 1; i < b; i++) {
      const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((m[i][0] - m[a][0]) * dx + (m[i][1] - m[a][1]) * dy) / len));
      const d = (m[a][0] + t * dx - m[i][0]) ** 2 + (m[a][1] + t * dy - m[i][1]) ** 2;
      if (d > at) [far, at] = [i, d];
    }
    if (far < 0) continue;
    keep[far] = 1;
    stack.push([a, far], [far, b]);
  }
  return points.filter((_, i) => keep[i]);
}

const cellIndex = (v, from, size) => Math.floor((v - from) / size + 1e-9);

/** Cuts a line at the square edges (and the map box), so each piece belongs to one square. */
export function splitByCell(line) {
  const out = new Map();
  let current = null;
  let currentKey = '';
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const cuts = [0, 1];
    for (const [axis, from, size] of [[0, BOUNDS.west, CELL.lng], [1, BOUNDS.south, CELL.lat]]) {
      if (a[axis] === b[axis]) continue;
      const [lo, hi] = a[axis] < b[axis] ? [a[axis], b[axis]] : [b[axis], a[axis]];
      for (let k = cellIndex(lo, from, size) + 1; from + k * size < hi; k++) cuts.push((from + k * size - a[axis]) / (b[axis] - a[axis]));
    }
    cuts.sort((x, y) => x - y);
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let c = 1; c < cuts.length; c++) {
      if (cuts[c] - cuts[c - 1] < 1e-9) continue;
      const [p, q] = [at(cuts[c - 1]), at(cuts[c])];
      const mid = at((cuts[c - 1] + cuts[c]) / 2);
      const inside = mid[0] >= BOUNDS.west && mid[0] < BOUNDS.east && mid[1] >= BOUNDS.south && mid[1] < BOUNDS.north;
      const key = inside ? `${cellIndex(mid[0], BOUNDS.west, CELL.lng)}_${cellIndex(mid[1], BOUNDS.south, CELL.lat)}` : '';
      if (key !== currentKey || !current) {
        currentKey = key;
        current = key ? [p] : null;
        if (current) out.set(key, [...(out.get(key) ?? []), current]);
      }
      current?.push(q);
    }
  }
  return out;
}

/** [dx...] integers from the map box's south-west corner: first point absolute, then steps. Null when it collapses. */
export function encodeLine(points, unit) {
  const out = [];
  let px = 0;
  let py = 0;
  for (const [lng, lat] of points) {
    const x = Math.round((lng - BOUNDS.west) / unit);
    const y = Math.round((lat - BOUNDS.south) / unit);
    if (out.length && x === px && y === py) continue;
    out.push(x - px, y - py);
    [px, py] = [x, y];
  }
  return out.length >= 4 ? out : null;
}

/** One file's road rows: [class, name index or -1, ...encoded line]. */
function roadTable(groups, unit, tolerance) {
  const names = [];
  const index = new Map();
  const roads = [];
  const sorted = [...groups.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [key, lines] of sorted) {
    const [cls, name] = [Number(key[0]), key.slice(2)];
    if (name && !index.has(name)) index.set(name, names.push(name) - 1);
    for (const line of joinLines(lines)) {
      const enc = encodeLine(simplify(line, tolerance), unit);
      if (enc) roads.push([cls, name ? index.get(name) : -1, ...enc]);
    }
  }
  return { names, roads };
}

const push = (map, key, value) => (map.get(key) ?? map.set(key, []).get(key)).push(value);

/** [name, x, y, streets] per suburb in the map box, biggest first. */
export function suburbRows(centroids, gazetteer) {
  const streets = new Map();
  for (const s of gazetteer.suburbs) streets.set(s.n.toLowerCase(), (streets.get(s.n.toLowerCase()) ?? 0) + s.s.length / 3);
  return centroids
    .filter((c) => c.lng >= BOUNDS.west && c.lng <= BOUNDS.east && c.lat >= BOUNDS.south && c.lat <= BOUNDS.north)
    .map((c) => {
      const name = c.name.replace(/\s*\([^)]*\)$/, '');
      return [name, Math.round((c.lng - BOUNDS.west) / BASE_UNIT), Math.round((c.lat - BOUNDS.south) / BASE_UNIT), streets.get(name.toLowerCase()) ?? 0];
    })
    .sort((a, b) => b[3] - a[3] || a[0].localeCompare(b[0]));
}

/** Pure: raw road features and the suburb tables to the base file and the street squares. */
export function buildStreetData(features, centroids, gazetteer) {
  const mains = new Map();
  const cells = new Map();
  for (const f of features) {
    const a = f.attributes ?? {};
    if (!(a.class_code >= 0 && a.class_code <= LAST_CLASS) || a.road_status !== 'O' || !KINDS.has(a.feature_type_code)) continue;
    const key = `${a.class_code}|${roadName(a.ezi_road_name_label)}`;
    for (const path of f.geometry?.paths ?? []) {
      const byCell = splitByCell(path);
      for (const [cell, pieces] of byCell) {
        if (!cells.has(cell)) cells.set(cell, new Map());
        for (const piece of pieces) {
          push(cells.get(cell), key, piece);
          if (a.class_code <= MAIN_CLASS) push(mains, key, piece);
        }
      }
    }
  }
  const streets = Object.fromEntries(
    [...cells.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([cell, groups]) => [cell, { v: 1, unit: STREET_UNIT, ...roadTable(groups, STREET_UNIT, STREET_TOLERANCE_M) }])
      .filter(([, file]) => file.roads.length),
  );
  const base = {
    v: 1,
    source: SOURCE,
    unit: BASE_UNIT,
    cells: Object.keys(streets),
    suburbs: suburbRows(centroids, gazetteer),
    ...roadTable(mains, BASE_UNIT, BASE_TOLERANCE_M),
  };
  return { base, streets };
}

/** One GET; stops the run on any HTTP or service error, so a refusal is never retried. */
function get(query) {
  return new Promise((resolve, reject) => {
    const req = https.get({ host: HOST, path: `${PATH}?${query}`, headers: { 'accept-encoding': 'gzip', 'user-agent': 'culinerity-build-streets (by hand, one request at a time)' } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const wire = Buffer.concat(chunks);
        const text = (res.headers['content-encoding'] === 'gzip' ? gunzipSync(wire) : wire).toString('utf8');
        resolve({ status: res.statusCode, wire: wire.length, text });
      });
    });
    req.setTimeout(120_000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function fetchRoads(scratch) {
  mkdirSync(scratch, { recursive: true });
  const count = await get(new URLSearchParams({ where: '1=1', orderByFields: 'OBJECTID DESC', outFields: 'OBJECTID', returnGeometry: 'false', resultRecordCount: '1', f: 'json' }));
  if (count.status !== 200) throw new Error(`HTTP ${count.status}; stopped`);
  const maxId = JSON.parse(count.text).features[0].attributes.OBJECTID;
  let wire = 0;
  const features = [];
  for (let lo = 1; lo <= maxId; lo += ID_WINDOW) {
    const file = join(scratch, `roads-${lo}.json.gz`);
    let text;
    if (existsSync(file)) text = gunzipSync(readFileSync(file)).toString('utf8');
    else {
      const res = await get(new URLSearchParams({
        where: `OBJECTID>=${lo} AND OBJECTID<${lo + ID_WINDOW} AND class_code<=${LAST_CLASS}`,
        outFields: 'ezi_road_name_label,class_code,feature_type_code,road_status',
        outSR: '4326',
        geometryPrecision: '5',
        maxAllowableOffset: '0.00002',
        f: 'json',
      }));
      if (res.status !== 200) throw new Error(`HTTP ${res.status} at id ${lo}; stopped, nothing retried`);
      const json = JSON.parse(res.text);
      if (json.error || json.exceededTransferLimit) throw new Error(`Service error at id ${lo}: ${res.text.slice(0, 200)}; stopped`);
      wire += res.wire;
      text = res.text;
      writeFileSync(file, gzipSync(text));
      if (lo % 100_000 === 1) console.log(`id ${lo} of ${maxId}, ${wire} compressed bytes`);
    }
    // Only roads near the map are kept in memory.
    for (const f of JSON.parse(text).features) {
      const [lng, lat] = f.geometry?.paths?.[0]?.[0] ?? [0, 0];
      if (lng > BOUNDS.west - 0.1 && lng < BOUNDS.east + 0.1 && lat > BOUNDS.south - 0.1 && lat < BOUNDS.north + 0.1) features.push(f);
    }
  }
  return { features, wire };
}

async function main() {
  const scratch = process.argv[2] ?? join(tmpdir(), 'culinerity-streets');
  const { features, wire } = await fetchRoads(scratch);
  const read = (p) => JSON.parse(readFileSync(root(p), 'utf8'));
  const { base, streets } = buildStreetData(features, read('docs/superpowers/research/2026-10-27-melbourne-centroids.json').suburbs, read('public/addresses/gazetteer.json'));
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(join(OUT_DIR, 'streets'), { recursive: true });
  const sizes = [];
  const write = (name, data) => {
    const json = JSON.stringify(data);
    writeFileSync(join(OUT_DIR, name), json);
    sizes.push([name, json.length, gzipSync(json).length]);
  };
  write('base.json', base);
  for (const [cell, file] of Object.entries(streets)) write(`streets/${cell}.json`, file);
  const [, ...cellSizes] = sizes;
  const sum = (i) => sizes.reduce((n, s) => n + s[i], 0);
  const largest = [...cellSizes].sort((a, b) => b[1] - a[1])[0];
  console.log(`${features.length} road records (${wire} compressed bytes downloaded this run), ${base.suburbs.length} suburbs.`);
  console.log(`base.json ${sizes[0][1]} bytes, ${sizes[0][2]} gzip. ${cellSizes.length} squares; total ${sum(1)} bytes, ${sum(2)} gzip; largest ${largest[0]} ${largest[1]} bytes, ${largest[2]} gzip.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
