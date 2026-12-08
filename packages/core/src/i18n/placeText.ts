import type { LangCode } from './types';

/** One language's translations of the places' English, keyed by `placeTextKey` of the exact English. */
export type PlaceTextTable = Readonly<Record<string, string>>;

// One literal import() per file (written by scripts/import-place-text.mjs), so each language is its own chunk,
// fetched from our own site only when a place is shown in that language. The request names a language only.
const LOADERS: Record<Exclude<LangCode, 'en'>, () => Promise<{ default: PlaceTextTable }>> = {
  'zh-Hans': () => import('./placeText/zh-Hans.json'),
  vi: () => import('./placeText/vi.json'),
  ar: () => import('./placeText/ar.json'),
  pa: () => import('./placeText/pa.json'),
  el: () => import('./placeText/el.json'),
  hi: () => import('./placeText/hi.json'),
  yue: () => import('./placeText/yue.json'),
  it: () => import('./placeText/it.json'),
  es: () => import('./placeText/es.json'),
  si: () => import('./placeText/si.json'),
  ur: () => import('./placeText/ur.json'),
  tr: () => import('./placeText/tr.json'),
  ta: () => import('./placeText/ta.json'),
};

/** Rejects when the file cannot be fetched; calling again tries again. */
export async function loadPlaceText(code: LangCode): Promise<PlaceTextTable> {
  return code === 'en' ? {} : (await LOADERS[code]()).default;
}
