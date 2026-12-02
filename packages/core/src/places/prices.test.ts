import { describe, expect, it } from 'vitest';
import { bandFromPrices, parseDollars, pricesState, pricesText } from './prices';

const prices = { items: [{ name: 'Burger', price: '$16.50' }, { name: 'Fries', price: '$6' }], sourceId: 's', checked: '2026-12-02' };

describe('prices', () => {
  it('reads printed dollar figures only', () => {
    expect(parseDollars('$16.50')).toBe(16.5);
    expect(parseDollars('$6')).toBe(6);
    expect(parseDollars('16.50')).toBeNaN();
    expect(parseDollars('$16.5')).toBeNaN();
  });
  it('bands by the median, with no band under 2 prices', () => {
    expect(bandFromPrices(prices.items)).toBe('budget');
    expect(bandFromPrices([{ price: '$36' }, { price: '$40' }])).toBe('pricier');
    expect(bandFromPrices([{ price: '$6' }])).toBeNull();
    expect(bandFromPrices([])).toBeNull();
  });
  it('is fresh for 6 months, old to 12 months, then hidden', () => {
    expect(pricesState(prices, '2027-06-02')).toBe('fresh');
    expect(pricesState(prices, '2027-06-03')).toBe('old');
    expect(pricesState(prices, '2027-12-02')).toBe('old');
    expect(pricesState(prices, '2027-12-03')).toBe('hidden');
  });
  it('writes the items on one line', () => {
    expect(pricesText(prices)).toBe('Burger $16.50 · Fries $6');
  });
});
