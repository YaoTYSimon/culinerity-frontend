import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAZETTEER_PATH, MockPlaceSource, type Gazetteer, type LocationProvider } from '@culinerity/core';
import { GazetteerContext, createGazetteerSource } from '../location/gazetteerSource';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const GAZ: Gazetteer = {
  v: 1, unit: 1000,
  source: { publisher: 'x', title: 'x', url: 'https://x', licence: 'x', accessed: '2026-12-02' },
  suburbs: [
    { n: 'Fitzroy', p: '3065', a: [-37800, 144980], s: ['Brunswick Street', 0, 0, 'Smith Street', -5, 3] },
    { n: 'Collingwood', p: '3066', a: [-37795, 144990], s: ['Smith Street', 0, 0] },
  ],
};
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: false, reason: 'unavailable' }) };
const TYPED = '12 Smith St, Fitzroy';
const FIELD = 'Your address or suburb';

let fetchSpy: ReturnType<typeof vi.fn>;
const spies: { name: string; spy: ReturnType<typeof vi.fn> }[] = [];
const watch = (obj: object, key: string, name: string) => {
  const spy = vi.fn();
  const had = key in obj;
  const old = (obj as Record<string, unknown>)[key];
  Object.defineProperty(obj, key, { configurable: true, writable: true, value: spy });
  spies.push({ name, spy });
  return () => { if (had) Object.defineProperty(obj, key, { configurable: true, writable: true, value: old }); else delete (obj as Record<string, unknown>)[key]; };
};
let restore: (() => void)[] = [];
let logs: ReturnType<typeof vi.spyOn>[] = [];

function show() {
  const services = { ...createServices(), places: new MockPlaceSource() };
  return render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <GazetteerContext.Provider value={createGazetteerSource()}><Nearby /></GazetteerContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
}
const type = (text: string) => fireEvent.change(screen.getByRole('combobox', { name: FIELD }), { target: { value: text } });
const typeByKey = (text: string) => { for (let i = 1; i <= text.length; i++) type(text.slice(0, i)); };

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  spies.length = 0;
  fetchSpy = vi.fn((url: string) => Promise.resolve(url === GAZETTEER_PATH ? new Response(JSON.stringify(GAZ)) : new Response('', { status: 404 })));
  vi.stubGlobal('fetch', fetchSpy);
  restore = [
    watch(navigator, 'sendBeacon', 'sendBeacon'),
    watch(globalThis, 'XMLHttpRequest', 'XMLHttpRequest'),
    watch(globalThis, 'WebSocket', 'WebSocket'),
    watch(globalThis, 'EventSource', 'EventSource'),
    watch(globalThis, 'Image', 'Image'),
    watch(window, 'open', 'window.open'),
  ];
  logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((k) => vi.spyOn(console, k).mockImplementation(() => {}));
});
afterEach(() => {
  cleanup();
  restore.forEach((r) => r());
  vi.unstubAllGlobals();
  logs.forEach((l) => l.mockRestore());
});

describe('typed address stays on the device', () => {
  it('fetches nothing until the box is focused, then one constant static file, never anything typed', async () => {
    show();
    await screen.findByText('Close to you.');
    expect(fetchSpy).not.toHaveBeenCalled();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    typeByKey(TYPED);
    await act(async () => { fireEvent.focus(box); fireEvent.blur(box); fireEvent.focus(box); });
    fireEvent.change(box, { target: { value: 'Collingwood' } });
    fireEvent.change(box, { target: { value: TYPED } });
    fireEvent.submit(box.closest('form') as HTMLFormElement);
    // Not per keystroke, not per suburb, not per submit. (Choosing a place may also ask the places list for its coarse cell: not typed text.)
    const streetCalls = fetchSpy.mock.calls.filter(([u]) => String(u).includes('addresses'));
    expect(streetCalls).toHaveLength(1);
    const [url, init] = streetCalls[0];
    expect(url).toBe(GAZETTEER_PATH);
    expect(init).toEqual({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    for (const call of fetchSpy.mock.calls) {
      const sent = JSON.stringify(call).toLowerCase();
      for (const needle of ['smith', 'fitzroy', 'collingwood', encodeURIComponent(TYPED).toLowerCase()]) {
        expect(sent, `fetch carried "${needle}"`).not.toContain(needle);
      }
    }
  });

  it('uses no other way out (beacon, XHR, socket, image, window.open), logs nothing, stores nothing', async () => {
    show();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    typeByKey(TYPED);
    await act(async () => { fireEvent.submit(box.closest('form') as HTMLFormElement); });
    for (const { name, spy } of spies) expect(spy, name).not.toHaveBeenCalled();
    for (const l of logs) expect(JSON.stringify(l.mock.calls).toLowerCase()).not.toContain('smith');
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
    expect(window.location.href).not.toMatch(/smith|fitzroy/i);
    expect(window.location.search + window.location.hash).toBe('');
    // The spy would have been called by a leak: prove that it can be.
    expect(() => new (globalThis as unknown as { WebSocket: new (u: string) => unknown }).WebSocket('wss://x')).not.toThrow();
    expect(spies.find((s) => s.name === 'WebSocket')?.spy).toHaveBeenCalledTimes(1);
  });

  it('the detector is live: a fetch that carried the text would be caught', async () => {
    (fetchSpy as unknown as (u: string) => unknown)('/geocode?q=12 Smith St, Fitzroy');
    expect(JSON.stringify(fetchSpy.mock.calls[0]).toLowerCase()).toContain('smith');
  });
});

describe('address flow', () => {
  it('typing an address offers a street match, choosing it sets the origin and says how precise it is', async () => {
    show();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    expect(screen.getByText('Stays on this device')).toBeInTheDocument();
    type(TYPED);
    const opt = await screen.findByRole('option', { name: /Smith Street, Fitzroy/ });
    expect(opt).toHaveTextContent('street');
    expect(screen.getAllByRole('option').length).toBeLessThanOrEqual(5);
    fireEvent.click(opt);
    expect(await screen.findByText('near Smith Street, Fitzroy')).toBeInTheDocument();
    expect(box).toHaveValue('Smith Street, Fitzroy');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports the keyboard: arrows move, Enter picks, Escape closes', async () => {
    show();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    type('Smith St');
    const list = await screen.findByRole('listbox');
    expect(box).toHaveAttribute('aria-expanded', 'true');
    expect(box).toHaveAttribute('aria-controls', list.id);
    expect(screen.getAllByRole('option')).toHaveLength(2);
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    const active = screen.getAllByRole('option')[1];
    expect(active).toHaveAttribute('aria-selected', 'true');
    expect(box).toHaveAttribute('aria-activedescendant', active.id);
    fireEvent.keyDown(box, { key: 'ArrowUp' });
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    fireEvent.submit(box.closest('form') as HTMLFormElement);
    expect(await screen.findByText(/^near Smith Street, /)).toBeInTheDocument();
  });

  it('a street that is not in the file falls back to the suburb and says so', async () => {
    show();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    type('5 Nowhere Rd, Collingwood');
    fireEvent.submit(box.closest('form') as HTMLFormElement);
    expect(await screen.findByText('Street not found, using the suburb')).toBeInTheDocument();
    expect(await screen.findByText('from the middle of Collingwood')).toBeInTheDocument();
  });

  it('when the street file cannot load, it still works from the suburb and says so', async () => {
    fetchSpy.mockImplementation(() => Promise.resolve(new Response('', { status: 404 })));
    show();
    const box = screen.getByRole('combobox', { name: FIELD });
    await act(async () => { fireEvent.focus(box); });
    type('12 Smith St, Fitzroy');
    fireEvent.submit(box.closest('form') as HTMLFormElement);
    expect(await screen.findByText("Streets didn't load, using the suburb")).toBeInTheDocument();
    expect(await screen.findByText('from the middle of Fitzroy')).toBeInTheDocument();
  });
});
