import { describe, expect, it } from 'vitest';
import { placeData } from '../places/source';
import { ACCESS_KINDS, councilAnchor, coreViewBox, councilAt, councilLabel, countByCouncil, heatStep, pathRings, rankAccess } from './access';
import { MAP_COUNCILS } from './outline.generated';
import { COUNCIL_POPULATION } from './population.generated';

describe('pathRings', () => {
  it('reads absolute M and relative l into absolute rings', () => {
    expect(pathRings('M10 10l 5 0 0 5-5 0z M0 0l 1 0 0 1z')).toEqual([
      [[10, 10], [15, 10], [15, 15], [10, 15]],
      [[0, 0], [1, 0], [1, 1]],
    ]);
  });
});

describe('councilAt', () => {
  it('puts well-known points in the right council', () => {
    expect(councilAt(-37.8136, 144.9631)).toBe('MELBOURNE');
    expect(councilAt(-38.1433, 145.1228)).toBe('FRANKSTON');
    expect(councilAt(-37.9101, 145.1362)).toBe('MONASH');
  });
  it('returns null outside Greater Melbourne and for bad input', () => {
    expect(councilAt(-36.0, 144.0)).toBeNull();
    expect(councilAt(Number.NaN, 144.9)).toBeNull();
    expect(councilAt(-37.5, 143.0)).toBeNull();
  });
});

describe('countByCouncil', () => {
  const at = (lat: number, lng: number, kind: 'grocer' | 'takeaway' | 'food-relief') => ({ lat, lng, kind });
  it('counts only access kinds and lists every core council', () => {
    const rows = countByCouncil([at(-37.8136, 144.9631, 'grocer'), at(-37.81, 144.96, 'food-relief'), at(-37.81, 144.96, 'takeaway'), at(-36, 144, 'grocer')], { MELBOURNE: 100000 });
    expect(rows.length).toBe(new Set(MAP_COUNCILS.filter((c) => c.core).map((c) => c.name)).size);
    const m = rows.find((r) => r.name === 'MELBOURNE')!;
    expect(m.count).toBe(2);
    expect(m.per10k).toBeCloseTo(0.2);
    expect(rows.find((r) => r.name === 'YARRA')!.count).toBe(0);
    expect(rows.find((r) => r.name === 'YARRA')!.per10k).toBeNull();
    expect(rows.reduce((s, r) => s + r.count, 0)).toBe(2);
  });
  it('excludes takeaways, cafes and restaurants', () => {
    expect(ACCESS_KINDS).not.toContain('takeaway');
    expect(ACCESS_KINDS).not.toContain('cafe-restaurant');
  });
  it('places nearly all of the real checked places in a council', () => {
    const rows = countByCouncil(placeData.places, COUNCIL_POPULATION);
    const wanted = placeData.places.filter((p) => ACCESS_KINDS.includes(p.kind)).length;
    const counted = rows.reduce((s, r) => s + r.count, 0);
    expect(counted).toBeGreaterThan(wanted * 0.9);
    expect(counted).toBeLessThanOrEqual(wanted);
  });
});

describe('population', () => {
  it('has a figure for every core council', () => {
    for (const c of MAP_COUNCILS.filter((x) => x.core)) expect(COUNCIL_POPULATION[c.name], c.name).toBeGreaterThan(10000);
  });
});

describe('rankAccess and heatStep', () => {
  const rows = [
    { name: 'A', count: 2, residents: 10000, per10k: 2 },
    { name: 'B', count: 5, residents: 100000, per10k: 0.5 },
    { name: 'C', count: 0, residents: null, per10k: null },
  ];
  it('ranks by the measure, missing last', () => {
    expect(rankAccess(rows, 'count').map((r) => r.name)).toEqual(['B', 'A', 'C']);
    expect(rankAccess(rows, 'per10k').map((r) => r.name)).toEqual(['A', 'B', 'C']);
  });
  it('keeps zero at step 0 and the top value at the top step', () => {
    expect(heatStep(0, 10)).toBe(0);
    expect(heatStep(null, 10)).toBe(0);
    expect(heatStep(10, 10)).toBe(4);
    expect(heatStep(0.1, 10)).toBe(1);
    expect(heatStep(5, 10)).toBe(2);
  });
  it('labels names for display', () => {
    expect(councilLabel('GLEN EIRA')).toBe('Glen Eira');
    expect(councilLabel('MERRI-BEK')).toBe('Merri-bek');
  });
});

describe('councilAnchor and coreViewBox', () => {
  it('anchors each core council inside the core box', () => {
    const vb = coreViewBox();
    for (const c of MAP_COUNCILS.filter((x) => x.core)) {
      const a = councilAnchor(c.name)!;
      expect(a.x).toBeGreaterThan(vb.x);
      expect(a.x).toBeLessThan(vb.x + vb.w);
      expect(a.y).toBeGreaterThan(vb.y);
      expect(a.y).toBeLessThan(vb.y + vb.h);
    }
    expect(councilAnchor('NOWHERE')).toBeNull();
  });
});
