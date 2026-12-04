import { ar } from './ar';
import { el } from './el';
import { en } from './en';
import { hi } from './hi';
import { pa } from './pa';
import { vi } from './vi';
import { yue } from './yue';
import { zhHans } from './zhHans';
import type { LangCode, Language } from './types';

/**
 * Every language, English first, then the launch set in the order of the community-languages research
 * (docs/superpowers/research/2026-12-05-community-languages.md). All are machine drafts written offline
 * by the maintainer; none is marked reviewed.
 */
export const LANGUAGES: readonly Language[] = [
  { code: 'en', native: 'English', tag: 'en', dir: 'ltr', reviewed: true, reviewedBy: 'Source language', messages: en },
  { code: 'zh-Hans', native: '简体中文', tag: 'zh-Hans', dir: 'ltr', reviewed: false, messages: zhHans },
  { code: 'vi', native: 'Tiếng Việt', tag: 'vi', dir: 'ltr', reviewed: false, messages: vi },
  { code: 'ar', native: 'العربية', tag: 'ar', dir: 'rtl', reviewed: false, messages: ar },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', tag: 'pa', dir: 'ltr', reviewed: false, messages: pa },
  { code: 'el', native: 'Ελληνικά', tag: 'el', dir: 'ltr', reviewed: false, messages: el },
  { code: 'hi', native: 'हिन्दी', tag: 'hi', dir: 'ltr', reviewed: false, messages: hi },
  { code: 'yue', native: '粵語（繁體）', tag: 'yue-Hant', dir: 'ltr', reviewed: false, messages: yue },
];

export const DEFAULT_LANG: LangCode = 'en';

export function languageOf(code: LangCode): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

/** Narrows a stored or guessed string to a language we have, or null. */
export function parseLang(value: unknown): LangCode | null {
  return typeof value === 'string' ? (LANGUAGES.find((l) => l.code === value)?.code ?? null) : null;
}

/**
 * The best language for a list of browser language tags (navigator.languages), or English. Traditional-script
 * Chinese (Hong Kong, Macau, Taiwan) and Cantonese map to Cantonese; other Chinese maps to Simplified.
 */
export function detectLang(tags: readonly string[] | undefined): LangCode {
  for (const raw of tags ?? []) {
    const tag = raw.toLowerCase();
    const primary = tag.split('-')[0];
    if (primary === 'zh') return /hk|mo|tw|hant/.test(tag) ? 'yue' : 'zh-Hans';
    if (primary === 'yue') return 'yue';
    const hit = LANGUAGES.find((l) => l.code.toLowerCase() === primary);
    if (hit) return hit.code;
  }
  return DEFAULT_LANG;
}

export type { LangCode, Language };
