import { describe, expect, it, vi } from 'vitest';
import { GAZETTEER_PATH, type Gazetteer } from '@culinerity/core';
import { createGazetteerSource } from './gazetteerSource';

const GAZ: Gazetteer = {
  v: 1, unit: 1000,
  source: { publisher: 'x', title: 'x', url: 'https://x', licence: 'x', accessed: '2026-12-02' },
  suburbs: [{ n: 'Fitzroy', p: '3065', a: [-37800, 144980], s: ['Smith Street', 5, 3] }],
};
const ok = (body: unknown = GAZ) => vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status: 200 })));

describe('gazetteer source', () => {
  it('asks once for one constant same-origin path, with no cookies and no referrer', async () => {
    const f = ok();
    const s = createGazetteerSource(f as unknown as typeof fetch);
    expect(f).not.toHaveBeenCalled(); // nothing at creation
    const [a, b] = await Promise.all([s.load(), s.load()]);
    await s.load();
    expect(a).toEqual(GAZ);
    expect(b).toEqual(GAZ);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f).toHaveBeenCalledWith(GAZETTEER_PATH, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(GAZETTEER_PATH).toBe('/addresses/gazetteer.json');
    expect(GAZETTEER_PATH).not.toMatch(/[?#=&]/);
  });
  it('treats 404, HTML and a wrong shape as "no street file"', async () => {
    expect(await createGazetteerSource((() => Promise.resolve(new Response('', { status: 404 }))) as typeof fetch).load()).toBeNull();
    expect(await createGazetteerSource((() => Promise.resolve(new Response('<html>', { status: 200 }))) as typeof fetch).load()).toBeNull();
    expect(await createGazetteerSource(ok({ v: 2 }) as unknown as typeof fetch).load()).toBeNull();
  });
  it('retries a transient failure a few times, then stops', async () => {
    const f = vi.fn(() => Promise.reject(new Error('offline')));
    const s = createGazetteerSource(f as unknown as typeof fetch);
    for (let i = 0; i < 6; i++) expect(await s.load()).toBeNull();
    expect(f).toHaveBeenCalledTimes(3);
  });
});
