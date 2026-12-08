/** Pure helpers for the Nearby map: which dots to draw, and zooming and panning the viewBox. Platform-free. */
import { priceGroupOf, type PriceInfo } from '../places/priceGroup';
import type { PlaceKind } from '../places/types';
import type { RankedBulk } from '../places/bulk';
import type { RankedPlace } from '../places/rank';
import type { RankedRegister, RegisterId, RegisterKind } from '../places/register';
import { MAP_BOUNDS, MAP_VIEWBOX, isInsideMap, projectPoint, viewBoxAround, type ViewBox } from './project';

export interface MapDot {
  id: string;
  /** Checked by us (solid dot, can be focused) or not checked (small ring, decoration). The register tier is not checked. */
  checked: boolean;
  /** Which tier the dot is from: filled mark, outline, or outline with a centre dot (an official register). */
  tier: 'checked' | 'unchecked' | 'register';
  /** Which register a register dot is from. */
  register?: RegisterId;
  name: string;
  address: string;
  lat: number;
  lng: number;
  metres: number;
  /** Checked and register places have a kind; not-checked places do not. */
  kind?: PlaceKind | RegisterKind;
  /** Colour and shape of the mark; the tier decides whether it is filled, outlined or outlined with a centre dot. */
  price: PriceInfo;
}

/**
 * The dots for every place the page is showing, so the map total is the list total: checked places first (nearest first,
 * so Tab order follows distance), then not-checked, then register places. Places outside the map are left out. Nothing
 * is capped: the map clusters them (about 15 ms for the 4,600 of the busiest spot) and draws only what is in view once
 * clustering stops.
 */
export function buildMapDots(checked: readonly RankedPlace[], unchecked: readonly RankedBulk[], register: readonly RankedRegister[] = []): MapDot[] {
  const solid = checked
    .filter((r) => isInsideMap(r.place.lat, r.place.lng))
    .map((r): MapDot => ({ id: r.place.id, checked: true, tier: 'checked', name: r.place.name, address: r.place.address, lat: r.place.lat, lng: r.place.lng, metres: r.metres, kind: r.place.kind, price: priceGroupOf(r.place) }))
    .sort((a, b) => a.metres - b.metres);
  const rings = unchecked
    .filter((r) => isInsideMap(r.place.lat, r.place.lng))
    .map((r): MapDot => ({ id: r.place.id, checked: false, tier: 'unchecked', name: r.place.name, address: r.place.address, lat: r.place.lat, lng: r.place.lng, metres: r.distanceM, price: priceGroupOf(r.place) }))
    .sort((a, b) => a.metres - b.metres);
  const census = register
    .filter((r) => isInsideMap(r.place.lat, r.place.lng))
    .map((r): MapDot => ({
      id: r.place.id, checked: false, tier: 'register', register: r.place.register ?? 'census', name: r.place.name, address: `${r.place.address} ${r.place.postcode}`,
      lat: r.place.lat, lng: r.place.lng, metres: r.distanceM, kind: r.place.kind, price: priceGroupOf(r.place),
    }))
    .sort((a, b) => a.metres - b.metres || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [...solid, ...rings, ...census];
}

/**
 * Offsets, in dot radii, that fan `count` dots sharing one point into a tidy spiral (sunflower layout) so each stays
 * visible and tappable. One dot stays put. No two centres are closer than two radii, i.e. the dots do not overlap.
 */
export function fanOut(count: number): Array<{ dx: number; dy: number }> {
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const r = 2.6 * Math.sqrt(i);
    return { dx: r * Math.cos(i * GOLDEN), dy: r * Math.sin(i * GOLDEN) };
  });
}

const RATIO = MAP_VIEWBOX.w / MAP_VIEWBOX.h;
/** Smallest frame, in map units (about 300 m across), so neighbouring shops and short courts come apart. */
export const MIN_ZOOM_WIDTH = 2.4;
/** At this frame (about 1 km across) and closer, nothing is clustered. */
export const CLUSTER_MIN_WIDTH = 8;

function place(x: number, y: number, w: number): ViewBox {
  const h = w / RATIO;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    x: round(Math.min(Math.max(x, 0), MAP_VIEWBOX.w - w)),
    y: round(Math.min(Math.max(y, 0), MAP_VIEWBOX.h - h)),
    w: round(w),
    h: round(h),
  };
}

/**
 * Scale the frame about a point in map units, which stays where it is on screen: factor under 1 zooms in, over 1 zooms
 * out. Never leaves the map.
 */
export function zoomViewBoxAt(vb: ViewBox, factor: number, x: number, y: number): ViewBox {
  const w = Math.min(MAP_VIEWBOX.w, Math.max(MIN_ZOOM_WIDTH, vb.w * factor));
  if (w >= MAP_VIEWBOX.w) return { ...MAP_VIEWBOX };
  const f = w / vb.w;
  return place(x - (x - vb.x) * f, y - (y - vb.y) * f, w);
}

/** Scale the frame about its centre. */
export function zoomViewBox(vb: ViewBox, factor: number): ViewBox {
  return zoomViewBoxAt(vb, factor, vb.x + vb.w / 2, vb.y + vb.h / 2);
}

/** The frame a tapped cluster opens: around its places, and at least twice as close as before. */
export function zoomToDots(vb: ViewBox, dots: ReadonlyArray<{ lat: number; lng: number }>): ViewBox {
  const fit = viewBoxAround(dots, 0.3, MIN_ZOOM_WIDTH);
  return fit.w <= vb.w / 2 ? fit : zoomViewBox(fit, vb.w / 2 / fit.w);
}

/** Move the frame by map units, kept on the map. */
export function panViewBox(vb: ViewBox, dx: number, dy: number): ViewBox {
  return place(vb.x + dx, vb.y + dy, vb.w);
}

/** Dot radius in map units, so a dot keeps the same size on screen at every zoom. */
export const dotRadius = (vb: ViewBox, fraction: number): number => vb.w * fraction;

/** Map units in one kilometre (longitude is scaled by cos(mid-latitude), as in the projection). */
export const UNITS_PER_KM = MAP_VIEWBOX.w / ((MAP_BOUNDS.east - MAP_BOUNDS.west) * 111.32 * Math.cos((((MAP_BOUNDS.south + MAP_BOUNDS.north) / 2) * Math.PI) / 180));
/** The local view is never narrower than about 8 km. */
export const LOCAL_MIN_WIDTH = Math.round(8 * UNITS_PER_KM * 100) / 100;
/** Hollow not-checked rings are drawn only when the frame is under about 40 km wide. */
export const MAX_RING_WIDTH = Math.round(40 * UNITS_PER_KM * 100) / 100;

/**
 * The opening frame: the person's position plus the nearest `count` checked places (pass them nearest first),
 * padded, at least about 8 km wide, kept on the map. Without a usable position it fits the places alone; with
 * nothing usable it is the whole map.
 */
export function localViewBox(
  user: { lat: number; lng: number } | null,
  checkedNearestFirst: ReadonlyArray<{ lat: number; lng: number }>,
  count = 25,
  padding = 0.18,
): ViewBox {
  const points = [...(user ? [user] : []), ...checkedNearestFirst.slice(0, Math.max(0, count))];
  return viewBoxAround(points, padding, LOCAL_MIN_WIDTH);
}

export const ringsVisible = (vb: ViewBox): boolean => vb.w < MAX_RING_WIDTH;

/** How many of the dots sit inside the frame. */
export function countInView(vb: ViewBox, dots: ReadonlyArray<{ lat: number; lng: number }>): number {
  return dots.filter((d) => {
    const { x, y } = projectPoint(d.lat, d.lng);
    return x >= vb.x && x <= vb.x + vb.w && y >= vb.y && y <= vb.y + vb.h;
  }).length;
}
