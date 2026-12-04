import { ar } from './ar';
import { arNames } from './arNames';
import { el } from './el';
import { elNames } from './elNames';
import { en } from './en';
import { es } from './es';
import { esNames } from './esNames';
import { hi } from './hi';
import { hiNames } from './hiNames';
import { it } from './it';
import { itNames } from './itNames';
import { pa } from './pa';
import { paNames } from './paNames';
import { si } from './si';
import { siNames } from './siNames';
import { ta } from './ta';
import { taNames } from './taNames';
import { tr } from './tr';
import { trNames } from './trNames';
import { ur } from './ur';
import { urNames } from './urNames';
import { vi } from './vi';
import { viNames } from './viNames';
import { yue } from './yue';
import { yueNames } from './yueNames';
import { zhHans } from './zhHans';
import { zhHansNames } from './zhHansNames';
import type { LangCode, Language } from './types';

/**
 * Every language, English first, then the launch set and the second wave in the order of the community-languages
 * research (docs/superpowers/research/2026-12-05-community-languages.md). All are machine drafts; none is marked reviewed.
 */
export const LANGUAGES: readonly Language[] = [
  { code: 'en', native: 'English', tag: 'en', dir: 'ltr', reviewed: true, reviewedBy: 'Source language', messages: en },
  { code: 'zh-Hans', native: '简体中文', tag: 'zh-Hans', dir: 'ltr', reviewed: false, messages: zhHans, names: zhHansNames },
  { code: 'vi', native: 'Tiếng Việt', tag: 'vi', dir: 'ltr', reviewed: false, messages: vi, names: viNames },
  { code: 'ar', native: 'العربية', tag: 'ar', dir: 'rtl', reviewed: false, messages: ar, names: arNames },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', tag: 'pa', dir: 'ltr', reviewed: false, messages: pa, names: paNames },
  { code: 'el', native: 'Ελληνικά', tag: 'el', dir: 'ltr', reviewed: false, messages: el, names: elNames },
  { code: 'hi', native: 'हिन्दी', tag: 'hi', dir: 'ltr', reviewed: false, messages: hi, names: hiNames },
  { code: 'yue', native: '粵語（繁體）', tag: 'yue-Hant', dir: 'ltr', reviewed: false, messages: yue, names: yueNames },
  { code: 'it', native: 'Italiano', tag: 'it', dir: 'ltr', reviewed: false, messages: it, names: itNames },
  { code: 'es', native: 'Español', tag: 'es', dir: 'ltr', reviewed: false, messages: es, names: esNames },
  { code: 'si', native: 'සිංහල', tag: 'si', dir: 'ltr', reviewed: false, messages: si, names: siNames },
  { code: 'ur', native: 'اردو', tag: 'ur', dir: 'rtl', reviewed: false, messages: ur, names: urNames },
  { code: 'tr', native: 'Türkçe', tag: 'tr', dir: 'ltr', reviewed: false, messages: tr, names: trNames },
  { code: 'ta', native: 'தமிழ்', tag: 'ta', dir: 'ltr', reviewed: false, messages: ta, names: taNames },
];

/** True only when a speaker's check is recorded in full: marked reviewed, with a role and a date. English is the source, never "checked". */
export function isSpeakerChecked(language: Language): boolean {
  return language.code !== 'en' && language.reviewed && !!language.reviewedBy?.trim() && !!language.reviewedOn?.trim();
}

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
