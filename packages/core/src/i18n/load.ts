import { LANGUAGES, languageOf } from './languages';
import type { LangCode, Language } from './types';

type Loaded = Pick<Language, 'messages' | 'names'>;

// One literal import() per file, so the bundler makes one chunk each. The request names a language only.
const LOADERS: Record<Exclude<LangCode, 'en'>, () => Promise<Loaded>> = {
  'zh-Hans': () => Promise.all([import('./zhHans'), import('./zhHansNames')]).then(([m, n]) => ({ messages: m.zhHans, names: n.zhHansNames })),
  vi: () => Promise.all([import('./vi'), import('./viNames')]).then(([m, n]) => ({ messages: m.vi, names: n.viNames })),
  ar: () => Promise.all([import('./ar'), import('./arNames')]).then(([m, n]) => ({ messages: m.ar, names: n.arNames })),
  pa: () => Promise.all([import('./pa'), import('./paNames')]).then(([m, n]) => ({ messages: m.pa, names: n.paNames })),
  el: () => Promise.all([import('./el'), import('./elNames')]).then(([m, n]) => ({ messages: m.el, names: n.elNames })),
  hi: () => Promise.all([import('./hi'), import('./hiNames')]).then(([m, n]) => ({ messages: m.hi, names: n.hiNames })),
  yue: () => Promise.all([import('./yue'), import('./yueNames')]).then(([m, n]) => ({ messages: m.yue, names: n.yueNames })),
  it: () => Promise.all([import('./it'), import('./itNames')]).then(([m, n]) => ({ messages: m.it, names: n.itNames })),
  es: () => Promise.all([import('./es'), import('./esNames')]).then(([m, n]) => ({ messages: m.es, names: n.esNames })),
  si: () => Promise.all([import('./si'), import('./siNames')]).then(([m, n]) => ({ messages: m.si, names: n.siNames })),
  ur: () => Promise.all([import('./ur'), import('./urNames')]).then(([m, n]) => ({ messages: m.ur, names: n.urNames })),
  tr: () => Promise.all([import('./tr'), import('./trNames')]).then(([m, n]) => ({ messages: m.tr, names: n.trNames })),
  ta: () => Promise.all([import('./ta'), import('./taNames')]).then(([m, n]) => ({ messages: m.ta, names: n.taNames })),
};

const loaded = new Set<LangCode>(['en']);

export const isLanguageLoaded = (code: LangCode): boolean => loaded.has(code);

/** Fills the language's text and food names. Rejects when its file cannot be fetched; calling again tries again. */
export async function loadLanguage(code: LangCode): Promise<void> {
  if (code === 'en' || loaded.has(code)) return;
  const text = await LOADERS[code]();
  Object.assign(languageOf(code), text);
  loaded.add(code);
}

/** Every language at once: for tests and the translation-review scripts, never the app. */
export async function loadAllLanguages(): Promise<void> {
  await Promise.all(LANGUAGES.map((l) => loadLanguage(l.code)));
}
