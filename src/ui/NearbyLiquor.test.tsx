import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockPlaceSource, cellKey, type LiquorRow, type LocationProvider, type RegisterPlace } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';
import { WhereToGet } from './WhereToGet';

// TEST DATA ONLY: invented places.
const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const RELEASE = '2026-09-30';
const row = (i: number, name: string): LiquorRow => [String(i), name, `${i} Licence Street MELBOURNE`, '3000', CBD.lat + i * 0.0001, CBD.lng];
const ROWS: LiquorRow[] = [row(1, 'Test Halal Kitchen'), row(2, 'KFC Test'), row(3, 'Test Pizza House')];
const CENSUS: RegisterPlace[] = [{ id: 'clue-1-1', name: 'Census Pizza', kind: 'cafe-restaurant', lat: CBD.lat, lng: CBD.lng, address: '9 Census St MELBOURNE', postcode: '3000' }];

const source = (rows: LiquorRow[] | null, cell?: (key: string) => Promise<{ release: string; places: LiquorRow[] }>): BulkSource => ({
  manifest: async () => null,
  cell: () => async () => ({ release: 'x', places: [] }),
  liquor: {
    manifest: async () => (rows === null ? null : { release: RELEASE, cells: { [cellKey(CBD.lat, CBD.lng)]: 1 } }),
    cell: () => cell ?? (async (key) => ({ release: RELEASE, places: key === cellKey(CBD.lat, CBD.lng) ? rows ?? [] : [] })),
  },
});

async function open(bulk: BulkSource = source(ROWS), today = '2026-12-10', register: RegisterPlace[] = CENSUS) {
  const services = { ...createServices(), places: new MockPlaceSource() };
  render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={bulk}><Nearby today={today} register={register} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await screen.findByText(/starter list/i);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
}
const tier = () => screen.findByTestId('liquor-tier');
const names = (el: HTMLElement) => within(el).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
const openFilters = () => fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));

afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

describe('Nearby liquor licence tier', () => {
  it('is its own dated tier after the census, never called checked, with its source and no price guess', async () => {
    await open();
    const t = await tier();
    expect(within(t).getByRole('heading', { level: 2, name: /^Liquor licence register 30 Sept? 2026, may have closed$/ })).toBeInTheDocument();
    expect(within(t).getByText('Hours and prices not checked')).toBeInTheDocument();
    expect(within(t).getByText(/Liquor Control Victoria, liquor licences by location, 30 Sept? 2026, CC BY 4\.0/)).toBeInTheDocument();
    expect(within(t).queryByText(/^Checked by us$/)).toBeNull();
    expect(within(t).queryByText('Mid-range')).toBeNull();
    expect(within(t).getAllByText('Price not known')).toHaveLength(2);
    expect(within(t).getByText('Chain')).toBeInTheDocument();
    expect(within(t).getByText('Says halal in its name, not checked')).toBeInTheDocument();
    expect(screen.getByTestId('register-tier').compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'By source' }));
    expect(screen.getByText('3 in the liquor licence register, may have closed')).toBeInTheDocument();
  });

  it('puts the address and the credit behind Details', async () => {
    await open();
    const first = within(await tier()).getAllByRole('listitem')[0];
    fireEvent.click(within(first).getByRole('button', { name: /^Details for / }));
    expect(within(first).getByText('1 Licence Street MELBOURNE · 3000')).toBeVisible();
    expect(within(first).getByText(/^Liquor Control Victoria, register dated 30 Sept? 2026\. Not checked by us\.$/)).toBeVisible();
  });

  it('follows the Price, Diet, Type and Checked filters', async () => {
    await open();
    await tier();
    openFilters();
    const pill = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
    pill('Price not known');
    expect(names(await tier())).toEqual(['Test Halal Kitchen', 'Test Pizza House']);
    pill('Price not known');
    pill('Halal');
    expect(names(await tier())).toEqual(['Test Halal Kitchen']);
    pill('Halal');
    pill('Markets');
    expect(screen.queryByTestId('liquor-tier')).toBeNull();
    pill('Markets');
    pill('Checked by us only');
    expect(screen.queryByTestId('liquor-tier')).toBeNull();
  });

  it('sorts cheapest first inside its own section', async () => {
    await open();
    await tier();
    fireEvent.click(screen.getByRole('radio', { name: 'Cheapest first' }));
    expect(names(await tier())).toEqual(['KFC Test', 'Test Halal Kitchen', 'Test Pizza House']);
  });

  it('draws its places on the map as register marks and names the register in the key and for a tapped dot', async () => {
    await open();
    await tier();
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    for (let i = 0; i < 12 && document.querySelector('[data-dot="cluster"]'); i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const dots = document.querySelectorAll('[data-dot="register"]');
    expect(dots).toHaveLength(4);
    const legend = screen.getByRole('list', { name: 'Key to the dots' });
    expect(legend.textContent).toMatch(/Council census 2024, may have closed/);
    expect(legend.textContent).toMatch(/Liquor licence register 30 Sept? 2026, may have closed/);
    fireEvent.click(document.querySelector('[data-dot="register"][data-price="chain"]')!);
    expect(screen.getByText('KFC Test').closest('p')!.textContent).toMatch(/Liquor licence register/);
  });

  it('says it may be out of date after 6 months and is gone after 12', async () => {
    await open(source(ROWS), '2027-04-10');
    expect(within(await tier()).getByText('This list may be out of date.')).toBeInTheDocument();
  });
  it('is absent once the register is over 12 months old, and when it is not published', async () => {
    await open(source(ROWS), '2027-10-10');
    expect(screen.queryByTestId('liquor-tier')).toBeNull();
  });
  it('stays silent when not published', async () => {
    await open(source(null));
    expect(screen.queryByTestId('liquor-tier')).toBeNull();
    expect(screen.queryByText(/liquor/i)).toBeNull();
  });
  it('says so when cells fail to load', async () => {
    await open(source([], async () => { throw new Error('offline'); }));
    expect(within(await tier()).getByText('Some places could not load. Try again later.')).toBeInTheDocument();
  });
});

describe('Liquor licence tier goes through the same pills and clustering as every list', () => {
  const pills = () => screen.getByRole('group', { name: 'Filter by price' });
  const pill = (name: RegExp) => within(pills()).getByRole('button', { name });

  it('is counted by the price pills', async () => {
    await open(source(ROWS), '2026-12-10', []);
    await tier();
    expect(pill(/^Chain/)).toHaveAccessibleName('Chain, 1 place');
    expect(pill(/^Price not known/)).toHaveAccessibleName(/^Price not known, \d+ places$/);
    const unknown = Number(pill(/^Price not known/).getAttribute('aria-label')!.match(/\d+/)![0]);
    // The same page without the register: exactly its two unpriced places fewer.
    cleanup();
    await open(source(null), '2026-12-10', []);
    expect(pill(/^Chain/)).toHaveAccessibleName('Chain, 0 places');
    expect(pill(/^Price not known/)).toHaveAccessibleName(new RegExp(`^Price not known, ${unknown - 2} places?$`));
  });

  it('is hidden by the price pills', async () => {
    await open(source(ROWS), '2026-12-10', []);
    await tier();
    fireEvent.click(pill(/^Chain/));
    expect(names(await tier())).toEqual(['KFC Test']);
    fireEvent.click(pill(/^Chain/));
    fireEvent.click(pill(/^Food support/));
    expect(screen.queryByTestId('liquor-tier')).toBeNull();
    fireEvent.click(pill(/^All$/));
    expect(names(await tier())).toHaveLength(3);
  });

  it('follows Diet All as well as Any', async () => {
    await open(source([...ROWS, row(4, 'Test Halal Vegan Table')]), '2026-12-10', []);
    await tier();
    openFilters();
    const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
    check('Halal');
    check('Vegan');
    expect(names(await tier())).toEqual(['Test Halal Kitchen', 'Test Halal Vegan Table']);
    fireEvent.click(screen.getByRole('radio', { name: 'All' }));
    expect(names(await tier())).toEqual(['Test Halal Vegan Table']);
  });

  it('starts its paging again for a new filter or sort', async () => {
    await open(source(Array.from({ length: 15 }, (_, i) => row(i + 1, `Test Table ${String(i + 1).padStart(2, '0')}`))), '2026-12-10', []);
    const t = await tier();
    const more = () => fireEvent.click(within(t).getByRole('button', { name: 'Show more' }));
    more();
    expect(names(t)).toHaveLength(15);
    fireEvent.click(screen.getByRole('radio', { name: 'Cheapest first' }));
    expect(names(t)).toHaveLength(12);
    more();
    fireEvent.click(pill(/^Price not known/));
    expect(names(t)).toHaveLength(12);
  });

  it('is clustered on the map, and the bubble counts it', async () => {
    const tight = Array.from({ length: 6 }, (_, i): LiquorRow => [String(i + 1), `Test Table ${i + 1}`, 'x MELBOURNE', '3000', CBD.lat + 0.004, CBD.lng + 0.004 + i * 0.00001]);
    await open(source(tight), '2026-12-10', []);
    await tier();
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    // Only the register has places with no known price this close to that point.
    fireEvent.click(pill(/^Price not known/));
    const bubbles = document.querySelectorAll('[data-dot="cluster"]');
    expect(bubbles).toHaveLength(1);
    expect(bubbles[0]).toHaveAttribute('data-count', '6');
    expect(bubbles[0]).toHaveAccessibleName(/^6 places here, cheapest group: Price not known, nearest .+\. Zoom in$/);
    expect(document.querySelectorAll('[data-dot="register"]')).toHaveLength(0);
    for (let i = 0; i < 12 && document.querySelector('[data-dot="cluster"]'); i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(document.querySelectorAll('[data-dot="register"]')).toHaveLength(6);
  });
});

describe('Where to get it, liquor licence register', () => {
  async function where(cravingId: string, cell = vi.fn(async (key: string) => ({ release: RELEASE, places: key === cellKey(CBD.lat, CBD.lng) ? ROWS : [] }))) {
    render(
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={source(ROWS, cell)}><WhereToGet cravingId={cravingId} today="2026-12-10" register={CENSUS} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    return cell;
  }
  it('lists names that fit the craving under their own register heading', async () => {
    await where('pizza');
    const heading = await screen.findByRole('heading', { name: /^Liquor licence register .* may have closed$/ });
    const group = heading.parentElement!;
    expect(within(group).getByText('Test Pizza House')).toBeInTheDocument();
    expect(within(group).queryByText('Test Halal Kitchen')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Council census 2024, may have closed' })).toBeInTheDocument();
  });
  it('asks for no liquor cell for a shop-bought craving', async () => {
    const cell = await where('chocolate');
    expect(cell).not.toHaveBeenCalled();
  });
});
