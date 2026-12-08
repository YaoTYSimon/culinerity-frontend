import { THEME_IDS } from '@culinerity/core';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../scripts/contrast.mjs';
import { INK } from '../ui/mapTones';
import { THEME_TOKENS } from './tokens';

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** What color-mix(in srgb) gives for this much ink over the background. */
const mix = (ink: string, bg: string, percent: number) =>
  `#${channels(ink).map((v, i) => Math.round((v * percent + channels(bg)[i] * (100 - percent)) / 100).toString(16).padStart(2, '0')).join('')}`;

describe('names on the map', () => {
  it.each(THEME_IDS)('%s: suburb and road names are readable on their halo', (id) => {
    const { ink, bg } = THEME_TOKENS[id];
    const halo = mix(ink, bg, INK.core);
    expect(contrastRatio(ink, halo)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mix(ink, bg, INK.name), halo)).toBeGreaterThanOrEqual(4.45);
  });
});
