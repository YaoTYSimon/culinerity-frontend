/**
 * Roads and suburb names for the Nearby map: the file formats written by scripts/build-map-streets.mjs, which squares
 * of local streets a view needs, and how much is drawn at each zoom. Pure and platform-free.
 */
import { MAP_BOUNDS, projectPoint, type ViewBox } from './project';
import { UNITS_PER_KM } from './view';

/** The size of one square of local streets, in degrees: about 9 km each way, so a request only names a broad area. */
export const STREET_CELL = { lng: 0.1, lat: 0.08 } as const;

/** Main roads and suburb names: one file, the same for everybody. */
export const BASE_MAP_PATH = '/map/base.json';
/** The path of one square's streets. It is built from the square's key alone. */
export const streetCellPath = (key: string) => `/map/streets/${key}.json`;

export interface Road {
  /** 0 freeway, 1 highway, 2 arterial, 3 sub-arterial, 4 collector, 5 local. */
  cls: number;
  name: string;
  /** Map units: x0, y0, x1, y1, ... */
  pts: number[];
  box: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface Suburb {
  name: string;
  x: number;
  y: number;
  /** How many streets it has: bigger suburbs are named first. */
  size: number;
}

export interface BaseMap {
  roads: Road[];
  suburbs: Suburb[];
  /** The squares that have a street file. */
  cells: ReadonlySet<string>;
}

type RawRoad = number[];
interface RawRoads {
  v: number;
  unit: number;
  names: string[];
  roads: RawRoad[];
}

const isRoads = (f: unknown): f is RawRoads => {
  const r = f as RawRoads | null;
  return !!r && r.v === 1 && typeof r.unit === 'number' && Array.isArray(r.names) && Array.isArray(r.roads);
};

const toMap = (x: number, y: number, unit: number) => projectPoint(MAP_BOUNDS.south + y * unit, MAP_BOUNDS.west + x * unit);

function decodeRoad([cls, name, ...steps]: RawRoad, names: string[], unit: number): Road {
  const pts: number[] = [];
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  let x = 0;
  let y = 0;
  for (let i = 0; i + 1 < steps.length; i += 2) {
    x += steps[i];
    y += steps[i + 1];
    const p = toMap(x, y, unit);
    pts.push(p.x, p.y);
    box.minX = Math.min(box.minX, p.x);
    box.maxX = Math.max(box.maxX, p.x);
    box.minY = Math.min(box.minY, p.y);
    box.maxY = Math.max(box.maxY, p.y);
  }
  return { cls, name: names[name] ?? '', pts, box };
}

/** One square's roads, or null when the file is not one of ours (an HTML fallback page, say). */
export function decodeStreets(file: unknown): Road[] | null {
  return isRoads(file) ? file.roads.map((r) => decodeRoad(r, file.names, file.unit)) : null;
}

export function decodeBase(file: unknown): BaseMap | null {
  const f = file as (RawRoads & { suburbs: [string, number, number, number][]; cells: string[] }) | null;
  const roads = decodeStreets(f);
  if (!f || !roads || !Array.isArray(f.suburbs) || !Array.isArray(f.cells)) return null;
  return {
    roads,
    suburbs: f.suburbs.map(([name, x, y, size]) => ({ name, size, ...toMap(x, y, f.unit) })),
    cells: new Set(f.cells),
  };
}

/** Metres in one screen pixel, where `px` is map units per screen pixel. */
export const metresPerPixel = (px: number) => (px * 1000) / UNITS_PER_KM;

/** Local streets are read and drawn once a pixel is at most this many metres (about 3 km across a phone). */
export const STREETS_MPP = 9;

/** The lowest class of main road drawn: fewer from far away. */
export const mainClassAt = (mpp: number): number => (mpp > 120 ? 1 : mpp > 45 ? 2 : 3);

/** The squares with streets that touch a view in map units. */
export function streetCellKeys(shown: ViewBox, available: ReadonlySet<string>): string[] {
  const w = projectPoint(MAP_BOUNDS.south, MAP_BOUNDS.west);
  const east = projectPoint(MAP_BOUNDS.south + STREET_CELL.lat, MAP_BOUNDS.west + STREET_CELL.lng);
  const cw = east.x - w.x;
  const ch = w.y - east.y;
  const keys: string[] = [];
  for (let ix = Math.floor(shown.x / cw); ix * cw < shown.x + shown.w; ix++) {
    // Squares count up from the south edge; map units count down from the north.
    for (let iy = Math.floor((w.y - shown.y - shown.h) / ch); iy * ch < w.y - shown.y; iy++) {
      if (available.has(`${ix}_${iy}`)) keys.push(`${ix}_${iy}`);
    }
  }
  return keys;
}

/** Roads that may cross the shown. */
export const roadsIn = (roads: readonly Road[], v: ViewBox): Road[] =>
  roads.filter((r) => r.box.maxX >= v.x && r.box.minX <= v.x + v.w && r.box.maxY >= v.y && r.box.minY <= v.y + v.h);

/** One SVG path for many roads. Three decimals is about 12 cm. */
export function roadPath(roads: readonly Road[]): string {
  let d = '';
  for (const { pts } of roads) {
    d += `M${pts[0].toFixed(3)} ${pts[1].toFixed(3)}L`;
    for (let i = 2; i < pts.length; i++) d += `${pts[i].toFixed(3)} `;
  }
  return d;
}
