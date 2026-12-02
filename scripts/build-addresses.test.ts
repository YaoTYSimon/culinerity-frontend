// @vitest-environment node
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { isGazetteer, matchAddress } from '@culinerity/core';
import { OUT_PATH, WIRE_CAP, buildGazetteer, validateGazetteer } from './build-addresses.mjs';

const row = (road_name: string, road_type: string, locality_name: string, postcode: string, y: number, x: number, road_suffix: string | null = null) => ({
  attributes: { road_name, road_type, road_suffix, locality_name, postcode }, geometry: { x, y },
});

describe('build-addresses', () => {
  it('averages the sampled points of a street in a suburb and keeps one entry for it', () => {
    const g = buildGazetteer([
      row('SMITH', 'STREET', 'FITZROY', '3065', -37.8, 144.98),
      row('SMITH', 'STREET', 'FITZROY', '3065', -37.81, 144.984),
      row('SMITH', 'STREET', 'COLLINGWOOD', '3066', -37.79, 144.99),
      row('COLLINS', 'STREET', 'MELBOURNE', '3000', -37.815, 144.96, 'W'),
    ]);
    expect(validateGazetteer(g)).toEqual([]);
    const f = g.suburbs.find((s: any) => s.n === 'Fitzroy');
    expect(f.s).toHaveLength(3);
    expect(f.s[0]).toBe('Smith Street');
    expect((f.a[0] + f.s[1]) / g.unit).toBeCloseTo(-37.805, 2);
    expect(g.suburbs.find((s: any) => s.n === 'Melbourne').s[0]).toBe('Collins Street West');
  });
  it('drops rows outside Greater Melbourne or without a street, and title-cases names', () => {
    const g = buildGazetteer([row('GEELONG', 'ROAD', 'ADELAIDE', '5000', -34.9, 138.6), row("O'CONNELL", 'STREET', 'ST KILDA', '3182', -37.86, 144.98), { attributes: {}, geometry: { x: 144.9, y: -37.8 } }]);
    expect(g.suburbs.map((s: any) => s.n)).toEqual(['St Kilda']);
    expect(g.suburbs[0].s[0]).toBe("O'Connell Street");
  });
  it('rejects a broken table', () => {
    const g = buildGazetteer([row('A', 'STREET', 'B', '3000', -37.8, 144.9)]);
    expect(validateGazetteer({ ...g, source: { ...g.source, licence: '' } }).join()).toMatch(/licence/);
    expect(validateGazetteer({ ...g, suburbs: [{ ...g.suburbs[0], s: ['x', 1] }] }).join()).toMatch(/threes/);
  });
  it('the committed file is valid, records its source and stays small', () => {
    const text = readFileSync(OUT_PATH, 'utf8');
    const g = JSON.parse(text);
    expect(validateGazetteer(g)).toEqual([]);
    expect(g.source).toMatchObject({ licence: 'CC BY 4.0', title: 'Vicmap Address' });
    expect(g.suburbs.length).toBeGreaterThan(500);
    expect(gzipSync(text).length).toBeLessThan(600 * 1024);
    expect(WIRE_CAP).toBeLessThanOrEqual(15 * 1024 * 1024);
  });
  it('finds well-known streets in the committed file at street precision', () => {
    const g = JSON.parse(readFileSync(OUT_PATH, 'utf8'));
    expect(isGazetteer(g)).toBe(true);
    for (const [text, label] of [['12 Smith St, Fitzroy', 'Smith Street, Fitzroy'], ['Chapel St Prahran', 'Chapel Street, Prahran'], ['Lygon Street Carlton', 'Lygon Street, Carlton'], ['Acland St St Kilda', 'Acland Street, St Kilda']]) {
      expect(matchAddress(text, g).matches[0], text).toMatchObject({ label, precision: 'street' });
    }
    const r = matchAddress('Smith Street Fitzroy', g).matches[0];
    expect(r.lat).toBeGreaterThan(-37.82);
    expect(r.lat).toBeLessThan(-37.79);
    expect(r.lng).toBeGreaterThan(144.97);
    expect(r.lng).toBeLessThan(145.0);
  });
});
