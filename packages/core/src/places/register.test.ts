import { describe, expect, it } from 'vitest';
import { NO_FILTERS } from './filters';
import { REGISTER_RADIUS_M, rankRegister, registerMatches, registerPlaces, registerStaleness, type RegisterPlace } from './register';

const CBD = { lat: -37.8136, lng: 144.9631 };
const mk = (id: string, name: string, lat: number): RegisterPlace => ({ id, name, kind: 'cafe-restaurant', lat, lng: CBD.lng, address: '1 High St MELBOURNE', postcode: '3000' });

describe('bundled register', () => {
  const all = registerPlaces();
  it('has places with unique ids, names, a Melbourne-area point and no price or hours field', () => {
    expect(all.length).toBeGreaterThan(500);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    for (const p of all) {
      expect(p.id).toMatch(/^clue-\d+-\d+$/);
      expect(p.name.trim()).not.toBe('');
      expect(p.postcode).toMatch(/^3\d{3}$/);
      expect(['cafe-restaurant', 'takeaway', 'supermarket', 'greengrocer', 'bakery']).toContain(p.kind);
      expect(Object.keys(p).sort()).toEqual(['address', 'id', 'kind', 'lat', 'lng', 'name', 'postcode']);
    }
  });
  it('has places near the CBD', () => {
    expect(rankRegister(all, CBD, NO_FILTERS).length).toBeGreaterThan(50);
  });
});

describe('rankRegister', () => {
  const near = mk('clue-1-1', 'Near', -37.8140);
  const far = mk('clue-2-1', 'Far', -37.8200);
  const out = mk('clue-3-1', 'Out of range', -37.9);
  it('sorts nearest first and drops places beyond the radius', () => {
    const r = rankRegister([far, out, near], CBD, NO_FILTERS);
    expect(r.map((x) => x.place.id)).toEqual(['clue-1-1', 'clue-2-1']);
    expect(r.every((x) => x.distanceM <= REGISTER_RADIUS_M)).toBe(true);
  });
  it('is left out by Access, Food and Checked only pills, and by a Type pick that is not eateries', () => {
    expect(rankRegister([near], CBD, { ...NO_FILTERS, access: ['walk-in'] })).toEqual([]);
    expect(rankRegister([near], CBD, { ...NO_FILTERS, food: ['meals'] })).toEqual([]);
    expect(rankRegister([near], CBD, { ...NO_FILTERS, checkedOnly: true })).toEqual([]);
    expect(registerMatches({ ...NO_FILTERS, type: ['market'] })).toBe(false);
    expect(registerMatches({ ...NO_FILTERS, type: ['eatery'] })).toBe(true);
  });
});

describe('register food shops', () => {
  const market: RegisterPlace = { ...mk('clue-6-1', 'Corner Grocer', -37.814), kind: 'supermarket' };
  const fruit: RegisterPlace = { ...mk('clue-7-1', 'Fruit Stop', -37.815), kind: 'greengrocer' };
  const cafe = mk('clue-8-1', 'Cafe', -37.8145);
  const names = (f: Partial<typeof NO_FILTERS>) => rankRegister([market, fruit, cafe], CBD, { ...NO_FILTERS, ...f }).map((r) => r.place.name);
  it('go by kind under Type and Fresh produce, and have no price', () => {
    expect(names({})).toEqual(['Corner Grocer', 'Cafe', 'Fruit Stop']);
    expect(names({ type: ['grocer'] })).toEqual(['Corner Grocer', 'Fruit Stop']);
    expect(names({ type: ['eatery'] })).toEqual(['Cafe']);
    expect(names({ food: ['fresh'] })).toEqual(['Fruit Stop']);
    expect(names({ price: ['unknown'] })).toEqual(['Corner Grocer', 'Fruit Stop']);
  });
  it('are in the bundled census, with grocers near the CBD', () => {
    expect(rankRegister(registerPlaces(), CBD, { ...NO_FILTERS, type: ['grocer'] }).length).toBeGreaterThan(20);
  });
});

describe('rankRegister price and diet', () => {
  const kfc = mk('clue-4-1', 'KFC', -37.814);
  const halal = mk('clue-5-1', 'Swanston Halal Food Centre', -37.815);
  it('filters by price group and by what the name says', () => {
    expect(rankRegister([kfc, halal], CBD, { ...NO_FILTERS, price: ['chain'] }).map((r) => r.place.name)).toEqual(['KFC']);
    expect(rankRegister([kfc, halal], CBD, { ...NO_FILTERS, price: ['mid'] }).map((r) => r.place.name)).toEqual(['Swanston Halal Food Centre']);
    expect(rankRegister([kfc, halal], CBD, { ...NO_FILTERS, diet: ['halal'] }).map((r) => r.place.name)).toEqual(['Swanston Halal Food Centre']);
    expect(rankRegister([kfc], CBD, { ...NO_FILTERS, price: ['support'] })).toEqual([]);
  });
});

describe('registerStaleness', () => {
  it('is fresh, then old after 6 months, then hidden after 12 months from the day it was read', () => {
    expect(registerStaleness('2026-12-10')).toBe('fresh');
    expect(registerStaleness('2027-06-10')).toBe('old');
    expect(registerStaleness('2027-12-10')).toBe('hidden');
  });
});
