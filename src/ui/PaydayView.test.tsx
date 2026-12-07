import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createCoreServices, InMemoryProfileStore, type Profile, type Services } from '@culinerity/core';
import { ServicesProvider } from '../services/ServicesContext';
import { PaydayView } from './PaydayView';

const SVC: Services = createCoreServices(new InMemoryProfileStore());

function Harness({ initial = {}, svc = SVC, onSupport = () => {}, spy }: { initial?: Profile; svc?: Services; onSupport?: () => void; spy?: (p: Profile) => void }) {
  const [profile, setProfile] = useState(initial);
  return (
    <ServicesProvider services={svc}>
      <PaydayView profile={profile} onChange={(p) => { spy?.(p); setProfile(p); }} onOpenSupport={onSupport} />
    </ServicesProvider>
  );
}
const type = (label: string, v: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: v } });
const show = () => fireEvent.click(screen.getByRole('button', { name: 'Show my plan' }));

describe('PaydayView', () => {
  it('has one h1 and two labelled inputs, with no plan before the button', () => {
    render(<Harness />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByLabelText('Days until next pay')).toBeInTheDocument();
    expect(screen.getByLabelText('Money left now')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows the daily amount, one dot per day and what fits, with sample prices', async () => {
    const { container } = render(<Harness />);
    type('Days until next pay', '7');
    type('Money left now', '100');
    show();
    const plate = await screen.findByRole('img', { name: '$14.28 a day for 7 days, from $100.' });
    expect(plate.querySelectorAll('[data-day]')).toHaveLength(7);
    expect(await screen.findByRole('heading', { name: 'Fits under $14.28 a day' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Swaps' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meals' })).toBeInTheDocument();
    expect(container.textContent).toMatch(/a serve/);
    expect(container.textContent).toMatch(/left over after the last day/);
    expect(screen.getByText(/sample estimates/i)).toBeInTheDocument();
  });

  it('refuses bad numbers kindly, focusing the first bad field', () => {
    render(<Harness />);
    type('Days until next pay', '29');
    type('Money left now', '-4');
    show();
    expect(screen.getByLabelText('Days until next pay')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Days until next pay')).toHaveFocus();
    expect(screen.getByText('Use a whole number from 1 to 28.')).toBeInTheDocument();
    expect(screen.getByText(/up to \$100,000, like 42/)).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('says so kindly and links to Food support when the money cannot cover the cheapest option', async () => {
    const onSupport = vi.fn();
    render(<Harness onSupport={onSupport} />);
    type('Days until next pay', '28');
    type('Money left now', '5');
    show();
    expect(await screen.findByRole('heading', { name: 'A tight stretch' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Swaps' })).toBeNull();
    expect(screen.getByText(/That is not your fault/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Free and low-cost food' }));
    expect(onSupport).toHaveBeenCalled();
    expect(document.body.textContent).not.toMatch(/should|must|streak|target/i);
  });

  it('treats $0 as a tight stretch', async () => {
    render(<Harness />);
    type('Days until next pay', '3');
    type('Money left now', '0');
    show();
    expect(await screen.findByRole('heading', { name: 'A tight stretch' })).toBeInTheDocument();
  });

  it('keeps the working in a closed disclosure', async () => {
    const { container } = render(<Harness />);
    type('Days until next pay', '7');
    type('Money left now', '100');
    show();
    await screen.findByRole('img');
    const d = container.querySelector('details') as HTMLDetailsElement;
    expect(d.open).toBe(false);
    expect(within(d).getByText('How we worked this out')).toBeInTheDocument();
  });

  it('stores nothing until Remember, then keeps plain numbers, and Forget removes them', async () => {
    const spy = vi.fn();
    render(<Harness spy={spy} />);
    type('Days until next pay', '10');
    type('Money left now', '55.5');
    show();
    await screen.findByRole('img');
    expect(spy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Remember these numbers' }));
    expect(spy).toHaveBeenLastCalledWith({ paydayLast: { days: 10, dollars: 55.5 } });
    fireEvent.click(screen.getByRole('button', { name: 'Forget them' }));
    expect(spy).toHaveBeenLastCalledWith({});
  });

  it('prefills remembered numbers but does not run until asked', () => {
    render(<Harness initial={{ paydayLast: { days: 6, dollars: 80 } }} />);
    expect(screen.getByLabelText('Days until next pay')).toHaveValue('6');
    expect(screen.getByLabelText('Money left now')).toHaveValue('80');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('Enter in a field submits, and the plan is announced', async () => {
    render(<Harness />);
    type('Days until next pay', '5');
    type('Money left now', '60');
    fireEvent.submit(screen.getByLabelText('Money left now').closest('form')!);
    await screen.findByRole('img');
    expect(screen.getByRole('status')).toHaveTextContent(/\$12 a day/);
  });

  it('uses no cards, borders as dividers or shadows in the plan', async () => {
    const { container } = render(<Harness />);
    type('Days until next pay', '7');
    type('Money left now', '100');
    show();
    await screen.findByRole('img');
    const html = container.innerHTML;
    expect(html).not.toMatch(/shadow|<hr|divide-|border-b|border-t|rounded-(xl|lg|md)\b/);
  });
});
