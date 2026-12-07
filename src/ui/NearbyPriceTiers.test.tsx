import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { cellKey, type BulkManifest, type CellShard, type DietRule, type LocationProvider, type Place, type PlaceSource, type RegisterPlace } from '@culinerity/core';
import { BulkSourceContext } from '../location/BulkContext';
import type { BulkSource } from '../location/cellFetcher';
import { LocationProviderContext } from '../location/LocationContext';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { Nearby } from './Nearby';

const CBD = { lat: -37.8136, lng: 144.9631 };
const provider: LocationProvider = { locate: () => Promise.resolve({ ok: true, ...CBD }) };
const RELEASE = '2026-10-21.0';

const mk = (id: string, name: string, kind: Place['kind'], step: number, over: Partial<Place> = {}): Place => ({
  id, name, kind, lat: CBD.lat + 0.001 * step, lng: CBD.lng, address: '1 Test Street', suburb: 'Testville', priceBand: 'mid', priceBasis: 'typical',
  fit: ['meals'], access: 'open', sourceId: 't', verification: 'primary', checked: '2026-10-01', ...over,
});
const PLACES = [
  mk('hi', 'Posh Table', 'cafe-restaurant', 1, { priceBand: 'pricier', priceBasis: 'stated', prices: { items: [{ name: 'a', price: '$40' }, { name: 'b', price: '$50' }], sourceId: 't', checked: '2026-10-01' } }),
  mk('mid', 'Corner Eatery', 'cafe-restaurant', 2),
  mk('kfc', 'KFC Testville', 'takeaway', 3),
  mk('bud', 'Chip Counter', 'takeaway', 4),
  mk('sup', 'Open Pantry', 'food-relief', 5, { priceBand: 'free', priceBasis: 'stated' }),
  mk('far', 'Far Pantry', 'food-relief', 120, { priceBand: 'free', priceBasis: 'stated' }),
];
const source: PlaceSource = { sources: async () => [], list: async () => PLACES };
const SHARD = {
  release: RELEASE,
  places: [
    { id: 'ovt-1', name: 'Western Halal Meats', kind: 'butcher', lat: CBD.lat - 0.002, lng: CBD.lng, address: '2 High St', postcode: '3000', sourceDataset: 'meta', licence: 'CC0-1.0' },
    { id: 'ovt-2', name: 'Subway', kind: 'takeaway', lat: CBD.lat - 0.003, lng: CBD.lng, address: '3 High St', postcode: '3000', sourceDataset: 'meta', licence: 'CC0-1.0' },
  ],
} as unknown as CellShard;
const bulk: BulkSource = {
  manifest: async () => ({ release: RELEASE, cells: {} }) as BulkManifest,
  cell: () => async (key) => (key === cellKey(CBD.lat, CBD.lng) ? SHARD : { release: RELEASE, places: [] }),
};
const REGISTER: RegisterPlace[] = [{ id: 'clue-1-1', name: 'Shakahari Vegetarian Restaurant', kind: 'cafe-restaurant', lat: CBD.lat + 0.002, lng: CBD.lng + 0.001, address: '9 Census St MELBOURNE', postcode: '3000' }];

async function open(foodRules?: DietRule[]) {
  render(
    <ServicesProvider services={{ ...createServices(), places: source }}>
      <LocationProviderContext.Provider value={provider}>
        <BulkSourceContext.Provider value={bulk}><Nearby today="2026-11-03" register={REGISTER} foodRules={foodRules} /></BulkSourceContext.Provider>
      </LocationProviderContext.Provider>
    </ServicesProvider>,
  );
  await screen.findByText(/^Use your location/);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use my location' })); });
  await screen.findByText('Western Halal Meats');
}
const countLine = () => screen.getByTestId('place-count').textContent;
const checkedList = () => screen.getByRole('list', { name: 'Places near you' });
const names = () => within(checkedList()).getAllByRole('heading').map((h) => h.textContent);
const row = (name: string) => screen.getByRole('heading', { name }).closest('li') as HTMLElement;
const openFilters = () => {
  const b = screen.getByRole('button', { name: /^Filters/ });
  if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b);
};

describe('price groups on the list', () => {
  it('every row has a shape, the group word and how we know', async () => {
    await open();
    const expected = [
      ['Posh Table', 'high', 'High-end', 'From their menu'],
      ['Corner Eatery', 'mid', 'Mid-range', 'Typical, not checked'],
      ['KFC Testville', 'chain', 'Chain', 'Typical, not checked'],
      ['Chip Counter', 'budget', 'Budget', 'Typical, not checked'],
      ['Subway', 'chain', 'Chain', 'Typical, not checked'],
      ['Shakahari Vegetarian Restaurant', 'mid', 'Mid-range', 'Typical, not checked'],
    ];
    for (const [name, group, word, how] of expected) {
      const li = row(name);
      expect(li.querySelector(`svg[data-price="${group}"]`), name).not.toBeNull();
      expect(within(li).getByText(word), name).toBeVisible();
      expect(within(li).getByText(how), name).toBeVisible();
    }
    // A checked food support row has no price to qualify: the mark, the group and "Free" only where stated.
    expect(row('Open Pantry').querySelector('svg[data-price="support"]')).not.toBeNull();
    expect(within(row('Open Pantry')).getByText('Food support')).toBeVisible();
    expect(within(row('Open Pantry')).getByText('Free')).toBeVisible();
    expect(row('Open Pantry').textContent).not.toMatch(/Typical, not checked|From their/);
    expect(within(row('Western Halal Meats')).getByText('Price not known')).toBeVisible();
  });

  it('draws the tier as the style: filled, outline, outline with a dot', async () => {
    await open();
    expect(row('Posh Table').querySelector('svg[data-price]')).toHaveAttribute('data-tier', 'checked');
    expect(row('Subway').querySelector('svg[data-price]')).toHaveAttribute('data-tier', 'unchecked');
    expect(row('Shakahari Vegetarian Restaurant').querySelector('svg[data-price]')).toHaveAttribute('data-tier', 'register');
    expect(row('Shakahari Vegetarian Restaurant').querySelector('svg[data-price] circle')).not.toBeNull();
  });

  it('sorts Nearest by default; Cheapest first orders by group within 10 km', async () => {
    await open();
    const sort = screen.getByRole('radiogroup', { name: 'Sort' });
    expect(within(sort).getByRole('radio', { name: 'Nearest' })).toBeChecked();
    fireEvent.click(within(sort).getByRole('radio', { name: 'Cheapest first' }));
    expect(names()).toEqual(['Open Pantry', 'Chip Counter', 'KFC Testville', 'Corner Eatery', 'Posh Table']);
    expect(screen.getByText('Within 10 km, cheapest first.')).toBeVisible();
    const rest = screen.getByRole('list', { name: 'Not checked by us places near you' });
    expect(within(rest).getAllByRole('heading').map((h) => h.textContent)).toEqual(['Subway', 'Western Halal Meats']);
    fireEvent.click(within(sort).getByRole('radio', { name: 'Nearest' }));
    expect(names()).toContain('Far Pantry');
  });

  it('keeps a key of all six groups in cheapest-first order', async () => {
    await open();
    fireEvent.click(screen.getByText('Colours and shapes', { selector: 'summary span' }));
    const key = screen.getByRole('list', { name: 'Colours and shapes' });
    expect(within(key).getAllByRole('listitem').map((li) => li.querySelector('svg')!.getAttribute('data-price'))).toEqual(['support', 'budget', 'chain', 'mid', 'high', 'unknown']);
    expect(screen.getByText(/Chains sit between budget and mid-range/)).toBeVisible();
  });

});

describe('price pills above the map and list', () => {
  const row6 = () => screen.getByRole('group', { name: 'Filter by price' });
  const pill = (name: RegExp) => within(row6()).getByRole('button', { name });

  it('count the places of each group, in cheapest-first order, with All and the total in one count', async () => {
    await open();
    expect(within(row6()).getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([
      'All', 'Food support, 2 places', 'Budget, 1 place', 'Chain, 2 places', 'Mid-range, 2 places', 'High-end, 1 place', 'Price not known, 1 place',
    ]);
    within(row6()).getAllByRole('button').forEach((b, i) => expect(b).toHaveAttribute('aria-pressed', String(i === 0)));
    expect(countLine()).toBe('9 places');
  });

  const pressed = () => within(row6()).getAllByRole('button').filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => (x.getAttribute('aria-label') ?? x.textContent)!.split(',')[0]);

  it('one tap shows only that group in every tier, further taps add and take out, and All resets', async () => {
    await open();
    expect(pressed()).toEqual(['All']);
    fireEvent.click(pill(/^Chain/));
    expect(pressed()).toEqual(['Chain']);
    expect(names()).toEqual(['KFC Testville']);
    expect(screen.getByText('Subway')).toBeInTheDocument();
    expect(screen.queryByText('Western Halal Meats')).toBeNull();
    expect(screen.queryByText('Shakahari Vegetarian Restaurant')).toBeNull();
    expect(countLine()).toBe('2 of 9 places');
    expect(pill(/^Chain/)).toHaveAccessibleName('Chain, 2 places');
    fireEvent.click(pill(/^Mid/));
    expect(pressed()).toEqual(['Chain', 'Mid-range']);
    expect(names()).toEqual(['Corner Eatery', 'KFC Testville']);
    expect(screen.getByText('Shakahari Vegetarian Restaurant')).toBeInTheDocument();
    expect(countLine()).toBe('4 of 9 places');
    fireEvent.click(pill(/^Chain/));
    expect(pressed()).toEqual(['Mid-range']);
    fireEvent.click(pill(/^Mid/));
    expect(pressed()).toEqual(['All']);
    expect(countLine()).toBe('9 places');
    fireEvent.click(pill(/^Budget/));
    fireEvent.click(pill(/^All$/));
    expect(pressed()).toEqual(['All']);
    expect(countLine()).toBe('9 places');
  });

  it('are one row that scrolls on a narrow screen, wraps on a wide one, and leaves room for the focus ring', async () => {
    await open();
    expect(row6()).toHaveClass('overflow-x-auto', 'sm:flex-wrap', 'p-1');
    within(row6()).getAllByRole('button').forEach((b) => expect(b).toHaveClass('shrink-0', 'whitespace-nowrap'));
  });

  it('says how the pills work to a screen reader, and draws a hidden group struck through', async () => {
    await open();
    expect(row6()).toHaveAccessibleDescription('Pick a group to show only it, then pick more to add them. All shows every group.');
    expect(row6().querySelector('.line-through')).toBeNull();
    fireEvent.click(pill(/^Chain/));
    expect(row6().querySelectorAll('.line-through')).toHaveLength(5);
  });

  it('counts follow the other filters', async () => {
    await open();
    openFilters();
    fireEvent.click(within(screen.getByRole('group', { name: 'Diet' })).getByRole('checkbox', { name: 'Halal' }));
    expect(pill(/^Price not known/)).toHaveAccessibleName('Price not known, 1 place');
    expect(pill(/^Chain/)).toHaveAccessibleName('Chain, 0 places');
    expect(countLine()).toBe('1 place');
  });

  it('shares one state with the Price pills inside Filters', async () => {
    await open();
    openFilters();
    const price = screen.getByRole('group', { name: 'Price' });
    expect(within(price).getAllByRole('checkbox')).toHaveLength(6);
    within(price).getAllByRole('checkbox').forEach((c) => expect(c).not.toBeChecked());
    fireEvent.click(pill(/^Chain/));
    expect(within(price).getByRole('checkbox', { name: 'Chain' })).toBeChecked();
    fireEvent.click(within(price).getByRole('checkbox', { name: 'Mid-range' }));
    expect(pill(/^Mid/)).toHaveAttribute('aria-pressed', 'true');
    expect(countLine()).toBe('4 of 9 places');
    // The row itself shows price, so it adds no number or removable pill to Filters; Clear still resets it.
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveAccessibleName('Filters');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    within(price).getAllByRole('checkbox').forEach((c) => expect(c).not.toBeChecked());
  });

  it('sit above the map too, replace its key, and filter its marks', async () => {
    await open();
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    await screen.findByRole('img', { name: /places near you/ });
    expect(screen.queryByRole('list', { name: 'Colours and shapes' })).toBeNull();
    fireEvent.click(pill(/^Chain/));
    expect(screen.getByRole('img', { name: /places near you/ })).toHaveAccessibleName(/^2 places near you/);
  });
});

describe('diet from names', () => {
  it('says a name is only a name, on the row', async () => {
    await open();
    expect(within(row('Western Halal Meats')).getByText('Says halal in its name, not checked')).toBeVisible();
    expect(within(row('Shakahari Vegetarian Restaurant')).getByText('Says vegetarian in its name, not checked')).toBeVisible();
    expect(screen.queryByText(/certified/i)).toBeNull();
  });

  it('a diet pill keeps name matches and asks people to check certification; nothing is stored or put in the URL', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const before = window.location.href;
    await open();
    openFilters();
    fireEvent.click(within(screen.getByRole('group', { name: 'Diet' })).getByRole('checkbox', { name: 'Halal' }));
    expect(screen.getByText('Western Halal Meats')).toBeInTheDocument();
    expect(screen.queryByText('Subway')).toBeNull();
    expect(screen.getByText('Ask the venue about certification.')).toBeVisible();
    expect(setItem).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
    setItem.mockRestore();
  });

  it('offers my food rules only when My food has a diet we can filter, and copies them in one tap', async () => {
    await open(['halal', 'noPork']);
    openFilters();
    fireEvent.click(screen.getByRole('button', { name: 'Use my food rules' }));
    expect(screen.getByRole('checkbox', { name: 'Halal' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Vegan' })).not.toBeChecked();
  });

  it('shows no food rules button without such a rule', async () => {
    await open(['noPork']);
    openFilters();
    expect(screen.queryByRole('button', { name: 'Use my food rules' })).toBeNull();
  });
});

describe('map', () => {
  it('colours and shapes each dot by group, keeps the tier style, and has a key', async () => {
    await open();
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    await screen.findByRole('img', { name: /places near you/ });
    for (let i = 0; i < 12 && document.querySelector('[data-dot="cluster"]'); i++) fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const checked = screen.getAllByRole('button').filter((b) => b.getAttribute('data-dot') === 'checked');
    const chain = checked.find((d) => d.getAttribute('data-price') === 'chain')!;
    expect(chain).toHaveAccessibleName(/^KFC Testville, Chain, /);
    expect(chain.querySelector('path')).toHaveAttribute('fill', 'var(--price-chain)');
    const ring = document.querySelector('[data-dot="unchecked"][data-price="chain"] path')!;
    expect(ring).toHaveAttribute('fill', 'transparent');
    expect(ring).toHaveAttribute('stroke', 'var(--price-chain)');
    expect(document.querySelector('[data-dot="register"] circle')).toHaveAttribute('fill', 'var(--price-mid)');
    expect(screen.getByRole('group', { name: 'Filter by price' })).toBeVisible();
    expect(screen.queryByRole('radiogroup', { name: 'Sort' })).toBeNull();
    fireEvent.click(chain);
    expect(screen.getAllByText('Typical, not checked').length).toBeGreaterThan(0);
  });
});

describe('diet Any / All', () => {
  const pick = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: 'Diet' })).getByRole('checkbox', { name }));
  it('appears only with two diets, defaults to Any, and All narrows the list', async () => {
    await open();
    openFilters();
    pick('Halal');
    expect(screen.queryByRole('radiogroup', { name: 'Match diets' })).toBeNull();
    pick('Vegetarian');
    const mode = screen.getByRole('radiogroup', { name: 'Match diets' });
    expect(within(mode).getByRole('radio', { name: 'Any' })).toBeChecked();
    expect(screen.getByText('Western Halal Meats')).toBeInTheDocument();
    expect(screen.getByText('Shakahari Vegetarian Restaurant')).toBeInTheDocument();
    fireEvent.click(within(mode).getByRole('radio', { name: 'All' }));
    expect(screen.queryByText('Western Halal Meats')).toBeNull();
    expect(screen.queryByText('Shakahari Vegetarian Restaurant')).toBeNull();
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });
  it('stays reachable with Filters closed, and Clear returns to Any', async () => {
    await open();
    openFilters();
    pick('Halal');
    pick('Vegan');
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Match diets' })).getByRole('radio', { name: 'All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    openFilters();
    pick('Halal');
    pick('Vegan');
    expect(screen.getByRole('radio', { name: 'Any' })).toBeChecked();
  });
});
