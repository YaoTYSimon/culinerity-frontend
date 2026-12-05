import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StaticPlaceSource, createCoreServices, type LocationProvider } from '@culinerity/core';
import App from '../App';
import { KEYS } from '../auth/storageKeys';
import { LocationProviderContext } from '../location/LocationContext';
import { ServicesProvider } from '../services/ServicesContext';
import { LocalProfileStore } from '../storage/localProfileStore';
import { pickMenuItem } from '../test/menu';

// Private visit notes (placeNotes): adding and removing one stays on this device, in the profile key only.
const PROFILE_KEY = KEYS.guestProfile;
const RAW = { lat: -37.81234, lng: 144.96321 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...RAW }) };
const leaks = (text: string, needles: string[]) => needles.some((n) => text.includes(n));

describe('detector is live', () => {
  it('finds a needle', () => {
    expect(leaks('/x?place=ovt-1', ['ovt-1'])).toBe(true);
    expect(leaks('/places/manifest.json', ['ovt-1'])).toBe(false);
  });
});

describe('Private visit notes keep everything on the device', () => {
  let direct: ReturnType<typeof vi.spyOn>;
  let xhr: ReturnType<typeof vi.spyOn>;
  let consoles: ReturnType<typeof vi.spyOn>[];
  const beacon = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    direct = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 404 }));
    xhr = vi.spyOn(XMLHttpRequest.prototype, 'open');
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  });
  afterEach(() => {
    cleanup();
    for (const s of [direct, xhr, ...consoles]) s.mockRestore();
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    localStorage.clear();
  });

  it('adding and removing a note writes only the profile key, sends nothing and puts the place nowhere visible', async () => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ welcomeSeen: true, suburb: 'Carlton', score: 55 }));
    const services = { ...createCoreServices(new LocalProfileStore()), places: new StaticPlaceSource() };
    render(
      <ServicesProvider services={services}>
        <LocationProviderContext.Provider value={provider}><App /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    pickMenuItem('Nearby');
    await screen.findByRole('heading', { level: 1, name: 'Close to you.' }, { timeout: 15_000 });
    await act(async () => { fireEvent.click(await screen.findByRole('button', { name: 'Use my location' })); });
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Food relief' }));
    const calls = direct.mock.calls.length;
    // Open rows until one offers the private note (food relief and meal kinds do).
    let note: HTMLElement | undefined;
    for (const b of screen.getAllByRole('button', { name: /^Details for / })) {
      fireEvent.click(b);
      note = screen.queryAllByRole('button', { name: 'Was empty' })[0];
      if (note) break;
    }
    expect(note, 'a relief row offers the note').toBeDefined();
    fireEvent.click(note!);
    const stored = JSON.parse(localStorage.getItem(PROFILE_KEY)!);
    expect(stored.placeNotes).toHaveLength(1);
    const placeId = stored.placeNotes[0].placeId as string;
    expect(Object.keys(localStorage)).toEqual([PROFILE_KEY]);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
    expect(leaks(document.title, [placeId])).toBe(false);
    expect(leaks(decodeURIComponent(location.href), [placeId, 'placeNotes'])).toBe(false);
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove my note/ })[0]!);
    expect(JSON.parse(localStorage.getItem(PROFILE_KEY)!).placeNotes).toBeUndefined();
    expect(Object.keys(localStorage)).toEqual([PROFILE_KEY]);
    expect(direct.mock.calls.slice(calls)).toEqual([]);
    expect(xhr).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    for (const c of consoles) expect(c).not.toHaveBeenCalled();
  }, 30_000);
});
