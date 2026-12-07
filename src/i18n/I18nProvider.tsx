import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, detectLang, foodName, isLanguageLoaded, languageOf, loadLanguage, translate, type Language, type LangCode, type MessageKey, type Params } from '@culinerity/core';
import { setDateLocale } from './dateLocale';
import { LocalLanguageStore, type LanguageStore } from './languageStore';

export type TFunction = (key: MessageKey, params?: Params) => string;
/** A food's display name in the current language, by id, falling back to the English name given. */
export type FoodNameFunction = (id: string, english: string) => string;

interface I18nValue {
  lang: LangCode;
  language: Language;
  setLang(code: LangCode): void;
  /** The last language chosen could not be fetched, so the screen has not changed. */
  loadFailed: boolean;
  t: TFunction;
  foodName: FoodNameFunction;
}

const englishT: TFunction = (key, params) => translate(DEFAULT_LANG, key, params);

/** Without a provider everything reads as English, so a component can render on its own. */
const I18nContext = createContext<I18nValue>({ lang: DEFAULT_LANG, language: languageOf(DEFAULT_LANG), setLang: () => {}, loadFailed: false, t: englishT, foodName: (_id, english) => english });

/** Where a language's text comes from. Each language is its own same-origin file, fetched once. */
export interface Catalogues {
  isLoaded(code: LangCode): boolean;
  load(code: LangCode): Promise<void>;
}

const bundled: Catalogues = { isLoaded: isLanguageLoaded, load: loadLanguage };

interface Props {
  /** Injected in tests. */
  catalogues?: Catalogues;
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
 * `dir` on <html> (the one place that happens) and saves a change on this device only. Nothing is translated at
 * run time. English is in the bundle; another language is fetched as its own static file the first time it is
 * wanted, and the screen stays as it is (blank on first load) until that file is in.
 */
export function I18nProvider({ store, browserLanguages, catalogues = bundled, children }: Props) {
  const [langStore] = useState<LanguageStore>(() => store ?? new LocalLanguageStore());
  const [wanted] = useState<LangCode>(() => langStore.load() ?? detectLang(browserLanguages ?? browserList()));
  // null while the first language is still on its way.
  const [lang, setLangState] = useState<LangCode | null>(() => (catalogues.isLoaded(wanted) ? wanted : null));
  const [loadFailed, setLoadFailed] = useState(false);
  // Only the newest choice counts when two fetches overlap.
  const latest = useRef(0);
  const shown = lang ?? DEFAULT_LANG;
  const language = languageOf(shown);
  // Set during render so date helpers called by the screens below already read the new language.
  setDateLocale(language.tag);

  useEffect(() => {
    if (lang !== null) return;
    const id = ++latest.current;
    catalogues.load(wanted).then(
      () => latest.current === id && setLangState(wanted),
      () => {
        if (latest.current !== id) return;
        setLangState(DEFAULT_LANG);
        setLoadFailed(true);
      },
    );
  }, [lang === null]);

  useEffect(() => {
    if (lang === null) return;
    const root = document.documentElement;
    root.lang = language.tag;
    root.dir = language.dir;
  }, [lang, language]);

  const setLang = useCallback(
    (code: LangCode) => {
      const id = ++latest.current;
      setLoadFailed(false);
      const apply = () => {
        setLangState(code);
        langStore.save(code);
      };
      if (catalogues.isLoaded(code)) return apply();
      catalogues.load(code).then(
        () => latest.current === id && apply(),
        () => latest.current === id && setLoadFailed(true),
      );
    },
    [langStore, catalogues],
  );

  const t = useCallback<TFunction>((key, params) => translate(shown, key, params), [shown]);
  const food = useCallback<FoodNameFunction>((id, english) => foodName(shown, id, english), [shown]);
  const value = useMemo(() => ({ lang: shown, language, setLang, loadFailed, t, foodName: food }), [shown, language, setLang, loadFailed, t, food]);
  if (lang === null) return null;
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
