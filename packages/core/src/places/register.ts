import { haversineMetres, type LatLng } from './distance';
import { bulkStaleness } from './bulk';
import { bulkMatches, priceAndDietMatch, type PlaceFilters } from './filters';
import type { BulkPlace } from './tier';
import { REGISTER_FETCHED, REGISTER_ROWS } from './generated/register.generated';

/*
 * The official register tiers share this code. The one bundled here is the City of Melbourne CLUE (Census of Land Use and
 * Employment) 2024 census (cafes and restaurants, takeaway and some food shops): reading it makes no request and sends nothing. The liquor licence
 * register (liquor.ts) loads by cell. A place in either is an entry in an official list, not something we checked: it may
 * have closed, moved or been renamed since. Neither has a price or an hours field, so none is shown. Platform-free and pure.
 */

export type RegisterKind = 'cafe-restaurant' | 'takeaway' | 'supermarket' | 'greengrocer' | 'bakery';
export type RegisterId = 'census' | 'liquor';

export interface RegisterPlace {
  /** `clue-<property id>-<n>` (council census) or `lcv-<licence number>` (liquor register). */
  id: string;
  name: string;
  kind: RegisterKind;
  lat: number;
  lng: number;
  /** Street address with suburb, as the register records it. */
  address: string;
  postcode: string;
  /** Absent for the council census. A liquor licence place has no typical price band (see priceGroup). */
  register?: RegisterId;
}

export interface RankedRegister {
  place: RegisterPlace;
  distanceM: number;
}

/** A register place further than this is not near. */
export const REGISTER_RADIUS_M = 3000;

const KINDS: readonly RegisterKind[] = ['cafe-restaurant', 'takeaway', 'supermarket', 'greengrocer', 'bakery'];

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
 * A register has no access or fit data, so its kinds filter as not-checked places do: Access and Checked only leave it
 * out, Type goes by kind and Fresh produce matches fruit and vegetable shops. Price and Diet are matched place by place.
 * Without a kind it answers for an eatery, which is all the liquor register holds.
 */
export function registerMatches(f: PlaceFilters, kind: RegisterKind = 'cafe-restaurant'): boolean {
  return bulkMatches({ kind, name: '' } as BulkPlace, { ...f, price: [], diet: [] });
}

/** Nearest first, then name, then id, within `REGISTER_RADIUS_M`. */
export function rankRegister(places: readonly RegisterPlace[], pos: LatLng, filters: PlaceFilters): RankedRegister[] {
  return places
    .filter((p) => registerMatches(filters, p.kind) && priceAndDietMatch(p, filters))
    .map((place) => ({ place, distanceM: haversineMetres(pos, place) }))
    .filter((r) => Number.isFinite(r.distanceM) && r.distanceM <= REGISTER_RADIUS_M)
    .sort((a, b) => a.distanceM - b.distanceM || a.place.name.localeCompare(b.place.name, 'en-AU') || (a.place.id < b.place.id ? -1 : a.place.id > b.place.id ? 1 : 0));
}

/**
 * Same rule as the Overture tier: old after 6 months from the register's date, hidden after 12. The date is the day the
 * census was read unless another register's date is given.
 */
export const registerStaleness = (today: string, dated: string = REGISTER_READ_ON) => bulkStaleness(dated, today);
