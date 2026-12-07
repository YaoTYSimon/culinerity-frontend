import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { cellKey, type RegisterPlace, type BulkManifest, type CellShard, type LocationProvider, type Place, type PlaceSource } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const RELEASE = '2026-10-21.0';

const places = (n: number, south = false): PlaceSource => ({
  sources: async () => [],
  list: async () => Array.from({ length: n }, (_, i): Place => ({
    id: `p${i}`, name: `Place ${String(i).padStart(2, '0')}`, kind: 'market', lat: CBD.lat + (south ? -0.003 - i * 0.00005 : 0.003 + i * 0.0006), lng: CBD.lng,
    address: '1 Test Street', suburb: 'Testville', priceBand: 'mid', priceBasis: 'typical', fit: i % 2 ? ['meals'] : ['fresh'],
    access: 'open', sourceId: 'test', verification: 'primary', checked: '2026-01-01',
  })),
});
const shard = (count: number, relief = 0) => ({
  release: RELEASE,
  places: Array.from({ length: count }, (_, i) => ({
    id: `ovt-${i}`, name: `Bulk ${i}`, kind: i < relief ? 'food-relief' : 'bakery', lat: CBD.lat - 0.002 - i * 0.0004, lng: CBD.lng,
    address: `${i} High St`, postcode: '3000', sourceDataset: 'meta', licence: 'CDLA-Permissive-2.0',
  })),
}) as unknown as CellShard;
const bulkSource = (count: number | null, relief = 0): BulkSource => ({
  manifest: async () => (count === null ? null : ({ release: RELEASE, cells: {} } as BulkManifest)),
  cell: () => async (key) => (key === cellKey(CBD.lat, CBD.lng) ? shard(count ?? 0, relief) : { release: RELEASE, places: [] }),
});

const census = (n: number, same = false): RegisterPlace[] => Array.from({ length: n }, (_, i) => ({
  id: `clue-${i}-1`, name: `Census ${i}`, kind: i % 2 ? 'takeaway' : 'cafe-restaurant', lat: CBD.lat + 0.004 + (same ? 0 : i * 0.0005), lng: CBD.lng + 0.001,
  address: `${i} Census St MELBOURNE`, postcode: '3000',
}));

async function open(opts: { n?: number; bulk?: number | null; typed?: string; empty?: boolean; noPosition?: boolean; register?: RegisterPlace[]; today?: string; relief?: number; south?: boolean } = {}) {
  const services = { ...createServices(), places: places(opts.empty ? 0 : (opts.n ?? 5), opts.south) };
  render(
    <ServicesProvider services={services}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={bulkSource(opts.bulk === undefined ? null : opts.bulk, opts.relief)}><Nearby today={opts.today ?? "2026-11-03"} register={opts.register ?? []} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await screen.findByText(/^Use your location/);
  if (opts.typed) {
    fireEvent.change(screen.getByLabelText('Your address or suburb'), { target: { value: opts.typed } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this' }));
  } else if (!opts.noPosition) {
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
  }
}
const toMap = async () => { fireEvent.click(screen.getByRole('radio', { name: 'Map' })); return screen.findByRole('img', { name: /places? near you/ }); };
/** Zooms until no bubble is left, so a test can look at single marks. */
const split = () => { for (let i = 0; i < 12 && document.querySelector('[data-dot="cluster"]'); i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' })); };
const toSingles = async () => { const map = await toMap(); split(); return map; };
const checkedDots = () => screen.getAllByRole('button').filter((b) => b.getAttribute('data-dot') === 'checked');
const viewBox = () => screen.getByRole('img', { name: /places? near you/ }).getAttribute('viewBox')!.split(' ').map(Number);

afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

describe('map credits and focus', () => {
  it('shows the licence line of everything the map draws, under the key', async () => {
    await open({ n: 2, bulk: 2, register: census(2) });
    await toMap();
    const credits = screen.getByRole('list', { name: 'Map data credits' });
    expect(credits).toHaveTextContent('Vicmap Admin, State of Victoria, CC BY 4.0');
    expect(credits).toHaveTextContent('Overture Maps Foundation, CDLA-Permissive-2.0');
    expect(credits).toHaveTextContent('City of Melbourne CLUE census 2024, CC BY 4.0');
  });

  it('names only what is on the map', async () => {
    await open({ n: 2 });
    await toMap();
    expect(within(screen.getByRole('list', { name: 'Map data credits' })).getAllByRole('listitem')).toHaveLength(1);
  });

  it('takes marks and bubbles outside the window out of the tab order', async () => {
    await open({ n: 40 });
    await toSingles();
    const all = () => [...document.querySelectorAll<SVGGElement>('[data-dot="checked"], [data-dot="cluster"]')];
    const check = () => {
      const [x, y, w, h] = viewBox();
      for (const el of all()) {
        const [cx, cy] = [Number(el.dataset.x), Number(el.dataset.y)];
        const inside = cx >= x && cx <= x + w && cy >= y && cy <= y + h;
        expect(el.getAttribute('tabindex')).toBe(inside ? '0' : '-1');
      }
    };
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    check();
    expect(all().some((el) => el.getAttribute('tabindex') === '-1')).toBe(true);
  });
});

describe('List | Map switch', () => {
  it('opens on List with the list as the source of truth, and switches both ways', async () => {
    await open();
    expect(screen.getByRole('radio', { name: 'List' })).toBeChecked();
    expect(screen.getByRole('list', { name: 'Places near you' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /places? near you/ })).toBeNull();
    await toMap();
    expect(screen.getByRole('radio', { name: 'Map' })).toBeChecked();
    expect(screen.queryByRole('list', { name: 'Places near you' })).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(screen.getByRole('list', { name: 'Places near you' })).toBeInTheDocument();
  });
  it('has no switch and no map when nothing is found', async () => {
    await open({ empty: true });
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('img', { name: /places? near you/ })).toBeNull();
  });
  it('shows no switch before there is a position', async () => {
    await open({ noPosition: true });
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('img', { name: /places? near you/ })).toBeNull();
  });
});

describe('map dots', () => {
  it('summarises in the label and draws one focusable button per checked place, in distance order', async () => {
    await open({ n: 5, bulk: 3 });
    const map = await toMap();
    expect(map).toHaveAccessibleName('8 places near you. You are here');
    split();
    const dots = checkedDots();
    expect(dots.map((d) => d.getAttribute('aria-label')!.split(',')[0])).toEqual(['Place 00', 'Place 01', 'Place 02', 'Place 03', 'Place 04']);
    dots.forEach((d) => expect(d).toHaveAttribute('tabindex', '0'));
  });
  it('draws checked and not-checked differently: solid and focusable versus a hollow ring that is hidden from assistive tech', async () => {
    await open({ n: 2, bulk: 3 });
    const map = await toSingles();
    const rings = map.querySelectorAll('[data-dot="unchecked"]');
    expect(rings).toHaveLength(3);
    rings.forEach((r) => {
      expect(r).toHaveAttribute('aria-hidden', 'true');
      expect(r.querySelector('path')).toHaveAttribute('fill', 'transparent');
      expect(r).not.toHaveAttribute('tabindex');
    });
    const mark = checkedDots()[0].querySelector('path')!;
    expect(mark).toHaveAttribute('fill', `var(--price-${checkedDots()[0].getAttribute('data-price')})`);
    expect(Number(rings[0].getAttribute('data-r'))).toBeLessThan(Number(checkedDots()[0].getAttribute('data-r')));
  });
  it('follows the current filters', async () => {
    await open({ n: 6, bulk: 3 });
    await toSingles();
    expect(checkedDots()).toHaveLength(6);
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Meals' }));
    await toSingles();
    expect(checkedDots()).toHaveLength(3);
    expect(screen.getByRole('img', { name: /places? near you/ })).toHaveAccessibleName(/(^| of )3 places near you/);
  });
  it('draws every not-checked place, so the map total is the list total', async () => {
    await open({ n: 14, bulk: 320 });
    const map = await toMap();
    expect(map).toHaveAccessibleName(/ of 334 places near you/);
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    expect(map).toHaveAccessibleName(/^334 places near you/);
    expect(screen.getByTestId('place-count').textContent).toBe('334 places');
  });
  it('draws the user dot only when there is a position, and says where it is', async () => {
    await open({ typed: 'Footscray' });
    const map = await toMap();
    expect(document.querySelector('[data-testid="map-you"]')).not.toBeNull();
    expect(map).toHaveAccessibleName(/You are here \(middle of Footscray\)/);
  });
});

const inWindow = (map: Element, el: Element) => {
  const [x, y, w, h] = map.getAttribute('viewBox')!.split(' ').map(Number);
  const cx = Number(el.getAttribute('data-x') ?? el.getAttribute('cx'));
  const cy = Number(el.getAttribute('data-y') ?? el.getAttribute('cy'));
  return cx >= x && cx <= x + w && cy >= y && cy <= y + h;
};

describe('local view', () => {
  it('opens on a local window, not the whole of Melbourne, and says how many dots are in view', async () => {
    await open({ n: 30, bulk: 320 });
    const map = await toMap();
    expect(viewBox()[2]).toBeLessThan(200);
    expect(map.getAttribute('aria-label')).toMatch(/^\d+ of 350 places near you/);
  });
  it('Whole map shows everything and zooming in from the local view still works', async () => {
    await open({ n: 4 });
    await toMap();
    expect(viewBox()[2]).toBeLessThan(200);
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    expect(viewBox()[2]).toBe(1000);
  });
  it('draws the hollow rings for the not-checked tier inside the window, thick enough to read', async () => {
    await open({ n: 3, bulk: 6 });
    const map = await toMap();
    const marks = [...map.ownerDocument.querySelectorAll('[data-dot]')];
    marks.forEach((r) => expect(inWindow(map, r)).toBe(true));
    split();
    const rings = [...map.querySelectorAll('[data-dot="unchecked"]')];
    expect(rings).toHaveLength(6);
    const w = viewBox()[2];
    const outline = rings[0].querySelector('path')!;
    expect(Number(outline.getAttribute('stroke-width')) / w).toBeGreaterThanOrEqual(0.004);
    expect(Number(rings[0].getAttribute('data-r')) / w).toBeGreaterThanOrEqual(0.012);
    expect(outline).toHaveAttribute('stroke', `var(--price-${rings[0].getAttribute('data-price')})`);
  });
});

describe('your position', () => {
  it('is a filled accent dot with a larger ring, drawn on top of every other dot and inside the window', async () => {
    await open({ n: 5, bulk: 3 });
    const map = await toMap();
    const you = map.ownerDocument.querySelector('[data-testid="map-you"]')!;
    expect(you).not.toBeNull();
    const [outer, dot] = [...you.querySelectorAll('circle')];
    expect(dot).toHaveAttribute('fill', 'var(--accent)');
    expect(Number(outer.getAttribute('r'))).toBeGreaterThan(Number(dot.getAttribute('r')));
    expect(inWindow(map, dot)).toBe(true);
    split();
    expect(Number(map.ownerDocument.querySelector('[data-testid="map-you"] circle:nth-of-type(2)')!.getAttribute('r'))).toBeGreaterThan(Number(checkedDots()[0].getAttribute('data-r')));
    // Later in document order than every checked dot and every ring, so it paints over them.
    const all = [...map.ownerDocument.querySelectorAll('[data-dot], [data-testid="map-you"]')];
    expect(all[all.length - 1]).toBe(you);
    // The map has two stacked svgs; yours is in the upper one.
    const svgs = [...map.ownerDocument.querySelectorAll('svg[viewBox]')].filter((s) => s.getAttribute('aria-label'));
    expect(svgs[svgs.length - 1].contains(you)).toBe(true);
    expect(you.querySelector('text')?.textContent).toBe('You');
  });
});

describe('the You word', () => {
  /** How far a bubble reaches into the word's box; the box is the one the map reserves for it. */
  const covered = () => {
    const text = document.querySelector('[data-testid="map-you-label"]')!;
    const fs = Number(text.getAttribute('font-size'));
    const [x, base] = [Number(text.getAttribute('x')), Number(text.getAttribute('y'))];
    const [halfW, top, bottom] = [fs * 1.1, base - fs, base + fs * 0.2];
    return [...document.querySelectorAll<SVGGElement>('[data-dot="cluster"]')].some((g) => {
      const circle = g.querySelectorAll('circle')[2];
      const [cx, cy, r] = ['cx', 'cy', 'r'].map((a) => Number(circle.getAttribute(a)));
      return Math.hypot(cx - Math.max(x - halfW, Math.min(cx, x + halfW)), cy - Math.max(top, Math.min(cy, bottom))) < r;
    });
  };

  it('moves off a bubble that sits just under you, so its number can be read', async () => {
    await open({ n: 5, south: true });
    await toMap();
    expect(document.querySelector('[data-dot="cluster"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="map-you-label"]')).toHaveTextContent('You');
    expect(covered()).toBe(false);
  });
});

describe('selecting a dot', () => {
  it('shows the name, distance and a Maps link that names the place only', async () => {
    await open({ n: 3 });
    await toSingles();
    fireEvent.click(checkedDots()[1]);
    const link = screen.getByRole('link', { name: 'Open Place 01 in Maps' });
    const href = decodeURIComponent(link.getAttribute('href')!);
    expect(href).toContain('Place 01 1 Test Street');
    expect(href).not.toMatch(/37\.8|144\.9/);
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getAllByText('Place 01').length).toBeGreaterThan(0);
    expect(checkedDots()[1]).toHaveAttribute('aria-pressed', 'true');
  });
  it('selects with the keyboard', async () => {
    await open({ n: 3 });
    await toSingles();
    fireEvent.keyDown(checkedDots()[2], { key: 'Enter' });
    expect(screen.getByRole('link', { name: 'Open Place 02 in Maps' })).toBeInTheDocument();
  });
  it('a not-checked ring selects by click, with a Maps link but no Show in list', async () => {
    await open({ n: 2, bulk: 2 });
    const map = await toSingles();
    fireEvent.click(map.querySelector('[data-dot="unchecked"]')!);
    expect(screen.getByRole('link', { name: 'Open Bulk 0 in Maps' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show in list' })).toBeNull();
  });
  it('Show in list switches to the list and focuses that row, even one past the first page', async () => {
    await open({ n: 15 });
    await toSingles();
    fireEvent.click(checkedDots()[14]);
    fireEvent.click(screen.getByRole('button', { name: 'Show in list' }));
    expect(screen.getByRole('radio', { name: 'List' })).toBeChecked();
    const row = document.getElementById('nearby-place-p14')!;
    expect(row).not.toBeNull();
    expect(within(row).getByRole('heading', { name: 'Place 14' })).toBeInTheDocument();
    expect(row).toHaveFocus();
  });
});

describe('zoom', () => {
  it('buttons change the viewBox and Whole map shows everything', async () => {
    await open({ n: 4 });
    await toMap();
    const start = viewBox();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const zin = viewBox();
    expect(zin[2]).toBeLessThan(start[2]);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(viewBox()[2]).toBeGreaterThan(zin[2]);
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    expect(viewBox()[2]).toBe(1000);
  });
  it('keeps dots the same size on screen: the radius shrinks with the window', async () => {
    await open({ n: 1 });
    await toMap();
    const r = () => Number(checkedDots()[0].getAttribute('data-r'));
    const before = r();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(r() / before).toBeCloseTo(0.6, 1);
    expect(r()).toBeLessThan(before);
  });
  it('arrow keys pan and + zooms when the map has focus', async () => {
    await open({ n: 1 });
    await toMap();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const a = viewBox();
    fireEvent.keyDown(checkedDots()[0], { key: 'ArrowRight' });
    expect(viewBox()[0]).toBeGreaterThan(a[0]);
    fireEvent.keyDown(checkedDots()[0], { key: '+' });
    expect(viewBox()[2]).toBeLessThan(a[2]);
  });
});

describe('council census dots', () => {
  const regDots = () => [...document.querySelectorAll('[data-dot="register"]')];
  it('draws an outline with a centre dot: a third look beside the filled and the outline marks, hidden from assistive tech and not focusable', async () => {
    await open({ n: 2, bulk: 2, register: census(3) });
    const map = await toSingles();
    const d = regDots();
    expect(d).toHaveLength(3);
    d.forEach((el) => {
      const colour = `var(--price-${el.getAttribute('data-price')})`;
      expect(el.querySelector('path')).toHaveAttribute('stroke', colour);
      expect(el.querySelector('path')).toHaveAttribute('fill', 'transparent');
      expect(el.querySelector('circle')).toHaveAttribute('fill', colour);
      expect(el).toHaveAttribute('aria-hidden', 'true');
      expect(el).not.toHaveAttribute('tabindex');
    });
    expect(map.querySelector('[data-dot="unchecked"] circle')).toBeNull();
    expect(checkedDots()).toHaveLength(2);
    expect(map).toHaveAccessibleName(/(^| of )7 places near you/);
  });
  it('shows name, tier and a Maps link on tap, with no Show in list', async () => {
    await open({ n: 1, register: census(2) });
    await toSingles();
    fireEvent.click(regDots()[0]);
    expect(screen.getByRole('link', { name: 'Open Census 0 in Maps' })).toBeInTheDocument();
    expect(screen.getAllByText('Council census 2024, may have closed').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Show in list' })).toBeNull();
    expect(decodeURIComponent(screen.getByRole('link', { name: 'Open Census 0 in Maps' }).getAttribute('href')!)).toContain('0 Census St MELBOURNE 3000');
  });
  it('spreads tenancies that share one point so every dot stays separate and tappable', async () => {
    await open({ n: 1, register: census(6, true) });
    await toSingles();
    const pts = regDots().map((el) => `${el.getAttribute('data-x')},${el.getAttribute('data-y')}`);
    expect(new Set(pts).size).toBe(6);
    fireEvent.click(regDots()[5]);
    expect(screen.getByRole('link', { name: 'Open Census 5 in Maps' })).toBeInTheDocument();
  });
  it('has a map even when only the register has places, and a key to the three dot looks', async () => {
    await open({ empty: true, register: census(2) });
    await toMap();
    const key = screen.getByRole('list', { name: 'Key to the dots' });
    expect(within(key).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Council census 2024, may have closed']);
  });
  it('the key names every tier on the map', async () => {
    await open({ n: 2, bulk: 2, register: census(2) });
    await toMap();
    const key = screen.getByRole('list', { name: 'Key to the dots' });
    expect(within(key).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Places checked by us', 'Not checked by us', 'Council census 2024, may have closed']);
  });
  it('hides them under the same filters that hide the list tier, and keeps them under Cafes and takeaway', async () => {
    await open({ n: 3, register: census(3) });
    await toSingles();
    expect(regDots()).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Walk in' }));
    await toSingles();
    expect(regDots()).toHaveLength(0);
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Markets' }));
    await toSingles();
    expect(regDots()).toHaveLength(0);
  });
  it('leaves them out once the register is more than a year old', async () => {
    await open({ n: 2, register: census(3), today: '2028-02-01' });
    await toMap();
    expect(regDots()).toHaveLength(0);
  });
});

describe('clusters', () => {
  const bubbles = () => [...document.querySelectorAll('[data-dot="cluster"]')];
  const marks = () => document.querySelectorAll('[data-dot="checked"], [data-dot="unchecked"], [data-dot="register"]');
  const counted = () => bubbles().reduce((n, b) => n + Number(b.getAttribute('data-count')), 0) + marks().length;

  it('puts crowded places in a bubble that says how many and the cheapest group, as a button with a shape', async () => {
    await open({ n: 6, bulk: 8 });
    await toMap();
    expect(bubbles().length).toBeGreaterThan(0);
    expect(counted()).toBe(14);
    const b = bubbles()[0];
    expect(b).toHaveAttribute('role', 'button');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(b.getAttribute('aria-label')).toMatch(/^\d+ places here, cheapest group: .+, nearest .+\. Zoom in$/); // the distance tells two like bubbles apart
    expect(b.querySelector('text')!.textContent).toBe(b.getAttribute('data-count'));
    expect(b.querySelector('path')).toHaveAttribute('fill', `var(--price-${b.getAttribute('data-price')})`);
    // 44px across at the assumed 360px map width.
    const hit = b.querySelector('circle')!;
    expect(Number(hit.getAttribute('r')) / viewBox()[2] * 360).toBeCloseTo(22, 1);
    expect(screen.getByText(/A number is several places/)).toBeVisible();
  });
  it('splits into single marks on zoom: a tap or Enter zooms closer, and at the closest zoom nothing is clustered', async () => {
    await open({ n: 6 });
    await toMap();
    const before = viewBox()[2];
    fireEvent.click(bubbles()[0]);
    expect(viewBox()[2]).toBeLessThanOrEqual(before / 2 + 0.01);
    expect(screen.getByRole('button', { name: 'Zoom in' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    fireEvent.keyDown(bubbles()[0], { key: 'Enter' });
    expect(viewBox()[2]).toBeLessThan(1000);
    for (let i = 0; i < 10; i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(bubbles()).toHaveLength(0);
    expect(checkedDots()).toHaveLength(6);
  });
  it('never hides food support in a bubble: it is drawn on top, and stays on the whole map', async () => {
    const support: RegisterPlace[] = [];
    await open({ n: 4, bulk: 8, register: support, relief: 2 });
    await toMap();
    const free = () => [...document.querySelectorAll('[data-price="support"]:not([data-dot="cluster"])[data-dot]')];
    expect(free()).toHaveLength(2);
    const all = [...document.querySelectorAll('[data-dot]')];
    const lastBubble = Math.max(...bubbles().map((b) => all.indexOf(b)));
    free().forEach((f) => expect(all.indexOf(f)).toBeGreaterThan(lastBubble));
    expect(bubbles().every((b) => b.getAttribute('data-price') !== 'support')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Whole map' }));
    expect(free()).toHaveLength(2);
  });
  it('leaves the list as it was: every place is still listed', async () => {
    await open({ n: 6 });
    await toMap();
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));
    expect(within(screen.getByRole('list', { name: 'Places near you' })).getAllByRole('listitem')).toHaveLength(6);
  });
});
