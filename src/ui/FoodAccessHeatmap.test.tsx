import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_TOKENS } from '../theme/tokens';
import { contrastRatio } from '../../scripts/contrast.mjs';
import { FoodAccessHeatmap } from './FoodAccessHeatmap';
import type { Place } from '@culinerity/core';

const NOW = new Date(2026, 11, 5, 12, 0, 0);
const place = (id: string, lat: number, lng: number, kind: Place['kind'] = 'grocer'): Place => ({
  id, name: id, kind, lat, lng, address: '', suburb: '', priceBand: 'budget', priceBasis: 'typical', fit: [], access: 'open', sourceId: 's', verification: 'primary', checked: '2026-12-01',
});
const PLACES = [place('a', -37.8136, 144.9631), place('b', -37.81, 144.96, 'food-relief'), place('c', -38.1433, 145.1228), place('d', -37.8, 144.9, 'takeaway')];

describe('FoodAccessHeatmap', () => {
  it('shows a ranked list with a figure for every council, and the caveat', () => {
    render(<FoodAccessHeatmap now={NOW} places={PLACES} />);
    const list = screen.getByRole('list', { name: 'Ranked, most first' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(31);
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent(/Melbourne|Frankston/);
    expect(screen.getByText(/not all provision/i)).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAccessibleName(/Greater Melbourne councils/);
  });
  it('puts a number on the map as well as colour, and a text legend', () => {
    const { container } = render(<FoodAccessHeatmap now={NOW} places={PLACES} />);
    expect(container.querySelectorAll('svg text')).toHaveLength(31);
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('None');
  });
  it('switches to raw counts', () => {
    render(<FoodAccessHeatmap now={NOW} places={PLACES} />);
    fireEvent.click(screen.getByRole('button', { name: 'Places' }));
    const first = within(screen.getByRole('list', { name: 'Ranked, most first' })).getAllByRole('listitem')[0];
    expect(first).toHaveTextContent('Melbourne');
    expect(first).toHaveTextContent('2 places');
  });
  it('says counts only, and offers no per-resident toggle, without population figures', () => {
    render(<FoodAccessHeatmap now={NOW} places={PLACES} population={{}} />);
    expect(screen.getByText(/Counts only/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Per 10,000/ })).toBeNull();
  });
  it('skips places that have ended', () => {
    render(<FoodAccessHeatmap now={NOW} places={[{ ...place('x', -37.8136, 144.9631), endsOn: '2026-01-01' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Places' }));
    expect(screen.getByRole('list', { name: 'Ranked, most first' })).not.toHaveTextContent('1 place');
  });
});

describe('FoodAccessHeatmap privacy', () => {
  afterEach(() => vi.restoreAllMocks());
  it('makes no request, and draws only local shapes', () => {
    const f = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'));
    const x = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const { container } = render(<FoodAccessHeatmap now={NOW} places={PLACES} />);
    fireEvent.click(screen.getByRole('button', { name: 'Places' }));
    expect(f).not.toHaveBeenCalled();
    expect(x).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(container.querySelectorAll('image, img, use, foreignObject, iframe, script, link')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/https?:\/\/(?!data\.api\.abs|services-ap1)/);
  });
  it('the component source has no network, storage or tile code', () => {
    const src = readFileSync(resolve(__dirname, 'FoodAccessHeatmap.tsx'), 'utf8');
    expect(src).not.toMatch(/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB)\b|tile/i);
  });
});

describe('heat ramp contrast', () => {
  // The top step is the accent itself; the number pills are ink on bg. Both must read in every theme.
  for (const [id, t] of Object.entries(THEME_TOKENS)) {
    it(`${id}: strongest step is 3:1 against the ground and pill text is 4.5:1`, () => {
      expect(contrastRatio(t.accent, t.bg)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(t.ink, t.bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
