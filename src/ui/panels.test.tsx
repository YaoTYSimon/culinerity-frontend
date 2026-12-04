import { fireEvent, render, screen } from '@testing-library/react';
import { InMemoryProfileStore } from '@culinerity/core';
import { afterEach, describe, expect, it } from 'vitest';
import App from './../App';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';

afterEach(() => localStorage.clear());

function renderApp() {
  const services = { ...createServices(), profiles: new InMemoryProfileStore({ welcomeSeen: true }) };
  return render(<ServicesProvider services={services}><App /></ServicesProvider>);
}
const menuButton = () => screen.getByRole('button', { name: 'Menu' });
const langButton = () => screen.getByRole('button', { name: /^Language:/ });

describe('header panels (accessibility fixes)', () => {
  it('tapping a dock item closes an open Menu', () => {
    renderApp();
    fireEvent.click(menuButton());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(within_dock('Nearby'));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('navigation', { name: 'Menu' })).not.toBeInTheDocument();
  });

  it('opening the language switcher closes an open Menu, and the reverse', () => {
    renderApp();
    fireEvent.click(menuButton());
    fireEvent.click(langButton());
    expect(langButton()).toHaveAttribute('aria-expanded', 'true');
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(menuButton());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    expect(langButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('Escape still closes each panel and returns focus to its button', () => {
    renderApp();
    fireEvent.click(langButton());
    fireEvent.keyDown(screen.getByRole('group', { name: /language/i }), { key: 'Escape' });
    expect(langButton()).toHaveAttribute('aria-expanded', 'false');
    expect(langButton()).toHaveFocus();
  });
});

function within_dock(name: string) {
  const dock = screen.getByRole('navigation', { name: 'Main' });
  return Array.from(dock.querySelectorAll('button')).find((b) => b.textContent === name) as HTMLElement;
}
