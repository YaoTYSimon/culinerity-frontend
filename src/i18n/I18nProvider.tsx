import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, detectLang, foodName, languageOf, translate, type Language, type LangCode, type MessageKey, type Params } from '@culinerity/core';
import { setDateLocale } from './dateLocale';
import { LocalLanguageStore, type LanguageStore } from './languageStore';

export type TFunction = (key: MessageKey, params?: Params) => string;
/** A food's display name in the current language, by id, falling back to the English name given. */
export type FoodNameFunction = (id: string, english: string) => string;

interface I18nValue {
  lang: LangCode;
  language: Language;
  setLang(code: LangCode): void;
  t: TFunction;
  foodName: FoodNameFunction;
}

const englishT: TFunction = (key, params) => translate(DEFAULT_LANG, key, params);

/** Without a provider everything reads as English, so a component can render on its own. */
const I18nContext = createContext<I18nValue>({ lang: DEFAULT_LANG, language: languageOf(DEFAULT_LANG), setLang: () => {}, t: englishT, foodName: (_id, english) => english });

interface Props {
  /** The saved choice lives here; defaults to localStorage. Injected in tests. */
  store?: LanguageStore;
  /** The browser's language list, used only when nothing is saved. Defaults to navigator.languages. */
  browserLanguages?: readonly string[];
  children: ReactNode;
}

const browserList = (): readonly string[] => {
  try {
    return navigator.languages?.length ? navigator.languages : [navigator.language];
  } catch {
    return [];
  }
};

/**
 * Owns the chosen language: the saved choice, else the browser's best match, else English. It sets `lang` and
 * `dir` on <html> (the one place that happens) and saves a change on this device only. Nothing is fetched and
 * nothing is translated at run time: every text is already in the bundled catalogue.
 */
export function I18nProvider({ store, browserLanguages, children }: Props) {
  const [langStore] = useState<LanguageStore>(() => store ?? new LocalLanguageStore());
  const [lang, setLangState] = useState<LangCode>(() => langStore.load() ?? detectLang(browserLanguages ?? browserList()));
  const language = languageOf(lang);
  // Set during render so date helpers called by the screens below already read the new language.
  setDateLocale(language.tag);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language.tag;
    root.dir = language.dir;
  }, [language]);

  const setLang = useCallback(
    (code: LangCode) => {
      setLangState(code);
      langStore.save(code);
    },
    [langStore],
  );

  const t = useCallback<TFunction>((key, params) => translate(lang, key, params), [lang]);
  const food = useCallback<FoodNameFunction>((id, english) => foodName(lang, id, english), [lang]);
  const value = useMemo(() => ({ lang, language, setLang, t, foodName: food }), [lang, language, setLang, t, food]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}

/** The translate function for the current language. */
export function useT(): TFunction {
  return useContext(I18nContext).t;
}

/** The display name of a food in the current language. */
export function useFoodName(): FoodNameFunction {
  return useContext(I18nContext).foodName;
}

/** A key built from a prefix and an id ("dest" + "swaps"). A test checks that every one used exists in English. */
export const keyOf = (prefix: string, id: string): MessageKey => `${prefix}.${id}` as MessageKey;
