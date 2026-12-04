/** Food access by council area: counts of checked places per council, by point-in-polygon on the bundled outline. Pure and platform-free. */
import type { Place, PlaceKind } from '../places/types';
import { MAP_COUNCILS, type MapCouncilPath } from './outline.generated';
import { projectPoint } from './project';

/** The kinds of checked place that count as food access. Takeaways, cafes and restaurants do not. */
export const ACCESS_KINDS: ReadonlyArray<PlaceKind> = ['food-relief', 'community-meal', 'market', 'grocer', 'social-supermarket', 'co-op'];

type Ring = ReadonlyArray<readonly [number, number]>;

/** Parses the outline's own path format (absolute `M`, relative `l`, `z`) into rings of absolute points. */
export function pathRings(d: string): Ring[] {
  const out: [number, number][][] = [];
  let cur: [number, number][] = [];
  let cmd = '';
  let nums: number[] = [];
  let x = 0;
  let y = 0;
  const flush = () => {
    for (let i = 0; i + 1 < nums.length; i += 2) {
      if (cmd === 'M' && i === 0) { x = nums[0]; y = nums[1]; } else if (cmd === 'M') { x = nums[i]; y = nums[i + 1]; } else { x += nums[i]; y += nums[i + 1]; }
      cur.push([x, y]);
    }
    nums = [];
  };
  for (const t of d.match(/[MlzZ]|-?\d*\.?\d+/g) ?? []) {
    if (/[MlzZ]/.test(t)) {
      flush();
      if (t === 'z' || t === 'Z') {
        if (cur.length >= 3) out.push(cur);
        cur = [];
      }
      cmd = t;
    } else nums.push(Number(t));
  }
  flush();
  return out;
}

function inRing(px: number, py: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function segmentDistance(px: number, py: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len));
  return Math.hypot(a[0] + t * dx - px, a[1] + t * dy - py);
}

export interface CouncilShape {
  name: string;
  rings: Ring[];
}

const SHAPES: CouncilShape[] = (() => {
  const byName = new Map<string, Ring[]>();
  for (const c of MAP_COUNCILS) {
    if (!c.core) continue;
    byName.set(c.name, [...(byName.get(c.name) ?? []), ...pathRings(c.d)]);
  }
  return [...byName].map(([name, rings]) => ({ name, rings }));
})();

/** How far outside a simplified outline (map units, about 400 m) a coastal point may sit and still count for that council. */
const COAST_SLACK = 3;

/** The core council a point falls in, or null (outside Greater Melbourne). Even-odd across a council's rings; a point just off the simplified coast goes to the nearest council. */
export function councilAt(lat: number, lng: number, shapes: ReadonlyArray<CouncilShape> = SHAPES): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const { x, y } = projectPoint(lat, lng);
  for (const s of shapes) {
    let inside = false;
    for (const r of s.rings) if (inRing(x, y, r)) inside = !inside;
    if (inside) return s.name;
  }
  let best: string | null = null;
  let bestD = COAST_SLACK;
  for (const s of shapes) {
    for (const r of s.rings) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const d = segmentDistance(x, y, r[j], r[i]);
        if (d < bestD) { bestD = d; best = s.name; }
      }
    }
  }
  return best;
}

export interface CouncilAccess {
  name: string;
  count: number;
  /** Checked places per 10,000 residents; null when the council has no population figure. */
  per10k: number | null;
  residents: number | null;
}

export type AccessMeasure = 'per10k' | 'count';

/** Counts the checked food-access places in each council. Every core council is listed, with 0 when none. */
export function countByCouncil(
  places: ReadonlyArray<Pick<Place, 'lat' | 'lng' | 'kind'>>,
  population: Readonly<Record<string, number>> = {},
  councils: ReadonlyArray<MapCouncilPath> = MAP_COUNCILS,
  shapes: ReadonlyArray<CouncilShape> = SHAPES,
): CouncilAccess[] {
  const counts = new Map<string, number>();
  for (const c of councils) if (c.core) counts.set(c.name, 0);
  for (const p of places) {
    if (!ACCESS_KINDS.includes(p.kind)) continue;
    const name = councilAt(p.lat, p.lng, shapes);
    if (name && counts.has(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => {
    const residents = population[name] ?? null;
    return { name, count, residents, per10k: residents ? (count / residents) * 10000 : null };
  });
}

/** Most first by the chosen measure; ties by count, then name. Councils without the measure go last. */
export function rankAccess(rows: ReadonlyArray<CouncilAccess>, measure: AccessMeasure): CouncilAccess[] {
  const value = (r: CouncilAccess) => (measure === 'per10k' ? r.per10k : r.count);
  return [...rows].sort((a, b) => (value(b) ?? -1) - (value(a) ?? -1) || b.count - a.count || a.name.localeCompare(b.name));
}

/** Heat step 0 (lowest) to `steps - 1` (highest) by equal share of the top value; 0 stays at step 0. */
export function heatStep(value: number | null, max: number, steps = 5): number {
  if (value === null || !(max > 0) || !(value > 0)) return 0;
  return Math.max(1, Math.min(steps - 1, Math.ceil((value / max) * (steps - 1))));
}

/** Title-cases an outline name for display ("GLEN EIRA" to "Glen Eira", "MERRI-BEK" to "Merri-bek"). */
export function councilLabel(name: string): string {
  return name.toLowerCase().replace(/(^|[ ])([a-z])/g, (_m, s: string, c: string) => s + c.toUpperCase());
}

function ringArea(r: Ring): number {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
}

/** Where to put a council's label: the centroid of its largest ring, in map units. Null for an unknown council. */
export function councilAnchor(name: string, shapes: ReadonlyArray<CouncilShape> = SHAPES): { x: number; y: number } | null {
  const s = shapes.find((c) => c.name === name);
  if (!s || s.rings.length === 0) return null;
  const ring = [...s.rings].sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0];
  const a = ringArea(ring);
  if (a === 0) return { x: ring[0][0], y: ring[0][1] };
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    cx += (ring[j][0] + ring[i][0]) * f;
    cy += (ring[j][1] + ring[i][1]) * f;
  }
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

/** A viewBox around all core councils, with a little room. */
export function coreViewBox(shapes: ReadonlyArray<CouncilShape> = SHAPES, pad = 12): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of shapes) for (const r of s.rings) for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
}

export interface CouncilNeed extends CouncilAccess {
  /** SEIFA IRSD decile within Australia, 1 (most disadvantaged) to 10; null when the council has none. */
  decile: number | null;
  /** SEIFA IRSD score; null when the council has none. */
  score: number | null;
}

/** Adds the published SEIFA decile and score to each council. */
export function withNeed(rows: ReadonlyArray<CouncilAccess>, seifa: Readonly<Record<string, { decile: number; score: number }>>): CouncilNeed[] {
  return rows.map((r) => ({ ...r, decile: seifa[r.name]?.decile ?? null, score: seifa[r.name]?.score ?? null }));
}

/**
 * The gap rule, in one sentence: areas are listed from the most disadvantaged SEIFA decile (1) to the least (10), and within a decile from the fewest checked places per 10,000 residents to the most.
 * There is no cut-off: the top of the list is where high disadvantage and few checked places meet. Areas missing a decile or a population figure go last.
 */
export const GAP_RULE = 'Areas are listed from the most disadvantaged SEIFA decile (1) to the least (10), and within a decile from the fewest checked places per 10,000 residents to the most.';

export function rankGap(rows: ReadonlyArray<CouncilNeed>): CouncilNeed[] {
  const d = (r: CouncilNeed) => r.decile ?? 99;
  const p = (r: CouncilNeed) => r.per10k ?? Infinity;
  return [...rows].sort((a, b) => d(a) - d(b) || p(a) - p(b) || a.count - b.count || a.name.localeCompare(b.name));
}

/** Checked places per council by kind, among the access kinds. Every core council is listed. */
export function countKindsByCouncil(
  places: ReadonlyArray<Pick<Place, 'lat' | 'lng' | 'kind'>>,
  councils: ReadonlyArray<MapCouncilPath> = MAP_COUNCILS,
  shapes: ReadonlyArray<CouncilShape> = SHAPES,
): Map<string, Record<string, number>> {
  const empty = () => Object.fromEntries(ACCESS_KINDS.map((k) => [k, 0]));
  const out = new Map<string, Record<string, number>>();
  for (const c of councils) if (c.core) out.set(c.name, empty());
  for (const p of places) {
    if (!ACCESS_KINDS.includes(p.kind)) continue;
    const name = councilAt(p.lat, p.lng, shapes);
    const row = name ? out.get(name) : undefined;
    if (row) row[p.kind] += 1;
  }
  return out;
}

const KIND_HEAD: Record<string, string> = {
  'food-relief': 'Food relief',
  'community-meal': 'Community meals',
  market: 'Markets',
  grocer: 'Grocers',
  'social-supermarket': 'Social supermarkets',
  'co-op': 'Co-ops',
};

const cell = (v: string | number | null): string => {
  if (v === null) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The council summary as CSV text (English, one row per council), led by `#` comment lines for sources, licences and dates. Pure. */
export function buildAccessCsv(
  rows: ReadonlyArray<CouncilNeed>,
  kinds: ReadonlyMap<string, Record<string, number>>,
  headerLines: ReadonlyArray<string>,
): string {
  const head = ['Council', 'Residents', ...ACCESS_KINDS.map((k) => KIND_HEAD[k] ?? k), 'Checked places (all kinds)', 'Checked places per 10,000 residents', 'SEIFA 2021 IRSD decile (1 = most disadvantaged)', 'SEIFA 2021 IRSD score'];
  const lines = headerLines.flatMap((l) => l.split(/\r?\n/)).map((l) => `# ${l}`);
  const body = [...rows].sort((a, b) => a.name.localeCompare(b.name)).map((r) =>
    [
      councilLabel(r.name),
      r.residents,
      ...ACCESS_KINDS.map((k) => kinds.get(r.name)?.[k] ?? 0),
      r.count,
      r.per10k === null ? null : r.per10k.toFixed(1),
      r.decile,
      r.score,
    ].map(cell).join(','),
  );
  return [...lines, head.map(cell).join(','), ...body].join('\r\n') + '\r\n';
}
