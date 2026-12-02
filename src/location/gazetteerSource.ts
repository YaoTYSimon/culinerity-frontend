import { createContext, useContext } from 'react';
import { GAZETTEER_PATH, isGazetteer, type Gazetteer } from '@culinerity/core';

/*
 * The only network code for typed addresses. It asks for one static file, the same for everybody, and its URL is a
 * constant: never built from anything typed, no query string, no cookies, no referrer. It runs the first time the
 * address box gets focus, not at start-up, not per keystroke and not per suburb. Matching then happens on the device.
 */
export interface GazetteerSource {
  /** The street file, or null when it is missing or unreadable. Never throws, and asks at most a few times in all. */
  load(): Promise<Gazetteer | null>;
}

const INIT: RequestInit = { credentials: 'omit', referrerPolicy: 'no-referrer' };
const MAX_ATTEMPTS = 3;

export function createGazetteerSource(fetchFn: typeof fetch = (...a) => fetch(...a)): GazetteerSource {
  let cached: Promise<Gazetteer | null> | null = null;
  let attempts = 0;
  return {
    load() {
      if (cached) return cached;
      attempts += 1;
      const pending: Promise<Gazetteer | null> = fetchFn(GAZETTEER_PATH, INIT)
        .then(async (res) => {
          if (res.status === 404) return null; // not published: a settled answer
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          try {
            const g: unknown = await res.json();
            return isGazetteer(g) ? g : null;
          } catch {
            return null; // HTML fallback or not JSON
          }
        })
        .catch(() => {
          if (attempts < MAX_ATTEMPTS) cached = null; // transient: a later focus may try again
          return null;
        });
      cached = pending;
      return pending;
    },
  };
}

/** Defaults to the real source; tests wrap a view in `GazetteerContext.Provider` to inject a fake. */
export const GazetteerContext = createContext<GazetteerSource>(createGazetteerSource());
export const useGazetteerSource = () => useContext(GazetteerContext);
