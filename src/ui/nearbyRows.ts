import { PRICE_GROUPS, priceGroupOf, priceShown, sortCheapest, type PlaceFilters, type PriceGroup, type PriceGroupInput } from '@culinerity/core';

/*
 * What every list on Nearby has in common: checked, not checked, council census and liquor register all take their price
 * pills (counts and hiding) and their cheapest-first order from here, so none can be left out of one of them.
 */

/** A ranked row of any tier. The checked tier calls its distance `metres`, the others `distanceM`. */
export type TierRow = { place: PriceGroupInput } & ({ metres: number } | { distanceM: number });

const metresOf = (r: TierRow) => ('metres' in r ? r.metres : r.distanceM);

export const inPills = <T extends TierRow>(rows: readonly T[], filter: PlaceFilters): T[] => rows.filter((r) => priceShown(filter, priceGroupOf(r.place).group));

export const cheapestFirst = <T extends TierRow>(rows: readonly T[]): T[] => sortCheapest(rows, (r) => r.place, metresOf);

export function countByGroup(lists: ReadonlyArray<readonly TierRow[]>): Record<PriceGroup, number> {
  const out = Object.fromEntries(PRICE_GROUPS.map((g) => [g, 0])) as Record<PriceGroup, number>;
  for (const rows of lists) for (const r of rows) out[priceGroupOf(r.place).group] += 1;
  return out;
}
