import type { LocationProvider, LocationResult } from '@culinerity/core';

const OPTIONS: PositionOptions = { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 };
const WATCH_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 };
const UNAVAILABLE: LocationResult = { ok: false, reason: 'unavailable' };
const BY_CODE: Record<number, 'denied' | 'unavailable' | 'timeout'> = { 1: 'denied', 2: 'unavailable', 3: 'timeout' };

/** Undefined where there is no geolocation, or the page is not on a secure origin. */
const geolocation = () => (typeof window !== 'undefined' && window.isSecureContext === false) || typeof navigator === 'undefined' ? undefined : navigator.geolocation;
const fix = ({ latitude: lat, longitude: lng }: { latitude: number; longitude: number }): LocationResult =>
  Number.isFinite(lat) && Number.isFinite(lng) ? { ok: true, lat, lng } : UNAVAILABLE;
const failure = (error: { code: number }): LocationResult => ({ ok: false, reason: BY_CODE[error.code] ?? 'unavailable' });

/**
 * The browser's geolocation: asked once by `locate`, or watched by `watch` only while the person has "Follow me" on.
 * Never logs, never keeps the answer: the caller decides what to do with it (Nearby rounds it, memory only).
 */
export class BrowserLocationProvider implements LocationProvider {
  locate(): Promise<LocationResult> {
    return new Promise((resolve) => {
      const geo = geolocation();
      if (!geo) return resolve(UNAVAILABLE);
      try {
        geo.getCurrentPosition(({ coords }) => resolve(fix(coords)), (error) => resolve(failure(error)), OPTIONS);
      } catch {
        resolve(UNAVAILABLE);
      }
    });
  }

  watch(on: (result: LocationResult) => void): () => void {
    const geo = geolocation();
    let live = true;
    const say = (r: LocationResult) => { if (live) on(r); };
    const nothing = () => { live = false; };
    if (!geo) {
      say(UNAVAILABLE);
      return nothing;
    }
    try {
      const id = geo.watchPosition(
        ({ coords }) => say(fix(coords)),
        // A slow fix is not a failure: the watch is still on and the next one may come.
        (error) => { if (error.code !== 3) say(failure(error)); },
        WATCH_OPTIONS,
      );
      return () => {
        live = false;
        geo.clearWatch(id);
      };
    } catch {
      say(UNAVAILABLE);
      return nothing;
    }
  }
}
