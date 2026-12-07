import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PRICE_GROUPS, THEME_IDS } from '@culinerity/core';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../scripts/contrast.mjs';
import { THEME_TOKENS } from './tokens';

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
const pair = (group: string) => new RegExp(`--price-${group}:\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\);`, 'i').exec(css);
const scheme = (id: string) => {
  const block = id === 'tobacco' ? /:root\s*\{([^}]*)\}/.exec(css)! : new RegExp(`\\[data-theme='${id}'\\]\\s*\\{([^}]*)\\}`).exec(css)!;
  return /color-scheme:\s*(light|dark)/.exec(block[1])![1] as 'light' | 'dark';
};
/** color-mix(in srgb, a p%, b), as the map tones in NearbyMap use it. */
const mix = (a: string, b: string, p: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('')}`;

describe('price group colours on all nine themes', () => {
  it('each group has its own colour in both schemes', () => {
    for (const i of [1, 2]) expect(new Set(PRICE_GROUPS.map((g) => pair(g)?.[i])).size).toBe(PRICE_GROUPS.length);
  });

  for (const id of THEME_IDS) {
    it(`${id}: 4.5:1 as text and 3:1 as a map mark`, () => {
      const t = THEME_TOKENS[id];
      const dark = scheme(id) === 'dark';
      const tones = { water: dark ? t.surface : t.bg, land: dark ? t.bg : mix(t.ink, t.bg, 0.12), core: mix(t.ink, t.bg, 0.2) };
      for (const g of PRICE_GROUPS) {
        const colour = pair(g)![dark ? 2 : 1];
        expect(contrastRatio(colour, t.bg), `${g} text on bg`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(colour, t.surface), `${g} text on surface`).toBeGreaterThanOrEqual(4.5);
        for (const [tone, hex] of Object.entries(tones)) expect(contrastRatio(colour, hex), `${g} mark on ${tone}`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});
