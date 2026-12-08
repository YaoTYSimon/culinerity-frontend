import { memo, useMemo } from 'react';
import { STREETS_MPP, roadPath, type MapLabel, LABEL_PX, type Road } from '@culinerity/core';

/** Screen widths of local, main and highway lines, from far to near. */
function widths(mpp: number): [number, number, number] {
  if (mpp < 3) return [7, 10, 12];
  if (mpp <= STREETS_MPP) return [3, 5.5, 7];
  if (mpp <= 45) return [2, 3, 4.5];
  return [1, 1.5, 2.5];
}

const GROUPS: Array<(cls: number) => boolean> = [(c) => c >= 4, (c) => c === 2 || c === 3, (c) => c <= 1];

/** The roads as three paths, widest on top. Widths are in screen pixels, the same at every zoom. */
export const MapRoads = memo(function MapRoads({ roads, mpp }: { roads: Road[]; mpp: number }) {
  const paths = useMemo(() => GROUPS.map((has) => roadPath(roads.filter((r) => has(r.cls)))), [roads]);
  const w = widths(mpp);
  return (
    <g data-testid="map-roads" aria-hidden="true" fill="none" style={{ stroke: 'var(--map-road)' }} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
      {paths.map((d, i) => d && <path key={i} d={d} strokeWidth={w[i]} vectorEffect="non-scaling-stroke" />)}
    </g>
  );
});

/** Suburb and road names, decoration only (the list is the accessible view). `px` is one screen pixel in map units. */
export function MapNames({ labels, px }: { labels: MapLabel[]; px: number }) {
  return (
    <g data-testid="map-names" aria-hidden="true" lang="en" direction="ltr" pointerEvents="none">
      {labels.map((l) => (
        <text
          key={`${l.kind}-${l.text}`} data-name={l.kind} x={l.x} y={l.y} textAnchor="middle" dominantBaseline="central"
          transform={l.angle ? `rotate(${l.angle} ${l.x} ${l.y})` : undefined}
          fontSize={LABEL_PX[l.kind] * px} fontWeight={l.kind === 'suburb' ? 800 : 500}
          style={{ fill: l.kind === 'suburb' ? 'var(--ink)' : 'var(--map-name)', stroke: 'var(--map-halo)' }}
          strokeWidth={3 * px} strokeLinejoin="round" paintOrder="stroke"
        >{l.text}</text>
      ))}
    </g>
  );
}
