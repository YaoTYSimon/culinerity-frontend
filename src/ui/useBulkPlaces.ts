import { useEffect, useState } from 'react';
import { loadBulkFor, type BulkPlace, type CellFetcher, type LatLng, type ShardPlace } from '@culinerity/core';
import type { BulkSource } from '../location/cellFetcher';

export type CellState<T> =
  | { status: 'none' }
  | { status: 'ready'; places: T[]; failedCells: string[]; release: string };

export type BulkState = CellState<BulkPlace>;

const NONE = { status: 'none' } as const;

type Load<P, T> = (pos: LatLng, fetcher: CellFetcher<P>) => Promise<{ places: T[]; failedCells: string[]; release: string | null }>;

/**
 * The places of one cell list for a position held in memory. 'none' covers every case where there is nothing to say:
 * no position yet, still loading, or the list is not published. An absent feature is never an error. `load` must be a
 * stable function.
 */
export function useCellPlaces<P, T>(origin: LatLng | null, source: BulkSource<P> | undefined, load: Load<P, T>): CellState<T> {
  const [state, setState] = useState<CellState<T>>(NONE);
  const lat = origin?.lat;
  const lng = origin?.lng;
  useEffect(() => {
    setState(NONE);
    if (lat === undefined || lng === undefined || !source) return;
    let live = true;
    (async () => {
      const manifest = await source.manifest();
      if (!manifest) return;
      const got = await load({ lat, lng }, source.cell(manifest));
      if (live) setState({ status: 'ready', places: got.places, failedCells: got.failedCells, release: got.release ?? manifest.release });
    })().catch(() => { /* an absent or broken extra list stays silent */ });
    return () => { live = false; };
  }, [lat, lng, source, load]);
  return state;
}

/** The not-checked places. */
export const useBulkPlaces = (origin: LatLng | null, source: BulkSource): BulkState => useCellPlaces<ShardPlace, BulkPlace>(origin, source, loadBulkFor);
