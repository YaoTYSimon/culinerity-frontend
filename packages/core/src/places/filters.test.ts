import { describe, expect, it } from 'vitest';
import {
  FILTER_GROUPS, NO_FILTERS, bulkCanMatch, bulkMatches, hasActiveFilters, placeMatches, priceShown, toggleFilter, togglePrice, type PlaceFilters,
} from './filters';
import { PRICE_GROUPS } from './priceGroup';
import { BULK_KINDS, type BulkKind, type BulkPlace } from './tier';
import type { Place } from './types';

const place = (over: Partial<Place> = {}): Place => ({
  id: 'p', name: 'P', kind: 'market', lat: 0, lng: 0, address: 'a', suburb: 's', priceBand: 'mid', priceBasis: 'typical',
  fit: ['fresh'], access: 'open', sourceId: 's', verification: 'primary', checked: '2026-01-01', ...over,
});
const bulk = (kind: BulkKind): BulkPlace => ({
  id: 'b', name: 'B', kind, lat: 0, lng: 0, address: 'x', price: 'unknown', source: 'overture', sourceDataset: 'meta', release: 'r', licence: 'CC0-1.0',
});
const on = (over: Partial<PlaceFilters>): PlaceFilters => ({ ...NO_FILTERS, ...over });

describe('filter state', () => {
  it('starts with nothing on', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false);
    expect(placeMatches(place(), NO_FILTERS)).toBe(true);
    for (const k of BULK_KINDS) expect(bulkMatches(bulk(k), NO_FILTERS)).toBe(true);
  });
  it('toggles a value on and off without mutating', () => {
    const a = toggleFilter(NO_FILTERS, 'price', 'support');
    // Price pills show and hide: with everything shown, a tap hides that one group.
    expect(a.price).toEqual(['budget', 'chain', 'mid', 'high', 'unknown']);
    expect(NO_FILTERS.price).toEqual([]);
    expect(hasActiveFilters(a)).toBe(true);
    expect(toggleFilter(a, 'price', 'support')).toEqual(NO_FILTERS);
  });
  it('toggles the checked-only flag', () => {
    const a = toggleFilter(NO_FILTERS, 'checked', 'checked');
    expect(a.checkedOnly).toBe(true);
    expect(toggleFilter(a, 'checked', 'checked').checkedOnly).toBe(false);
  });
  it('names its groups with one-word labels and unique values', () => {
    expect(FILTER_GROUPS.map((g) => g.label)).toEqual(['Type', 'Price', 'Diet', 'Food', 'Access', 'Checked']);
    for (const g of FILTER_GROUPS) expect(g.label).not.toMatch(/\s/);
  });
});

describe('checked places: OR within a group, AND across groups', () => {
  it('Type: any picked kind', () => {
    const f = on({ type: ['market', 'meal'] });
    expect(placeMatches(place({ kind: 'market' }), f)).toBe(true);
    expect(placeMatches(place({ kind: 'community-meal' }), f)).toBe(true);
    expect(placeMatches(place({ kind: 'food-relief' }), f)).toBe(false);
    expect(placeMatches(place({ kind: 'grocer' }), on({ type: ['grocer'] }))).toBe(true);
    expect(placeMatches(place({ kind: 'co-op' }), on({ type: ['grocer'] }))).toBe(true);
    expect(placeMatches(place({ kind: 'food-relief' }), on({ type: ['relief'] }))).toBe(true);
  });
  it('Price: any picked group, typical bands included (rows label them)', () => {
    const pantry = place({ kind: 'food-relief', priceBand: 'free', priceBasis: 'typical' });
    const budget = place({ priceBand: 'budget', priceBasis: 'typical' });
    expect(placeMatches(pantry, on({ price: ['support'] }))).toBe(true);
    expect(placeMatches(budget, on({ price: ['support'] }))).toBe(false);
    expect(placeMatches(budget, on({ price: ['support', 'budget'] }))).toBe(true);
    expect(placeMatches(place({ kind: 'takeaway', name: 'KFC' }), on({ price: ['chain'] }))).toBe(true);
    expect(placeMatches(place({ kind: 'takeaway', name: 'KFC' }), on({ price: ['budget'] }))).toBe(false);
  });
  it('Food: any picked fit value; a place with no fit values never matches a Food pill', () => {
    expect(placeMatches(place({ fit: ['meals'] }), on({ food: ['fresh', 'meals'] }))).toBe(true);
    expect(placeMatches(place({ fit: ['packaged'] }), on({ food: ['fresh', 'meals'] }))).toBe(false);
    expect(placeMatches(place({ fit: [] }), on({ food: ['packaged'] }))).toBe(false);
  });
  it('Access: walk in is open; referral is referral only (membership is neither)', () => {
    expect(placeMatches(place({ access: 'open' }), on({ access: ['walk-in'] }))).toBe(true);
    expect(placeMatches(place({ access: 'referral' }), on({ access: ['walk-in'] }))).toBe(false);
    expect(placeMatches(place({ access: 'referral' }), on({ access: ['walk-in', 'referral'] }))).toBe(true);
    expect(placeMatches(place({ access: 'membership' }), on({ access: ['walk-in', 'referral'] }))).toBe(false);
  });
  it('Checked only keeps every checked place', () => {
    expect(placeMatches(place(), on({ checkedOnly: true }))).toBe(true);
  });
  it('across groups every group must match', () => {
    const f = on({ type: ['market', 'meal'], price: ['support'], food: ['meals', 'fresh'] });
    expect(placeMatches(place({ kind: 'community-meal', priceBand: 'free', priceBasis: 'stated', fit: ['meals'] }), f)).toBe(true);
    expect(placeMatches(place({ kind: 'community-meal', priceBand: 'free', priceBasis: 'stated', fit: ['packaged'] }), f)).toBe(false);
    expect(placeMatches(place({ kind: 'food-relief', priceBand: 'free', priceBasis: 'stated', fit: ['meals'] }), f)).toBe(false);
    expect(placeMatches(place({ kind: 'market', priceBand: 'mid', fit: ['meals'] }), f)).toBe(false);
  });
});

describe('not-checked (bulk) places', () => {
  it('Type maps kinds to groups', () => {
    for (const k of ['supermarket', 'greengrocer', 'butcher', 'fishmonger', 'deli', 'bakery'] as const)
      expect(bulkMatches(bulk(k), on({ type: ['grocer'] }))).toBe(true);
    expect(bulkMatches(bulk('food-relief'), on({ type: ['relief'] }))).toBe(true);
    expect(bulkMatches(bulk('takeaway'), on({ type: ['eatery'] }))).toBe(true);
    expect(bulkMatches(bulk('cafe-restaurant'), on({ type: ['eatery'] }))).toBe(true);
    expect(bulkMatches(bulk('takeaway'), on({ type: ['grocer', 'relief'] }))).toBe(false);
    expect(bulkMatches(bulk('bakery'), on({ type: ['market', 'meal'] }))).toBe(false);
  });
  it('Fresh matches produce, butcher and fish shops only; Meals and Packaged never match', () => {
    expect(bulkMatches(bulk('greengrocer'), on({ food: ['fresh'] }))).toBe(true);
    expect(bulkMatches(bulk('butcher'), on({ food: ['fresh'] }))).toBe(true);
    expect(bulkMatches(bulk('supermarket'), on({ food: ['fresh'] }))).toBe(false);
    expect(bulkMatches(bulk('greengrocer'), on({ food: ['meals'] }))).toBe(false);
    expect(bulkMatches(bulk('greengrocer'), on({ food: ['fresh', 'meals'] }))).toBe(true);
  });
  it('an Access pill or Checked only drops every bulk place', () => {
    for (const f of [on({ access: ['walk-in'] }), on({ checkedOnly: true })])
      for (const k of BULK_KINDS) expect(bulkMatches(bulk(k), f)).toBe(false);
  });
  it('Price applies by group: relief is support, a deli is not known, a chain by name', () => {
    expect(bulkMatches(bulk('food-relief'), on({ price: ['support'] }))).toBe(true);
    expect(bulkMatches(bulk('deli'), on({ price: ['support', 'budget', 'mid'] }))).toBe(false);
    expect(bulkMatches(bulk('deli'), on({ price: ['unknown'] }))).toBe(true);
    expect(bulkMatches({ ...bulk('takeaway'), name: 'Subway' }, on({ price: ['chain'] }))).toBe(true);
    expect(bulkMatches(bulk('takeaway'), on({ price: ['budget'] }))).toBe(true);
  });
});

describe('bulkCanMatch', () => {
  it('is true with nothing on, and for a Type or Food pill some bulk kind satisfies', () => {
    expect(bulkCanMatch(NO_FILTERS)).toBe(true);
    expect(bulkCanMatch(on({ type: ['grocer'] }))).toBe(true);
    expect(bulkCanMatch(on({ food: ['fresh'] }))).toBe(true);
  });
  it('is false when no bulk kind can match', () => {
    expect(bulkCanMatch(on({ access: ['referral'] }))).toBe(false);
    expect(bulkCanMatch(on({ checkedOnly: true }))).toBe(false);
    expect(bulkCanMatch(on({ type: ['market'] }))).toBe(false);
    expect(bulkCanMatch(on({ food: ['packaged'] }))).toBe(false);
  });
});

describe('diet filter', () => {
  const halal = place({ diet: { tags: ['halal', 'vegetarian'], sourceId: 's', checked: '2026-01-01' } });
  it('toggles and counts as active', () => {
    const a = toggleFilter(NO_FILTERS, 'diet', 'halal');
    expect(a.diet).toEqual(['halal']);
    expect(hasActiveFilters(a)).toBe(true);
    expect(toggleFilter(a, 'diet', 'halal')).toEqual(NO_FILTERS);
  });
  it('matches only places whose own source states the diet (OR within the group)', () => {
    expect(placeMatches(halal, on({ diet: ['halal'] }))).toBe(true);
    expect(placeMatches(halal, on({ diet: ['vegan', 'vegetarian'] }))).toBe(true);
    expect(placeMatches(halal, on({ diet: ['vegan'] }))).toBe(false);
  });
  it('treats "not stated" as no match, never as a no', () => {
    expect(placeMatches(place(), on({ diet: ['halal'] }))).toBe(false);
    expect(placeMatches(place(), NO_FILTERS)).toBe(true);
  });
  it('also matches a diet said in the venue name, in any tier, and nothing else', () => {
    expect(placeMatches(place({ name: 'Halal Grocer' }), on({ diet: ['halal'] }))).toBe(true);
    expect(bulkMatches({ ...bulk('butcher'), name: 'Western Halal Meats' }, on({ diet: ['halal'] }))).toBe(true);
    expect(bulkMatches(bulk('supermarket'), on({ diet: ['halal'] }))).toBe(false);
    expect(bulkCanMatch(on({ diet: ['halal'] }))).toBe(true);
  });
});

describe('diet: any or all', () => {
  const both = place({ name: 'Halal Vegan Kitchen' });
  const one = place({ name: 'Halal Kitchen' });
  const mixed = place({ name: 'Vegan Corner', diet: { tags: ['halal'], sourceId: 's', checked: '2026-12-01' } });

  it('is any by default', () => {
    expect(NO_FILTERS.dietAll).toBe(false);
    expect(placeMatches(one, on({ diet: ['halal', 'vegan'] }))).toBe(true);
  });
  it('all needs every picked diet, from the page or the name', () => {
    const f = on({ diet: ['halal', 'vegan'], dietAll: true });
    expect(placeMatches(one, f)).toBe(false);
    expect(placeMatches(both, f)).toBe(true);
    expect(placeMatches(mixed, f)).toBe(true);
  });
  it('all with nothing picked limits nothing, and is not a filter by itself', () => {
    expect(placeMatches(one, on({ dietAll: true }))).toBe(true);
    expect(hasActiveFilters(on({ dietAll: true }))).toBe(false);
  });
});

describe('price groups shown and hidden', () => {
  it('everything is shown by default; a tap hides one and a second tap brings it back', () => {
    expect(PRICE_GROUPS.every((g) => priceShown(NO_FILTERS, g))).toBe(true);
    const hidden = togglePrice(NO_FILTERS, 'chain');
    expect(priceShown(hidden, 'chain')).toBe(false);
    expect(priceShown(hidden, 'mid')).toBe(true);
    expect(togglePrice(hidden, 'chain').price).toEqual([]);
  });
  it('hiding the last shown group goes back to everything, so the page is never emptied by the pills', () => {
    expect(togglePrice(on({ price: ['mid'] }), 'mid').price).toEqual([]);
  });
});
