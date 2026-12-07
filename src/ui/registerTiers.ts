import { useMemo } from 'react';
import {
  REGISTER_CENSUS_YEAR, bulkKindLabel, loadLiquorFor, registerPlaces, registerStaleness,
  type LatLng, type LiquorRow, type RegisterId, type RegisterKind, type RegisterPlace,
} from '@culinerity/core';
import { shortDate } from '../i18n/format';
import { keyOf, type TFunction } from '../i18n/I18nProvider';
import type { BulkSource } from '../location/cellFetcher';
import { counted } from './PlaceCount';
import { useCellPlaces } from './useBulkPlaces';

/** One official register as a page shows it: which one, its places near here (not yet ranked) and how old it is. */
export interface RegisterTier {
  id: RegisterId;
  /** The day the register is dated (YYYY-MM-DD); the census is named by its year instead. */
  dated?: string;
  places: readonly RegisterPlace[];
  old: boolean;
  failed: boolean;
}

const TEXT = {
  census: { tier: 'register.tier', credit: 'register.credit', source: 'register.source', count: 'nearby.register' },
  liquor: { tier: 'liquor.tier', credit: 'liquor.credit', source: 'liquor.source', count: 'nearby.liquor' },
} as const;

/** A register place's kind in words. Food shops are named as on not-checked rows (those labels are not translated yet). */
export const registerKindText = (t: TFunction, kind: RegisterKind): string =>
  kind === 'takeaway' || kind === 'cafe-restaurant' ? t(keyOf('place.kind', kind)) : bulkKindLabel(kind);

/** The words for one register: heading, per-place credit, source line and the count in the live line. */
export function registerText(t: TFunction, { id, dated }: Pick<RegisterTier, 'id' | 'dated'>) {
  const vars = { year: REGISTER_CENSUS_YEAR, date: dated ? shortDate(dated) : '' };
  const keys = TEXT[id];
  return {
    tier: t(keys.tier, vars),
    credit: t(keys.credit, vars),
    source: t(keys.source, vars),
    count: (n: number) => counted(t, keys.count, n),
  };
}

/**
 * The registers that can be shown for a position, census first. Each is left out once it is over 12 months old. The census
 * is bundled (no request); the liquor register asks for the same coarse cells as the not-checked list, and only when
 * there is a position.
 */
export function useRegisterTiers(origin: LatLng | null, liquorSource: BulkSource<LiquorRow> | undefined, today: string, census?: readonly RegisterPlace[]): RegisterTier[] {
  const liquor = useCellPlaces(origin, liquorSource, loadLiquorFor);
  return useMemo(() => {
    const tiers: RegisterTier[] = [];
    if (!origin) return tiers;
    const censusAge = registerStaleness(today);
    if (censusAge !== 'hidden') tiers.push({ id: 'census', places: census ?? registerPlaces(), old: censusAge === 'old', failed: false });
    if (liquor.status !== 'ready') return tiers;
    const age = registerStaleness(today, liquor.release);
    if (age !== 'hidden') tiers.push({ id: 'liquor', dated: liquor.release, places: liquor.places, old: age === 'old', failed: liquor.failedCells.length > 0 });
    return tiers;
  }, [origin, today, census, liquor]);
}
