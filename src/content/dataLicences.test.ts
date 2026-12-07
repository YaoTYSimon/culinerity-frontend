import { describe, expect, it } from 'vitest';
import { buildDataLicences } from './dataLicences';

const DATA_LICENCES = buildDataLicences(null);

describe('data licences', () => {
  it('gives every entry an id, label, text and https url', () => {
    expect(DATA_LICENCES.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    for (const l of DATA_LICENCES) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(l.label.trim()).not.toBe('');
      expect(l.text.trim()).not.toBe('');
      expect(l.url).toMatch(/^https:\/\//);
    }
  });
  it('credits Overture Maps Foundation and links the CDLA-Permissive-2.0 text', () => {
    const o = DATA_LICENCES.find((l) => l.id === 'overture');
    expect(o?.text).toContain('Overture Maps Foundation, overturemaps.org');
    const c = DATA_LICENCES.find((l) => l.id === 'cdla-permissive-2.0');
    expect(c?.url).toBe('https://cdla.dev/permissive-2-0/');
  });
  it('names the release once one is pinned, and says so plainly until then', () => {
    expect(buildDataLicences('2026-09-17.0').find((l) => l.id === 'overture')?.text).toContain('release 2026-09-17.0');
    expect(DATA_LICENCES.find((l) => l.id === 'overture')?.text).toMatch(/release is named here when/i);
  });
  it('credits the Vicmap map outline under CC BY 4.0 with a checked date', () => {
    const v = DATA_LICENCES.find((l) => l.id === 'vicmap-lga');
    expect(v?.text).toContain('Vicmap Admin');
    expect(v?.text).toContain('State of Victoria');
    expect(v?.text).toContain('CC BY 4.0');
    expect(v?.text).toContain('22 November 2026');
  });
  it('credits Vicmap Address for the street list under CC BY 4.0 with a checked date', () => {
    const v = DATA_LICENCES.find((l) => l.id === 'vicmap-address');
    expect(v?.text).toContain('Vicmap Address');
    expect(v?.text).toContain('State of Victoria');
    expect(v?.text).toContain('CC BY 4.0');
    expect(v?.text).toContain('2 December 2026');
  });
  it('credits City of Melbourne for the council census register under CC BY 4.0 with the wording and a checked date', () => {
    const c = DATA_LICENCES.find((l) => l.id === 'clue-register');
    expect(c?.text).toContain('City of Melbourne');
    expect(c?.text).toContain('"CC BY"');
    expect(c?.text).toContain('creativecommons.org/licenses/by/4.0/legalcode');
    expect(c?.text).toContain('8 December 2026');
    expect(c?.text).toContain('Business establishments location and industry classification');
    expect(c?.text).toMatch(/not checked by us/i);
    expect(c?.url).toBe('https://data.melbourne.vic.gov.au/explore/dataset/cafes-and-restaurants-with-seating-capacity/information/');
  });
  it('credits Liquor Control Victoria for the liquor licence register with the wording, the changes and a checked date', () => {
    const l = DATA_LICENCES.find((x) => x.id === 'liquor-register');
    expect(l?.text).toContain('Liquor Control Victoria');
    expect(l?.text).toContain('"Creative Commons Attribution 4.0 International"');
    expect(l?.text).toContain('creativecommons.org/licenses/by/4.0/');
    expect(l?.text).toContain('30 September 2026');
    expect(l?.text).toContain('7 December 2026');
    expect(l?.text).toMatch(/we changed it/i);
    expect(l?.text).toMatch(/not checked by us/i);
    expect(l?.url).toBe('https://discover.data.vic.gov.au/dataset/victorian-liquor-licences-by-location');
  });
  it('credits City of Casey for the food relief list with both licence labels, the link and a checked date', () => {
    const c = DATA_LICENCES.find((l) => l.id === 'casey-food-relief');
    expect(c?.text).toContain('City of Casey');
    expect(c?.text).toContain('"CC BY 3"');
    expect(c?.text).toContain('"other-open"');
    expect(c?.text).toContain('creativecommons.org/licenses/by/3.0/');
    expect(c?.text).toContain('8 December 2026');
    expect(c?.url).toBe('https://data.casey.vic.gov.au/explore/dataset/emergency-food-relief-groups/information/');
  });
  it('has no Foursquare, OpenStreetMap or ODbL entry', () => {
    const all = JSON.stringify(DATA_LICENCES);
    expect(all).not.toMatch(/foursquare|openstreetmap|odbl/i);
  });
});
