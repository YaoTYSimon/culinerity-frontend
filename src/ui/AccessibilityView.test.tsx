import { fireEvent, render, screen } from '@testing-library/react';
import { InMemoryProfileStore } from '@culinerity/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { createServices } from '../services/container';
import { ServicesProvider } from '../services/ServicesContext';
import { reportAccessibilityHref } from '../content/reportProblem';
import { AccessibilityView } from './AccessibilityView';
import { pickMenuItem } from '../test/menu';

afterEach(() => localStorage.clear());

describe('AccessibilityView', () => {
  it('is honest: says what was and was not tested, and claims no conformance', () => {
    render(<AccessibilityView onBack={() => {}} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Accessibility.' })).toBeInTheDocument();
    expect(screen.getByText(/We do not claim it meets any standard/)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'What we have not tested', hidden: true }).textContent).toMatch(/not tested with people who use assistive technology/);
    expect(screen.getByRole('list', { name: 'What we have not tested', hidden: true }).textContent).toMatch(/translations are drafts/);
    expect(document.body.textContent).not.toMatch(/\bconforms\b|fully accessible|compliant/i);
  });

  it('shows no invented address: without the owner-set contact it says reporting is not set up', () => {
    render(<AccessibilityView onBack={() => {}} />);
    expect(screen.getByText(/not set up yet/)).toBeInTheDocument();
    expect(document.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it('builds a mailto only from a set contact, carrying nothing about the person', () => {
    expect(reportAccessibilityHref('')).toBeNull();
    const href = reportAccessibilityHref('help@example.org')!;
    expect(href.startsWith('mailto:help@example.org?subject=')).toBe(true);
    expect(decodeURIComponent(href)).not.toMatch(/score|suburb|budget/i);
  });

  it('Back returns to the caller', () => {
    const back = vi.fn();
    render(<AccessibilityView onBack={back} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Data and policy' }));
    expect(back).toHaveBeenCalled();
  });

  it('is reached from the foot of Data and policy, and is not in the Menu', async () => {
    const services = { ...createServices(), profiles: new InMemoryProfileStore({ welcomeSeen: true }) };
    render(<ServicesProvider services={services}><App /></ServicesProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.queryByRole('button', { name: /accessibility/i })).not.toBeInTheDocument();
    pickMenuItem('Data and policy');
    fireEvent.click(await screen.findByRole('button', { name: 'Accessibility statement' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Accessibility.' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to Data and policy' }));
    expect(screen.getByRole('heading', { level: 1, name: /food insecurity/ })).toBeInTheDocument();
  });
});
