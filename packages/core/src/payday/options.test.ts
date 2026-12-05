import { describe, expect, it } from 'vitest';
import { createCoreServices } from '../services/container';
import { InMemoryProfileStore } from '../storage/inMemoryProfileStore';
import { paydayOptions } from './options';

const services = () => createCoreServices(new InMemoryProfileStore());

describe('paydayOptions', () => {
  it('gathers priced swaps and meals with whole-cent sample prices, deduplicated by id', async () => {
    const list = await paydayOptions(services(), {});
    expect(list.length).toBeGreaterThan(5);
    expect(new Set(list.map((o) => o.id)).size).toBe(list.length);
    expect(list.some((o) => o.kind === 'swap')).toBe(true);
    expect(list.some((o) => o.kind === 'meal')).toBe(true);
    for (const o of list) {
      expect(Number.isInteger(o.costCents), o.id).toBe(true);
      expect(o.costCents, o.id).toBeGreaterThanOrEqual(0);
      expect(o.name.length, o.id).toBeGreaterThan(0);
    }
  });
  it('leaves out foods that break the person\'s rules', async () => {
    const all = await paydayOptions(services(), {});
    const vegan = await paydayOptions(services(), { foodProfile: { rules: ['vegan'], allergies: [], traditions: [], occasions: [], dismissed: [] } });
    expect(vegan.length).toBeLessThan(all.length);
  });
  it('never rejects when a price source fails', async () => {
    const s = services();
    s.prices.getPrices = () => Promise.reject(new Error('down'));
    const list = await paydayOptions(s, {});
    expect(list.every((o) => o.kind === 'meal')).toBe(true);
  });
});
