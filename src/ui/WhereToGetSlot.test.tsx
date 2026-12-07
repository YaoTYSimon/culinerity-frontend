import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WhereToGetSlot } from './WhereToGetSlot';

describe('Where to get it loads when it is first opened', () => {
  // Compile the section once up front: on a busy machine the first import can outlast waitFor's one second.
  beforeAll(async () => { await import('./WhereToGet'); }, 30_000);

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

  it('has focus on the new pill from the moment it replaces the closed one', async () => {
    const { container } = render(<WhereToGetSlot cravingId="pizza" />);
    // Looked at in the same turn as the swap: nothing may be waiting on a later effect to move the focus.
    const atSwap = new Promise<boolean>((resolve) => {
      const watch = new MutationObserver(() => {
        const pill = container.querySelector('button[aria-expanded="true"]');
        if (!pill) return;
        watch.disconnect();
        resolve(document.activeElement === pill);
      });
      watch.observe(container, { childList: true, subtree: true, attributes: true });
    });
    await userEvent.click(screen.getByRole('button', { name: 'Where to get it' }));
    await expect(atSwap).resolves.toBe(true);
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
