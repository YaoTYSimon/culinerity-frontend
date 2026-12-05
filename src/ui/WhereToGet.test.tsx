import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cellKey, type RegisterPlace, type BulkManifest, type CellShard, type LocationProvider } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { WhereToGet } from './WhereToGet';

const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const RELEASE = '2026-10-21.0';
const sp = (id: string, name: string, kind: string, dLat: number) =>
  ({ id: `ovt-${id}`, name, kind, lat: CBD.lat + dLat, lng: CBD.lng, address: `${id} High St`, postcode: '3000', sourceDataset: 'meta', licence: 'CDLA-Permissive-2.0' });
const SHARD = {
  release: RELEASE,
  places: [
    sp('1', 'Coles Central', 'supermarket', 0.002),
    sp('2', 'Pigalle Grocer', 'supermarket', 0.0005),
    sp('3', 'IGA Express', 'supermarket', 0.003),
    sp('4', 'Nugget Shop', 'takeaway', 0.001),
    sp('5', "Domino's Pizza", 'takeaway', 0.0008),
    sp('6', 'House of Injera', 'cafe-restaurant', 0.0009),
  ],
} as unknown as CellShard;
const manifest: BulkManifest = { release: RELEASE, cells: {} };

const CENSUS: RegisterPlace[] = [
  { id: 'clue-1-1', name: 'Census Pizzeria', kind: 'takeaway', lat: CBD.lat + 0.004, lng: CBD.lng, address: '9 Census St MELBOURNE', postcode: '3000' },
  { id: 'clue-2-1', name: 'Census Noodles', kind: 'cafe-restaurant', lat: CBD.lat + 0.001, lng: CBD.lng, address: '1 Census St MELBOURNE', postcode: '3000' },
];

function mount(cravingId: string, register: RegisterPlace[] = [], today = '2026-11-03', cell = vi.fn(async (key: string) => (key === cellKey(CBD.lat, CBD.lng) ? SHARD : { release: RELEASE, places: [] }))) {
  const bulk: BulkSource = { manifest: async () => manifest, cell: () => cell };
  render(
    <LocationProviderContext.Provider value={provider}>
      <BulkSourceContext.Provider value={bulk}><WhereToGet cravingId={cravingId} today={today} register={register} /></BulkSourceContext.Provider>
    </LocationProviderContext.Provider>,
  );
  return cell;
}
const openIt = () => fireEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
const locate = async () => { await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); }); };

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe('WhereToGet council census group', () => {
  it('lists census places whose name fits the craving under their own heading, labelled as a census that may have closed, never as checked', async () => {
    mount('pizza', CENSUS);
    openIt();
    await locate();
    const h = await screen.findByRole('heading', { name: 'Council census 2024, may have closed' });
    const list = screen.getByRole('list', { name: h.textContent! });
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list).getByText('Census Pizzeria')).toBeInTheDocument();
    expect(within(list).getByRole('link', { name: 'Open Census Pizzeria in Maps' })).toBeInTheDocument();
    expect(screen.queryByText('Census Noodles')).toBeNull();
    // CC BY: the council is named wherever its places are shown.
    expect(screen.getByText('City of Melbourne, census 2024. Not checked by us.')).toBeInTheDocument();
    // The data year is shown next to the group, so a reader sees the true age whatever the read date.
    expect(h).toHaveTextContent('2024');
  });
  it('shows nothing for a shop-bought craving, and nothing once the register is a year old', async () => {
    mount('chocolate', CENSUS);
    openIt();
    await locate();
    expect(await screen.findByText('Coles Central')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Council census/ })).toBeNull();
    cleanup();
    mount('pizza', CENSUS, '2028-02-01');
    openIt();
    await locate();
    await screen.findByRole('heading', { name: 'Supermarkets' }).catch(() => null);
    expect(screen.queryByText('Census Pizzeria')).toBeNull();
  });
});

describe('WhereToGet', () => {
  it('is collapsed, loads nothing, and asks for a place only once opened', () => {
    const cell = mount('chicken-nuggets');
    const b = screen.getByRole('button', { name: 'Where to get it' });
    expect(b).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull();
    expect(cell).not.toHaveBeenCalled();
    openIt();
    expect(b).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Use my location' })).toBeInTheDocument();
    expect(screen.queryByText('Coles Central')).toBeNull();
  });

  it('after a location, lists branded supermarkets and takeaways labelled not checked, with distances', async () => {
    mount('chicken-nuggets');
    openIt();
    await locate();
    expect(await screen.findByText('Coles Central')).toBeInTheDocument();
    expect(screen.getByText('IGA Express')).toBeInTheDocument();
    expect(screen.queryByText('Pigalle Grocer')).toBeNull();
    expect(screen.getByText('Nugget Shop')).toBeInTheDocument();
    expect(screen.getByText('Not checked by us')).toBeInTheDocument();
    expect(screen.getAllByText(/\d+ m|km|under 100 m/).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Supermarkets' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Takeaway' })).toBeInTheDocument();
    expect(screen.queryByText(/\$\d/)).toBeNull();
  });

  it('shows no takeaway group for a shop-bought craving', async () => {
    mount('chocolate');
    openIt();
    await locate();
    expect(await screen.findByText('Coles Central')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Takeaway' })).toBeNull();
    expect(screen.queryByText('Nugget Shop')).toBeNull();
  });

  it('works from a typed suburb', async () => {
    mount('pizza');
    openIt();
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: 'Melbourne' } });
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use this' })); });
    const list = await screen.findByRole('list', { name: 'Supermarkets' });
    expect(within(list).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('lists only takeaways that fit the craving', async () => {
    mount('chicken-nuggets');
    openIt();
    await locate();
    expect(await screen.findByText('Nugget Shop')).toBeInTheDocument();
    expect(screen.queryByText("Domino's Pizza")).toBeNull();
    expect(screen.queryByText('House of Injera')).toBeNull();
  });

  it('shows no takeaway heading when nothing fits', async () => {
    mount('bubble-tea');
    openIt();
    await locate();
    expect(await screen.findByText('Coles Central')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Takeaway' })).toBeNull();
  });

  it('has one Show details toggle for the section, not one per row', async () => {
    mount('chicken-nuggets');
    openIt();
    await locate();
    expect(await screen.findByText('Coles Central')).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Details for/ })).toEqual([]);
    expect(screen.getAllByRole('link', { name: /^Open .* in Maps$/ }).length).toBeGreaterThan(1);
    expect(screen.getAllByText(/1 High St/)[0]).not.toBeVisible();
    const t = screen.getByRole('button', { name: 'Show details' });
    expect(t).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(t);
    expect(screen.getByRole('button', { name: 'Hide details' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByText(/1 High St/)[0]).toBeVisible();
  });
});
