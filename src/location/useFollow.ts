import { useCallback, useEffect, useRef, useState } from 'react';
import { FOLLOW_STEP_M, haversineMetres, roundFix, type LatLng } from '@culinerity/core';
import { useLocationProvider } from './LocationContext';

export type FollowStatus = 'off' | 'waiting' | 'on' | 'denied' | 'unavailable';

/**
 * "Follow me": watches the device only after the person asks, and stops on Stop, when the view is left, when the tab
 * is hidden, or when another starting point is chosen. The position lives in this hook's memory and nowhere else.
 * `chosen` is the starting point the person picked; the followed position belongs to it and is dropped with it.
 */
export function useFollow(chosen: LatLng | null) {
  const provider = useLocationProvider();
  const [followed, setFollowed] = useState<{ from: LatLng | null; at: LatLng } | null>(null);
  const [status, setStatus] = useState<FollowStatus>('off');
  const end = useRef<(() => void) | null>(null);
  const last = useRef<LatLng | null>(null);

  const stop = useCallback(() => {
    end.current?.();
    end.current = null;
    setStatus('off');
  }, []);

  useEffect(() => {
    stop();
    last.current = null;
    setFollowed(null);
  }, [chosen, stop]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden' && end.current) stop(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', stop);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', stop);
      end.current?.();
      end.current = null;
    };
  }, [stop]);

  const start = () => {
    if (!provider.watch || end.current || document.visibilityState === 'hidden') return;
    setStatus('waiting');
    let live = true;
    let unwatch = () => {};
    end.current = () => { live = false; unwatch(); };
    unwatch = provider.watch((r) => {
      if (!live) return;
      if (!r.ok) {
        if (r.reason === 'timeout') return;
        stop();
        setStatus(r.reason);
        return;
      }
      setStatus('on');
      const at = roundFix(r);
      if (last.current && haversineMetres(last.current, at) < FOLLOW_STEP_M) return;
      last.current = at;
      setFollowed({ from: chosen, at });
    });
    // A refusal can arrive before `watch` has returned.
    if (!live) unwatch();
  };

  return {
    /** The followed position, or null before the first fix. It stays after Stop until another starting point is chosen. */
    here: followed && followed.from === chosen ? followed.at : null,
    status,
    active: status === 'waiting' || status === 'on',
    supported: provider.watch !== undefined,
    start,
    stop,
  };
}
