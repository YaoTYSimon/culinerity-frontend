import type { CSSProperties } from 'react';

/** How much ink goes into each flat tone, in percent of ink over the background. A test checks the names stay readable. */
export const INK = { land: 12, core: 20, road: 32, name: 85 } as const;

const ink = (percent: number) => `color-mix(in srgb, var(--ink) ${percent}%, var(--bg))`;

// Flat tones derived from the theme roles. Water is always the lighter, calmer tone and land the darker one:
// on the dark themes water is the surface and land the background; on the light themes water is the background
// and land a touch of ink. Marks (price group colours, accent) keep 3:1 or more against land and the inner councils.
// Roads and names stay quiet beside them: a road is a lighter line on the land, and a name sits on a land halo.
export const TONES = {
  '--map-water': 'light-dark(var(--bg), var(--surface))',
  '--map-land': `light-dark(${ink(INK.land)}, var(--bg))`,
  '--map-core': ink(INK.core),
  '--map-road': `light-dark(var(--bg), ${ink(INK.road)})`,
  '--map-name': ink(INK.name),
  '--map-halo': 'var(--map-core)',
} as CSSProperties;
