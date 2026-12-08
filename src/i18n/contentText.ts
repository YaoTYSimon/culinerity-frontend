import { createContext, useContext } from 'react';
import { loadContentText, phrase, sayPhrase, type Phrase, type PhraseValue, type TextLookup } from '@culinerity/core';
import { formatCalendarDay } from './dateLocale';
import { lookupIn, useTextTable, type TextTableLoader } from './textTable';

/** Where the translations come from. Tests provide their own. */
export const ContentTextContext = createContext<TextTableLoader>(loadContentText);

/** True inside a section whose "English" button is pressed: every lookup then misses, so the original shows. */
export const ShowEnglishContext = createContext(false);

export const shortDayText = (iso: string): string => formatCalendarDay(iso, { day: 'numeric', month: 'short' });

export interface ContentText {
  lookup: TextLookup;
  /** The words for a piece of English, translated when we can, with `{name}` places filled. For plain strings (labels, aria). */
  tx: (english: string, values?: Record<string, PhraseValue>) => string;
  say: (p: Phrase) => string;
  /** This language has translations to show, so a draft line and the "English" button make sense. */
  available: boolean;
}

/**
 * The screens' own text in the current language: long pages, recipes, safety and help lines, and sentences built
 * from numbers. Each language is its own lazy file; English is shown while it loads or where there is no translation.
 */
export function useContentText(): ContentText {
  const table = useTextTable(useContext(ContentTextContext));
  const original = useContext(ShowEnglishContext);
  const lookup = lookupIn(original ? undefined : table);
  const say = (p: Phrase) => sayPhrase(p, lookup, shortDayText);
  return { lookup, say, tx: (english, values) => say(phrase(english, values)), available: !!table && Object.keys(table).length > 0 };
}
