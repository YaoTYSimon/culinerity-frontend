import { chainOf } from './chains';
import { pricesState } from './prices';
import type { BulkKind } from './tier';
import type { Place, PlaceKind, PriceBand } from './types';

/*
 * One price group for any place, from any of the three tiers. The order of PRICE_GROUPS is cheapest first, with
 * `unknown` last. Rules and their evidence: docs/superpowers/specs/2026-12-07-price-tiers-design.md.
 */
export const PRICE_GROUPS = ['support', 'budget', 'chain', 'mid', 'high', 'unknown'] as const;
export type PriceGroup = (typeof PRICE_GROUPS)[number];

/** `menu`: printed prices we read. `page`: the source states the price. `typical`: generalised, not checked. */
export type PriceEvidence = 'menu' | 'page' | 'typical' | 'none';

export interface PriceInfo {
  group: PriceGroup;
  evidence: PriceEvidence;
}

/** The fields a checked `Place` has; a not-checked or census place gives only its name and kind. */
export interface PriceGroupInput {
  name: string;
  kind: PlaceKind | BulkKind;
  priceBand?: PriceBand;
  priceBasis?: Place['priceBasis'];
  prices?: Place['prices'];
  /** Set on register places. A liquor licence is no basis for a price, so those get no band from their kind. */
  register?: 'census' | 'liquor';
}

/** The generalised band for a kind: the median rule over every printed price we read for it (a test recomputes it). */
export const TYPICAL_BY_KIND = { takeaway: 'budget', 'cafe-restaurant': 'mid' } as const satisfies Partial<Record<PlaceKind, PriceBand>>;

const SUPPORT_KINDS: ReadonlySet<string> = new Set(['food-relief', 'community-meal']);
const CHAIN_KINDS: ReadonlySet<string> = new Set(['takeaway', 'cafe-restaurant', 'bakery']);
const BAND_GROUP: Record<PriceBand, PriceGroup> = { free: 'support', budget: 'budget', mid: 'mid', pricier: 'high' };

export function priceGroupOf(p: PriceGroupInput): PriceInfo {
  const stated = p.priceBasis === 'stated' && p.priceBand !== undefined;
  const statedEvidence: PriceEvidence = p.prices ? 'menu' : 'page';
  if (SUPPORT_KINDS.has(p.kind)) return { group: 'support', evidence: stated ? statedEvidence : 'typical' };
  if (stated && p.priceBand === 'free') return { group: 'support', evidence: statedEvidence };
  if (CHAIN_KINDS.has(p.kind) && chainOf(p.name)) return { group: 'chain', evidence: p.prices ? 'menu' : 'typical' };
  if (stated) return { group: BAND_GROUP[p.priceBand!], evidence: statedEvidence };
  const byKind = p.register === 'liquor' ? undefined : (TYPICAL_BY_KIND as Partial<Record<string, PriceBand>>)[p.kind];
  // A checked market or grocer carries its own typical band. A generalisation never makes a place high-end.
  const band = byKind ?? p.priceBand;
  return band === 'budget' || band === 'mid' ? { group: band, evidence: 'typical' } : { group: 'unknown', evidence: 'none' };
}

/** A place whose printed prices are too old to show is grouped as if it had none. */
export function withFreshPrices(p: Place, today: string): Place {
  if (!p.prices || pricesState(p.prices, today) !== 'hidden') return p;
  const { prices: _old, ...rest } = p;
  return { ...rest, priceBasis: 'typical' };
}

/** Cheapest group first, then nearest. A new array. */
export function sortCheapest<T>(items: readonly T[], place: (item: T) => PriceGroupInput, metres: (item: T) => number): T[] {
  return items
    .map((item) => ({ item, rank: PRICE_GROUPS.indexOf(priceGroupOf(place(item)).group), m: metres(item) }))
    .sort((a, b) => a.rank - b.rank || a.m - b.m)
    .map((x) => x.item);
}
