// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cellKey } from './lib/cells.mjs';
import { readCensus } from './build-places-register.mjs';
import { LIQUOR_DIR, RELEASE_FILE_URL, normaliseLicences, plausibleGeocode, releaseOf, renderFiles, tradingName } from './build-places-liquor.mjs';

// TEST DATA ONLY: invented rows in the shape of the Liquor Control Victoria sheet.
const HEADER = {
  A: 'Licence Number', B: 'Licensee', C: 'Trading As', D: 'Licence Category', G: 'Street Address', J: 'Suburb', K: 'Postcode',
  Q: 'Latitude', R: 'Longitude', S: 'Postal Address',
};
const row = (o: Record<string, string | undefined> = {}) => ({
  A: '1', B: 'TEST HOLDINGS PTY LTD', C: 'TEST CAFE', D: 'Restaurant and cafe Licence', G: '51D TEST STREET', J: 'RICHMOND', K: '3121',
  Q: '-37.82000000', R: '144.99000000', S: 'PO BOX 1', ...o,
}) as Record<string, string>;
const sheet = (...rows: Record<string, string>[]) => [{ A: 'Current Victorian Liquor Licences as of 30/09/2026' }, {}, HEADER, ...rows, {}];

describe('releaseOf', () => {
  it('reads the "as of" day from the title, and refuses a sheet without one', () => {
    expect(releaseOf(sheet())).toBe('2026-09-30');
    expect(() => releaseOf([{ A: 'Something else' }])).toThrow(/date/);
  });
});

describe('tradingName', () => {
  it.each([
    ['LYNS KITCHEN', 'Lyns Kitchen'],
    ['THE INDIAN (VIC)', 'The Indian'],
    ['MARTINI AND CO KNOX (SAME AS COMPANY NAME)', 'Martini and Co Knox'],
    ["MECHASIAFLAVOR PTY LTD T/A FIONA'S BAR", "Fiona's Bar"],
    ['LOVE HAPPY FAMILY PTY LTD TRADING AS LUCKY LANE', 'Lucky Lane'],
    ["MCKINNON'S PIZZA", "McKinnon's Pizza"],
    ['D.O.C. PIZZERIA', 'D.O.C. Pizzeria'],
    ['SHANGHAI STREET BURWOOD ONE; BLOSSOMS BURWOOD ONE;', 'Shanghai Street Burwood One'],
    ['CINNAMON INDIAN AND NEPALESE RESTAURANT CAFE AND B', 'Cinnamon Indian and Nepalese Restaurant Cafe'],
    ['FAT CHEF NEVER TRUST A SKINNY CHEF', 'Fat Chef Never Trust a Skinny Chef'],
  ])('%s -> %s', (raw, shown) => { expect(tradingName(raw)).toBe(shown); });
  it.each([
    'AFRG BUFFET PTY LTD', 'BALKAN GRILL RESERVOIR PTY.LTD', 'PTY MR. & MRS. P.', 'LOWE CORPORATION', 'THE TRUSTEE FOR FRANKSTON SMOKEHOUSE TRUST', 'YNCY UNIT TRUST',
    'EGIALIAN ASSOCIATION OF MELBOURNE & VICTORIA INC', 'SOMETHING P/L', 'WOODLEA BURGERS PTY LTD TRADING A BURGERLOVE WOODL', '', 'X',
  ])('%s is no trading name', (raw) => { expect(tradingName(raw)).toBeNull(); });
});

describe('normaliseLicences', () => {
  it('keeps only restaurant and cafe licences with a trading name and a point in the area', () => {
    const { places, counts } = normaliseLicences(sheet(
      row(),
      row({ A: '2', D: 'General Licence' }),
      row({ A: '3', D: 'On-Premises Licence' }),
      row({ A: '4', C: 'TEST PTY LTD' }),
      row({ A: '5', C: undefined }),
      row({ A: '6', C: 'NO POINT', Q: undefined }),
      row({ A: '7', C: 'BALLARAT CAFE', Q: '-37.56', R: '143.85' }),
      row({ A: '8', C: 'EJ\'S CATERING' }),
      row({ A: '9', B: 'KLAYWONG CHARNTRA', C: 'CHARNTRA' }),
      row({ A: '10', B: 'GOLD HOUSE CAFE', C: 'GOLD HOUSE CAFE' }),
    ));
    expect(places.map((p) => p.name)).toEqual(['Test Cafe', 'Gold House Cafe']);
    expect(counts).toMatchObject({ read: 10, otherLicence: 2, noTradingName: 2, noGeocode: 1, outsideArea: 1, notDining: 1, personalName: 1, kept: 2 });
  });
  it('takes only the register geocode, a street address with suburb, and never the licensee or postal address', () => {
    const [p] = normaliseLicences(sheet(row({ B: 'SMITH JANE', Q: '-37.123456789'.replace('-37.12', '-37.82') }))).places;
    expect(p).toEqual({ id: '1', name: 'Test Cafe', address: '51D Test Street RICHMOND', postcode: '3121', lat: -37.82346, lng: 144.99 });
    expect(JSON.stringify(p)).not.toMatch(/smith|jane|po box/i);
  });
  it('collapses two licences for one name at one address', () => {
    expect(normaliseLicences(sheet(row(), row({ A: '2' }))).counts).toMatchObject({ sameVenue: 1, kept: 1 });
  });
  it('stops when the sheet has lost a column it needs', () => {
    expect(() => normaliseLicences([{ A: 'x as of 30/09/2026' }, { A: 'Licence Number', C: 'Trading As' }])).toThrow(/column/);
  });
});

describe('plausibleGeocode', () => {
  const known = [{ postcode: '3121', lat: -37.82, lng: 144.99 }];
  const at = (id: string, postcode: string, lat: number) => ({ id, postcode, lat, lng: 144.99 });
  it('keeps a point near a known place of its own postcode and drops the rest, never moving a point', () => {
    const near = at('near', '3121', -37.825);
    const { kept, dropped } = plausibleGeocode([near, at('far', '3121', -37.58), at('other postcode', '3000', -37.82), at('unknown', '3741', -37.82)], known);
    expect(kept).toEqual([near]);
    expect(dropped.map((p) => p.id)).toEqual(['far', 'other postcode', 'unknown']);
  });
});

describe('renderFiles', () => {
  it('writes compact cell shards and a manifest naming the release, source and licence', () => {
    const { places } = normaliseLicences(sheet(row()));
    const files = renderFiles(places, '2026-09-30');
    const key = cellKey(-37.82, 144.99);
    const manifest = JSON.parse(files['manifest.json']);
    expect(manifest).toMatchObject({ release: '2026-09-30', count: 1, cells: { [key]: 1 }, source: RELEASE_FILE_URL });
    expect(manifest.licence).toContain('Creative Commons Attribution 4.0 International');
    expect(JSON.parse(files[`cells/${key}.json`])).toEqual({ release: '2026-09-30', places: [['1', 'Test Cafe', '51D Test Street RICHMOND', '3121', -37.82, 144.99]] });
  });
});

describe('the shipped liquor files', () => {
  const manifest = () => JSON.parse(readFileSync(`${LIQUOR_DIR}manifest.json`, 'utf8'));
  const rows = () => readdirSync(`${LIQUOR_DIR}cells`).flatMap((f) => (JSON.parse(readFileSync(`${LIQUOR_DIR}cells/${f}`, 'utf8')).places as unknown[][]).map((r) => ({ key: f.replace('.json', ''), r })));
  it('match their manifest, sit in their own cell and hold only name, address, postcode and point', () => {
    const m = manifest();
    const all = rows();
    expect(all.length).toBe(m.count);
    expect(all.length).toBeGreaterThan(1000);
    expect(Object.values(m.cells as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(m.count);
    for (const { key, r } of all) {
      expect(r).toHaveLength(6);
      expect(cellKey(r[4] as number, r[5] as number)).toBe(key);
      expect(String(r[1])).not.toMatch(/\bPTY\b|\bLTD\b|P\/L/i);
    }
    expect(new Set(all.map((x) => x.r[0])).size).toBe(all.length);
  });
  it('reads the census rows the build dedupes against', () => {
    expect(readCensus().length).toBeGreaterThan(1000);
    expect(readCensus()[0]).toMatchObject({ tier: 'census' });
  });
});
