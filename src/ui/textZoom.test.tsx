import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dock } from './Dock';
import { TopBar } from './TopBar';

/* jsdom does no layout, so these pin the classes that were checked in a browser with the text at 200%. */
describe('text at 200%', () => {
  it('the dock bubbles, gaps and padding stop at their usual pixel size, so all four stay on screen', () => {
    render(<Dock current="nearby" onNavigate={() => {}} />);
    for (const b of screen.getAllByRole('button')) expect(b.className).toContain('min-w-[min(3.5rem,56px)]');
    expect(screen.getByRole('list').className).toContain('gap-[min(0.5rem,8px)]');
    expect(screen.getByRole('list').className).toContain('max-w-full');
  });

  it('the language and Menu pills wrap instead of running off the side', () => {
    const { container } = render(<TopBar><button>Menu</button></TopBar>);
    expect(container.querySelector('header .ms-auto')!.className).toContain('flex-wrap');
  });

  it('the body text size follows the browser setting (14px at the usual 16px)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(/\nbody \{[^}]*font-size: 0\.875rem;/.test(css)).toBe(true);
  });

  it('the address box and its button wrap rather than squeeze the typed text', () => {
    const code = readFileSync(resolve(process.cwd(), 'src/ui/OriginControls.tsx'), 'utf8');
    expect(code).toContain('<div className="flex flex-wrap gap-2">');
    expect(code).toContain('min-w-32');
  });

  it.each(['Nearby.tsx', 'FreeFoodView.tsx'])('%s: the page title is sized in rem, so it grows with the text setting', (file) => {
    const code = readFileSync(resolve(process.cwd(), 'src/ui', file), 'utf8');
    expect(code).not.toMatch(/text-\[\d+px\]/);
  });
});
