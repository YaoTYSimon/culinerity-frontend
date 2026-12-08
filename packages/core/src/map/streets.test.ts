import { describe, expect, it } from 'vitest';
import { projectPoint } from './project';
import { STREETS_MPP, decodeBase, decodeStreets, mainClassAt, metresPerPixel, roadPath, roadsIn, streetCellKeys, streetCellPath } from './streets';

const file = { v: 1, unit: 1e-5, names: ['Swan Street'], roads: [[2, 0, 50000, 68000, 100, 0, 0, 100], [5, -1, 0, 0, 10, 10]] };

describe('street files', () => {
  it('decodes steps from the south-west corner into map units, with a name and a bounding box', () => {
    const [swan, lane] = decodeStreets(file)!;
    expect(swan).toMatchObject({ cls: 2, name: 'Swan Street' });
    const start = projectPoint(-38.5 + 0.68, 144.5 + 0.5);
    expect(swan.pts[0]).toBeCloseTo(start.x, 6);
    expect(swan.pts[1]).toBeCloseTo(start.y, 6);
    expect(swan.pts).toHaveLength(6);
    expect(swan.box.minX).toBeCloseTo(swan.pts[0], 6);
    expect(swan.box.maxX).toBeCloseTo(swan.pts[4], 6);
    expect(lane.name).toBe('');
    expect(roadPath([swan])).toMatch(/^M[\d.]+ [\d.]+L([\d.]+ ){4}$/);
    expect(roadsIn([swan, lane], { x: swan.box.minX - 1, y: swan.box.minY - 1, w: 2, h: 2 })).toEqual([swan]);
  });

  it('answers null for anything else, so a fallback page is not drawn', () => {
    for (const bad of [null, 'x', {}, { v: 2, unit: 1, names: [], roads: [] }]) {
      expect(decodeStreets(bad)).toBeNull();
      expect(decodeBase(bad)).toBeNull();
    }
    expect(decodeBase(file)).toBeNull();
    expect(decodeBase({ ...file, suburbs: [['Richmond', 4900, 6800, 120]], cells: ['4_8'] })).toMatchObject({ suburbs: [{ name: 'Richmond', size: 120 }] });
  });

  it('names a square by its key alone', () => {
    expect(streetCellPath('4_8')).toBe('/map/streets/4_8.json');
  });

  it('asks for the squares that touch the window, and only those that exist', () => {
    // Squares are 0.1 by 0.08 degrees from the south-west corner of the map.
    const at = projectPoint(-38.5 + 0.08 * 8 + 0.04, 144.5 + 0.1 * 4 + 0.05);
    const all = new Set(Array.from({ length: 14 }, (_, x) => Array.from({ length: 15 }, (_, y) => `${x}_${y}`)).flat());
    expect(streetCellKeys({ x: at.x - 5, y: at.y - 5, w: 10, h: 10 }, all)).toEqual(['4_8']);
    expect(streetCellKeys({ x: at.x - 40, y: at.y - 40, w: 80, h: 80 }, all).sort()).toEqual(['3_7', '3_8', '3_9', '4_7', '4_8', '4_9', '5_7', '5_8', '5_9']);
    expect(streetCellKeys({ x: at.x - 5, y: at.y - 5, w: 10, h: 10 }, new Set())).toEqual([]);
  });

  it('draws fewer main roads from further away, and streets only close up', () => {
    expect([mainClassAt(300), mainClassAt(60), mainClassAt(20)]).toEqual([1, 2, 3]);
    // The opening view is at least 8 km across a phone: too far for local streets.
    expect(8000 / 342).toBeGreaterThan(STREETS_MPP);
    // About 8.13 map units are a kilometre.
    expect(metresPerPixel(8.13 / 1000)).toBeCloseTo(1, 1);
  });
});
