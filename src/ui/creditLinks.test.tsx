import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PhotoCredits } from './PhotoCredits';
import { NutritionCredit } from './NutritionCredit';
import { HebcalCredit } from './HebcalCredit';
import { CREDIT_LINK } from './creditLink';

// jsdom has no layout, so this checks the classes that give a 24 px target (min-h-6 = 1.5rem) and that the look stays plain text.
describe('credit links have a 24 px target (WCAG 2.2 target size)', () => {
  it('the shared class is min-h-6 with no box, border or shadow', () => {
    expect(CREDIT_LINK).toMatch(/\bmin-h-6\b/);
    expect(CREDIT_LINK).toMatch(/\binline-block\b/);
    expect(CREDIT_LINK).not.toMatch(/\b(border|shadow|bg-|ring-)/);
  });
  it.each([
    ['photo credits', <PhotoCredits key="p" />],
    ['nutrition credit', <NutritionCredit key="n" />],
    ['Hebcal credit', <HebcalCredit key="h" />],
  ])('every link in %s is at least 24 px tall', (_name, ui) => {
    const { container } = render(ui);
    const links = [...container.querySelectorAll('a')];
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) expect(a.className, a.textContent ?? '').toMatch(/\bmin-h-6\b/);
  });

  it('names each photo\'s own host in its link label, never the wrong site', () => {
    const { container } = render(<PhotoCredits />);
    const labels = [...container.querySelectorAll('a')].map((a) => a.getAttribute('aria-label') ?? '').filter((l) => l.includes(' on '));
    expect(labels.some((l) => l.includes('on Pixabay'))).toBe(true);
    expect(labels.some((l) => l.includes('on Wikimedia Commons'))).toBe(true);
    expect(labels.filter((l) => l.includes('Pixabay Content Licence'))).toEqual([]);
  });
});
