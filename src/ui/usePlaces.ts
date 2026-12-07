import { useEffect, useState } from 'react';
import type { Place, PlaceSourceRecord } from '@culinerity/core';
import { useServices } from '../services/ServicesContext';

/** The checked places and their sources, for every screen that lists them. */
export function usePlaces() {
  const { places: source } = useServices();
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [sources, setSources] = useState<PlaceSourceRecord[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed(false);
    Promise.all([source.list(), source.sources()]).then(
      ([p, s]) => { if (live) { setPlaces(p); setSources(s); } },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [source, attempt]);

  return { places, sources, failed, retry: () => setAttempt((n) => n + 1) };
}
