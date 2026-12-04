import { describe, expect, it } from 'vitest';
import { parseProfile, sanitizeProfile } from '../storage/profileStore';
import { cpiFoodTrend } from './cpi';
import { addPrice, isDay, isPriceEntry, itemKey, removePrice, restorePrice, sanitizePrices } from './entries';
import { basketTotal, itemSummaries } from './summary';
import { MAX_PRICES, type PriceEntry } from './types';

const TODAY = '2026-12-05';
const p = (id: string, item: string, cents: number, store: PriceEntry['store'], day = '2026-12-01'): PriceEntry => ({ id, item, cents, store, day });

describe('validation', () => {
  it('accepts real days only', () => {
    expect(isDay('2026-02-28')).toBe(true);
    for (const bad of ['2026-02-30', '2026-13-01', '26-1-1', '', 5, null]) expect(isDay(bad)).toBe(false);
  });
  it('needs a name, a whole-cent price above zero, a known store and a real day', () => {
    expect(isPriceEntry(p('a', 'Milk', 295, 'Aldi'))).toBe(true);
    for (const bad of [p('', 'Milk', 295, 'Aldi'), p('a', '  ', 295, 'Aldi'), p('a', 'Milk', 0, 'Aldi'), p('a', 'Milk', 2.5, 'Aldi'), p('a', 'Milk', 100_001, 'Aldi'), p('a', 'Milk', 295, 'Costco' as never), p('a', 'Milk', 295, 'Aldi', '2026-02-30')]) {
      expect(isPriceEntry(bad)).toBe(false);
    }
  });
  it('treats case and spacing as one item', () => {
    expect(itemKey('  Milk   2L ')).toBe(itemKey('milk 2l'));
  });
});

describe('add, remove, restore', () => {
  it('adds, refuses a future day or a repeated id, and undoes a removal', () => {
    const a = p('a', 'Milk', 295, 'Aldi');
    const one = addPrice(undefined, a, TODAY);
    expect(one).toEqual([a]);
    expect(addPrice(one, p('b', 'Milk', 300, 'Coles', '2026-12-06'), TODAY)).toBe(one);
    expect(addPrice(one, a, TODAY)).toBe(one);
    const { entries, removed } = removePrice(one, 'a');
    expect(entries).toEqual([]);
    expect(restorePrice(entries, removed!)).toEqual([a]);
  });
  it('keeps the newest 500', () => {
    const many = Array.from({ length: MAX_PRICES + 5 }, (_, i) => p(`i${i}`, 'Milk', 100 + i, 'Aldi', i < 5 ? '2026-01-01' : '2026-06-01'));
    const kept = sanitizePrices(many);
    expect(kept).toHaveLength(MAX_PRICES);
    expect(kept.some((e) => e.day === '2026-01-01')).toBe(false);
  });
  it('sanitises stored junk and survives a profile round trip', () => {
    expect(sanitizePrices([p('a', 'Milk', 295, 'Aldi'), { id: 'a', item: 'x' }, null, p('a', 'Dupe', 1, 'IGA')])).toEqual([p('a', 'Milk', 295, 'Aldi')]);
    const profile = { prices: [p('a', 'Milk', 295, 'Aldi')] };
    expect(parseProfile(JSON.stringify(profile))).toEqual(profile);
    expect(sanitizeProfile({ prices: [] }).prices).toBeUndefined();
  });
});

describe('summaries come only from the entries', () => {
  const list = [
    p('1', 'Milk 2L', 310, 'Coles', '2026-11-01'),
    p('2', 'milk 2l', 295, 'Aldi', '2026-11-20'),
    p('3', 'Milk 2L', 290, 'Coles', '2026-12-01'),
    p('4', 'Rice', 250, 'Woolworths', '2026-12-02'),
  ];
  it('groups items, takes the latest per store and finds the cheapest', () => {
    const [rice, milk] = itemSummaries(list);
    expect(rice.name).toBe('Rice');
    expect(rice.cheapest).toEqual([]);
    expect(milk.latest.Coles?.cents).toBe(290);
    expect(milk.latest.Aldi?.cents).toBe(295);
    expect(milk.cheapest).toEqual(['Coles']);
    expect(milk.series.map((s) => s.cents)).toEqual([310, 295, 290]);
  });
  it('names no cheapest store when prices tie or only one store has a price', () => {
    expect(itemSummaries([p('1', 'Eggs', 500, 'Aldi'), p('2', 'Eggs', 500, 'IGA')])[0].cheapest).toEqual([]);
    expect(itemSummaries([p('1', 'Eggs', 500, 'Aldi')])[0].cheapest).toEqual([]);
  });
  it('later entry on the same day wins', () => {
    expect(itemSummaries([p('1', 'Eggs', 500, 'Aldi'), p('2', 'Eggs', 450, 'Aldi')])[0].latest.Aldi?.cents).toBe(450);
  });
  it('totals the basket in whole cents', () => {
    const items = itemSummaries(list);
    expect(basketTotal(items)).toEqual({ itemCount: 2, lowestCents: 540, byStore: {} });
    const both = itemSummaries([...list, p('5', 'Rice', 260, 'Coles', '2026-12-03')]);
    const b = basketTotal(both);
    expect(b.lowestCents).toBe(290 + 250);
    expect(b.byStore).toEqual({ Coles: 550 });
    expect(basketTotal([])).toEqual({ itemCount: 0, lowestCents: 0, byStore: {} });
  });
});

describe('ABS food CPI', () => {
  it('carries its source, licence and date, and real-looking monthly points', () => {
    const c = cpiFoodTrend();
    expect(c.publisher).toBe('Australian Bureau of Statistics');
    expect(c.licence).toMatch(/Creative Commons Attribution 4\.0/);
    expect(c.url).toMatch(/^https:\/\/www\.abs\.gov\.au\//);
    expect(c.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(c.melbourne.length).toBeGreaterThanOrEqual(12);
    for (const pt of [...c.melbourne, ...c.australia]) {
      expect(pt.month).toMatch(/^\d{4}-\d{2}$/);
      expect(Number.isFinite(pt.pct)).toBe(true);
    }
  });
});
