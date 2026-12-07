import { haversineMetres, type LatLng } from './distance';
import { listedOpenOn } from './openToday';
import { priceGroupOf, withFreshPrices } from './priceGroup';
import type { RankedPlace } from './rank';
import { runningPlaces } from './source';
import type { Place } from './types';

/* The "Free food near you" list: the checked places in the food support price group. */

export function freeFoodPlaces(places: Place[], today: string): Place[] {
  return runningPlaces(places, today).filter((p) => priceGroupOf(withFreshPrices(p, today)).group === 'support');
}

const byName = (a: Place, b: Place) => a.name.localeCompare(b.name, 'en-AU') || a.id.localeCompare(b.id);

/** With no starting point: suburbs A to Z, places by name inside each. */
export function bySuburb(places: Place[]): { suburb: string; places: Place[] }[] {
  const groups = new Map<string, Place[]>();
  for (const p of [...places].sort(byName)) groups.set(p.suburb, [...(groups.get(p.suburb) ?? []), p]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b, 'en-AU')).map(([suburb, list]) => ({ suburb, places: list }));
}

/** With a starting point: strictly by distance, with no price or score nudge. */
export function nearestFirst(places: Place[], origin: LatLng): RankedPlace[] {
  return places
    .map((place) => ({ place, metres: haversineMetres(origin, place) }))
    .sort((a, b) => a.metres - b.metres || byName(a.place, b.place));
}

export interface QuickFilters {
  openToday: boolean;
  /** Only places whose own page says ID is needed. There is no "no ID" filter: not stated is not "no". */
  idNeeded: boolean;
}

export const quickMatch = (p: Place, f: QuickFilters, today: string): boolean =>
  (!f.idNeeded || !!p.idNeeded) && (!f.openToday || listedOpenOn(p, today));
