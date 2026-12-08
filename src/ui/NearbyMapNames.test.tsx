import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MIN_ZOOM_WIDTH, projectPoint, type BaseMap, type MapDot, type Road } from '@culinerity/core';
import { MapDataContext } from '../location/MapDataContext';
import type { MapDataSource } from '../location/mapDataSource';
import { NearbyMap } from './NearbyMap';

const CBD = { lat: -37.8136, lng: 144.9631 };
const at = projectPoint(CBD.lat, CBD.lng);
const road = (name: string, cls: number, dy: number, half: number): Road => ({
  name, cls, pts: [at.x - half, at.y + dy, at.x + half, at.y + dy],
  box: { minX: at.x - half, maxX: at.x + half, minY: at.y + dy, maxY: at.y + dy },
});
const base: BaseMap = {
  roads: [road('Swan Street', 2, 6, 60)],
  suburbs: [{ name: 'Richmond', size: 100, x: at.x + 12, y: at.y - 14 }],
  cells: new Set(['4_8']),
};
const source = (over: Partial<MapDataSource> = {}) => ({
  base: vi.fn(async () => base),
  streets: vi.fn(async () => [road('Swan Street', 2, 6, 60), road('Rose Court', 5, -1.5, 3)]),
  ...over,
});
const dot: MapDot = { id: 'a', checked: true, tier: 'checked', name: 'Place A', address: '1 Test Street', lat: CBD.lat + 0.002, lng: CBD.lng, metres: 200, price: { group: 'mid' } as unknown as MapDot['price'] };

async function open(data: MapDataSource) {
  render(
    <MapDataContext.Provider value={data}>
      <NearbyMap dots={[dot]} origin={CBD} frame={[dot]} registerNames={{}} registerSources={{}} onShowInList={() => {}} />
    </MapDataContext.Provider>,
  );
  await act(async () => {});
}
const zoomIn = async (times: number) => { for (let i = 0; i < times; i++) await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zoom in' })); }); };
const map = () => screen.getByRole('img', { name: /places? near you/ });
const viewBox = () => map().getAttribute('viewBox')!.split(' ').map(Number);
const names = () => [...document.querySelectorAll('[data-testid="map-names"] text')].map((t) => t.textContent);
const credits = () => within(screen.getByRole('list', { name: 'Map data credits' }));

afterEach(cleanup);

describe('names and roads on the map', () => {
  it('opens with suburb and main road names, hidden from screen readers, and reads no street square', async () => {
    const data = source();
    await open(data);
    expect(names()).toEqual(['Richmond', 'Swan Street']);
    for (const id of ['map-names', 'map-roads']) {
      expect(screen.getByTestId(id)).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByTestId(id)).toHaveAttribute('pointer-events', 'none');
    }
    expect(data.streets).not.toHaveBeenCalled();
    expect(credits().getByText(/Vicmap Transport.*Australian Bureau of Statistics/)).toBeInTheDocument();
  });

  it('reads the square once zoomed in, and names its streets at a constant size', async () => {
    const data = source();
    await open(data);
    const size = () => Number(document.querySelector('[data-testid="map-names"] text[data-name="road"]')!.getAttribute('font-size')) / viewBox()[2];
    const before = size();
    await zoomIn(3);
    expect(data.streets).toHaveBeenCalledWith('4_8');
    expect(names()).toContain('Rose Court');
    expect(size()).toBeCloseTo(before, 8);
  });

  it('zooms to the closest view with the button and the + key, where streets are still drawn', async () => {
    await open(source());
    await zoomIn(10);
    expect(viewBox()[2]).toBe(MIN_ZOOM_WIDTH);
    expect(screen.getByTestId('map-roads').querySelector('path')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    for (let i = 0; i < 20; i++) fireEvent.keyDown(screen.getByRole('button', { name: 'Zoom in' }), { key: '+' });
    expect(viewBox()[2]).toBe(MIN_ZOOM_WIDTH);
  });

  it('still works when the files cannot be read: outline and marks, no names, no road credit', async () => {
    await open(source({ base: async () => null }));
    expect(names()).toEqual([]);
    expect(screen.getByRole('button', { name: /^Place A/ })).toBeInTheDocument();
    expect(credits().queryByText(/Vicmap Transport/)).toBeNull();
  });

  it('keeps the main roads when a street square cannot be read', async () => {
    await open(source({ streets: async () => null }));
    await zoomIn(2);
    expect(screen.getByTestId('map-roads').querySelector('path')).not.toBeNull();
    expect(names()).toContain('Swan Street');
  });
});

describe('touch', () => {
  const box = () => map().parentElement!;
  const finger = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', pointerId: number, clientX: number, clientY = 100) =>
    fireEvent[type](box(), { pointerId, clientX, clientY, isPrimary: pointerId === 1, pointerType: 'touch' });

  it('pinches to zoom in and out, and a lifted finger leaves the other dragging', async () => {
    await open(source());
    box().getBoundingClientRect = () => ({ left: 0, top: 0, width: 360, height: 391 }) as DOMRect;
    const start = viewBox()[2];
    finger('pointerDown', 1, 100);
    finger('pointerDown', 2, 200);
    finger('pointerMove', 2, 300);
    expect(viewBox()[2]).toBeCloseTo(start / 2, 1);
    finger('pointerMove', 2, 150);
    expect(viewBox()[2]).toBeCloseTo(start * 2, 1);
    finger('pointerUp', 2, 150);
    const [x, , w] = viewBox();
    finger('pointerMove', 1, 60);
    expect(viewBox()[2]).toBe(w);
    expect(viewBox()[0]).toBeGreaterThan(x);
    finger('pointerUp', 1, 60);
  });

  it('keeps two-finger movement for the map and leaves one finger to scroll the page', async () => {
    await open(source());
    const move = (fingers: number) => {
      const e = new Event('touchmove', { cancelable: true, bubbles: true });
      Object.defineProperty(e, 'touches', { value: { length: fingers } });
      box().dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(move(1)).toBe(false);
    expect(move(2)).toBe(true);
    expect(box().className).toContain('touch-pan-y');
  });
});
