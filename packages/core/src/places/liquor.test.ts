import { describe, expect, it } from 'vitest';
import { cellKey } from './bulk';
import { NO_FILTERS } from './filters';
import { liquorCellPath, loadLiquorFor, type LiquorRow } from './liquor';
import { priceGroupOf } from './priceGroup';
import { rankRegister, registerStaleness } from './register';

// TEST DATA ONLY: invented rows in the shard's shape.
const CBD = { lat: -37.8136, lng: 144.9631 };
const RELEASE = '2026-09-30';
const ROW: LiquorRow = ['321', 'Test Halal Kitchen', '1 High Street MELBOURNE', '3000', CBD.lat, CBD.lng];
const KFC: LiquorRow = ['322', 'KFC Test', '2 High Street MELBOURNE', '3000', CBD.lat + 0.001, CBD.lng];
const fetcher = async (key: string) => ({ release: RELEASE, places: key === cellKey(CBD.lat, CBD.lng) ? [ROW, KFC] : [] });

describe('loadLiquorFor', () => {
  it('asks for the same nine coarse cells as the other cell list and reads rows into register places', async () => {
    const asked: string[] = [];
    const load = await loadLiquorFor(CBD, (k) => { asked.push(k); return fetcher(k); });
    expect(asked).toHaveLength(9);
    expect(asked.map(liquorCellPath).every((p) => /^\/places\/liquor\/cells\/\d+_\d+\.json$/.test(p))).toBe(true);
    expect(load).toMatchObject({ release: RELEASE, failedCells: [] });
    expect(load.places[0]).toEqual({ id: 'lcv-321', name: 'Test Halal Kitchen', kind: 'cafe-restaurant', register: 'liquor', address: '1 High Street MELBOURNE', postcode: '3000', lat: CBD.lat, lng: CBD.lng });
  });
  it('skips a malformed row and reports a failed cell', async () => {
    const load = await loadLiquorFor(CBD, async (k) => {
      if (k !== cellKey(CBD.lat, CBD.lng)) throw new Error('no');
      return { release: RELEASE, places: [ROW, ['x'] as unknown as LiquorRow] };
    });
    expect(load.places).toHaveLength(1);
    expect(load.failedCells).toHaveLength(8);
  });
});

describe('a liquor licence place', () => {
  it('has no typical price band: a licence says nothing about price. A chain by name is still a chain', async () => {
    const [kitchen, kfc] = (await loadLiquorFor(CBD, fetcher)).places;
    expect(priceGroupOf(kitchen)).toEqual({ group: 'unknown', evidence: 'none' });
    expect(priceGroupOf(kfc)).toEqual({ group: 'chain', evidence: 'typical' });
  });
  it('is ranked and filtered like the other register places', async () => {
    const places = (await loadLiquorFor(CBD, fetcher)).places;
    const names = (f: Partial<typeof NO_FILTERS>) => rankRegister(places, CBD, { ...NO_FILTERS, ...f }).map((r) => r.place.name);
    expect(names({})).toEqual(['Test Halal Kitchen', 'KFC Test']);
    expect(names({ price: ['unknown'] })).toEqual(['Test Halal Kitchen']);
    expect(names({ price: ['mid'] })).toEqual([]);
    expect(names({ diet: ['halal'] })).toEqual(['Test Halal Kitchen']);
    expect(names({ type: ['market'] })).toEqual([]);
    expect(names({ checkedOnly: true })).toEqual([]);
  });
  it('ages from the day the register is dated', () => {
    expect(registerStaleness('2026-12-07', RELEASE)).toBe('fresh');
    expect(registerStaleness('2027-04-01', RELEASE)).toBe('old');
    expect(registerStaleness('2027-10-01', RELEASE)).toBe('hidden');
  });
});
