import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/index.css', 'utf8');
const block = css.slice(css.indexOf('@utility focus-ring'), css.indexOf('@utility motion-colors'));

describe('focus-ring utility', () => {
  it('keeps the box-shadow ring', () => {
    expect(block).toContain('focus-visible:ring-2');
    expect(block).toContain('focus-visible:ring-ink');
  });
  it('draws a system-colour outline in forced-colors mode, where box-shadow is stripped', () => {
    expect(block).toMatch(/@media \(forced-colors: active\)/);
    expect(block).toMatch(/outline:\s*2px solid (Highlight|CanvasText)/);
  });
});

describe('focus ring in the shell', () => {
  it('every interactive shell control that is not a text field uses the shared focus-ring utility', () => {
    for (const file of ['src/ui/Dock.tsx', 'src/ui/Menu.tsx', 'src/i18n/LanguageSwitcher.tsx', 'src/ui/PillButton.tsx']) {
      expect(readFileSync(file, 'utf8'), file).toContain('focus-ring');
    }
  });
});
