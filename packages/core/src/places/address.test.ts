import { describe, expect, it } from 'vitest';
import { matchAddress, isGazetteer, type Gazetteer } from './address';
import type { CentroidTable } from './centroid';

const U = 1e4;
const S = (lat: number, lng: number) => [Math.round(lat * U), Math.round(lng * U)] as [number, number];
const street = (a: [number, number], name: string, lat: number, lng: number) => [name, Math.round(lat * U) - a[0], Math.round(lng * U) - a[1]];

const fitz = S(-37.8, 144.98);
const kilda = S(-37.86, 144.98);
const coll = S(-37.77, 144.99);
const GAZ: Gazetteer = {
  v: 1,
  unit: U,
  source: { publisher: 'x', title: 'x', url: 'https://x', licence: 'x', accessed: '2026-12-02' },
  suburbs: [
    { n: 'Fitzroy', p: '3065', a: fitz, s: [...street(fitz, 'Brunswick Street', -37.8, 144.98), ...street(fitz, 'Smith Street', -37.805, 144.983), ...street(fitz, 'Napier Street', -37.798, 144.981)] },
    { n: 'Collingwood', p: '3066', a: coll, s: [...street(coll, 'Smith Street', -37.7995, 144.9835), ...street(coll, 'Wellington Street', -37.8, 144.99)] },
    { n: 'St Kilda', p: '3182', a: kilda, s: [...street(kilda, 'St Kilda Road', -37.86, 144.98), ...street(kilda, 'Fitzroy Street', -37.861, 144.977), ...street(kilda, 'Acland Street', -37.868, 144.978)] },
    { n: 'Melbourne', p: '3000', a: S(-37.81, 144.96), s: [...street(S(-37.81, 144.96), 'Collins Street', -37.815, 144.96), ...street(S(-37.81, 144.96), 'Collins Street West', -37.817, 144.955)] },
  ],
};
const CENTROIDS: CentroidTable = {
  source: { publisher: 'x', title: 'x', url: 'https://x', licence: 'x', accessed: 'x' },
  suburbs: [
    { name: 'Fitzroy', lat: -37.8, lng: 144.979 },
    { name: 'Fitzroy North', lat: -37.78, lng: 144.98 },
    { name: 'Collingwood', lat: -37.8, lng: 144.99 },
    { name: 'St Kilda', lat: -37.86, lng: 144.98 },
    { name: 'Richmond', lat: -37.82, lng: 144.998 },
  ],
  postcodes: [{ code: '3065', lat: -37.8, lng: 144.98, label: 'postcode 3065' }, { code: '3121', lat: -37.82, lng: 145.0, label: 'postcode 3121' }],
};
const m = (t: string, g: Gazetteer | null = GAZ) => matchAddress(t, g, CENTROIDS);
const labels = (t: string, g: Gazetteer | null = GAZ) => m(t, g).matches.map((x) => x.label);

describe('matchAddress', () => {
  it('finds a street in a suburb at street precision, never house level', () => {
    const r = m('12 Smith St, Fitzroy');
    expect(r.streetNotFound).toBe(false);
    expect(r.matches[0]).toMatchObject({ label: 'Smith Street, Fitzroy', precision: 'street' });
    expect(r.matches[0].lat).toBeCloseTo(-37.805, 3);
    expect(r.matches[0].lng).toBeCloseTo(144.983, 3);
  });

  it('reads street type abbreviations, case and accents', () => {
    for (const t of ['12 smith street fitzroy', 'SMITH ST FITZROY', '12 Smíth St Fitzroy VIC 3065', 'Smith St, Fitzroy 3065']) {
      expect(labels(t)[0]).toBe('Smith Street, Fitzroy');
    }
    expect(labels('Collins St Melbourne')[0]).toBe('Collins Street, Melbourne');
    expect(labels('4 Wellington Street, Collingwood')[0]).toBe('Wellington Street, Collingwood');
  });

  it('ignores unit and flat prefixes and house number ranges', () => {
    for (const t of ['3/12 Smith St, Fitzroy', 'Unit 3, 12 Smith St Fitzroy', 'flat 2 12-14 Smith St Fitzroy', '3 / 12a Smith Street Fitzroy']) {
      expect(labels(t)[0]).toBe('Smith Street, Fitzroy');
    }
  });

  it('keeps Saint apart from Street', () => {
    expect(labels('St Kilda Rd, St Kilda')[0]).toBe('St Kilda Road, St Kilda');
    expect(labels('Fitzroy St, St Kilda')[0]).toBe('Fitzroy Street, St Kilda');
    expect(labels('Acland St St Kilda')[0]).toBe('Acland Street, St Kilda');
  });

  it('without a suburb lists every suburb with that street, at most five', () => {
    expect(labels('Smith Street')).toEqual(['Smith Street, Collingwood', 'Smith Street, Fitzroy']);
    expect(labels('Smith')).toContain('Smith Street, Fitzroy');
    expect(m('Smith Street').matches.every((x) => x.precision === 'street')).toBe(true);
  });

  it('uses the postcode to choose between suburbs', () => {
    expect(labels('Smith St 3066')).toEqual(['Smith Street, Collingwood']);
    expect(labels('Smith St 3065')).toEqual(['Smith Street, Fitzroy']);
  });

  it('a postcode alone is postcode precision', () => {
    expect(m('3065').matches).toEqual([{ label: 'postcode 3065', lat: -37.8, lng: 144.98, precision: 'postcode' }]);
  });

  it('a suburb alone is suburb precision', () => {
    expect(m('Richmond').matches[0]).toMatchObject({ label: 'Richmond', precision: 'suburb' });
  });

  it('when the street is not found it falls back to the suburb and says so', () => {
    const r = m('12 Nowhere Rd, Collingwood');
    expect(r.streetNotFound).toBe(true);
    expect(r.matches).toEqual([expect.objectContaining({ label: 'Collingwood', precision: 'suburb' })]);
  });

  it('when street data is not loaded it still uses the suburb and says so', () => {
    const r = m('12 Smith St, Fitzroy', null);
    expect(r.streetNotFound).toBe(true);
    expect(r.matches[0]).toMatchObject({ label: 'Fitzroy', precision: 'suburb' });
    expect(m('Richmond', null).matches[0].label).toBe('Richmond');
    expect(m('12 Smith St 3121', null).matches[0].precision).toBe('postcode');
  });

  it('accepts one typo only when unambiguous', () => {
    expect(labels('Smyth Street Fitzroy')).toEqual(['Smith Street, Fitzroy']);
    expect(labels('Brunswik St Fitzroy')).toEqual(['Brunswick Street, Fitzroy']);
    // Two edits away: not guessed.
    expect(m('Smoth Strt Fitzroy').streetNotFound).toBe(true);
    // Ambiguous: Napier and Napper would both be one edit away.
    const amb: Gazetteer = { ...GAZ, suburbs: [{ n: 'Fitzroy', p: '3065', a: fitz, s: [...street(fitz, 'Napier Street', -37.8, 144.98), ...street(fitz, 'Napper Street', -37.8, 144.98)] }] };
    expect(m('Napxer St Fitzroy', amb).streetNotFound).toBe(true);
  });

  it('completes a partly typed suburb or street', () => {
    expect(labels('Smith St Fitz')[0]).toBe('Smith Street, Fitzroy');
    expect(labels('Brunswick Str')).toContain('Brunswick Street, Fitzroy');
  });

  it('does not match street names inside a different suburb', () => {
    expect(labels('Brunswick St Collingwood')).toEqual(['Collingwood']);
  });

  it('returns nothing for empty, junk or non-text', () => {
    expect(m('').matches).toEqual([]);
    expect(m('   ').matches).toEqual([]);
    expect(m('???').matches).toEqual([]);
    expect(m('zzzz qqqq').matches).toEqual([]);
    expect(() => matchAddress(undefined as unknown as string, GAZ, CENTROIDS)).not.toThrow();
  });

  it('is capped at five candidates', () => {
    const big: Gazetteer = { ...GAZ, suburbs: Array.from({ length: 9 }, (_, i) => ({ n: `Place${i}`, p: '3000', a: fitz, s: [...street(fitz, 'Smith Street', -37.8, 144.98)] })) };
    expect(m('Smith Street', big).matches).toHaveLength(5);
  });

  it('prefers Collins Street over its longer sibling', () => {
    expect(labels('Collins Street Melbourne')[0]).toBe('Collins Street, Melbourne');
    expect(labels('Collins St West Melbourne')[0]).toBe('Collins Street West, Melbourne');
  });
});

describe('isGazetteer', () => {
  it('accepts the shape and rejects others', () => {
    expect(isGazetteer(GAZ)).toBe(true);
    expect(isGazetteer(null)).toBe(false);
    expect(isGazetteer({ v: 2, suburbs: [] })).toBe(false);
    expect(isGazetteer({ v: 1, unit: 1e4, suburbs: [{ n: 'x', p: '1', a: [1, 2], s: ['a', 1] }] })).toBe(false);
  });
});
