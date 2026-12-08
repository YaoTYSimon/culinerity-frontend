import { describe, expect, it, vi } from 'vitest';
import { createMapDataSource } from './mapDataSource';

const streets = { v: 1, unit: 1e-5, names: [], roads: [[5, -1, 0, 0, 10, 10]] };
const ok = (body: unknown) => ({ ok: true, json: async () => body }) as Response;

describe('map data files', () => {
  it('reads each same-origin file once, with no cookies or referrer', async () => {
    const fetchFn = vi.fn(async () => ok(streets));
    const source = createMapDataSource(fetchFn);
    expect(await source.streets('4_8')).toHaveLength(1);
    await source.streets('4_8');
    expect(fetchFn.mock.calls).toEqual([['/map/streets/4_8.json', { credentials: 'omit', referrerPolicy: 'no-referrer' }]]);
  });

  it.each([
    ['a network error', () => Promise.reject(new Error('offline'))],
    ['a server error', async () => ({ ok: false }) as Response],
    ['an HTML fallback page', async () => ({ ok: true, json: async () => JSON.parse('<!doctype html>') }) as unknown as Response],
  ])('answers null after %s, and tries again next time', async (_what, failing) => {
    const fetchFn = vi.fn<typeof fetch>(failing);
    const source = createMapDataSource(fetchFn);
    expect(await source.base()).toBeNull();
    expect(await source.base()).toBeNull();
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});
