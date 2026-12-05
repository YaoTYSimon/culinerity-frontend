import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCoreServices } from '@culinerity/core';
import App from './../App';
import { KEYS } from '../auth/storageKeys';
import { ServicesProvider } from '../services/ServicesContext';
import { LocalProfileStore } from '../storage/localProfileStore';
import { pickMenuItem } from '../test/menu';

// Same method as whatIfPrivacy.test.tsx: spies installed before the flow, detectors proven live.
// If an assertion here fails, fix the code, not the test.

const PROFILE_KEY = KEYS.guestProfile;
const DAYS = '13';
const MONEY = '731.19';
const leaks = (text: string, needles: string[]) => needles.some((n) => text.includes(n));

describe('detectors are live', () => {
  it('finds a needle', () => {
    expect(leaks('?m=731.19', [MONEY])).toBe(true);
    expect(leaks('/api/prices/x', [MONEY])).toBe(false);
  });
});

describe('Until payday keeps everything on the device', () => {
  let directFetch: ReturnType<typeof vi.spyOn>;
  let xhrOpen: ReturnType<typeof vi.spyOn>;
  let beacon: ReturnType<typeof vi.fn>;
  let consoles: ReturnType<typeof vi.spyOn>[];
  const realWebSocket = globalThis.WebSocket;
  const socket = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    directFetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'));
    xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open');
    beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    globalThis.WebSocket = socket as unknown as typeof WebSocket;
    consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  });
  afterEach(() => {
    cleanup();
    for (const s of [directFetch, xhrOpen, ...consoles]) s.mockRestore();
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    globalThis.WebSocket = realWebSocket;
    localStorage.clear();
  });

  const stored = () => JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}');
  const surfaces = (step: string) => {
    expect(leaks(document.title, [MONEY, DAYS]), `${step}: title`).toBe(false);
    expect(leaks(decodeURIComponent(location.href), [MONEY]), `${step}: url`).toBe(false);
    const dataAttrs = [...document.querySelectorAll('*')].flatMap((el) => [...el.attributes].filter((a) => a.name.startsWith('data-') && a.name !== 'data-theme').map((a) => a.value)).join('\n');
    expect(leaks(dataAttrs, [MONEY]), `${step}: data-`).toBe(false);
    expect(Object.keys(localStorage).filter((k) => k !== PROFILE_KEY && k !== KEYS.theme), `${step}: keys`).toEqual([]);
    expect(sessionStorage.length, `${step}: sessionStorage`).toBe(0);
    expect(document.cookie, `${step}: cookie`).toBe('');
  };

  it('sends nothing, stores nothing until Remember, never logs, and Forget removes it', async () => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ welcomeSeen: true }));
    render(<ServicesProvider services={createCoreServices(new LocalProfileStore())}><App now={() => '2026-12-06T12:00:00'} /></ServicesProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    pickMenuItem('Until payday');
    await screen.findByRole('heading', { level: 1, name: 'Until payday' });
    fireEvent.change(screen.getByLabelText('Days until next pay'), { target: { value: DAYS } });
    fireEvent.change(screen.getByLabelText('Money left now'), { target: { value: MONEY } });
    fireEvent.click(screen.getByRole('button', { name: 'Show my plan' }));
    await screen.findByRole('img');
    await screen.findByRole('heading', { name: /^Fits under/ });
    surfaces('after plan');
    expect(JSON.stringify(stored())).not.toMatch(/paydayLast|731/);

    fireEvent.click(screen.getByRole('button', { name: 'Remember these numbers' }));
    expect(stored().paydayLast).toEqual({ days: 13, dollars: 731.19 });
    surfaces('after remember');
    fireEvent.click(screen.getByRole('button', { name: 'Forget them' }));
    expect(stored().paydayLast).toBeUndefined();
    surfaces('after forget');

    expect(directFetch).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(socket).not.toHaveBeenCalled();
    for (const c of consoles) expect(c).not.toHaveBeenCalled();
  });
});
