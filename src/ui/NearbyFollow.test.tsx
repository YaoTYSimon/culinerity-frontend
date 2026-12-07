import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cellKey, type BulkManifest, type CellShard, type LocationProvider, type LocationResult, type Place, type PlaceSource } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const START = { lat: -37.8136, lng: 144.9631 };
/** About 111 m of latitude per 0.001. */
const north = (deg: number) => ({ ok: true as const, lat: START.lat + deg, lng: START.lng });
const mk = (i: number): Place => ({
  id: `p${i}`, name: `Place ${String(i).padStart(2, '0')}`, kind: 'market', lat: START.lat + 0.001 * (i + 1), lng: START.lng, address: '1 Test Street', suburb: 'Testville',
  priceBand: 'mid', priceBasis: 'typical', fit: ['fresh'], access: 'open', sourceId: 't', verification: 'primary', checked: '2026-10-01',
});
const places: PlaceSource = { sources: async () => [], list: async () => Array.from({ length: 20 }, (_, i) => mk(i)) };
const RELEASE = '2026-10-21.0';

function setup(watchable = true) {
  let emit: (r: LocationResult) => void = () => {};
  const stop = vi.fn();
  const watch = vi.fn((on: (r: LocationResult) => void) => { emit = on; return stop; });
  const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...START }), ...(watchable ? { watch } : {}) };
  const cell = vi.fn(async (key: string) => ({
    release: RELEASE,
    places: key === cellKey(START.lat, START.lng) ? Array.from({ length: 20 }, (_, i) => ({ id: `ovt-${i}`, name: `Bulk ${i}`, kind: 'bakery', lat: START.lat - 0.0005 * i, lng: START.lng, address: 'x', sourceDataset: 'meta', licence: 'CC0-1.0' })) : [],
  }) as unknown as CellShard);
  const bulk: BulkSource = { manifest: async () => ({ release: RELEASE, cells: {} }) as BulkManifest, cell: () => cell };
  const view = render(
    <ServicesProvider services={{ ...createServices(), places }}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={bulk}><Nearby today="2026-11-03" register={[]} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  return { view, watch, stop, cell, emit: (r: LocationResult) => act(() => emit(r)) };
}
async function open(watchable = true) {
  const s = setup(watchable);
  await screen.findByText(/^Use your location/);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
  await screen.findByText('Bulk 0');
  return s;
}
const show = (mode: 'List' | 'Map') => fireEvent.click(screen.getByRole('radio', { name: mode }));
const follow = () => { show('Map'); fireEvent.click(screen.getByRole('button', { name: 'Follow me' })); };
const first = () => within(screen.getByRole('list', { name: 'Places near you' })).getAllByRole('heading')[0].textContent;
const youY = () => Number(document.querySelector('[data-testid="map-you"] circle')!.getAttribute('cy'));
const hide = (state: 'hidden' | 'visible') => {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
};

afterEach(() => { cleanup(); Reflect.deleteProperty(document, 'visibilityState'); localStorage.clear(); });

describe('Follow me', () => {
  it('is opt-in: nothing watches until the round button on the map is pressed', async () => {
    const s = await open();
    expect(screen.queryByRole('button', { name: 'Follow me' })).toBeNull();
    show('Map');
    expect(screen.getByRole('button', { name: 'Follow me' }).className).toMatch(/size-11/);
    expect(s.watch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Follow me' }));
    expect(s.watch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Stop following' })).toBeInTheDocument();
    expect(screen.getByText('Finding you…')).toBeInTheDocument();
  });

  it('moves You and re-ranks the list, only after about 50 m', async () => {
    const s = await open();
    follow();
    s.emit(north(0));
    expect(screen.getByText(/^Following you\./)).toHaveTextContent('Your location stays on this device.');
    const at = youY();
    s.emit(north(0.0003)); // about 33 m
    expect(youY()).toBe(at);
    s.emit(north(0.01));
    expect(youY()).toBeLessThan(at);
    show('List');
    expect(first()).toBe('Place 09');
    s.emit(north(0.005));
    expect(first()).toBe('Place 04');
  });

  it('keeps focus and the pages already opened while the list re-ranks', async () => {
    const s = await open();
    follow();
    s.emit(north(0));
    show('List');
    fireEvent.click(screen.getAllByRole('button', { name: 'Show more' })[0]);
    const count = () => within(screen.getByRole('list', { name: 'Places near you' })).getAllByRole('heading').length;
    const bulkCount = () => within(screen.getByRole('list', { name: 'Not checked by us places near you' })).getAllByRole('heading').length;
    fireEvent.click(screen.getAllByRole('button', { name: 'Show more' }).at(-1)!);
    expect([count(), bulkCount()]).toEqual([20, 20]);
    const details = screen.getByRole('button', { name: 'Details for Place 05' });
    details.focus();
    s.emit(north(0.006));
    expect(details).toHaveFocus();
    expect([count(), bulkCount()]).toEqual([20, 20]);
  });

  it('makes no request while following, however far you go, and says when the wider list is behind you', async () => {
    const s = await open();
    const asked = s.cell.mock.calls.length;
    follow();
    s.emit(north(0));
    expect(screen.queryByText(/not loaded for here/)).toBeNull();
    s.emit(north(0.05));
    expect(screen.getByText(/not loaded for here/)).toHaveTextContent('The not-checked places and the liquor register are not loaded for here.');
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await act(async () => {});
    expect(s.cell.mock.calls.length).toBe(asked);
  });

  it('Stop ends it, keeps the last position and ignores anything later', async () => {
    const s = await open();
    follow();
    s.emit(north(0.01));
    const at = youY();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(s.stop).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/^Following you\./)).toBeNull();
    expect(screen.getByRole('button', { name: 'Follow me' })).toBeInTheDocument();
    s.emit(north(0.02));
    expect(youY()).toBe(at);
  });

  it('stops when the tab is hidden and does not restart by itself', async () => {
    const s = await open();
    follow();
    s.emit(north(0));
    hide('hidden');
    expect(s.stop).toHaveBeenCalledTimes(1);
    hide('visible');
    expect(s.watch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Follow me' })).toBeInTheDocument();
  });

  it('stops when leaving Nearby', async () => {
    const s = await open();
    follow();
    s.view.unmount();
    expect(s.stop).toHaveBeenCalledTimes(1);
  });

  it('stops and forgets the followed position when another starting point is chosen', async () => {
    const s = await open();
    follow();
    s.emit(north(0.01));
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: 'Footscray' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    expect(s.stop).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/^Following you\./)).toBeNull();
    expect(screen.getByText('from the middle of Footscray')).toBeInTheDocument();
  });

  it('says it kindly when permission is refused, and the list stays', async () => {
    const s = await open();
    follow();
    s.emit({ ok: false, reason: 'denied' });
    expect(s.stop).toHaveBeenCalled();
    expect(screen.getByText("Location is off for this site, so we can't follow you. Your list still works.")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Follow me' })).toBeInTheDocument();
    show('List');
    expect(first()).toBe('Place 00');
  });

  it('has no button where the platform cannot watch', async () => {
    await open(false);
    show('Map');
    expect(screen.queryByRole('button', { name: 'Follow me' })).toBeNull();
  });
});
