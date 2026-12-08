import type { PlaceTextTable } from './placeText';
import type { LangCode } from './types';

// The screens' own text (long pages, recipes, safety and help lines), written by
// `scripts/import-place-text.mjs --content`. Same shape and rules as the place text: keyed by `placeTextKey` of the
// exact English, one lazy chunk per language, fetched only when a screen needs it.
const LOADERS: Record<Exclude<LangCode, 'en'>, () => Promise<{ default: PlaceTextTable }>> = {
  'zh-Hans': () => import('./contentText/zh-Hans.json'),
  vi: () => import('./contentText/vi.json'),
  ar: () => import('./contentText/ar.json'),
  pa: () => import('./contentText/pa.json'),
  el: () => import('./contentText/el.json'),
  hi: () => import('./contentText/hi.json'),
  yue: () => import('./contentText/yue.json'),
  it: () => import('./contentText/it.json'),
  es: () => import('./contentText/es.json'),
  si: () => import('./contentText/si.json'),
  ur: () => import('./contentText/ur.json'),
  tr: () => import('./contentText/tr.json'),
  ta: () => import('./contentText/ta.json'),
};

/** Rejects when the file cannot be fetched; calling again tries again. */
export async function loadContentText(code: LangCode): Promise<PlaceTextTable> {
  return code === 'en' ? {} : (await LOADERS[code]()).default;
}
