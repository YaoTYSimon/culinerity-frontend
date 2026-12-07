/** On-device clustering of map marks by a screen-sized grid. Pure and platform-free; works in map units. */
import { PRICE_GROUPS, type PriceGroup } from '../places/priceGroup';
import type { ViewBox } from './project';
import type { MapDot } from './view';

export interface PlacedDot {
  x: number;
  y: number;
  dot: MapDot;
}

export interface DotCluster {
  x: number;
  y: number;
  dots: MapDot[];
  /** The cheapest known group inside; `unknown` only when nothing else is there. */
  cheapest: PriceGroup;
  /** The nearest member's distance. */
  metres: number;
}

interface Bucket {
  sx: number;
  sy: number;
  items: PlacedDot[];
}

const centre = (b: Bucket) => ({ x: b.sx / b.items.length, y: b.sy / b.items.length });

/**
 * Marks sharing a grid cell of side `cell` become a bubble, and a bubble takes in anything closer than `gap` to it.
 * The grid is fixed to the map, so panning never reshuffles it. Food support (and the picked mark, `keep`) is never
 * put in a bubble: free food must always be seen. A bubble is also moved aside from food support marks and the `avoid`
 * points (where you are), which are drawn over it, so its number can be read.
 */
export function clusterDots(placed: readonly PlacedDot[], cell: number, gap: number, keep?: string, avoid: ReadonlyArray<{ x: number; y: number }> = []): { clusters: DotCluster[]; singles: PlacedDot[] } {
  const singles: PlacedDot[] = [];
  const grid = new Map<string, Bucket>();
  for (const p of placed) {
    if (p.dot.price.group === 'support' || p.dot.id === keep) {
      singles.push(p);
      continue;
    }
    const key = `${Math.floor(p.x / cell)}_${Math.floor(p.y / cell)}`;
    const b = grid.get(key) ?? { sx: 0, sy: 0, items: [] };
    b.sx += p.x;
    b.sy += p.y;
    b.items.push(p);
    grid.set(key, b);
  }
  const buckets = [...grid.values()];
  for (let merged = true; merged; ) {
    merged = false;
    for (let i = 0; i < buckets.length; i++) {
      for (let j = buckets.length - 1; j > i; j--) {
        const a = buckets[i];
        const b = buckets[j];
        if (a.items.length < 2 && b.items.length < 2) continue;
        const ca = centre(a);
        const cb = centre(b);
        if (Math.hypot(ca.x - cb.x, ca.y - cb.y) >= gap) continue;
        a.sx += b.sx;
        a.sy += b.sy;
        a.items.push(...b.items);
        buckets.splice(j, 1);
        merged = true;
      }
    }
  }
  const clusters: DotCluster[] = [];
  for (const b of buckets) {
    if (b.items.length < 2) {
      singles.push(b.items[0]);
      continue;
    }
    const dots = b.items.map((p) => p.dot);
    const cheapest = PRICE_GROUPS[Math.min(...dots.map((d) => PRICE_GROUPS.indexOf(d.price.group)))];
    clusters.push({ ...centre(b), dots, cheapest, metres: Math.min(...dots.map((d) => d.metres)) });
  }
  const covering = [...singles.filter((s) => s.dot.price.group === 'support'), ...avoid];
  const clear = gap * 0.6;
  for (const c of clusters) {
    for (const p of covering) {
      const away = Math.hypot(c.x - p.x, c.y - p.y);
      if (away >= clear) continue;
      // Straight up when the two are on one spot.
      c.x = away ? p.x + ((c.x - p.x) / away) * clear : p.x;
      c.y = away ? p.y + ((c.y - p.y) / away) * clear : p.y - clear;
    }
  }
  return { clusters, singles };
}

/**
 * The centre of the word "You": under your marker (its radius is `ring`), else above, right or left of it, else off a
 * corner: the first place that is inside the view and covers none of the `marks`, so no bubble's number is hidden.
 * When every place covers something, the least covered one; null when none is inside the view.
 */
export function youLabelSpot(
  at: { x: number; y: number }, ring: number, width: number, height: number,
  marks: ReadonlyArray<{ x: number; y: number; r: number }>, view: ViewBox,
): { x: number; y: number } | null {
  const up = ring + height / 2;
  const aside = ring + width / 2;
  const [outX, upY] = [ring * 0.7 + width / 2, ring * 0.7 + height / 2];
  let best: { x: number; y: number } | null = null;
  let least = Infinity;
  for (const [dx, dy] of [[0, up], [0, -up], [aside, 0], [-aside, 0], [outX, -upY], [-outX, -upY], [outX, upY], [-outX, upY]]) {
    const spot = { x: at.x + dx, y: at.y + dy };
    const [left, right, top, bottom] = [spot.x - width / 2, spot.x + width / 2, spot.y - height / 2, spot.y + height / 2];
    if (left < view.x || right > view.x + view.w || top < view.y || bottom > view.y + view.h) continue;
    const covers = marks.reduce((sum, m) => sum + Math.max(0, m.r - Math.hypot(m.x - Math.max(left, Math.min(m.x, right)), m.y - Math.max(top, Math.min(m.y, bottom)))), 0);
    if (covers < least) [best, least] = [spot, covers];
  }
  return best;
}
