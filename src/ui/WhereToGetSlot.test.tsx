import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WhereToGetSlot } from './WhereToGetSlot';

describe('Where to get it loads when it is first opened', () => {
  it('shows only the closed pill to begin with', () => {
    render(<WhereToGetSlot cravingId="pizza" />);
    expect(screen.getByRole('button', { name: 'Where to get it' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens on one tap and keeps focus on the pill', async () => {
    render(<WhereToGetSlot cravingId="pizza" />);
    await userEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Where to get it' })).toHaveAttribute('aria-expanded', 'true'));
    expect(screen.getByRole('button', { name: 'Where to get it' })).toHaveFocus();
    expect(screen.getByLabelText("Your address or suburb")).toBeInTheDocument();
  });

  it('says so when it cannot load, and a second tap tries again', async () => {
    let fail = true;
    const load = () => (fail ? Promise.reject(new Error('offline')) : import('./WhereToGet'));
    render(<WhereToGetSlot cravingId="pizza" load={load} />);
    await userEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/did not load/i);
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Where to get it' })).toHaveAttribute('aria-expanded', 'true'));
  });
});
