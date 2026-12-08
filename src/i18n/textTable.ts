import { useEffect, useState } from 'react';
import { placeTextKey, type LangCode, type PlaceTextTable, type TextLookup } from '@culinerity/core';
import { useI18n } from './I18nProvider';

export type TextTableLoader = (code: LangCode) => Promise<PlaceTextTable>;

// Tables already in, so a row added later starts translated and does not flash English.
const ready = new WeakMap<TextTableLoader, Map<LangCode, PlaceTextTable>>();

/**
 * The current language's table from `load`, fetched only when `needed` and never for English. Undefined while it
 * loads, or if it cannot be fetched.
 */
export function useTextTable(load: TextTableLoader, needed = true): PlaceTextTable | undefined {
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

  return table;
}

/** Looks a piece of English up in a table by the hash of its exact wording. */
export const lookupIn = (table: PlaceTextTable | undefined): TextLookup => (english) => {
  const translated = table?.[placeTextKey(english)];
  return translated === english ? undefined : translated;
};
