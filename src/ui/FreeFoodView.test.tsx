import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StaticPlaceSource, freeFoodPlaces, placeData, type LocationProvider, type Place, type PlaceNote, type PlaceSource } from '@culinerity/core';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { FreeFoodView } from './FreeFoodView';

// A Monday.
const TODAY = '2026-12-07';
const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };

const place = (name: string, over: Partial<Place> = {}): Place => ({
  id: name.toLowerCase().replace(/\W+/g, '-'), name, kind: 'food-relief', lat: -37.9, lng: 145.1, address: '1 Test Street', suburb: 'Carlton',
  priceBand: 'free', priceBasis: 'stated', fit: ['packaged'], access: 'open', sourceId: 'src', verification: 'primary', checked: '2026-12-01', ...over,
});

const PLACES = [
  place('Monday Pantry', { suburb: 'Yarraville', hours: 'Mondays 10am to 12pm', idNeeded: { sourceId: 'src', checked: '2026-12-01' } }),
  place('Tuesday Meal', { suburb: 'Altona', kind: 'community-meal', fit: ['meals'], hours: 'Tuesdays 6pm', lat: -37.8137, lng: 144.9632 }),
  place('Silent Cupboard', { suburb: 'Altona', access: 'referral' }),
  place('Break Kitchen', {
    suburb: 'Coburg', hours: 'Mondays 12pm',
    notices: [{ text: 'Closed from 1 December 2026 to 20 January 2027.', until: '2027-01-20' }],
  }),
  place('Plain Grocer', { kind: 'grocer', priceBand: 'budget' }),
];

const source = (places: Place[] = PLACES): PlaceSource => ({
  list: async () => places,
  sources: async () => [{ id: 'src', publisher: 'Test Council', title: 't', url: 'https://example.org/food', licence: 'CC BY 4.0', accessed: '2026-12-01' }],
});

async function show(props: Partial<Parameters<typeof FreeFoodView>[0]> = {}, places: PlaceSource = source()) {
  const view = render(
    <ServicesProvider services={{ ...createServices(), places }}>
      <LocationProviderContext.Provider value={provider}><FreeFoodView today={TODAY} {...props} /></LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await act(async () => {});
  return view;
}
const names = () => [...screen.getByRole('region', { name: 'Free food places' }).querySelectorAll('li h2, li h3')].map((h) => h.textContent);
const row = (name: string) => within(screen.getByRole('heading', { name }).closest('li')!);
const openFilters = () => {
  const b = screen.getByRole('button', { name: /^Filters/ });
  if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
};
const toggle = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const openStart = () => toggle('Nearest first');

describe('Free food near you', () => {
  it('has one h1, says to call first, shows no sample data and no budget shop', async () => {
    const { container } = await show();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Free food near you.' })).toBeInTheDocument();
    expect(screen.getByText('Call ahead to check times.')).toBeInTheDocument();
    expect(screen.queryByText('Sample data')).toBeNull();
    expect(screen.queryByText('Plain Grocer')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('groups by suburb, A to Z, until a starting point is given', async () => {
    await show();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Altona', 'Coburg', 'Yarraville']);
    expect(names()).toEqual(['Silent Cupboard', 'Tuesday Meal', 'Break Kitchen', 'Monday Pantry']);
    expect(screen.queryByText(/km/)).toBeNull();
  });

  it('sorts nearest first once the location is used, and goes back when it is cleared', async () => {
    await show();
    openStart();
    await act(async () => { toggle('Use my location'); });
    expect(names()[0]).toBe('Tuesday Meal');
    expect(row('Tuesday Meal').getByText(/under 100 m/)).toBeInTheDocument();
    toggle('Clear my location');
    expect(names()[0]).toBe('Silent Cupboard');
  });

  it('takes a typed suburb through the same entry as Nearby', async () => {
    await show({ profileSuburb: 'Carlton' });
    openStart();
    const field = screen.getByLabelText('Your address or suburb');
    expect(field).toHaveValue('Carlton');
    fireEvent.change(field, { target: { value: 'Footscray' } });
    toggle('Use this');
    expect(screen.getByText('from the middle of Footscray')).toBeInTheDocument();
  });

  it('folds the location entry behind a "Nearest first" button, below the holiday warning', async () => {
    await show();
    const button = screen.getByRole('button', { name: 'Nearest first' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(panel).not.toBeVisible();
    expect(screen.queryByRole('button', { name: 'Use my location' })).toBeNull();
    const warning = screen.getByText('Holiday closures we know of are marked. Others may close too.');
    expect(warning).toBeVisible();
    expect(warning.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    openStart();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toContainElement(screen.getByRole('button', { name: 'Use my location' }));
    expect(panel).toContainElement(screen.getByLabelText('Your address or suburb'));
  });

  it('keeps the start point and says so when the entry is folded again', async () => {
    await show();
    openStart();
    await act(async () => { toggle('Use my location'); });
    openStart();
    expect(screen.getByText('Nearest first, in a straight line')).toBeVisible();
    expect(names()[0]).toBe('Tuesday Meal');
  });

  it('says "Free" or "Low cost" only where the source states it, and never "Typical, not checked"', async () => {
    const { container } = await show({}, source([
      place('Stated Free'),
      place('Unstated', { priceBasis: 'typical' }),
      place('Stated Cheap', { priceBand: 'budget' }),
    ]));
    for (const name of ['Stated Free', 'Unstated', 'Stated Cheap']) {
      expect(row(name).getByText('Food support')).toBeVisible();
      expect(screen.getByRole('heading', { name }).closest('li')!.querySelector('svg[data-price="support"]')).not.toBeNull();
    }
    expect(row('Stated Free').getByText('Free')).toBeVisible();
    expect(row('Unstated').queryByText('Free')).toBeNull();
    expect(row('Unstated').queryByText('Low cost')).toBeNull();
    expect(row('Stated Cheap').getByText('Low cost')).toBeVisible();
    expect(row('Stated Cheap').queryByText('Free')).toBeNull();
    expect(container.textContent).not.toMatch(/Typical, not checked|From their/);
  });

  it('has the same "Need a hand?" help as Trade-offs, without a button back to this screen', async () => {
    await show();
    const details = screen.getByText('Need a hand?').closest('details')!;
    expect(details.open).toBe(false);
    const inside = within(details);
    expect(inside.getByRole('link', { name: /Find free food near you/ })).toBeInTheDocument();
    for (const number of ['1800 007 007', '13 11 14', '1800 55 1800', '1800 015 188']) {
      expect(inside.getByRole('link', { name: number })).toBeInTheDocument();
    }
    expect(inside.queryByRole('button', { name: 'See food support places' })).toBeNull();
  });

  it('"Open today" keeps only places whose recorded hours name today, never unknown hours', async () => {
    await show();
    expect(row('Silent Cupboard').getByText('Hours not listed')).toBeInTheDocument();
    toggle('Open today');
    expect(screen.getByRole('button', { name: 'Open today' })).toHaveAttribute('aria-pressed', 'true');
    expect(names()).toEqual(['Monday Pantry']);
    expect(screen.getByText('From listed hours only. Call first.')).toBeInTheDocument();
  });

  it('shows a closure notice in full on the row, without opening Details', async () => {
    await show();
    expect(screen.getByText('Closed from 1 December 2026 to 20 January 2027.')).toBeVisible();
    expect(screen.getByText('Holiday closures we know of are marked. Others may close too.')).toBeInTheDocument();
  });

  it('does not speak of holidays outside December and January', async () => {
    await show({ today: '2027-03-08' });
    expect(screen.queryByText(/Holiday closures/)).toBeNull();
  });

  it('filters by the real kinds only', async () => {
    await show();
    openFilters();
    const type = within(screen.getByRole('group', { name: 'Type' }));
    expect(type.getAllByRole('checkbox')).toHaveLength(2);
    fireEvent.click(type.getByRole('checkbox', { name: 'Community meals' }));
    expect(names()).toEqual(['Tuesday Meal']);
    expect(screen.queryByRole('group', { name: 'Price' })).toBeNull();
  });

  it('"ID needed" and "Walk in" use recorded facts only, and there is no "no ID" filter', async () => {
    await show();
    toggle('ID needed');
    expect(names()).toEqual(['Monday Pantry']);
    expect(screen.getByText('Only places that say so. Others may ask too.')).toBeInTheDocument();
    toggle('ID needed');
    openFilters();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Walk in' }));
    expect(names()).not.toContain('Silent Cupboard');
    expect(screen.queryByRole('checkbox', { name: /no id/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /no id/i })).toBeNull();
  });

  it('says when nothing matches', async () => {
    await show({ today: '2026-12-09' });
    toggle('Open today');
    expect(screen.getByTestId('place-count')).toHaveTextContent('Nothing matches');
  });

  it('keeps the source link and checked date on each entry', async () => {
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'Details for Monday Pantry' }));
    expect(row('Monday Pantry').getByText('Last checked 1 Dec 2026')).toBeInTheDocument();
    expect(row('Monday Pantry').getByRole('link', { name: /Test Council/ })).toHaveAttribute('href', 'https://example.org/food');
    expect(row('Monday Pantry').getByRole('link', { name: 'Open Monday Pantry in Maps' })).toBeInTheDocument();
  });

  it('saves a private visit note through the same control as Nearby', async () => {
    let saved: PlaceNote[] = [];
    await show({ placeNotes: [], onNotesChange: (n) => { saved = n; } });
    fireEvent.click(screen.getByRole('button', { name: 'Details for Monday Pantry' }));
    fireEvent.click(row('Monday Pantry').getByRole('button', { name: 'Was empty' }));
    expect(saved).toMatchObject([{ placeId: 'monday-pantry', kind: 'empty', day: TODAY }]);
  });

  it('shows a friendly failure with Try again that retries', async () => {
    let calls = 0;
    await show({}, { ...source(), list: async () => { if (++calls === 1) throw new Error('boom'); return PLACES; } });
    expect(screen.getByRole('alert')).toHaveTextContent("We can't load the list just now. Please try again.");
    await act(async () => { toggle('Try again'); });
    expect(names()).toHaveLength(4);
  });

  it('pages the real list and counts all of it', async () => {
    await show({}, new StaticPlaceSource());
    const total = freeFoodPlaces(placeData.places, TODAY).length;
    expect(total).toBeGreaterThan(150);
    expect(screen.getByTestId('place-count')).toHaveTextContent(`${total} places`);
    expect(names()).toHaveLength(12);
    toggle('Show more');
    expect(names()).toHaveLength(24);
  });
});
