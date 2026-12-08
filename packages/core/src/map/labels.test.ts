import { describe, expect, it } from 'vitest';
import { LABEL_PX, labelBoxes, labelWidth, layoutLabels, type Box, type MapLabel } from './labels';
import type { Road, Suburb } from './streets';

// One map unit is one screen pixel in these tests unless said otherwise.
const shown = { x: 0, y: 0, w: 400, h: 400 };
const suburb = (name: string, x: number, y: number, size = 10): Suburb => ({ name, x, y, size });
const road = (name: string, pts: number[], cls = 5): Road => {
  const xs = pts.filter((_, i) => i % 2 === 0);
  const ys = pts.filter((_, i) => i % 2 === 1);
  return { name, cls, pts, box: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) } };
};
const boxesOf = (l: MapLabel) => labelBoxes(l.x, l.y, labelWidth(l.kind, l.text), LABEL_PX[l.kind], l.angle);
const overlap = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const run = (input: Partial<Parameters<typeof layoutLabels>[0]>) => layoutLabels({ shown, px: 1, suburbs: [], roads: [], marks: [], ...input });

describe('map labels', () => {
  it('names a suburb at its centre, and moves it off a mark', () => {
    expect(run({ suburbs: [suburb('Richmond', 200, 200)] })).toMatchObject([{ text: 'Richmond', x: 200, y: 200, angle: 0 }]);
    const mark = { x: 200, y: 200, r: 16 };
    const [moved] = run({ suburbs: [suburb('Richmond', 200, 200)], marks: [mark] });
    expect(boxesOf(moved).some((b) => overlap(b, { x0: 184, y0: 184, x1: 216, y1: 216 }))).toBe(false);
  });

  it('keeps names off each other and off the buttons, bigger suburbs first', () => {
    const labels = run({ suburbs: [suburb('Small', 200, 200, 1), suburb('Big', 202, 200, 500), suburb('Corner', 380, 380)], boxes: [{ x0: 300, y0: 300, x1: 400, y1: 400 }] });
    expect(labels[0]).toMatchObject({ text: 'Big', x: 202, y: 200 });
    const boxes = labels.map(boxesOf);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(a.some((p) => b.some((q) => overlap(p, q)))).toBe(false)));
    labels.forEach((l) => expect(boxesOf(l).some((b) => overlap(b, { x0: 300, y0: 300, x1: 400, y1: 400 }))).toBe(false));
  });

  it('caps how many are shown, by the size of the screen', () => {
    const many = Array.from({ length: 100 }, (_, i) => suburb(`S${i}`, 30 + (i % 10) * 37, 30 + Math.floor(i / 10) * 37));
    const roads = Array.from({ length: 80 }, (_, i) => road(`Road ${i}`, [0, 5 * i, 400, 5 * i]));
    const labels = run({ suburbs: many, roads });
    expect(labels.filter((l) => l.kind === 'suburb').length).toBeLessThanOrEqual(10);
    expect(labels.filter((l) => l.kind === 'road').length).toBeLessThanOrEqual(18);
    expect(labels.filter((l) => l.kind === 'road').length).toBeGreaterThan(5);
  });

  it('keeps a constant screen size: the same layout at any zoom', () => {
    const near = layoutLabels({ shown: { x: 0, y: 0, w: 4, h: 4 }, px: 0.01, suburbs: [suburb('Richmond', 2, 2)], roads: [road('Swan Street', [0, 1, 4, 1])], marks: [] });
    expect(near.map((l) => l.text)).toEqual(['Richmond', 'Swan Street']);
    expect(near[0].x).toBeCloseTo(2);
  });

  it('lays a road name along the road, never upside down, once per name', () => {
    const labels = run({ roads: [road('Punt Road', [300, 380, 300, 20]), road('Punt Road', [300, 20, 300, 5]), road('Hill Street', [200, 200, 40, 40])] });
    expect(labels.map((l) => l.text)).toEqual(['Punt Road', 'Hill Street']);
    expect(Math.abs(labels[0].angle)).toBe(90);
    expect(labels[1].angle).toBeCloseTo(45);
  });

  it('does not name a road too short on screen to carry it, or one that is off screen, or unnamed', () => {
    expect(run({ roads: [road('Very Long Boulevard Name', [10, 10, 30, 10]), road('Far Road', [900, 10, 990, 10]), road('', [0, 200, 400, 200])] })).toEqual([]);
  });

  it('names a short court close up, where a name may run past its ends', () => {
    // 0.0005 units per pixel is about 6 cm per pixel.
    const px = 0.0005;
    const court = road('Rose Court', [0.05, 0.1, 0.07, 0.1]);
    expect(layoutLabels({ shown: { x: 0, y: 0, w: 400 * px, h: 400 * px }, px, suburbs: [], roads: [court], marks: [] })).toHaveLength(1);
  });

  it('uses the visible part of a long road, and nothing without a size', () => {
    const [l] = run({ roads: [road('Hume Highway', [-5000, 200, 200, 200], 1)] });
    expect(l.x).toBeCloseTo(100);
    expect(layoutLabels({ shown, px: 0, suburbs: [suburb('A', 1, 1)], roads: [], marks: [] })).toEqual([]);
  });
});
