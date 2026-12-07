// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { API, CENSUS_YEAR, EXTRA_API, dedupeAgainst, displayName, extraPlaces, fetchRows, normaliseRows, readChecked, readLiquor, readOverture, render } from './build-places-register.mjs';

// TEST DATA ONLY: invented rows in the shape the council API returns.
const row = (o: Record<string, unknown> = {}) => ({
  trading_name: 'Test Cafe', business_address: '1 Test Street MELBOURNE VIC 3000', industry_anzsic4_description: 'Cafes and Restaurants',
  longitude: 144.96, latitude: -37.81, census_year: '2024', property_id: '100', ...o,
});

describe('normaliseRows', () => {
  it('keeps cafe, restaurant and takeaway rows and counts the rest', () => {
    const { places, counts } = normaliseRows([
      row(), row({ trading_name: 'Takeaway Co', industry_anzsic4_description: 'Takeaway Food Services', property_id: '101' }),
      row({ trading_name: 'Big Hotel', industry_anzsic4_description: 'Accommodation', property_id: '102' }),
      row({ trading_name: '', property_id: '103' }),
      row({ trading_name: 'Far Away', latitude: -33.8, property_id: '104' }),
      row({ trading_name: 'No State', business_address: '1 Test Street MELBOURNE', property_id: '105' }),
    ]);
    expect(places.map((p: any) => [p.name, p.kind])).toEqual([['Test Cafe', 0], ['Takeaway Co', 1]]);
    expect(counts).toMatchObject({ fetched: 6, otherIndustry: 1, unusable: 3, kept: 2 });
  });
  it('collapses the indoor and outdoor seating rows of one venue and numbers two venues at a property', () => {
    const { places, counts } = normaliseRows([row(), row(), row({ trading_name: 'Second' })]);
    expect(counts.sameVenue).toBe(1);
    expect(places.map((p: any) => p.id)).toEqual(['100-1', '100-2']);
  });
  it('splits the postcode from the address and rounds the point to 5 decimals', () => {
    const [p] = normaliseRows([row({ latitude: -37.8123456789 })]).places;
    expect(p).toMatchObject({ address: '1 Test Street MELBOURNE', postcode: '3000', lat: -37.81235 });
  });
});

describe('extraPlaces', () => {
  const grocer = (o: Record<string, unknown> = {}) => row({ trading_name: 'Test Grocer', industry_anzsic4_description: 'Supermarket and Grocery Stores', ...o });
  const seats = normaliseRows([row()]).places;
  it('keeps takeaway and food shops, numbering on from the seats venues at the property', () => {
    const { places } = extraPlaces([
      grocer(),
      grocer({ trading_name: 'Test Fruit', industry_anzsic4_description: 'Fruit and Vegetable Retailing', property_id: '101' }),
      grocer({ trading_name: 'Test Bread', industry_anzsic4_description: 'Bakery Product Manufacturing (Non-factory based)', property_id: '102' }),
      grocer({ trading_name: 'Test Butcher', industry_anzsic4_description: 'Fresh Meat, Fish and Poultry Retailing', property_id: '103' }),
      grocer({ trading_name: 'Seatless Cafe', industry_anzsic4_description: 'Cafes and Restaurants', property_id: '104' }),
    ], seats);
    expect(places.map((p: any) => [p.id, p.name, p.kind])).toEqual([['100-2', 'Test Grocer', 2], ['101-1', 'Test Fruit', 3], ['102-1', 'Test Bread', 4]]);
  });
  it('leaves out a venue the seats register has, a pet bakery, a bottle shop and an office address', () => {
    const { places, counts } = extraPlaces([
      grocer({ trading_name: 'Test Cafe', industry_anzsic4_description: 'Takeaway Food Services' }),
      grocer({ trading_name: 'Dog Pet Bakery', property_id: '101' }),
      grocer({ trading_name: "Dan Murphy's", property_id: '102' }),
      grocer({ trading_name: 'Upstairs Foods', business_address: 'Room 418, Level 4 37 Test Street MELBOURNE VIC 3000', property_id: '103' }),
    ], seats);
    expect(places).toEqual([]);
    expect(counts).toMatchObject({ notShopfront: 3, inSeats: 1 });
  });
  it('can read the liquor register it dedupes against', () => {
    expect(readLiquor().length).toBeGreaterThan(1000);
  });
  it('is fetched from the establishments dataset on the council host', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [] }) });
    await fetchRows(f as unknown as typeof fetch, { api: EXTRA_API, where: 'x' });
    const u = new URL(String(f.mock.calls[0][0]));
    expect(u.origin + u.pathname).toBe(EXTRA_API);
    expect(u.searchParams.get('where')).toBe('x');
  });
});

describe('dedupeAgainst', () => {
  const [p] = normaliseRows([row({ trading_name: 'Darac', latitude: -37.81, longitude: 144.96 })]).places;
  it('drops a like name within 50 m, naming what covers it', () => {
    const { kept, dropped } = dedupeAgainst([p], [{ name: 'Darac Cafe', lat: -37.81002, lng: 144.96, tier: 'overture' }]);
    expect(kept).toEqual([]);
    expect(dropped[0]).toMatchObject({ name: 'Darac', of: 'Darac Cafe', tier: 'overture' });
  });
  it('can be asked for a wider radius, for a register with looser points', () => {
    const near = [{ name: 'Darac', lat: -37.8117, lng: 144.96, tier: 'overture' }];
    expect(dedupeAgainst([p], near).kept).toHaveLength(1);
    expect(dedupeAgainst([p], near, 200).kept).toHaveLength(0);
  });
  it('keeps a like name over 50 m away and a different name nearby', () => {
    expect(dedupeAgainst([p], [{ name: 'Darac', lat: -37.8106, lng: 144.96, tier: 'checked' }]).kept).toHaveLength(1);
    expect(dedupeAgainst([p], [{ name: 'Someone Else', lat: -37.81, lng: 144.96, tier: 'checked' }]).kept).toHaveLength(1);
  });
});

describe('fetchRows', () => {
  it('pages 100 at a time on the council host only, asking for the seven fields', async () => {
    const page = (n: number) => ({ ok: true, json: async () => ({ results: Array.from({ length: n }, () => row()) }) });
    const f = vi.fn().mockResolvedValueOnce(page(100)).mockResolvedValueOnce(page(7));
    const rows = await fetchRows(f as unknown as typeof fetch);
    expect(rows).toHaveLength(107);
    const urls = f.mock.calls.map((c) => new URL(String(c[0])));
    expect(urls.every((u) => u.origin + u.pathname === API)).toBe(true);
    expect(urls[1].searchParams.get('offset')).toBe('100');
    expect(urls[0].searchParams.get('where')).toBe(`year(census_year)=${CENSUS_YEAR}`);
    expect(urls[0].searchParams.get('select')).toBe('trading_name,business_address,industry_anzsic4_description,longitude,latitude,census_year,property_id');
  });
  it('stops at 403 or 429 without retrying', async () => {
    const f = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    await expect(fetchRows(f as unknown as typeof fetch)).rejects.toThrow(/429/);
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('render and the shipped file', () => {
  it('writes one compact row per place', () => {
    const out = render(normaliseRows([row()]).places);
    expect(out).toContain('["100-1","Test Cafe","1 Test Street MELBOURNE","3000",-37.81,144.96,0]');
  });
  it('reads the checked and Overture lists the build dedupes against', () => {
    expect(readChecked().length).toBeGreaterThan(100);
    expect(readOverture().length).toBeGreaterThan(1000);
  });
});

describe('displayName', () => {
  const cases: [string, string][] = [
    ['LYNS KITCHEN', 'Lyns Kitchen'], ['BBQ KING', 'BBQ King'], ["PAIK'S BBQ", "Paik's BBQ"], ["CAFE ON O'CONNELL PTY LTD", "Cafe on O'Connell Pty Ltd"],
    ['HER CAFE PTY. LTD.', 'Her Cafe Pty. Ltd.'], ['KITCHEN OF THE KING', 'Kitchen of the King'], ['THE BUND FOOD CO', 'The Bund Food Co'],
    ['HATS AND TATTS CITY', 'Hats and Tatts City'], ['D MARCOS ESPRESSO BAR', 'D Marcos Espresso Bar'], ['OF MICE & MEN', 'Of Mice & Men'],
    ['KING HENRY VIII', 'King Henry VIII'], ['SOUTH-EAST GRILL', 'South-East Grill'], ['STREAT', 'Streat'],
    ['KFC', 'KFC'], ['CDMX', 'CDMX'], ['Darac', 'Darac'], ['Papa Giuseppe Pizza & Pasta', 'Papa Giuseppe Pizza & Pasta'], ['McDonalds', 'McDonalds'], ['1 2 3 CAFE', '1 2 3 Cafe'],
  ];
  it.each(cases)('%s -> %s', (raw, shown) => { expect(displayName(raw)).toBe(shown); });
  it('is applied by normaliseRows, and does not change which rows collapse', () => {
    const { places, counts } = normaliseRows([row({ trading_name: 'LYNS KITCHEN' }), row({ trading_name: 'Lyns Kitchen', property_id: '100' })]);
    expect(places.map((p: any) => p.name)).toEqual(['Lyns Kitchen']);
    expect(counts.sameVenue).toBe(1);
  });
  it('leaves the shipped file without all-capital multi-word names', async () => {
    const { REGISTER_ROWS } = await import('../packages/core/src/places/generated/register.generated');
    expect(REGISTER_ROWS.filter(([, n]) => /[A-Z]/.test(n) && !/[a-z]/.test(n) && n.includes(' ')).map((r) => r[1])).toEqual([]);
  });
});
