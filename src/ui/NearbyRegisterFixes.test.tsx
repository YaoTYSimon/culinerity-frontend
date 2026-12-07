import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { cellKey, type RegisterPlace, type BulkManifest, type CellShard, type LocationProvider, type Place, type PlaceSource } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const RELEASE = '2026-10-21.0';

const places = (n: number): PlaceSource => ({
  sources: async () => [],
  list: async () => Array.from({ length: n }, (_, i): Place => ({
    id: `p${i}`, name: `Place ${String(i).padStart(2, '0')}`, kind: 'market', lat: CBD.lat + 0.003 + i * 0.0006, lng: CBD.lng,
    address: '1 Test Street', suburb: 'Testville', priceBand: 'mid', priceBasis: 'typical', fit: i % 2 ? ['meals'] : ['fresh'],
    access: 'open', sourceId: 'test', verification: 'primary', checked: '2026-01-01',
  })),
});
const shard = (count: number) => ({
  release: RELEASE,
  places: Array.from({ length: count }, (_, i) => ({
    id: `ovt-${i}`, name: `Bulk ${i}`, kind: 'bakery', lat: CBD.lat - 0.002 - i * 0.0004, lng: CBD.lng,
    address: `${i} High St`, postcode: '3000', sourceDataset: 'meta', licence: 'CDLA-Permissive-2.0',
  })),
}) as unknown as CellShard;
const bulkSource = (count: number | null): BulkSource => ({
  manifest: async () => (count === null ? null : ({ release: RELEASE, cells: {} } as BulkManifest)),
  cell: () => async (key) => (key === cellKey(CBD.lat, CBD.lng) ? shard(count ?? 0) : { release: RELEASE, places: [] }),
});

const census = (n: number, same = false): RegisterPlace[] => Array.from({ length: n }, (_, i) => ({
  id: `clue-${i}-1`, name: `Census ${i}`, kind: i % 2 ? 'takeaway' : 'cafe-restaurant', lat: CBD.lat + 0.004 + (same ? 0 : i * 0.0005), lng: CBD.lng + 0.001,
  address: `${i} Census St MELBOURNE`, postcode: '3000',
}));

async function open(opts: { n?: number; bulk?: number | null; typed?: string; empty?: boolean; noPosition?: boolean; register?: RegisterPlace[]; today?: string } = {}) {
  const services = { ...createServices(), places: places(opts.empty ? 0 : (opts.n ?? 5)) };
  render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={bulkSource(opts.bulk === undefined ? null : opts.bulk)}><Nearby today={opts.today ?? "2026-11-03"} register={opts.register ?? []} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await screen.findByText(/^Use your location/);
  if (opts.typed) {
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: opts.typed } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
  } else if (!opts.noPosition) {
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
  }
}
const toMap = async () => { fireEvent.click(screen.getByRole('radio', { name: 'Map' })); return screen.findByRole('img', { name: /places near you/ }); };

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

const OLD = '2027-06-20';
const countLine = () => screen.queryByTestId('place-count')?.textContent;

describe('map mode staleness note', () => {
  it('says the lists may be out of date in map mode, as in list mode, when the register is old', async () => {
    await open({ n: 2, register: census(3), today: OLD });
    expect(screen.getByText('This list may be out of date.')).toBeInTheDocument();
    await toMap();
    expect(screen.getByText('This list may be out of date.')).toBeInTheDocument();
  });
  it('says it once when both tiers are old, and not at all when both are fresh', async () => {
    await open({ n: 2, bulk: 2, register: census(3), today: OLD });
    await toMap();
    expect(screen.getAllByText('This list may be out of date.')).toHaveLength(1);
    cleanup();
    await open({ n: 2, bulk: 2, register: census(3), today: '2026-12-10' });
    await toMap();
    expect(screen.queryByText('This list may be out of date.')).toBeNull();
  });
  it('says it for an old not-checked list alone', async () => {
    await open({ n: 2, bulk: 2, register: [], today: OLD });
    await toMap();
    expect(screen.getByText('This list may be out of date.')).toBeInTheDocument();
  });
});

describe('count line', () => {
  it('is a short total, with the counts by source folded away', async () => {
    await open({ n: 2, bulk: 3, register: census(4) });
    await waitFor(() => expect(countLine()).toBe('9 places'));
    const more = screen.getByRole('button', { name: 'By source' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('4 in the council census, may have closed')).toBeNull();
    fireEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(within(screen.getByRole('list', { name: 'By source' })).getAllByRole('listitem').map((li) => li.textContent))
      .toEqual(['2 checked by us', '3 not checked by us', '4 in the council census, may have closed']);
  });
  it('has no breakdown when there is only the checked list', async () => {
    await open({ n: 2, register: [] });
    await waitFor(() => expect(countLine()).toBe('2 places'));
    expect(screen.queryByRole('button', { name: 'By source' })).toBeNull();
  });
});

describe('Show more resets', () => {
  const tierItems = (id: string) => within(screen.getByTestId(id)).getAllByRole('listitem').length;
  const toggleType = () => { fireEvent.click(screen.getByRole('button', { name: /^Filters/ })); fireEvent.click(screen.getByRole('checkbox', { name: 'Cafes and takeaway' })); };
  it('register list goes back to 12 when a filter changes', async () => {
    await open({ n: 2, register: census(30) });
    const tier = await screen.findByTestId('register-tier');
    fireEvent.click(within(tier).getByRole('button', { name: 'Show more' }));
    expect(tierItems('register-tier')).toBe(24);
    toggleType();
    await waitFor(() => expect(tierItems('register-tier')).toBe(12));
  });
  it('register list goes back to 12 when the origin changes', async () => {
    await open({ n: 2, register: census(30) });
    fireEvent.click(within(await screen.findByTestId('register-tier')).getByRole('button', { name: 'Show more' }));
    expect(tierItems('register-tier')).toBe(24);
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: 'Southbank' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    await waitFor(() => expect(within(screen.getByTestId('register-tier')).getAllByRole('listitem').length).toBeLessThanOrEqual(12));
  });
  it('not-checked list goes back to 12 when a filter changes', async () => {
    await open({ n: 2, bulk: 30, register: [] });
    const rows = () => within(screen.getByRole('list', { name: 'Not checked by us places near you' })).getAllByRole('listitem').length;
    await screen.findByRole('list', { name: 'Not checked by us places near you' });
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(rows()).toBe(24);
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Grocers' }));
    await waitFor(() => expect(rows()).toBe(12));
  });
});
