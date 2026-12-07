import type { LatLng } from './distance';
import { loadCells, type CellFetcher } from './bulk';
import type { RegisterPlace } from './register';

/*
 * The second official register tier: Liquor Control Victoria's list of restaurant and cafe licences. It is published as
 * same-origin cell shards like the not-checked list, so the app bundle does not carry it, and the only thing a request
 * says is the same coarse cell key. A licence is not a check: the place may have closed. It gives no hours and no price.
 */

/** [licence number, name, street address with suburb, postcode, lat, lng] */
export type LiquorRow = readonly [string, string, string, string, number, number];

export const LIQUOR_MANIFEST_PATH = '/places/liquor/manifest.json';
export const liquorCellPath = (key: string) => `/places/liquor/cells/${key}.json`;

const isRow = (r: unknown): r is LiquorRow =>
  Array.isArray(r) && r.length === 6 && r.slice(0, 4).every((v) => typeof v === 'string') && typeof r[4] === 'number' && typeof r[5] === 'number';

/** The person's cell and its neighbours. `release` is the day the register is dated (YYYY-MM-DD). */
export async function loadLiquorFor(pos: LatLng, fetcher: CellFetcher<LiquorRow>): Promise<{ places: RegisterPlace[]; failedCells: string[]; release: string | null }> {
  const load = await loadCells(pos, fetcher);
  const places = load.places.filter(isRow).map(([id, name, address, postcode, lat, lng]): RegisterPlace => (
    { id: `lcv-${id}`, name, kind: 'cafe-restaurant', register: 'liquor', address, postcode, lat, lng }
  ));
  return { ...load, places };
}
