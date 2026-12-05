import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockPlaceSource, type LocationProvider } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const NO_BULK: BulkSource = { manifest: async () => null, cell: () => async () => ({ release: 'x', places: [] }) };

async function open(today = '2026-12-10') {
  const services = { ...createServices(), places: new MockPlaceSource() };
  render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={NO_BULK}><Nearby today={today} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await screen.findByText(/starter list/i);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
}

afterEach(() => { localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); });

describe('Nearby council census tier', () => {
  it('is its own labelled tier, never called checked, with a short group note and the source line', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await open();
    const tier = await screen.findByTestId('register-tier');
    expect(within(tier).getByRole('heading', { level: 2, name: 'Council census 2024, may have closed' })).toBeInTheDocument();
    expect(within(tier).getByText('Hours and prices not checked')).toBeInTheDocument();
    expect(within(tier).getByText(/City of Melbourne CLUE census 2024, CC BY 4\.0\. Not checked by us/)).toBeInTheDocument();
    expect(within(tier).queryByText(/^Checked by us$/)).toBeNull();
    expect(within(tier).queryByText(/\$|\bprice\b.*\d/i)).toBeNull();
    expect(within(tier).getAllByRole('listitem').length).toBe(12);
    // Bundled: showing it asked the network for nothing.
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('puts the address and the City of Melbourne credit behind Details', async () => {
    await open();
    const tier = await screen.findByTestId('register-tier');
    const first = within(tier).getAllByRole('listitem')[0];
    const btn = within(first).getByRole('button', { name: /^Details for / });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(within(first).getByText('City of Melbourne, census 2024. Not checked by us.')).toBeVisible();
  });

  it('shows more on request', async () => {
    await open();
    const tier = await screen.findByTestId('register-tier');
    fireEvent.click(within(tier).getByRole('button', { name: 'Show more' }));
    expect(within(tier).getAllByRole('listitem').length).toBe(24);
  });

  it('says the list may be out of date after 6 months and is gone after 12', async () => {
    await open('2027-06-20');
    expect(within(await screen.findByTestId('register-tier')).getByText('This list may be out of date.')).toBeInTheDocument();
  });
  it('is absent once the register is over 12 months old', async () => {
    await open('2027-12-20');
    expect(screen.queryByTestId('register-tier')).toBeNull();
  });
});

describe('Nearby council census tier, accessibility and filters', () => {
  it('tells a screen reader the kind of each row, not only by icon', async () => {
    await open();
    const tier = await screen.findByTestId('register-tier');
    const first = within(tier).getAllByRole('listitem')[0];
    expect(first.textContent).toMatch(/Cafe or restaurant|Takeaway/);
  });
  it('does not say "Nothing matches" while the tier it filtered to is on the page', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Cafes and takeaway' }));
    expect(await screen.findByTestId('register-tier')).toBeInTheDocument();
    expect(screen.queryByText('Nothing matches')).toBeNull();
  });
});
