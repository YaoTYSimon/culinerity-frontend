import { BASE_MAP_PATH, decodeBase, decodeStreets, streetCellPath, type BaseMap, type Road } from '@culinerity/core';

/*
 * The only network code for the map's roads and names. Every request is same-origin, carries no cookies and no
 * referrer, and its URL is the one base file or a square built from its key: the host can see which square (about
 * 9 km across) was looked at, and nothing else.
 */

export interface MapDataSource {
  /** Main roads and suburb names, or null when they cannot be read. Never throws. */
  base(): Promise<BaseMap | null>;
  /** One square of local streets, or null when it cannot be read. Never throws. */
  streets(key: string): Promise<Road[] | null>;
}

const INIT: RequestInit = { credentials: 'omit', referrerPolicy: 'no-referrer' };

export function createMapDataSource(fetchFn: typeof fetch = (...a) => fetch(...a)): MapDataSource {
  const cache = new Map<string, Promise<unknown>>();
  /** Reads a file once; a failure is forgotten, so the next visit tries again. */
  const read = <T>(url: string, decode: (file: unknown) => T | null): Promise<T | null> => {
    const held = cache.get(url) as Promise<T | null> | undefined;
    if (held) return held;
    const pending = (async () => {
      try {
        const res = await fetchFn(url, INIT);
        return res.ok ? decode(await res.json()) : null;
      } catch {
        return null;
      }
    })().then((value) => {
      if (value === null) cache.delete(url);
      return value;
    });
    cache.set(url, pending);
    return pending;
  };
  return {
    base: () => read(BASE_MAP_PATH, decodeBase),
    streets: (key) => read(streetCellPath(key), decodeStreets),
  };
}
