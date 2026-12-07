import { haversineMetres, type LatLng } from './distance';
import { bulkStaleness } from './bulk';
import { priceAndDietMatch, type PlaceFilters } from './filters';
import { REGISTER_FETCHED, REGISTER_ROWS } from './generated/register.generated';

/*
 * The official register tier: City of Melbourne CLUE (Census of Land Use and Employment) cafe and restaurant register, 2024
 * census. It is bundled with the app, so reading it makes no request and sends nothing. A place here is an entry in a
 * council's yearly census, not something we checked: it may have closed, moved or been renamed since. There is no price
 * and no hours field in the register, so none is shown. Platform-free and pure.
 */

export type RegisterKind = 'cafe-restaurant' | 'takeaway';

export interface RegisterPlace {
  /** `clue-<property id>-<n>`. */
  id: string;
  name: string;
  kind: RegisterKind;
  lat: number;
  lng: number;
  /** Street address with suburb, as the council records it. */
  address: string;
  postcode: string;
}

export interface RankedRegister {
  place: RegisterPlace;
  distanceM: number;
}

/** The register only covers the City of Melbourne, so a place further than this is not near. */
export const REGISTER_RADIUS_M = 3000;

const KINDS: readonly RegisterKind[] = ['cafe-restaurant', 'takeaway'];

let cache: RegisterPlace[] | null = null;

/** Every register place, built once from the compact generated rows. */
export function registerPlaces(): RegisterPlace[] {
  cache ??= REGISTER_ROWS.map(([id, name, address, postcode, lat, lng, k]) => ({ id: `clue-${id}`, name, kind: KINDS[k], lat, lng, address, postcode }));
  return cache;
}

/** The census year and the day the register was read, for the source line and staleness. */
export const REGISTER_CENSUS_YEAR = 2024;
export const REGISTER_READ_ON = REGISTER_FETCHED;

/**
 * Only eatery kinds are in the register, with no access or fit data: an Access, Food or Checked-only pill leaves it
 * out, and a Type pick needs "Cafes and takeaway". Price and Diet are matched place by place.
 */
export function registerMatches(f: PlaceFilters): boolean {
  if (f.checkedOnly || f.access.length > 0 || f.food.length > 0) return false;
  return f.type.length === 0 || f.type.includes('eatery');
}

/** Nearest first, then name, then id, within `REGISTER_RADIUS_M`. Empty when a filter rules the register out. */
export function rankRegister(places: readonly RegisterPlace[], pos: LatLng, filters: PlaceFilters): RankedRegister[] {
  if (!registerMatches(filters)) return [];
  return places
    .filter((p) => priceAndDietMatch(p, filters))
    .map((place) => ({ place, distanceM: haversineMetres(pos, place) }))
    .filter((r) => Number.isFinite(r.distanceM) && r.distanceM <= REGISTER_RADIUS_M)
    .sort((a, b) => a.distanceM - b.distanceM || a.place.name.localeCompare(b.place.name, 'en-AU') || (a.place.id < b.place.id ? -1 : a.place.id > b.place.id ? 1 : 0));
}

/** Same rule as the Overture tier: old after 6 months from the day it was read, hidden after 12. */
export const registerStaleness = (today: string) => bulkStaleness(REGISTER_READ_ON, today);
