import { describe, expect, it } from 'vitest';
import { chainOf } from './chains';
import { dietEvidence, dietNamedIn, dietTagsFromRules } from './dietEvidence';
import { placeData } from './generated/places.generated';
import { PRICE_GROUPS, TYPICAL_BY_KIND, priceGroupOf, sortCheapest, withFreshPrices, type PriceGroupInput } from './priceGroup';
import { bandFromPrices } from './prices';
import type { Place } from './types';

const g = (p: Partial<PriceGroupInput> & Pick<PriceGroupInput, 'kind'>) => priceGroupOf({ name: 'Test Venue', ...p });
const menu = (a: string, b: string): NonNullable<Place['prices']> => ({ items: [{ name: 'a', price: a }, { name: 'b', price: b }], sourceId: 's', checked: '2026-12-01' });

describe('priceGroupOf', () => {
  it('keeps the cheapest-first order', () => expect(PRICE_GROUPS).toEqual(['support', 'budget', 'chain', 'mid', 'high', 'unknown']));

  it('food relief and community meals are support, whatever the tier', () => {
    expect(g({ kind: 'food-relief' })).toEqual({ group: 'support', evidence: 'typical' });
    expect(g({ kind: 'community-meal', priceBand: 'budget', priceBasis: 'stated' })).toEqual({ group: 'support', evidence: 'page' });
    expect(g({ kind: 'community-meal', priceBand: 'free', priceBasis: 'typical' })).toEqual({ group: 'support', evidence: 'typical' });
    expect(g({ kind: 'market', priceBand: 'free', priceBasis: 'stated' })).toEqual({ group: 'support', evidence: 'page' });
  });

  it('uses printed menu prices first for a venue that is not a chain', () => {
    expect(g({ kind: 'cafe-restaurant', priceBand: 'budget', priceBasis: 'stated', prices: menu('$8', '$10') })).toEqual({ group: 'budget', evidence: 'menu' });
    expect(g({ kind: 'takeaway', priceBand: 'mid', priceBasis: 'stated', prices: menu('$20', '$22') })).toEqual({ group: 'mid', evidence: 'menu' });
    expect(g({ kind: 'cafe-restaurant', priceBand: 'pricier', priceBasis: 'stated', prices: menu('$40', '$50') })).toEqual({ group: 'high', evidence: 'menu' });
  });

  it('a chain is a chain, in eatery kinds only', () => {
    expect(g({ kind: 'takeaway', name: 'KFC Preston' })).toEqual({ group: 'chain', evidence: 'typical' });
    expect(g({ kind: 'cafe-restaurant', name: "Nando's" })).toEqual({ group: 'chain', evidence: 'typical' });
    expect(g({ kind: 'supermarket', name: 'Subway' })).toEqual({ group: 'unknown', evidence: 'none' });
    expect(g({ kind: 'food-relief', name: 'KFC Preston' }).group).toBe('support');
  });

  it('generalises by kind, and says so', () => {
    expect(g({ kind: 'takeaway' })).toEqual({ group: 'budget', evidence: 'typical' });
    expect(g({ kind: 'cafe-restaurant' })).toEqual({ group: 'mid', evidence: 'typical' });
    // A checked eatery with no stated price follows the same table, not its old default.
    expect(g({ kind: 'takeaway', priceBand: 'mid', priceBasis: 'typical' })).toEqual({ group: 'budget', evidence: 'typical' });
    expect(g({ kind: 'market', priceBand: 'budget', priceBasis: 'typical' })).toEqual({ group: 'budget', evidence: 'typical' });
    expect(g({ kind: 'grocer', priceBand: 'mid', priceBasis: 'typical' })).toEqual({ group: 'mid', evidence: 'typical' });
  });

  it('is unknown with no honest basis, and never high from a typical band or a name', () => {
    for (const kind of ['supermarket', 'greengrocer', 'butcher', 'fishmonger', 'deli', 'bakery', 'market'] as const) expect(g({ kind }).group, kind).toBe('unknown');
    expect(g({ kind: 'market', priceBand: 'pricier', priceBasis: 'typical' }).group).toBe('unknown');
    for (const name of ['The Fine Dining Room', 'Degustation by Luxe', 'Cheap Eats']) expect(g({ kind: 'cafe-restaurant', name })).toEqual({ group: 'mid', evidence: 'typical' });
  });

  it('the typical table is the median rule over the printed prices we read for each kind', () => {
    for (const kind of ['takeaway', 'cafe-restaurant'] as const) {
      const items = placeData.places.filter((p) => p.kind === kind && (p.prices?.items.length ?? 0) >= 2).flatMap((p) => p.prices!.items);
      expect(bandFromPrices(items), kind).toBe(TYPICAL_BY_KIND[kind]);
    }
  });

  it('high only appears with printed prices in the shipped data', () => {
    const high = placeData.places.filter((p) => priceGroupOf(p).group === 'high');
    expect(high.length).toBeGreaterThan(0);
    expect(high.every((p) => priceGroupOf(p).evidence === 'menu')).toBe(true);
  });

  it('drops printed prices older than 12 months before grouping', () => {
    const p = { id: 'x', name: 'Old Menu', kind: 'cafe-restaurant', priceBand: 'pricier', priceBasis: 'stated', prices: menu('$40', '$50') } as Place;
    expect(priceGroupOf(withFreshPrices(p, '2027-11-30')).group).toBe('high');
    expect(priceGroupOf(withFreshPrices(p, '2027-12-02'))).toEqual({ group: 'mid', evidence: 'typical' });
    expect(withFreshPrices(p, '2027-12-02').prices).toBeUndefined();
  });

  it('sorts cheapest first, ties by distance, unknown last', () => {
    const rows = [
      { name: 'u', kind: 'deli', m: 1 }, { name: 'mid', kind: 'cafe-restaurant', m: 1 }, { name: 'far budget', kind: 'takeaway', m: 900 },
      { name: 'KFC', kind: 'takeaway', m: 1 }, { name: 'near budget', kind: 'takeaway', m: 100 }, { name: 'pantry', kind: 'food-relief', m: 5000 },
    ] as const;
    expect(sortCheapest([...rows], (r) => r, (r) => r.m).map((r) => r.name)).toEqual(['pantry', 'near budget', 'far budget', 'KFC', 'mid', 'u']);
  });
});

describe('chainOf', () => {
  it.each([
    ["McDonald's", "McDonald's"], ['McDonalds Tullamarine', "McDonald's"], ['McCafé', "McDonald's"], ['KFC Preston', 'KFC'], ['Subway Australia', 'Subway'],
    ['Hungry Jack`s', "Hungry Jack's"], ['Hungry Jack’s Southland', "Hungry Jack's"], ["Domino's Pizza Footscray", "Domino's"], ['Pizza Hut St Kilda', 'Pizza Hut'],
    ['Red Rooster', 'Red Rooster'], ['Oporto - Fountain Gate', 'Oporto'], ['Nandos Derrimut', "Nando's"], ['Guzman y Gomez - Brunswick', 'Guzman y Gomez'],
    ["Grill'd Burgers - Hampton", "Grill'd"], ["Carl's Jr.", "Carl's Jr"], ['Taco Bell Hawthorn', 'Taco Bell'], ['Zambrero', 'Zambrero'],
    // Later in the name: only after a suburb or a plain place word.
    ['Rosebud KFC', 'KFC'], ['Narre Warren South Subway', 'Subway'], ['Melbourne Central Hungry Jacks', "Hungry Jack's"], ['Westfield Doncaster KFC Drive Thru', 'KFC'],
    ["McDonalds's Keysborough South", "McDonald's"],
  ])('%s is %s', (name, chain) => expect(chainOf(name)).toBe(chain));

  it.each([
    'Kim n Chi restaurant korean foods KFC', 'Subways of Brunswick', 'The Subway Bar', 'Subway Cafe', 'Subway Wine Bar', 'KFCo Kitchen', 'Mcdonaldson Fish',
    'Subway Station Cafe', 'Subway Station', 'Subway Entrance Kiosk', 'Ramen Subway', 'Station Subway', 'Central KFC', 'The Footscray Subway Bar',
    "McDonald's Pharmacy", "Footscray McDonald's Chemist", "Dr McDonald's Medical Clinic", "Old McDonalds Farm", 'John McDonald Pharmacy', 'Angus McDonalds Florist',
    'Richmond Oporto Wine Bar', 'Carlton Subway Noodle House',
    "Macca's Farm", "McDonald's Butchery", 'Pizza Hutong', 'Red Roosters Cafe Bar', 'Oporto Wine Bar', 'Dominoes', 'Domino Cafe', 'Guzman Tailors', 'Grill House', 'Rooster',
  ])('%s is not a chain', (name) => expect(chainOf(name)).toBeNull());
});

describe('diet evidence', () => {
  it('reads whole words in the name only', () => {
    expect(dietNamedIn('Western Halal Meats')).toEqual(['halal']);
    expect(dietNamedIn('Solomon Kosher Butcher')).toEqual(['kosher']);
    expect(dietNamedIn('Crossways Vegetarian and Vegan Restaurant')).toEqual(['vegetarian', 'vegan']);
    for (const name of ['Halalas', 'Veganista', 'Vege Corner', 'Gluten Free Bakery', 'Non Halal BBQ', 'Non-Vegetarian Kitchen', 'Not Vegan Burgers']) expect(dietNamedIn(name), name).toEqual([]);
  });

  it('keeps what a page states apart from what a name says', () => {
    expect(dietEvidence({ name: 'Halal Vegan Kitchen', diet: { tags: ['halal'], sourceId: 's', checked: '2026-12-01' } })).toEqual({ stated: ['halal'], named: ['vegan'] });
    expect(dietEvidence({ name: 'Joe’s' })).toEqual({ stated: [], named: [] });
  });

  it('maps My food rules to diet filters', () => {
    expect(dietTagsFromRules(['halal', 'noBeef', 'glutenFree', 'noAlcohol'])).toEqual(['halal', 'gluten-free']);
    expect(dietTagsFromRules(['noPork'])).toEqual([]);
  });
});
