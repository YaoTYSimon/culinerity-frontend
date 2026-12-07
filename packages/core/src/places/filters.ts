import { dietEvidence } from './dietEvidence';
import { PRICE_GROUPS, priceGroupOf, type PriceGroup, type PriceGroupInput } from './priceGroup';
import type { BulkKind, BulkPlace } from './tier';
import { BULK_KINDS } from './tier';
import { DIET_TAGS, type DietTag, type Place, type PlaceAccess, type PlaceFit, type PlaceKind } from './types';

/*
 * Nearby filters. Several pills can be on at once: within one group a place needs to match any of the picks (OR; diets can ask for all),
 * and it needs to match every group that has a pick (AND). A group with nothing picked puts no limit on the list.
 * Only fields that exist in the data are used. Platform-free and pure; nothing here is stored.
 */

export type TypeFilter = 'market' | 'grocer' | 'relief' | 'meal' | 'eatery';
export type FoodFilter = PlaceFit;
export type AccessFilter = 'walk-in' | 'referral';
export type DietFilter = DietTag;

export interface PlaceFilters {
  type: TypeFilter[];
  price: PriceGroup[];
  food: FoodFilter[];
  access: AccessFilter[];
  diet: DietFilter[];
  /** With several diets: true needs every one of them, false (default) any one. */
  dietAll: boolean;
  checkedOnly: boolean;
}

export const NO_FILTERS: PlaceFilters = { type: [], price: [], food: [], access: [], diet: [], dietAll: false, checkedOnly: false };

export type FilterGroupId = 'type' | 'price' | 'food' | 'access' | 'diet' | 'checked';

export interface FilterGroup {
  id: FilterGroupId;
  /** One word. */
  label: string;
  options: { value: string; label: string }[];
}

const DIET_LABEL: Record<DietTag, string> = { halal: 'Halal', vegetarian: 'Vegetarian', vegan: 'Vegan', 'gluten-free': 'Gluten free', kosher: 'Kosher' };

const PRICE_GROUP_LABEL: Record<PriceGroup, string> = { support: 'Food support', budget: 'Budget', chain: 'Chain', mid: 'Mid-range', high: 'High-end', unknown: 'Price not known' };

/** What the pills show, in order. `checked` is a single on/off pill. */
export const FILTER_GROUPS: readonly FilterGroup[] = [
  {
    id: 'type', label: 'Type',
    options: [
      { value: 'market', label: 'Markets' }, { value: 'grocer', label: 'Grocers' }, { value: 'relief', label: 'Food relief' },
      { value: 'meal', label: 'Community meals' }, { value: 'eatery', label: 'Cafes and takeaway' },
    ],
  },
  { id: 'price', label: 'Price', options: PRICE_GROUPS.map((v) => ({ value: v, label: PRICE_GROUP_LABEL[v] })) },
  { id: 'diet', label: 'Diet', options: DIET_TAGS.map((v) => ({ value: v, label: DIET_LABEL[v] })) },
  {
    id: 'food', label: 'Food',
    options: [{ value: 'fresh', label: 'Fresh produce' }, { value: 'meals', label: 'Meals' }, { value: 'packaged', label: 'Packaged' }],
  },
  { id: 'access', label: 'Access', options: [{ value: 'walk-in', label: 'Walk in' }, { value: 'referral', label: 'Referral or appointment' }] },
  { id: 'checked', label: 'Checked', options: [{ value: 'checked', label: 'Checked by us only' }] },
];

export function hasActiveFilters(f: PlaceFilters): boolean {
  return f.type.length > 0 || f.price.length > 0 || f.food.length > 0 || f.access.length > 0 || f.diet.length > 0 || f.checkedOnly;
}

const flip = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** `price` lists the groups picked; empty means All, with every group shown. */
export const priceShown = (f: PlaceFilters, group: PriceGroup): boolean => f.price.length === 0 || f.price.includes(group);

/**
 * Adds a price group to the picked ones or takes it out, so from All the first tap shows only that group. Taking out
 * the last one, or picking every one, is All again.
 */
export function togglePrice(f: PlaceFilters, group: PriceGroup): PlaceFilters {
  const next = PRICE_GROUPS.filter((g) => f.price.includes(g) !== (g === group));
  return { ...f, price: next.length === PRICE_GROUPS.length ? [] : next };
}

/** A new state with one pill switched. `value` is one of the group's option values. */
export function toggleFilter(f: PlaceFilters, group: FilterGroupId, value: string): PlaceFilters {
  switch (group) {
    case 'type': return { ...f, type: flip(f.type, value as TypeFilter) };
    case 'price': return togglePrice(f, value as PriceGroup);
    case 'food': return { ...f, food: flip(f.food, value as FoodFilter) };
    case 'access': return { ...f, access: flip(f.access, value as AccessFilter) };
    case 'diet': return { ...f, diet: flip(f.diet, value as DietFilter) };
    case 'checked': return { ...f, checkedOnly: !f.checkedOnly };
  }
}

const CHECKED_TYPE: Record<PlaceKind, TypeFilter> = {
  market: 'market', grocer: 'grocer', 'co-op': 'grocer', 'social-supermarket': 'grocer', 'food-relief': 'relief', 'community-meal': 'meal',
  takeaway: 'eatery', 'cafe-restaurant': 'eatery',
};
const BULK_TYPE: Record<BulkKind, TypeFilter> = {
  supermarket: 'grocer', greengrocer: 'grocer', butcher: 'grocer', fishmonger: 'grocer', deli: 'grocer', bakery: 'grocer',
  'food-relief': 'relief', takeaway: 'eatery', 'cafe-restaurant': 'eatery',
};
const ACCESS: Partial<Record<PlaceAccess, AccessFilter>> = { open: 'walk-in', referral: 'referral' };
/** Kinds whose category says fresh food. A supermarket is not claimed to be fresh. */
const FRESH_BULK: ReadonlySet<BulkKind> = new Set(['greengrocer', 'butcher', 'fishmonger']);

/**
 * The Price and Diet pills, the same for every tier. Price matches the place's group (typical bands included; the row
 * says so). Diet matches what the place's own page states or what its name says; "not stated" never matches. With `dietAll` every picked diet is needed.
 */
export function priceAndDietMatch(p: PriceGroupInput & Pick<Place, 'diet'>, f: PlaceFilters): boolean {
  if (f.price.length > 0 && !f.price.includes(priceGroupOf(p).group)) return false;
  if (f.diet.length === 0) return true;
  const { stated, named } = dietEvidence(p);
  const has = (d: DietTag) => stated.includes(d) || named.includes(d);
  return f.dietAll ? f.diet.every(has) : f.diet.some(has);
}

export function placeMatches(p: Place, f: PlaceFilters): boolean {
  if (f.type.length > 0 && !f.type.includes(CHECKED_TYPE[p.kind])) return false;
  if (f.food.length > 0 && !f.food.some((x) => p.fit.includes(x))) return false;
  if (f.access.length > 0) {
    const a = ACCESS[p.access];
    if (!a || !f.access.includes(a)) return false;
  }
  return priceAndDietMatch(p, f);
}

/**
 * A bulk place has no access data, so an Access pill (or Checked only) leaves it out. Meals and Packaged never match;
 * Fresh produce matches produce, butcher and fish shops.
 */
export function bulkMatches(p: BulkPlace, f: PlaceFilters): boolean {
  if (f.checkedOnly || f.access.length > 0) return false;
  if (f.type.length > 0 && !f.type.includes(BULK_TYPE[p.kind])) return false;
  if (f.food.length > 0 && !(f.food.includes('fresh') && FRESH_BULK.has(p.kind))) return false;
  return priceAndDietMatch(p, f);
}

/** False when no bulk kind can match, so the page leaves the tier out instead of showing it empty. Price and diet depend on the place. */
export const bulkCanMatch = (f: PlaceFilters): boolean => BULK_KINDS.some((kind) => bulkMatches({ kind, name: '' } as BulkPlace, { ...f, price: [], diet: [] }));
