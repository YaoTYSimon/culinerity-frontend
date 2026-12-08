import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryProfileStore, StaticPlaceSource, cellKey, cellPath, loadBulkFor, shareText, weekSummary, type LocationProvider } from '@culinerity/core';
import App from '../App';
import { BulkSourceContext } from '../location/BulkContext';
import { createPlaceSources } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { FreeFoodView } from './FreeFoodView';
import { Nearby } from './Nearby';
import { pickMenuItem } from '../test/menu';

/** The filter groups live behind the Filters pill; open it (once) before reaching for a pill. */
const openFilters = () => {
  const b = screen.getByRole('button', { name: /^Filters/ });
  if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
};

const FORBIDDEN =
  /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|caches|BroadcastChannel|importScripts)\b|document\s*\.\s*cookie|\bimport\s*\(|\b(window|globalThis|self|top|parent|frames)\s*\[|(?<![-\w])(globalThis|self)(?![-\w])|\bnavigator\s*\[|\beval\s*\(|\bnew\s+Function\b|\bcookie\s*[:=]|(?:'|"|`)\s*(?:local|session)\s*(?:'|"|`)\s*\+|\bstorage\b\s*\[/i;
const ROOT = resolve(__dirname, '../..');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const isSource = (p: string) => /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p);

const RAW = { lat: -37.81234, lng: 144.96321 };
const DIGITS = ['-37.812', '144.963', '-37.81234', '144.96321', '37.812', '37.81234'];
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...RAW }) };

/** True when any needle appears in the text (case-insensitive). The tests below prove it can fail. */
const leaks = (text: string, needles: string[]) => needles.some((n) => text.toLowerCase().includes(n.toLowerCase()));
const dump = (s: Storage) => JSON.stringify(Object.fromEntries(Object.entries(s)));

describe('detectors are live (not circular)', () => {
  it('the scanner flags forbidden APIs', () => {
    expect(FORBIDDEN.test('await fetch(url)')).toBe(true);
    expect(FORBIDDEN.test('window.localStorage.setItem')).toBe(true);
    expect(FORBIDDEN.test('document.cookie = x')).toBe(true);
    expect(FORBIDDEN.test('const quiet = 1')).toBe(false);
    expect(FORBIDDEN.test("window['local' + 'Storage']")).toBe(true);
    expect(FORBIDDEN.test('const g = globalThis; g.fetch(u)')).toBe(true);
    expect(FORBIDDEN.test('const s = self; s.sessionStorage')).toBe(true);
    expect(FORBIDDEN.test('const b = navigator.sendBeacon')).toBe(true);
    expect(FORBIDDEN.test("navigator['send' + 'Beacon'](u)")).toBe(true);
    expect(FORBIDDEN.test("await import('https://x.test/a.js')")).toBe(true);
    expect(FORBIDDEN.test("const k = 'local' + 'Storage'")).toBe(true);
    expect(FORBIDDEN.test('const { fetch: f } = window')).toBe(true);
    expect(FORBIDDEN.test('eval("x")')).toBe(true);
    expect(FORBIDDEN.test('const geo = navigator.geolocation')).toBe(false);
  });
  it('the leak check finds a stored coordinate', () => {
    localStorage.setItem('oops', JSON.stringify(RAW));
    expect(leaks(dump(localStorage), DIGITS)).toBe(true);
    localStorage.clear();
    expect(leaks(dump(localStorage), DIGITS)).toBe(false);
  });
});

describe('static guard (spec 22)', () => {
  const files = [
    ...readdirSync(join(ROOT, 'src/ui')).filter((f) => /^Nearby.*\.tsx$/.test(f)).map((f) => join(ROOT, 'src/ui', f)),
    join(ROOT, 'src/location/LocationContext.tsx'),
    join(ROOT, 'src/location/BrowserLocationProvider.ts'),
    join(ROOT, 'src/location/useFollow.ts'),
    join(ROOT, 'src/ui/nearbyRows.ts'),
    ...['FreeFoodView.tsx', 'OriginControls.tsx', 'useOrigin.ts', 'usePlaces.ts', 'PlacesStatus.tsx', 'PlaceSources.tsx'].map((f) => join(ROOT, 'src/ui', f)),
    join(ROOT, 'src/ui/registerTiers.ts'),
    ...walk(join(ROOT, 'packages/core/src/places')),
    join(ROOT, 'packages/core/src/map/view.ts'),
    join(ROOT, 'packages/core/src/map/project.ts'),
    join(ROOT, 'packages/core/src/map/cluster.ts'),
    // The map's roads and names: only src/location/mapDataSource.ts may fetch them.
    join(ROOT, 'packages/core/src/map/streets.ts'),
    join(ROOT, 'packages/core/src/map/labels.ts'),
    ...['useMapData.ts', 'useMapGestures.ts', 'MapRoads.tsx'].map((f) => join(ROOT, 'src/ui', f)),
  ].filter(isSource);

  it('scans the real files', () => {
    const rel = files.map((f) => f.slice(ROOT.length + 1));
    expect(rel).toEqual(expect.arrayContaining(['src/ui/Nearby.tsx', 'src/ui/FreeFoodView.tsx', 'src/ui/useOrigin.ts', 'src/ui/NearbyFilters.tsx', 'src/ui/NearbyPlaceRow.tsx', 'src/ui/NearbyMap.tsx', 'src/ui/NearbyViewSwitch.tsx', 'packages/core/src/map/view.ts', 'src/location/LocationContext.tsx', 'src/location/BrowserLocationProvider.ts', 'packages/core/src/places/rank.ts']));
  });
  it.each(files.map((f) => [f.slice(ROOT.length + 1), f]))('%s mentions no network or storage API', (_n, f) => {
    const code = readFileSync(f, 'utf8');
    // The generated datasets are data (place text); everything else must be clean.
    if (f.includes('/generated/')) return;
    expect(code.match(FORBIDDEN)?.[0]).toBeUndefined();
  });
});

describe('full flow (spec 23, 24)', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  let xhrOpen: ReturnType<typeof vi.spyOn>;
  let beacon: ReturnType<typeof vi.fn>;
  let socket: ReturnType<typeof vi.fn>;
  let consoles: ReturnType<typeof vi.spyOn>[];
  let imageCtor: ReturnType<typeof vi.fn>;
  const realImage = globalThis.Image;
  const realFetch = globalThis.fetch;
  const realSocket = globalThis.WebSocket;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open');
    beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    socket = vi.fn();
    globalThis.WebSocket = socket as unknown as typeof WebSocket;
    consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    imageCtor = vi.fn();
    globalThis.Image = imageCtor as unknown as typeof Image;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    globalThis.WebSocket = realSocket;
    globalThis.Image = realImage;
    consoles.forEach((c) => c.mockRestore());
    xhrOpen.mockRestore();
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    localStorage.clear();
  });

  async function walkFlow() {
    const services = { ...createServices(), places: new StaticPlaceSource() };
    const { container } = render(
      <ServicesProvider services={services}>
        <LocationProviderContext.Provider value={provider}><Nearby score={30} profileSuburb="Carlton" /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    await screen.findByText(/starter list/i);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    openFilters();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fresh produce' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: 'Footscray' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    const links = screen.getAllByRole('link', { name: /in Maps/ });
    expect(links.length).toBeGreaterThan(0);
    links.forEach((l) => fireEvent.click(l));
    return { container, links };
  }

  it('makes no network request except the same-origin manifest and coarse cell paths', async () => {
    await walkFlow();
    for (const [url, init] of fetchSpy.mock.calls) {
      // The not-checked list and the liquor licence register: static files named by a coarse cell, nothing else.
      expect(String(url)).toMatch(/^\/places\/(liquor\/)?(manifest|cells\/\d+_\d+)\.json$/);
      expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
      expect(leaks(String(url), [...DIGITS, '-37.813', '144.963', 'Footscray'])).toBe(false);
    }
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(socket).not.toHaveBeenCalled();
    expect(imageCtor).not.toHaveBeenCalled();
  });

  it('the map asks only for its own road files, stores nothing, has no outside resource and no coordinate in its markup', async () => {
    // A base file that says every square has streets, and empty squares, so zooming in asks for them.
    const squares = Array.from({ length: 14 }, (_, x) => Array.from({ length: 15 }, (_, y) => `${x}_${y}`)).flat();
    const base = { v: 1, unit: 1e-4, names: [], roads: [], suburbs: [], cells: squares };
    fetchSpy.mockImplementation(async (url: string) => ({ ok: true, status: 200, json: async () => (url === '/map/base.json' ? base : { v: 1, unit: 1e-5, names: [], roads: [] }) }));
    const { container } = await walkFlow();
    const requestsBefore = fetchSpy.mock.calls.length;
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    const map = await screen.findByRole('img', { name: /places near you/ });
    await act(async () => {});
    // Opening the map asks for the one file everybody gets, and no square.
    expect(fetchSpy.mock.calls.slice(requestsBefore).map(([u]) => u)).toEqual(['/map/base.json']);
    for (let i = 0; i < 12; i++) await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Zoom in' })); });
    const asked = fetchSpy.mock.calls.slice(requestsBefore + 1);
    expect(asked.length).toBeGreaterThan(0);
    for (const [url, init] of asked) {
      expect(String(url)).toMatch(/^\/map\/streets\/\d+_\d+\.json$/);
      expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
      expect(leaks(String(url), [...DIGITS, '-37.813', '144.963', 'Footscray'])).toBe(false);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const dot = screen.queryAllByRole('button').find((b) => b.getAttribute('data-dot') === 'checked');
    if (dot) {
      fireEvent.keyDown(dot, { key: 'ArrowLeft' });
      fireEvent.click(dot);
    }
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(socket).not.toHaveBeenCalled();
    expect(imageCtor).not.toHaveBeenCalled();
    expect(container.querySelectorAll('svg image, svg use, svg foreignObject, svg script').length).toBe(0);
    // Nothing in the map points anywhere else: no href or src on any map element except the Maps link to the place.
    container.querySelectorAll('svg [href], svg [src], svg [xlink\\:href]').forEach((el) => { throw new Error(`map element links out: ${el.outerHTML}`); });
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
    expect(leaks(map.outerHTML + container.innerHTML, ['-37.81234', '144.96321'])).toBe(false);
  }, 20_000);

  it('logs nothing, so no coordinate reaches the console', async () => {
    await walkFlow();
    const logged = consoles.flatMap((c) => c.mock.calls).map((args) => args.map(String).join(' ')).join('\n');
    expect(consoles.every((c) => c.mock.calls.length === 0)).toBe(true);
    expect(leaks(logged, DIGITS)).toBe(false);
  });

  it('stores nothing: no coordinate, rounded or raw, and not the typed suburb', async () => {
    await walkFlow();
    const stored = dump(localStorage) + dump(sessionStorage) + document.cookie;
    expect(leaks(stored, [...DIGITS, '-37.813', '144.963', 'Footscray'])).toBe(false);
    expect(localStorage.length + sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });

  it('Maps links and image sources carry the place, never the position', async () => {
    const { container, links } = await walkFlow();
    links.forEach((l) => {
      const href = decodeURIComponent(l.getAttribute('href') ?? '');
      expect(leaks(href, [...DIGITS, '-37.813'])).toBe(false);
      expect(href).toContain(l.getAttribute('aria-label')!.replace(/^Open /, '').replace(/ in Maps$/, ''));
    });
    container.querySelectorAll('img').forEach((img) => expect(leaks(img.src, DIGITS)).toBe(false));
  });
});

describe('Free food keeps the position and the filters on the device', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('sends, stores, logs and links nothing, with a location, a suburb and every filter', async () => {
    localStorage.clear();
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const push = vi.spyOn(history, 'pushState');
    const replace = vi.spyOn(history, 'replaceState');
    const xhr = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const href = window.location.href;
    const { container } = render(
      <ServicesProvider services={{ ...createServices(), places: new StaticPlaceSource() }}>
        <LocationProviderContext.Provider value={provider}><FreeFoodView profileSuburb="Carlton" today="2026-12-07" /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Nearest first' }));
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    fireEvent.click(screen.getByRole('button', { name: 'Open today' }));
    openFilters();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Halal' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: 'Footscray' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    const links = screen.getAllByRole('link', { name: /in Maps/ });
    expect(links.length).toBeGreaterThan(0);
    links.forEach((l) => expect(leaks(decodeURIComponent(l.getAttribute('href') ?? ''), [...DIGITS, '-37.813'])).toBe(false));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhr).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
    expect(document.cookie).toBe('');
    logs.forEach((l) => expect(l).not.toHaveBeenCalled());
    expect(leaks(container.innerHTML, ['-37.81234', '144.96321'])).toBe(false);
  }, 20_000);
});

describe('follow me keeps the position on the device', () => {
  const WALK = [{ latitude: -37.81234, longitude: 144.96321 }, { latitude: -37.80456, longitude: 144.96987 }, { latitude: -37.78765, longitude: 144.97654 }];
  const SEEN = ['-37.812', '37.8123', '144.9632', '-37.804', '37.8045', '144.9698', '-37.787', '37.7876', '144.9765'];
  let onFix: (p: { coords: { latitude: number; longitude: number } }) => void;
  const geo = {
    getCurrentPosition: vi.fn((ok: (p: unknown) => void) => ok({ coords: WALK[0] })),
    watchPosition: vi.fn((ok: typeof onFix) => { onFix = ok; return 41; }),
    clearWatch: vi.fn(),
  };
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
    Reflect.deleteProperty(document, 'visibilityState');
    vi.restoreAllMocks();
    localStorage.clear();
  });

  async function startFollowing() {
    Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
    geo.clearWatch.mockClear();
    const fetchSpy = vi.fn(() => Promise.resolve({ ok: false, status: 404 }));
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    const view = render(
      <ServicesProvider services={{ ...createServices(), places: new StaticPlaceSource() }}>
        <Nearby />
      </ServicesProvider>,
    );
    await screen.findByText(/starter list/i);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    // Let the map's own base file settle before following starts.
    await act(async () => { fireEvent.click(screen.getByRole('radio', { name: 'Map' })); });
    fireEvent.click(screen.getByRole('button', { name: 'Follow me' }));
    return { ...view, fetchSpy };
  }

  it('sends, stores, logs and links nothing while the position moves', async () => {
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const push = vi.spyOn(history, 'pushState');
    const replace = vi.spyOn(history, 'replaceState');
    const open = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const href = window.location.href;
    const { container, fetchSpy } = await startFollowing();
    const before = fetchSpy.mock.calls.length;
    for (const coords of WALK) act(() => onFix({ coords }));
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    await act(async () => {});
    expect(fetchSpy.mock.calls.length).toBe(before);
    expect(open).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
    expect(document.cookie).toBe('');
    logs.forEach((l) => expect(l).not.toHaveBeenCalled());
    expect(leaks(container.innerHTML, SEEN)).toBe(false);
  }, 20_000);

  it('loads no cell of any tier while following, with the not-checked list and the liquor register both published', async () => {
    Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
    const asked: string[] = [];
    const fetchStub = vi.fn(async (url: string) => {
      asked.push(url);
      const release = url.includes('liquor') ? '2026-09-30' : '2026-10-21.0';
      const cells = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [cellKey(WALK[0].latitude + ((i % 3) - 1) * 0.015, WALK[0].longitude + (Math.floor(i / 3) - 1) * 0.015), 1]));
      return { ok: true, status: 200, json: async () => (url.endsWith('manifest.json') ? { release, cells } : { release, places: [] }) };
    });
    render(
      <ServicesProvider services={{ ...createServices(), places: new StaticPlaceSource() }}>
        <BulkSourceContext.Provider value={createPlaceSources(fetchStub as unknown as typeof fetch)}><Nearby today="2026-12-10" /></BulkSourceContext.Provider>
      </ServicesProvider>,
    );
    await screen.findByText(/starter list/i);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    await screen.findByRole('heading', { name: 'Not checked by us' });
    expect(asked.filter((u) => u.startsWith('/places/liquor/cells/')).length).toBeGreaterThan(0);
    expect(asked.filter((u) => u.startsWith('/places/cells/')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    fireEvent.click(screen.getByRole('button', { name: 'Follow me' }));
    const before = asked.length;
    for (const coords of [...WALK, { latitude: -37.7, longitude: 145.05 }]) await act(async () => onFix({ coords }));
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await act(async () => {});
    expect(asked).toHaveLength(before);
  }, 20_000);

  it('clears the browser watch on Stop', async () => {
    await startFollowing();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(geo.clearWatch).toHaveBeenCalledWith(41);
  });
  it('clears the browser watch when Nearby is left', async () => {
    const { unmount } = await startFollowing();
    expect(geo.clearWatch).not.toHaveBeenCalled();
    unmount();
    expect(geo.clearWatch).toHaveBeenCalledWith(41);
  });
  it('clears the browser watch when the tab is hidden', async () => {
    await startFollowing();
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(geo.clearWatch).toHaveBeenCalledWith(41);
  });
});

describe('bulk place requests reveal only a coarse cell', () => {
  const requested = async (pos: { lat: number; lng: number }) => {
    const urls: string[] = [];
    await loadBulkFor(pos, async (key) => {
      urls.push(cellPath(key));
      return { release: '2026-10-21.0', places: [] };
    });
    return urls;
  };

  it('every request is a same-origin cell path with no coordinate, rounded or raw', async () => {
    const urls = await requested(RAW);
    expect(urls).toHaveLength(9);
    for (const u of urls) {
      expect(u).toMatch(/^\/places\/cells\/\d+_\d+\.json$/);
      expect(leaks(u, [...DIGITS, '-37.813', '144.963', 'Footscray'])).toBe(false);
    }
  });
  it('the cell is coarse: points hundreds of metres apart ask for the same cells', async () => {
    const a = await requested(RAW);
    const b = await requested({ lat: RAW.lat + 0.0003, lng: RAW.lng + 0.0003 });
    expect(cellKey(RAW.lat, RAW.lng)).toBe(cellKey(RAW.lat + 0.0003, RAW.lng + 0.0003));
    expect(b).toEqual(a);
  });
  it('a position outside Greater Melbourne sends no request at all', async () => {
    expect(await requested({ lat: -33.87, lng: 151.2 })).toEqual([]);
  });
});

describe('share text (spec 24)', () => {
  const NOW = '2026-10-28T10:00:00.000Z';
  const week = [{ itemId: 'a', name: 'Lentils', saving: 2.5, at: NOW }];
  afterEach(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    localStorage.clear();
  });

  async function shared(withOrigin: boolean) {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    const services = { ...createServices(), profiles: new InMemoryProfileStore({ welcomeSeen: true, weekSwaps: week }) };
    const { unmount } = render(
      <ServicesProvider services={services}>
        <LocationProviderContext.Provider value={provider}><App now={() => NOW} /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    const go = async (item: string) => {
      fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
      pickMenuItem(item);
      await screen.findByRole('heading', { level: 1 }); // lazy views: wait for the view's h1
    };
    if (withOrigin) {
      await go('Nearby');
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
      expect(await screen.findByRole('list', { name: 'Places near you' })).toBeInTheDocument();
    }
    await go('My week');
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Share' })); });
    unmount();
    return share.mock.calls[0][0].text as string;
  }

  it('is the same with and without an origin, and is the real builder\'s output', async () => {
    const without = await shared(false);
    const withOrigin = await shared(true);
    expect(withOrigin).toBe(without);
    expect(without).toBe(shareText(weekSummary(week, NOW)));
    expect(leaks(withOrigin, DIGITS)).toBe(false);
  });
});

describe('profile stays untouched (spec 24)', () => {
  afterEach(() => localStorage.clear());

  it('typing and using a suburb leaves profile.suburb and the saved profile unchanged', async () => {
    localStorage.clear();
    const start = { welcomeSeen: true, suburb: 'Carlton', score: 55 };
    const store = new InMemoryProfileStore(start);
    const services = { ...createServices(), profiles: store };
    render(
      <ServicesProvider services={services}>
        <LocationProviderContext.Provider value={provider}><App /></LocationProviderContext.Provider>
      </ServicesProvider>,
    );
    const savesBefore = store.saved.length;
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    pickMenuItem('Nearby');
    const field = await screen.findByLabelText('Your address or suburb');
    expect(field).toHaveValue('Carlton');
    fireEvent.change(field, { target: { value: 'Footscray' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
    expect(await screen.findByText('from the middle of Footscray')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
    expect(store.saved.length).toBe(savesBefore);
    expect(store.load()).toMatchObject(start);
    expect(store.load().suburb).toBe('Carlton');
    expect(JSON.stringify(store.load())).not.toMatch(/Footscray|144\.9|37\.8/);
    expect(leaks(dump(localStorage) + dump(sessionStorage), [...DIGITS, 'Footscray'])).toBe(false);
  });
});
