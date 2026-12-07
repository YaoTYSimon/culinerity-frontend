import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MockPlaceSource, type Gazetteer, type LocationProvider } from '@culinerity/core';
import { GazetteerContext } from '../location/gazetteerSource';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

// On a slow connection the person can submit before the street file has arrived.
const GAZ: Gazetteer = {
  v: 1, unit: 1000,
  source: { publisher: 'x', title: 'x', url: 'https://x', licence: 'x', accessed: '2026-12-02' },
  suburbs: [{ n: 'Fitzroy', p: '3065', a: [-37800, 144980], s: ['Smith Street', -5, 3] }],
};
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: false, reason: 'unavailable' }) };
const FIELD = 'Your address or suburb';

let arrive: (g: Gazetteer | null) => void;
function show() {
  const pending = new Promise<Gazetteer | null>((resolve) => { arrive = resolve; });
  const services = { ...createServices(), places: new MockPlaceSource() };
  return render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <GazetteerContext.Provider value={{ load: () => pending }}><Nearby /></GazetteerContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
}
const box = () => screen.getByRole('combobox', { name: FIELD });
const submit = (text: string) => {
  fireEvent.focus(box());
  fireEvent.change(box(), { target: { value: text } });
  fireEvent.submit(box().closest('form')!);
};
const land = (g: Gazetteer | null) => act(async () => { arrive(g); });

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('submitting an address before the street file has arrived', () => {
  it('shows the suburb at once, then moves to the street', async () => {
    show();
    submit('12 Smith Street Fitzroy');
    expect(await screen.findByText(/from the middle of Fitzroy/)).toBeTruthy();
    expect(screen.queryByText(/could not find that street/i)).toBeNull();
    await land(GAZ);
    expect(await screen.findByText(/near Smith Street, Fitzroy/)).toBeTruthy();
  });

  it('leaves the answer alone if the person has typed something else', async () => {
    show();
    submit('12 Smith Street Fitzroy');
    fireEvent.change(box(), { target: { value: 'Carlton' } });
    await land(GAZ);
    expect((box() as HTMLInputElement).value).toBe('Carlton');
    expect(screen.queryByText(/near Smith Street/)).toBeNull();
  });
});
