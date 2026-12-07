import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { matchAddress, roundOrigin, translate, type AddressMatch, type AddressPrecision, type Gazetteer, type LatLng } from '@culinerity/core';
import type { TFunction } from '../i18n/I18nProvider';
import { useGazetteerSource } from '../location/gazetteerSource';
import { useLocationProvider } from '../location/LocationContext';

/** Held in memory for the view that asked: rounded to about 100 m, never stored or sent. */
export type Origin = LatLng & { label?: string; precision?: AddressPrecision };
export type GazetteerPhase = 'idle' | 'loading' | 'ready' | 'failed';

/** How the origin is described under the list: street matches are "near", the rest are the middle of a suburb or postcode. */
export const originPhrase = (o: Origin, t: TFunction = (k, p) => translate('en', k, p)) =>
  t(o.precision === 'street' ? 'nearby.near' : 'nearby.middleOf', { label: o.label ?? '' });
export type LocatePhase = { kind: 'idle' } | { kind: 'locating' } | { kind: 'failed'; reason: 'denied' | 'unavailable' | 'timeout' };

/**
 * The person's chosen position: from the device (asked once, when they press the button) or from a typed address, suburb or postcode,
 * matched on the device (the street file is fetched once, the first time the box is focused; the typed text goes nowhere).
 * Shared by Nearby and "Where to get it". Leaving the view drops the position and any answer still on its way.
 */
export function useOrigin(profileSuburb?: string) {
  const provider = useLocationProvider();
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [phase, setPhase] = useState<LocatePhase>({ kind: 'idle' });
  const [typed, setTyped] = useState(profileSuburb ?? '');
  const [used, setUsed] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const [gaz, setGaz] = useState<Gazetteer | null>(null);
  const [gazPhase, setGazPhase] = useState<GazetteerPhase>('idle');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState<'origin.streetsFailed' | 'origin.streetNotFound' | null>(null);
  const gazSource = useGazetteerSource();
  const gazAsked = useRef(false);
  const alive = useRef(true);
  const token = useRef(0);
  const busy = useRef(false);
  /** Text answered before the street file arrived, to be matched again when it does. */
  const awaiting = useRef<{ text: string; token: number } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const locateButton = useRef<HTMLButtonElement>(null);

  useEffect(() => { alive.current = true; return () => { alive.current = false; token.current += 1; }; }, []);
  useEffect(() => {
    if (phase.kind === 'failed' && phase.reason === 'denied') field.current?.focus();
  }, [phase]);

  const cancel = useCallback(() => {
    token.current += 1;
    busy.current = false;
  }, []);

  const locate = async () => {
    if (busy.current) return;
    busy.current = true;
    const mine = ++token.current;
    setPhase({ kind: 'locating' });
    const result = await provider.locate().catch(() => ({ ok: false, reason: 'unavailable' }) as const);
    if (mine !== token.current) return;
    busy.current = false;
    if (result.ok) {
      setOrigin(roundOrigin(result));
      setPhase({ kind: 'idle' });
      setNoMatch(false);
      setNote(null);
    } else {
      setPhase({ kind: 'failed', reason: result.reason });
    }
  };

  /** Starts the one static download, once, when the person first goes to the address box. */
  const wantStreets = () => {
    if (gazAsked.current) return;
    gazAsked.current = true;
    setGazPhase('loading');
    gazSource.load().then((g) => {
      if (!alive.current) return;
      setGaz(g);
      setGazPhase(g ? 'ready' : 'failed');
    });
  };

  const deferred = useDeferredValue(typed);
  const result = useMemo(
    () => (deferred.trim().length >= 2 ? matchAddress(deferred, gaz) : { matches: [] as AddressMatch[], streetNotFound: false }),
    [deferred, gaz],
  );
  const options = typed.trim().length >= 2 ? result.matches : [];
  const listOpen = open && options.length > 0;

  const choose = (m: AddressMatch, streetNotFound = false) => {
    cancel();
    setUsed(true);
    setPhase({ kind: 'idle' });
    setNoMatch(false);
    setOpen(false);
    setActive(-1);
    setTyped(m.label);
    setNote(streetNotFound && m.precision !== 'street' && gazPhase !== 'loading' ? (gazPhase === 'failed' ? 'origin.streetsFailed' : 'origin.streetNotFound') : null);
    setOrigin({ lat: m.lat, lng: m.lng, label: m.label, precision: m.precision });
  };
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');
  const useText = (text: string) => {
    cancel();
    setUsed(true);
    setPhase({ kind: 'idle' });
    const r = matchAddress(text, gaz);
    const top = r.matches[0];
    const early = gazPhase === 'loading';
    if (!top) { setNoMatch(true); setNote(null); setOpen(false); }
    else if (r.matches.length === 1 || (top.precision !== 'street' && same(top.label, text))) { setNoMatch(false); choose(top, r.streetNotFound); }
    else { setNoMatch(false); setNote(r.streetNotFound && !early ? 'origin.streetNotFound' : null); setOpen(true); setActive(0); }
    awaiting.current = early ? { text, token: token.current } : null;
  };

  useEffect(() => {
    const waiting = awaiting.current;
    if (!waiting || gazPhase === 'loading') return;
    awaiting.current = null;
    // Anything the person did since (another choice, locating, clearing) wins.
    if (waiting.token !== token.current) return;
    if (gaz) useText(waiting.text);
    else if (matchAddress(waiting.text, null).streetNotFound) setNote('origin.streetsFailed');
    // Runs once per arrival of the file; useText is read from that same render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gazPhase]);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (listOpen && active >= 0 && options[active]) choose(options[active], result.streetNotFound);
    else useText(typed);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!options.length) return;
      e.preventDefault();
      setOpen(true);
      const n = options.length;
      setActive((a) => (e.key === 'ArrowDown' ? (a + 1) % n : a <= 0 ? n - 1 : a - 1));
    } else if (e.key === 'Escape' && listOpen) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  };
  const onType = (text: string) => {
    awaiting.current = null;
    setTyped(text);
    setOpen(true);
    setActive(-1);
    setNote(null);
    setNoMatch(false);
  };
  const clear = () => {
    cancel();
    setOrigin(null);
    setTyped('');
    setNoMatch(false);
    setNote(null);
    setOpen(false);
    setActive(-1);
    setPhase({ kind: 'idle' });
    queueMicrotask(() => locateButton.current?.focus());
  };
  const stopLocating = () => {
    cancel();
    setPhase({ kind: 'idle' });
    locateButton.current?.focus();
  };

  return {
    origin, phase, typed, setTyped, onType, used, noMatch, note, field, locateButton, locate, useText, onSubmit, clear, stopLocating,
    options, listOpen, active, setActive, setOpen, choose: (m: AddressMatch) => choose(m, result.streetNotFound), onKeyDown, wantStreets, gazPhase,
  };
}

export type OriginState = ReturnType<typeof useOrigin>;
