import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockPlaceSource, type LocationResult, type Place, type PlaceNote, type PlaceSource } from '@culinerity/core';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';
import { NearbyPlaceRow } from './NearbyPlaceRow';

afterEach(() => cleanup());

const base: Place = {
  id: 'r', name: 'Relief Test Pantry', kind: 'food-relief', lat: 0, lng: 0, address: '2 Row St, Rowville VIC 3000',
  suburb: 'Rowville', priceBand: 'free', priceBasis: 'typical', fit: ['packaged'], access: 'open',
  sourceId: 's', verification: 'primary', checked: '2026-11-21',
};
const src = { id: 's', publisher: 'Row Charity', title: 'Row page', url: 'https://row.example/help', licence: 'x', accessed: '2026-11-21' };
const TODAY = '2026-12-05';
const withDiet: Place = { ...base, diet: { tags: ['halal', 'vegetarian'], sourceId: 's', checked: '2026-11-21' } };
const withId: Place = { ...base, idNeeded: { sourceId: 's', checked: '2026-11-21' } };
const open = () => fireEvent.click(screen.getByRole('button', { name: 'Details for Relief Test Pantry' }));

function Host({ place, initial = [], onSeen }: { place: Place; initial?: PlaceNote[]; onSeen?: (n: PlaceNote[]) => void }) {
  const [notes, setNotes] = useState<PlaceNote[]>(initial);
  let n = 0;
  return (
    <ul>
      <NearbyPlaceRow
        item={{ place, metres: 300 }} today={TODAY} source={src} notes={notes} newId={() => `id${++n}${notes.length}`}
        onNotesChange={(next) => { setNotes(next); onSeen?.(next); }}
      />
    </ul>
  );
}

describe('ID and referral words', () => {
  it('shows "ID needed" as its own icon and word only when the own page says so', () => {
    render(<ul><NearbyPlaceRow item={{ place: withId, metres: 300 }} today={TODAY} source={src} /></ul>);
    expect(screen.getByText('ID needed')).toBeVisible();
    cleanup();
    render(<ul><NearbyPlaceRow item={{ place: base, metres: 300 }} today={TODAY} source={src} /></ul>);
    expect(screen.queryByText(/ID/)).toBeNull();
    expect(screen.queryByText(/no id/i)).toBeNull();
  });
  it('shows referral as its own word', () => {
    render(<ul><NearbyPlaceRow item={{ place: { ...base, access: 'referral' }, metres: 300 }} today={TODAY} source={src} /></ul>);
    expect(screen.getByText('Referral')).toBeVisible();
  });
});

describe('diet in Details', () => {
  it('lists each diet as a round icon and one word, with the own-page caption, and hides it until Details opens', () => {
    render(<ul><NearbyPlaceRow item={{ place: withDiet, metres: 300 }} today={TODAY} source={src} /></ul>);
    const list = screen.getByRole('list', { name: 'Diet, from the place’s own page', hidden: true });
    expect(list).not.toBeVisible();
    open();
    expect(list).toBeVisible();
    expect(within(list).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Halal', 'Vegetarian']);
    expect(screen.getByText(/^\(checked 21 Nov/)).toBeInTheDocument();
  });
  it('says nothing about diet when none is stated (never "no")', () => {
    render(<ul><NearbyPlaceRow item={{ place: base, metres: 300 }} today={TODAY} source={src} /></ul>);
    open();
    expect(screen.queryByRole('list', { name: /Diet/ })).toBeNull();
    expect(document.body.textContent).not.toMatch(/not halal|no halal|not vegetarian/i);
  });
});

describe('private visit notes', () => {
  it('adds a note from Details, shows the latest as icon plus date on the row, and removes it with Undo', () => {
    const seen = vi.fn();
    render(<Host place={base} onSeen={seen} />);
    open();
    expect(screen.getByText('Only on this device. Not shared.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Was empty' }));
    expect(seen).toHaveBeenLastCalledWith([expect.objectContaining({ placeId: 'r', kind: 'empty', day: TODAY })]);
    expect(screen.getByText('My note: Was empty, 5 Dec 2026')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove my note for Relief Test Pantry' }));
    expect(screen.queryByText(/My note: /)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('My note: Was empty, 5 Dec 2026')).toBeInTheDocument();
  });
  it('offers the three fixed notes and no free text', () => {
    render(<Host place={base} />);
    open();
    for (const n of ['Was empty', 'Fresh produce', 'Was closed']) expect(screen.getByRole('button', { name: n })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
  it('shows the latest of several notes on the row', () => {
    const notes: PlaceNote[] = [
      { id: 'a', placeId: 'r', kind: 'empty', day: '2026-12-01' },
      { id: 'b', placeId: 'r', kind: 'fresh', day: '2026-12-03' },
      { id: 'c', placeId: 'other', kind: 'closed', day: '2026-12-04' },
    ];
    render(<Host place={base} initial={notes} />);
    expect(screen.getByText('My note: Fresh produce, 3 Dec 2026')).toBeVisible();
  });
  it('is not offered for a place that is not food relief or a meal, or when notes cannot be saved', () => {
    render(<ul><NearbyPlaceRow item={{ place: { ...base, kind: 'cafe-restaurant' }, metres: 300 }} today={TODAY} source={src} notes={[]} onNotesChange={() => {}} /></ul>);
    open();
    expect(screen.queryByRole('button', { name: 'Was empty' })).toBeNull();
    cleanup();
    render(<ul><NearbyPlaceRow item={{ place: base, metres: 300 }} today={TODAY} source={src} /></ul>);
    open();
    expect(screen.queryByRole('button', { name: 'Was empty' })).toBeNull();
  });
  it('makes no request, keeps nothing in storage and puts nothing in the URL when a note is added', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const before = window.location.href;
    localStorage.clear();
    render(<Host place={base} />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Fresh produce' }));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
    expect(JSON.stringify(Object.entries(localStorage))).not.toContain('fresh');
    vi.unstubAllGlobals();
  });
});

describe('Diet filter on the Nearby page', () => {
  const near = { lat: -37.8136, lng: 144.9631 };
  const OK: LocationResult = { ok: true, ...near };
  const mk = (id: string, name: string, extra: Partial<Place> = {}): Place => ({
    ...base, id, name, lat: near.lat + (id === 'a' ? 0.0005 : 0.001), lng: near.lng, kind: 'community-meal', fit: ['meals'], ...extra,
  });
  const source: PlaceSource = {
    sources: async () => [src],
    list: async () => [
      mk('a', 'Halal Dinner', { sourceId: 's', diet: { tags: ['halal'], sourceId: 's', checked: '2026-11-21' } }),
      mk('b', 'Plain Dinner'),
      mk('c', 'Veg Lunch', { diet: { tags: ['vegetarian'], sourceId: 's', checked: '2026-11-21' } }),
    ],
  };
  const render1 = async (s: PlaceSource = source) => {
    const services = { ...createServices(), places: s ?? new MockPlaceSource() };
    render(
      <ServicesProvider services={services}>
        <LocationProviderContext.Provider value={{ locate: () => Promise.resolve(OK) }}><Nearby today={TODAY} /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
  };
  const names = () => within(screen.getByRole('list', { name: 'Places near you' })).getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

  it('has a Diet group with the five diets, and lists only places whose own page names the pick', async () => {
    await render1();
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    const group = screen.getByRole('group', { name: 'Diet' });
    expect(within(group).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent)).toEqual(['Halal', 'Vegetarian', 'Vegan', 'Gluten free', 'Kosher']);
    fireEvent.click(within(group).getByRole('checkbox', { name: 'Halal' }));
    expect(names()).toEqual(['Halal Dinner']);
    fireEvent.click(within(group).getByRole('checkbox', { name: 'Vegetarian' }));
    expect(names()).toEqual(['Halal Dinner', 'Veg Lunch']);
  });
  it('states honestly how few places say, using the real counts', async () => {
    await render1();
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Diet' })).getByRole('checkbox', { name: 'Halal' }));
    expect(screen.getByText(/Few places say\. 2 of the 3 places we have checked name a diet on their own page\./)).toBeInTheDocument();
  });
  it('an empty result says so without claiming the places do not cater', async () => {
    await render1();
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Diet' })).getByRole('checkbox', { name: 'Kosher' }));
    expect(screen.queryByRole('list', { name: 'Places near you' })).toBeNull();
    expect(screen.getByText(/not stated/i)).toBeInTheDocument();
  });
});
