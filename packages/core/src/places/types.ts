export type PlaceKind = 'market' | 'grocer' | 'social-supermarket' | 'community-meal' | 'food-relief' | 'co-op' | 'takeaway' | 'cafe-restaurant';
export type PriceBand = 'free' | 'budget' | 'mid' | 'pricier';
export type PlaceFit = 'fresh' | 'packaged' | 'meals';
export type PlaceAccess = 'open' | 'referral' | 'membership';

/** Dietary needs a place's own page says it caters for. Absent on a place means "not stated", never "no". */
export const DIET_TAGS = ['halal', 'vegetarian', 'vegan', 'gluten-free', 'kosher'] as const;
export type DietTag = (typeof DIET_TAGS)[number];

/** A fact the operator's own page states: which source says it and the day that page was read. */
export interface PlaceStatement {
  sourceId: string;
  /** ISO date (YYYY-MM-DD). */
  checked: string;
}

export interface PlaceDiet extends PlaceStatement {
  tags: DietTag[];
}

export interface PlaceSourceRecord {
  id: string;
  publisher: string;
  /** Page title plus how the coordinates were obtained. */
  title: string;
  url: string;
  licence: string;
  accessed: string;
}

export interface PlaceNotice {
  text: string;
  until: string;
}

/** Up to 3 menu items with the dollar price exactly as the venue's own page prints it. */
export interface PlacePrices {
  items: { name: string; price: string }[];
  /** The venue's own menu or ordering page (never a delivery app, aggregator, review site or map). */
  sourceId: string;
  /** ISO date (YYYY-MM-DD) the prices were read. */
  checked: string;
}

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  lat: number;
  lng: number;
  address: string;
  suburb: string;
  priceBand: PriceBand;
  /** `stated` when the source gives the price; `typical` when the band is only the default for the kind, so show it as an estimate. */
  priceBasis: 'stated' | 'typical';
  fit: PlaceFit[];
  access: PlaceAccess;
  /** The source's own words; absent when the source states none. */
  hours?: string;
  /** A set amount the source asks, as printed ("$4"); `donation` when it is asked as a donation or contribution. */
  charge?: { amount: string; donation?: boolean };
  /** Printed menu prices from the venue's own page; with 2 or more, `priceBand` is derived from them (`bandFromPrices`). */
  prices?: PlacePrices;
  /** Plain, user-facing remark (eligibility, what to confirm). */
  note?: string;
  /** Dated notices from the source; show only while `until` (YYYY-MM-DD, inclusive) has not passed. */
  notices?: PlaceNotice[];
  /** Last day (YYYY-MM-DD, inclusive) the source says this runs; the place is not listed after it. */
  endsOn?: string;
  /** Diets the place's own page says it caters for. Never inferred from the name; absent means not stated. */
  diet?: PlaceDiet;
  /** Present only when the place's own page says ID must be shown or brought. Absent means not stated. */
  idNeeded?: PlaceStatement;
  sourceId: string;
  verification: 'primary' | 'secondary';
  /** ISO date (YYYY-MM-DD) the source was last read. */
  checked: string;
}

export interface PlaceData {
  generatedAt: string;
  sources: PlaceSourceRecord[];
  places: Place[];
  notFound: string[];
}
