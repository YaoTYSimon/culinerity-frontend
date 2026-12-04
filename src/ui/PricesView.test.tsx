import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PriceEntry } from '@culinerity/core';
import { PricesView } from './PricesView';

const NOW = new Date(2026, 11, 5, 12);
const p = (id: string, item: string, cents: number, store: PriceEntry['store'], day: string): PriceEntry => ({ id, item, cents, store, day });
afterEach(cleanup);

describe('PricesView', () => {
  it('says these are your entries, shows an empty plate and the form when nothing is logged', () => {
    render(<PricesView entries={undefined} now={NOW} onChange={vi.fn()} />);
    expect(screen.getByText('Your entries, not live prices')).toBeInTheDocument();
    expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Add a price' })).toBeInTheDocument();
    expect(screen.queryByText('Basket')).toBeNull();
  });

  it('saves an item, price, store and day in dollars to whole cents, then clears the item and price', () => {
    const onChange = vi.fn();
    render(<PricesView entries={undefined} now={NOW} onChange={onChange} newId={() => 'n1'} />);
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Milk 2L' } });
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '$2.95' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aldi' }));
    expect(screen.getByRole('button', { name: 'Aldi' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenCalledWith([{ id: 'n1', item: 'Milk 2L', cents: 295, store: 'Aldi', day: '2026-12-05' }]);
    expect(screen.getByLabelText('Item')).toHaveValue('');
  });

  it('explains a missing item, a bad price and a future day, and saves nothing', () => {
    const onChange = vi.fn();
    render(<PricesView entries={undefined} now={NOW} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Add an item.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Item'), { target: { value: 'Eggs' } });
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter a price in dollars, above zero.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Price ($)'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: '2026-12-09' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Choose a day up to today.')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  const list = [
    p('1', 'Milk 2L', 310, 'Coles', '2026-11-01'),
    p('2', 'Milk 2L', 295, 'Aldi', '2026-11-20'),
    p('3', 'Milk 2L', 290, 'Coles', '2026-12-01'),
    p('4', 'Rice', 250, 'Woolworths', '2026-12-02'),
  ];

  it('shows each store latest price, marks the cheapest from the entries, and totals the basket', () => {
    render(<PricesView entries={list} now={NOW} onChange={vi.fn()} />);
    const stores = screen.getByRole('list', { name: 'Milk 2L by store' });
    expect(within(stores).getByText('$2.90').closest('li')).toHaveTextContent('Cheapest');
    expect(within(stores).getByText('$2.95').closest('li')).not.toHaveTextContent('Cheapest');
    expect(screen.getByText('$5.40')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Milk 2L: \$3\.10 on/ })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Rice/ })).toBeNull();
  });

  it('removes an entry and undoes it', () => {
    const onChange = vi.fn();
    const { rerender } = render(<PricesView entries={list} now={NOW} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^Remove Rice/ }));
    expect(onChange).toHaveBeenLastCalledWith(list.filter((e) => e.id !== '4'));
    rerender(<PricesView entries={list.filter((e) => e.id !== '4')} now={NOW} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onChange.mock.lastCall?.[0]).toHaveLength(4);
  });

  it('shows the ABS food CPI with its source, licence and checked date', () => {
    render(<PricesView entries={undefined} now={NOW} onChange={vi.fn()} />);
    expect(screen.getByText(/ABS · CC BY 4\.0 · checked 5 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Melbourne food prices, change over 12 months/ })).toBeInTheDocument();
    expect(screen.getAllByText(/Australian Bureau of Statistics/).length).toBeGreaterThan(0);
  });

  it('has no card, border divider or shadow classes', () => {
    const { container } = render(<PricesView entries={list} now={NOW} onChange={vi.fn()} />);
    expect(container.innerHTML).not.toMatch(/shadow|divide-|border-t|border-b|\bborder\b|\bcard\b/);
  });
});
