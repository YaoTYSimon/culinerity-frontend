import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHttpServices, type FetchLike } from '@culinerity/core';
import App from '../App';
import { ServicesProvider } from '../services/ServicesContext';
import { LocalProfileStore } from '../storage/localProfileStore';
import { pickMenuItem } from '../test/menu';

// Same method as the other privacy tests: spies installed before the flow, detectors proven live.
// If an assertion here fails, fix the code, not the test.

const PROFILE_KEY = 'culinerity.profile.v1';
const SECRET_ITEM = 'Zzquince tin';
const SECRET_PRICE = '7.77';

const ROOT = resolve(__dirname, '../..');
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const q = join(dir, f); return statSync(q).isDirectory() ? walk(q) : [q]; });
const FORBIDDEN =
  /\bconsole\s*\.|\bNotification\b|serviceWorker|sendBeacon|navigator\s*\.\s*(share|clipboard)\b|\bfetch\b|XMLHttpRequest|WebSocket|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\s*\.\s*cookie|\bhistory\s*\.\s*(push|replace)State\b|\beval\s*\(|\bnew\s+Function\b/;
const FILES = [
  ...['PricesView', 'PriceAdd', 'LineSpark'].map((n) => join(ROOT, 'src/ui', `${n}.tsx`)),
  join(ROOT, 'src/ui/pricesCopy.ts'),
  ...walk(join(ROOT, 'packages/core/src/prices')),
].filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));

describe('detector is live', () => {
  it('flags network, storage and share code', () => {
    for (const bad of ['await fetch(u)', 'navigator.sendBeacon(u)', 'localStorage.setItem(a,b)', 'navigator.share({})', 'new WebSocket(u)']) expect(FORBIDDEN.test(bad)).toBe(true);
  });
});

describe('static guard: the price code has no network, storage, share or log calls', () => {
  it('scans the real files', () => {
    const rel = FILES.map((f) => f.slice(ROOT.length + 1));
    expect(rel).toEqual(expect.arrayContaining(['src/ui/PricesView.tsx', 'src/ui/PriceAdd.tsx', 'packages/core/src/prices/entries.ts', 'packages/core/src/prices/cpi.ts']));
  });
  it.each(FILES.map((f) => [f.slice(ROOT.length + 1), f]))('%s has none of those', (_n, f) => {
    expect(readFileSync(f, 'utf8').match(FORBIDDEN)?.[0]).toBeUndefined();
  });
  it('the build script is the only code that reaches a network, and only to ABS hosts', () => {
    const script = readFileSync(join(ROOT, 'scripts/build-cpi.mjs'), 'utf8');
    const hosts = [...script.matchAll(/https?:\/\/([^/'`"]+)/g)].map((m) => m[1]);
    expect(hosts.length).toBeGreaterThan(0);
    for (const h of hosts) expect(h).toMatch(/(^|\.)abs\.gov\.au$/);
  });
});

describe('nothing leaves the device', () => {
  const calls: string[] = [];
  const stubFetch: FetchLike = async (url) => { calls.push(url); return { ok: true, status: 200, json: async () => [] }; };
  let direct: ReturnType<typeof vi.spyOn>;
  let xhr: ReturnType<typeof vi.spyOn>;
  let beacon: ReturnType<typeof vi.fn>;
  let share: ReturnType<typeof vi.fn>;
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    calls.length = 0;
    direct = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no direct fetch'));
    xhr = vi.spyOn(XMLHttpRequest.prototype, 'open');
    beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });
  afterEach(() => {
    cleanup();
    direct.mockRestore();
    xhr.mockRestore();
    for (const k of ['sendBeacon', 'share', 'clipboard']) Object.defineProperty(navigator, k, { value: undefined, configurable: true });
    localStorage.clear();
  });

  it('logging, viewing and removing a price makes no request and writes only the profile key', async () => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ welcomeSeen: true }));
    const services = await createHttpServices(new LocalProfileStore(), stubFetch);
    const before = calls.length; // catalogue loads on start; the prices flow must add none
    render(<ServicesProvider services={services}><App now={() => '2026-12-05T12:00:00'} /></ServicesProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    pickMenuItem('My prices');
    await screen.findByRole('heading', { level: 1, name: 'My prices' });
    const during = calls.length;

    fireEvent.change(screen.getByLabelText('Item'), { target: { value: SECRET_ITEM } });
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: SECRET_PRICE } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    const stored = JSON.parse(localStorage.getItem(PROFILE_KEY)!);
    expect(stored.prices[0]).toMatchObject({ item: SECRET_ITEM, cents: 777 });
    expect(Object.keys(localStorage)).toEqual([PROFILE_KEY]);
    expect(sessionStorage.length).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: /^Remove Zzquince/ }));
    expect(JSON.parse(localStorage.getItem(PROFILE_KEY)!).prices).toBeUndefined();

    const sent = calls.slice(before).join('\n') + calls.slice(during).join('\n');
    expect(sent.toLowerCase()).not.toContain('zzquince');
    expect(calls.slice(during)).toEqual([]);
    expect(direct).not.toHaveBeenCalled();
    expect(xhr).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
    expect(writeText).not.toHaveBeenCalled();
    expect(document.title.toLowerCase()).not.toContain('zzquince');
    expect(decodeURIComponent(location.href).toLowerCase()).not.toContain('zzquince');
    expect(document.cookie).toBe('');
  });
});
