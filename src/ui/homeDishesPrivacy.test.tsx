import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomeDishesView } from './HomeDishesView';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Home dishes privacy', () => {
  it('makes no request, writes no storage, shares nothing, adds no link with the profile in it and keeps the food profile out of the page', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const beacon = vi.fn();
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const set = vi.spyOn(Storage.prototype, 'setItem');
    const push = vi.spyOn(history, 'pushState');
    const replace = vi.spyOn(history, 'replaceState');
    const log = vi.spyOn(console, 'log');
    const title = document.title;
    const user = userEvent.setup();
    const profile = { foodProfile: { traditions: [], rules: ['halal' as const], allergies: ['my-secret-allergy'], occasions: [], dismissed: [] } };
    const { container } = render(<HomeDishesView profile={profile} />);
    await user.click(screen.getByRole('button', { name: 'Chinese' }));
    await user.click(screen.getByRole('button', { name: 'Congee (rice porridge)' }));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(document.title).toBe(title);
    expect(container.querySelector('script, iframe, input, textarea, form')).toBeNull();
    // The only links are the credit links; none carries anything from the profile.
    for (const a of container.querySelectorAll('a[href]')) expect(a.getAttribute('href')).not.toMatch(/\?|secret|halal/i);
    expect(container.innerHTML).not.toContain('my-secret-allergy');
    for (const img of container.querySelectorAll('img')) expect(img.getAttribute('src') ?? '').not.toMatch(/^https?:/);
  });
});
