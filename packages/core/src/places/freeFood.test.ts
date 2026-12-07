import { describe, expect, it } from 'vitest';
import { bySuburb, freeFoodPlaces, nearestFirst, quickMatch, statedCost } from './freeFood';
import { placeData } from './source';
import type { Place } from './types';

const p = (over: Partial<Place>): Place => ({
  id: over.name ?? 'x', name: 'X', kind: 'food-relief', lat: -37.8, lng: 144.9, address: '1 Test Street', suburb: 'Carlton',
  priceBand: 'free', priceBasis: 'stated', fit: ['packaged'], access: 'open', sourceId: 's', verification: 'primary', checked: '2026-12-01', ...over,
});

describe('freeFoodPlaces', () => {
  it('keeps the food support price group and drops ended places', () => {
    const all = [
      p({ name: 'Pantry' }), p({ name: 'Meal', kind: 'community-meal' }), p({ name: 'Shop', kind: 'grocer', priceBand: 'budget' }),
      p({ name: 'Free market', kind: 'market' }), p({ name: 'Ended', endsOn: '2026-12-01' }),
    ];
    expect(freeFoodPlaces(all, '2026-12-07').map((x) => x.name)).toEqual(['Pantry', 'Meal', 'Free market']);
  });
  it('covers the whole real data set', () => {
    expect(freeFoodPlaces(placeData.places, '2026-01-01').length).toBeGreaterThan(150);
  });
});

describe('bySuburb', () => {
  it('groups alphabetically by suburb, then by name', () => {
    const groups = bySuburb([p({ name: 'B', suburb: 'Yarraville' }), p({ name: 'C', suburb: 'Altona' }), p({ name: 'A', suburb: 'Yarraville' })]);
    expect(groups.map((g) => [g.suburb, g.places.map((x) => x.name)])).toEqual([['Altona', ['C']], ['Yarraville', ['A', 'B']]]);
  });
});

describe('nearestFirst', () => {
  it('sorts by straight-line distance only', () => {
    const rows = nearestFirst([p({ name: 'Far', lat: -37.9 }), p({ name: 'Near', lat: -37.801 })], { lat: -37.8, lng: 144.9 });
    expect(rows.map((r) => r.place.name)).toEqual(['Near', 'Far']);
    expect(rows[0].metres).toBeLessThan(rows[1].metres);
  });
});

describe('quickMatch: the quick pills', () => {
  const open = p({ name: 'Open', hours: 'Mondays 10am', idNeeded: { sourceId: 's', checked: '2026-12-01' } });
  const quiet = p({ name: 'Quiet' });
  it('limits nothing when all are off', () => {
    expect(quickMatch(quiet, { free: false, openToday: false, idNeeded: false }, '2026-12-07')).toBe(true);
  });
  it('"ID needed" matches only places that record it; not stated never counts', () => {
    expect(quickMatch(open, { free: false, openToday: false, idNeeded: true }, '2026-12-07')).toBe(true);
    expect(quickMatch(quiet, { free: false, openToday: false, idNeeded: true }, '2026-12-07')).toBe(false);
  });
  it('"Open today" matches only places whose recorded hours name today', () => {
    expect(quickMatch(open, { free: false, openToday: true, idNeeded: false }, '2026-12-07')).toBe(true);
    expect(quickMatch(open, { free: false, openToday: true, idNeeded: false }, '2026-12-08')).toBe(false);
    expect(quickMatch(quiet, { free: false, openToday: true, idNeeded: false }, '2026-12-07')).toBe(false);
  });
});

describe('statedCost', () => {
  it('says free or a charge only where the source states the price', () => {
    expect(statedCost(p({}), '2026-12-07')).toBe('free');
    expect(statedCost(p({ priceBand: 'budget' }), '2026-12-07')).toBe('charge');
    expect(statedCost(p({ priceBasis: 'typical' }), '2026-12-07')).toBe('unstated');
    expect(quickMatch(p({ priceBasis: 'typical' }), { free: true, openToday: false, idNeeded: false }, '2026-12-07')).toBe(false);
  });
});
