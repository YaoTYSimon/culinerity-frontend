export const PRICE_STORES = ['Coles', 'Woolworths', 'Aldi', 'IGA', 'Other'] as const;
export type PriceStore = (typeof PRICE_STORES)[number];

/** One price the person saw and typed in. Device-only. Money is integer cents, never a float. */
export interface PriceEntry {
  id: string;
  /** What it is, in the person's words (up to 40 characters). */
  item: string;
  cents: number;
  store: PriceStore;
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
}

export const MAX_PRICES = 500;
export const MAX_ITEM = 40;
/** Largest single price: $1,000.00. */
export const MAX_PRICE_CENTS = 100_000;
