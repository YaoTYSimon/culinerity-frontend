/**
 * Where suburb and road names go: constant screen size, never on a mark, a button or each other, and only so many.
 * Works in screen pixels of what is shown; answers in map units. Pure and platform-free.
 */
import type { ViewBox } from './project';
import { metresPerPixel, type Road, type Suburb } from './streets';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface MapLabel {
  kind: 'suburb' | 'road';
  text: string;
  /** Centre, in map units. */
  x: number;
  y: number;
  /** Degrees, -90 to 90, so no name is upside down. */
  angle: number;
}

export const LABEL_PX = { suburb: 13, road: 11 } as const;
/** SVG text is not measured: a generous width per letter, as a share of the font size. */
const EM = { suburb: 0.6, road: 0.55 } as const;
const GAP = 3;
const CORNER = 16;
/** One suburb name per this many square pixels, one road name per that many, never more than the cap. */
const AREA = { suburb: 17_000, road: 9_000 } as const;
const CAP = { suburb: 14, road: 28 } as const;
/** A run of road may bend this much (degrees) and still carry a straight name. */
const BEND = 22;
/** Where along a run a road name is tried: the middle first, then outwards (shares of the room to slide). */
const ALONG = [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -1, 1];
/** How far a suburb name may sit from its centre point to find room. */
const NUDGES = [[0, 0], [0, -22], [0, 22], [-36, 0], [36, 0], [0, -42], [0, 42], [-40, -26], [40, -26], [-40, 26], [40, 26], [-72, 0], [72, 0]];

export const labelWidth = (kind: MapLabel['kind'], text: string) => [...text].length * LABEL_PX[kind] * EM[kind] + 4;

/** The boxes a turned name covers: short steps along it, so a slanted name does not claim its whole bounding box. */
export function labelBoxes(x: number, y: number, width: number, height: number, angle: number): Box[] {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const n = Math.max(1, Math.ceil(width / height));
  const step = width / n;
  const hx = (Math.abs(cos) * step + Math.abs(sin) * height) / 2;
  const hy = (Math.abs(sin) * step + Math.abs(cos) * height) / 2;
  return Array.from({ length: n }, (_, i) => {
    const t = -width / 2 + step * (i + 0.5);
    return { x0: x + t * cos - hx, y0: y + t * sin - hy, x1: x + t * cos + hx, y1: y + t * sin + hy };
  });
}

const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

interface Run {
  x: number;
  y: number;
  angle: number;
  length: number;
}

/** The part of a segment inside the screen, or null. */
function clip(ax: number, ay: number, bx: number, by: number, w: number, h: number): [number, number, number, number] | null {
  const dx = bx - ax;
  const dy = by - ay;
  let from = 0;
  let to = 1;
  for (const [p, q] of [[-dx, ax], [dx, w - ax], [-dy, ay], [dy, h - ay]]) {
    if (p === 0) {
      if (q < 0) return null;
    } else if (p < 0) from = Math.max(from, q / p);
    else to = Math.min(to, q / p);
  }
  return from < to ? [ax + dx * from, ay + dy * from, ax + dx * to, ay + dy * to] : null;
}

/** The nearly straight stretches of a line (screen px) that are on screen, each with its middle and slant. */
function straightRuns(line: number[], w: number, h: number): Run[] {
  const runs: Run[] = [];
  let pts: number[] = [];
  let heading = 0;
  const close = () => {
    if (pts.length < 4) return;
    const [ax, ay, bx, by] = [pts[0], pts[1], pts[pts.length - 2], pts[pts.length - 1]];
    const length = Math.hypot(bx - ax, by - ay);
    // The middle along the line, so the name sits on the road even where it bends a little.
    let left = 0;
    for (let i = 2; i < pts.length; i += 2) left += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    left /= 2;
    let angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    if (angle > 90) angle -= 180;
    else if (angle < -90) angle += 180;
    for (let i = 2; i < pts.length; i += 2) {
      const seg = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
      if (seg >= left && seg > 0) {
        const t = left / seg;
        runs.push({ x: pts[i - 2] + (pts[i] - pts[i - 2]) * t, y: pts[i - 1] + (pts[i + 1] - pts[i - 1]) * t, angle, length });
        return;
      }
      left -= seg;
    }
  };
  for (let i = 2; i < line.length; i += 2) {
    const seg = clip(line[i - 2], line[i - 1], line[i], line[i + 1], w, h);
    if (!seg) {
      close();
      pts = [];
      continue;
    }
    const [ax, ay, bx, by] = seg;
    const dir = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    const turn = Math.abs(((dir - heading + 540) % 360) - 180);
    const joined = pts.length > 0 && Math.hypot(pts[pts.length - 2] - ax, pts[pts.length - 1] - ay) < 0.5;
    if (joined && turn <= BEND) pts.push(bx, by);
    else {
      close();
      pts = [ax, ay, bx, by];
      heading = dir;
    }
  }
  close();
  return runs;
}

export interface LabelInput {
  /** The part of the map on screen, in map units (wider or taller than the viewBox when the box is). */
  shown: ViewBox;
  /** Map units per screen pixel. */
  px: number;
  suburbs: readonly Suburb[];
  roads: readonly Road[];
  /** Round marks to keep clear of, in map units. */
  marks: ReadonlyArray<{ x: number; y: number; r: number }>;
  /** Other things to keep clear of (buttons, the You word), in map units. */
  boxes?: readonly Box[];
}

export function layoutLabels({ shown: view, px, suburbs, roads, marks, boxes = [] }: LabelInput): MapLabel[] {
  if (!(px > 0)) return [];
  const w = view.w / px;
  const h = view.h / px;
  const sx = (x: number) => (x - view.x) / px;
  const sy = (y: number) => (y - view.y) / px;
  const taken: Box[] = [
    // The box has round corners.
    { x0: 0, y0: 0, x1: CORNER, y1: CORNER }, { x0: w - CORNER, y0: 0, x1: w, y1: CORNER },
    { x0: 0, y0: h - CORNER, x1: CORNER, y1: h }, { x0: w - CORNER, y0: h - CORNER, x1: w, y1: h },
    ...boxes.map((b) => ({ x0: sx(b.x0), y0: sy(b.y0), x1: sx(b.x1), y1: sy(b.y1) })),
    ...marks.map((m) => ({ x0: sx(m.x - m.r), y0: sy(m.y - m.r), x1: sx(m.x + m.r), y1: sy(m.y + m.r) })),
  ].filter((b) => b.x1 > 0 && b.x0 < w && b.y1 > 0 && b.y0 < h);
  const out: MapLabel[] = [];
  const count = { suburb: 0, road: 0 };
  const cap = (kind: MapLabel['kind']) => Math.min(CAP[kind], Math.max(3, Math.round((w * h) / AREA[kind])));

  const place = (kind: MapLabel['kind'], text: string, x: number, y: number, angle: number): boolean => {
    const own = labelBoxes(x, y, labelWidth(kind, text), LABEL_PX[kind] + GAP, angle);
    if (own.some((b) => b.x0 < 2 || b.y0 < 2 || b.x1 > w - 2 || b.y1 > h - 2 || taken.some((t) => hits(b, t)))) return false;
    taken.push(...own);
    count[kind] += 1;
    out.push({ kind, text, x: view.x + x * px, y: view.y + y * px, angle });
    return true;
  };

  // Suburbs first: they say where you are. The city itself, then the biggest.
  const rank = (s: Suburb) => (s.name === 'Melbourne' ? Infinity : s.size);
  const seen = suburbs.filter((s) => s.x >= view.x && s.x <= view.x + view.w && s.y >= view.y && s.y <= view.y + view.h);
  for (const s of [...seen].sort((a, b) => rank(b) - rank(a))) {
    if (count.suburb >= cap('suburb')) break;
    NUDGES.some(([dx, dy]) => place('suburb', s.name, sx(s.x) + dx, sy(s.y) + dy, 0));
  }

  // A name may run a little past the straight part of a road, and well past a short court close up.
  const share = metresPerPixel(px) < 3 ? 0.4 : 0.65;
  const named = new Map<string, { cls: number; runs: Run[] }>();
  for (const road of roads) {
    if (!road.name) continue;
    const b = road.box;
    // Too small on screen to carry its name, wherever it is.
    if ((b.maxX - b.minX + b.maxY - b.minY) / px < labelWidth('road', road.name) * share) continue;
    if (b.maxX < view.x || b.minX > view.x + view.w || b.maxY < view.y || b.minY > view.y + view.h) continue;
    const line = road.pts.map((v, i) => (i % 2 ? sy(v) : sx(v)));
    const runs = straightRuns(line, w, h).filter((r) => r.length >= labelWidth('road', road.name) * share);
    if (!runs.length) continue;
    const entry = named.get(road.name) ?? { cls: road.cls, runs: [] };
    entry.cls = Math.min(entry.cls, road.cls);
    entry.runs.push(...runs);
    named.set(road.name, entry);
  }
  // Bigger roads first, then the ones with most room, each name once.
  const longest = (r: Run[]) => r.reduce((n, x) => Math.max(n, x.length), 0);
  const order = [...named.entries()].sort(([an, a], [bn, b]) => a.cls - b.cls || longest(b.runs) - longest(a.runs) || an.localeCompare(bn));
  for (const [name, { runs }] of order) {
    if (count.road >= cap('road')) break;
    // The middle of the longest run; when a mark is there, further along it or just beside it, then the next run.
    const width = labelWidth('road', name);
    runs.sort((a, b) => b.length - a.length).slice(0, 8).some((r) => {
      const slide = Math.max(0, (r.length - width) / 2);
      const rad = (r.angle * Math.PI) / 180;
      const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
      return [0, -8, 8].some((off) =>
        (slide ? ALONG : [0]).some((f) => place('road', name, r.x + cos * slide * f - sin * off, r.y + sin * slide * f + cos * off, r.angle)));
    });
  }
  return out;
}
