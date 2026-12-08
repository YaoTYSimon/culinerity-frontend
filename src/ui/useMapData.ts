import { useEffect, useMemo, useState } from 'react';
import { STREETS_MPP, mainClassAt, streetCellKeys, type BaseMap, type Road, type ViewBox } from '@culinerity/core';
import { useMapDataSource } from '../location/MapDataContext';

const NONE: Road[] = [];

/**
 * The names and roads for what is on screen. The base file is read when the map opens; squares of local streets
 * only once the view is close enough to read them. Anything that cannot be read is simply not drawn.
 */
export function useMapData(shown: ViewBox, mpp: number): { base: BaseMap | null; roads: Road[] } {
  const source = useMapDataSource();
  const [base, setBase] = useState<BaseMap | null>(null);
  const [cells, setCells] = useState<ReadonlyMap<string, Road[]>>(new Map());
  useEffect(() => {
    let live = true;
    void source.base().then((b) => { if (live && b) setBase(b); });
    return () => { live = false; };
  }, [source]);

  const close = mpp <= STREETS_MPP;
  const wanted = base && close ? streetCellKeys(shown, base.cells).join() : '';
  useEffect(() => {
    let live = true;
    for (const key of wanted ? wanted.split(',') : []) {
      void source.streets(key).then((roads) => {
        if (live && roads) setCells((held) => (held.has(key) ? held : new Map(held).set(key, roads)));
      });
    }
    return () => { live = false; };
  }, [source, wanted]);

  const maxMain = mainClassAt(mpp);
  const roads = useMemo(() => {
    if (!base) return NONE;
    const mains = base.roads.filter((r) => r.cls <= maxMain);
    if (!wanted) return mains;
    const keys = wanted.split(',');
    const local = keys.flatMap((k) => cells.get(k) ?? []);
    // Once every square is in, its finer lines replace the main roads; until then the mains stay, with what there is.
    return keys.every((k) => cells.has(k)) ? local : [...mains, ...local.filter((r) => r.cls > maxMain)];
  }, [base, cells, wanted, maxMain]);
  return { base, roads };
}
