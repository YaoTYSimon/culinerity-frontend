import { describe, expect, it } from 'vitest';
import type { PriceGroup } from '../places/priceGroup';
import { clusterDots, youLabelSpot } from './cluster';
import type { MapDot } from './view';
import { MIN_ZOOM_WIDTH, zoomToDots } from './view';

const dot = (id: string, group: PriceGroup, metres = 1): MapDot => ({
  id, checked: false, tier: 'unchecked', name: id, address: '', lat: -37.8, lng: 144.9, metres, price: { group, evidence: 'none' },
});
const at = (x: number, y: number, d: MapDot) => ({ x, y, dot: d });

describe('clusterDots', () => {
  it('puts marks in one grid cell into a bubble that names the cheapest known group', () => {
    const { clusters, singles } = clusterDots([at(1, 1, dot('a', 'unknown', 9)), at(2, 2, dot('b', 'mid', 5)), at(3, 3, dot('c', 'budget', 7)), at(200, 200, dot('d', 'mid'))], 10, 9);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]).toMatchObject({ x: 2, y: 2, cheapest: 'budget', metres: 5 });
    expect(clusters[0].dots.map((d) => d.id)).toEqual(['a', 'b', 'c']);
    expect(singles.map((s) => s.dot.id)).toEqual(['d']);
  });
  it('never puts food support in a bubble, nor a mark asked to stay alone', () => {
    const { clusters, singles } = clusterDots([at(1, 1, dot('free', 'support')), at(1, 1, dot('picked', 'mid')), at(1, 1, dot('a', 'mid')), at(1, 1, dot('b', 'mid'))], 10, 9, 'picked');
    expect(clusters[0].dots.map((d) => d.id)).toEqual(['a', 'b']);
    expect(singles.map((s) => s.dot.id).sort()).toEqual(['free', 'picked']);
  });
  it('a bubble absorbs anything nearer than the gap, across cells, so bubbles never overlap; every mark is counted once', () => {
    const many = Array.from({ length: 400 }, (_, i) => at((i * 37) % 101, (i * 53) % 97, dot(`p${i}`, 'mid')));
    const { clusters, singles } = clusterDots(many, 12, 11);
    expect(clusters.reduce((n, c) => n + c.dots.length, 0) + singles.length).toBe(400);
    for (const [i, a] of clusters.entries()) {
      for (const b of [...clusters.slice(i + 1), ...singles]) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(11);
    }
  });
  it('moves a bubble aside so food support (or you) on top does not cover its number', () => {
    const marks = [at(5, 5, dot('free', 'support')), at(5, 5, dot('a', 'mid')), at(5, 5, dot('b', 'mid')), at(105, 105, dot('c', 'mid')), at(105, 105, dot('d', 'mid'))];
    const { clusters } = clusterDots(marks, 10, 9, undefined, [{ x: 104, y: 105 }]);
    expect(Math.hypot(clusters[0].x - 5, clusters[0].y - 5)).toBeCloseTo(9 * 0.6);
    expect(Math.hypot(clusters[1].x - 104, clusters[1].y - 105)).toBeCloseTo(9 * 0.6);
  });
  it('leaves two marks in neighbouring cells alone', () => {
    expect(clusterDots([at(9, 1, dot('a', 'mid')), at(11, 1, dot('b', 'mid'))], 10, 9).clusters).toEqual([]);
  });
});

describe('zoomToDots', () => {
  const vb = { x: 0, y: 0, w: 400, h: 435 };
  it('at least halves the frame and never goes under the closest zoom', () => {
    expect(zoomToDots(vb, [{ lat: -37.8, lng: 144.96 }, { lat: -37.9, lng: 145.1 }]).w).toBeLessThanOrEqual(200);
    expect(zoomToDots(vb, [{ lat: -37.8, lng: 144.96 }, { lat: -37.8, lng: 144.96 }]).w).toBe(MIN_ZOOM_WIDTH);
  });
});

describe('youLabelSpot', () => {
  const at = { x: 100, y: 100 };
  const view = { x: 0, y: 0, w: 200, h: 200 };
  const spot = (covered: { x: number; y: number; r: number }[], v = view) => youLabelSpot(at, 10, 30, 12, covered, v);

  it('goes under your marker when nothing is there', () => {
    expect(spot([])).toEqual({ x: 100, y: 116 });
  });

  it('goes above when a bubble is under you, so the number stays readable', () => {
    expect(spot([{ x: 100, y: 126, r: 16 }])).toEqual({ x: 100, y: 84 });
  });

  it('goes beside you when there are marks above and below', () => {
    expect(spot([{ x: 100, y: 126, r: 16 }, { x: 100, y: 74, r: 16 }])).toEqual({ x: 125, y: 100 });
    expect(spot([{ x: 100, y: 126, r: 16 }, { x: 100, y: 74, r: 16 }, { x: 126, y: 100, r: 10 }])).toEqual({ x: 75, y: 100 });
  });

  it('goes off a corner when all four sides are taken', () => {
    const sides = [{ x: 100, y: 132, r: 12 }, { x: 100, y: 68, r: 12 }, { x: 140, y: 100, r: 6 }, { x: 60, y: 100, r: 6 }];
    expect(spot(sides)).toEqual({ x: expect.closeTo(122), y: expect.closeTo(87) });
  });

  it('takes the least covered place when none is free', () => {
    expect(spot([{ x: 160, y: 100, r: 100 }])).toEqual({ x: 75, y: 100 });
  });

  it('stays inside the view, and gives nothing when no place is inside', () => {
    expect(spot([], { x: 0, y: 0, w: 200, h: 118 })).toEqual({ x: 100, y: 84 });
    expect(spot([], { x: 90, y: 90, w: 20, h: 20 })).toBeNull();
  });
});
