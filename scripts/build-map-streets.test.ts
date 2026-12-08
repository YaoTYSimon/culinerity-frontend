// @vitest-environment node
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { MAP_BOUNDS, STREET_CELL, decodeBase, decodeStreets } from '@culinerity/core';
import { BOUNDS, CELL, OUT_DIR, buildStreetData, encodeLine, joinLines, roadName, simplify, splitByCell, suburbRows } from './build-map-streets.mjs';

const feature = (label: string, class_code: number, path: number[][], extra: object = {}) => ({
  attributes: { ezi_road_name_label: label, class_code, feature_type_code: 'road', road_status: 'O', ...extra }, geometry: { paths: [path] },
});
const gazetteer = { suburbs: [{ n: 'Richmond', s: ['A', 0, 0, 'B', 0, 0] }] };

describe('build-map-streets', () => {
  it('uses the same box and squares as the app', () => {
    expect(BOUNDS).toEqual(MAP_BOUNDS);
    expect(CELL).toEqual(STREET_CELL);
  });

  it('tidies names', () => {
    expect(roadName('Mccrae  Road')).toBe('McCrae Road');
    expect(roadName("O'shannassy Street")).toBe("O'Shannassy Street");
    expect(roadName('Bourke Street Ml')).toBe('Bourke Street Mall');
    expect(roadName('Boundary Road W')).toBe('Boundary Road West');
    expect(roadName('Unnamed')).toBe('');
    expect(roadName('Princes In - Mcgregor Ramp Of')).toBe('');
    expect(roadName(null)).toBe('');
  });

  it('joins pieces end to end, but not through a junction of three', () => {
    expect(joinLines([[[1, 1], [2, 1]], [[3, 1], [2, 1]]])).toHaveLength(1);
    expect(joinLines([[[1, 1], [2, 1]], [[2, 1], [3, 1]], [[2, 1], [2, 2]]])).toHaveLength(3);
  });

  it('simplifies within the tolerance and drops lines that collapse', () => {
    expect(simplify([[145, -37.8], [145.001, -37.800001], [145.002, -37.8]], 2)).toHaveLength(2);
    expect(simplify([[145, -37.8], [145.001, -37.801], [145.002, -37.8]], 2)).toHaveLength(3);
    expect(encodeLine([[145, -37.8], [145.000001, -37.8]], 1e-4)).toBeNull();
  });

  it('cuts a line at the square edge, so a street file holds only its own square', () => {
    const pieces = splitByCell([[144.95, -37.83], [145.05, -37.83]]);
    expect([...pieces.keys()]).toEqual(['4_8', '5_8']);
    expect(pieces.get('4_8')![0].at(-1)![0]).toBeCloseTo(145, 6);
    expect(pieces.get('5_8')![0][0][0]).toBeCloseTo(145, 6);
    expect([...splitByCell([[143, -37.8], [143.1, -37.8]]).keys()]).toEqual([]);
  });

  it('puts main roads in the base file, every open road in its square, and leaves the rest out', () => {
    const { base, streets } = buildStreetData(
      [
        feature('Swan Street', 2, [[144.99, -37.825], [144.995, -37.825]]),
        feature('Rose Court', 5, [[144.99, -37.826], [144.991, -37.826]]),
        feature('Proposed Road', 5, [[144.99, -37.827], [144.991, -37.827]], { road_status: 'P' }),
        feature('Bush Track', 7, [[144.99, -37.828], [144.991, -37.828]]),
      ],
      [{ name: 'Richmond', lat: -37.823, lng: 144.998 }, { name: 'Elsewhere', lat: -36, lng: 144 }],
      gazetteer,
    );
    expect(base.cells).toEqual(['4_8']);
    expect(decodeBase(base)!.roads.map((r) => r.name)).toEqual(['Swan Street']);
    expect(decodeStreets(streets['4_8'])!.map((r) => r.name)).toEqual(['Swan Street', 'Rose Court']);
    expect(base.suburbs).toEqual([['Richmond', 4980, 6770, 2]]);
  });

  it('orders suburbs by their streets and drops a bracketed state', () => {
    const rows = suburbRows([{ name: 'Hillside (Vic.)', lat: -37.7, lng: 144.7 }, { name: 'Richmond', lat: -37.8, lng: 145 }], gazetteer);
    expect(rows.map((r) => r[0])).toEqual(['Richmond', 'Hillside']);
  });
});

describe('the committed map files', () => {
  const size = (f: string) => statSync(join(OUT_DIR, f)).size;
  const base = JSON.parse(readFileSync(join(OUT_DIR, 'base.json'), 'utf8'));
  const squares = readdirSync(join(OUT_DIR, 'streets'));

  it('credit both sources, with licence and accessed date', () => {
    for (const k of ['roads', 'suburbs']) expect(base.source[k]).toMatchObject({ licence: 'CC BY 4.0', accessed: expect.stringMatching(/^\d{4}-\d\d-\d\d$/) });
  });

  it('list exactly the squares that are there', () => {
    expect(squares.sort()).toEqual(base.cells.map((c: string) => `${c}.json`).sort());
    expect(base.cells.every((c: string) => existsSync(join(OUT_DIR, 'streets', `${c}.json`)))).toBe(true);
  });

  it('stay small: the base file under 200 kB and each square under 150 kB gzipped', () => {
    expect(gzipSync(readFileSync(join(OUT_DIR, 'base.json'))).length).toBeLessThan(200_000);
    for (const f of squares) {
      expect(size(`streets/${f}`)).toBeLessThan(1_000_000);
      expect(gzipSync(readFileSync(join(OUT_DIR, 'streets', f))).length, f).toBeLessThan(150_000);
    }
  });

  it('read back: named main roads, suburbs and streets', () => {
    const decoded = decodeBase(base)!;
    expect(decoded.suburbs.map((s) => s.name)).toEqual(expect.arrayContaining(['Melbourne', 'Footscray', 'Dandenong']));
    expect(decoded.roads.some((r) => r.name === 'Swanston Street' || r.name === 'Hoddle Street')).toBe(true);
    const cbd = decodeStreets(JSON.parse(readFileSync(join(OUT_DIR, 'streets', '4_8.json'), 'utf8')))!;
    expect(cbd.map((r) => r.name)).toEqual(expect.arrayContaining(['Little Bourke Street']));
  });
});
