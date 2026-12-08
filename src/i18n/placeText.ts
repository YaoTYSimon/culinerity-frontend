import { createContext, useContext, useEffect, useState } from 'react';
import { loadPlaceText, placeTextKey, type LangCode, type PlaceTextTable } from '@culinerity/core';
import { useI18n } from './I18nProvider';

export type PlaceTextLoader = (code: LangCode) => Promise<PlaceTextTable>;

/** Where the translations come from. Tests provide their own. */
export const PlaceTextContext = createContext<PlaceTextLoader>(loadPlaceText);

// Tables already in, so a row added later starts translated and does not flash English.
const ready = new WeakMap<PlaceTextLoader, Map<LangCode, PlaceTextTable>>();

/** The translation of a piece of place English, or undefined when the screen should show the English. */
export type PlaceTextLookup = (english: string) => string | undefined;

/**
 * Translations of the places' own words in the current language. The file is fetched only when `needed`, and never
 * for English. While it loads, or if it cannot be fetched, every lookup is undefined.
 */
export function usePlaceText(needed = true): PlaceTextLookup {
  const load = useContext(PlaceTextContext);
  const { lang } = useI18n();
  const wanted = needed && lang !== 'en';
  const [, setArrived] = useState<PlaceTextTable>();
  const table = wanted ? ready.get(load)?.get(lang) : undefined;

  useEffect(() => {
    if (!wanted || table) return;
    let live = true;
    load(lang).then(
      (next) => {
        const byLang = ready.get(load) ?? new Map<LangCode, PlaceTextTable>();
        ready.set(load, byLang.set(lang, next));
        if (live) setArrived(next);
      },
      () => {},
    );
    return () => { live = false; };
  }, [load, lang, wanted, table]);

  return (english) => {
    const translated = table?.[placeTextKey(english)];
    return translated === english ? undefined : translated;
  };
}
