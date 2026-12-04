import type { MessageKey } from './en';

/** The languages the app can show. `en` is the source of truth; the rest are drafts until a speaker signs off. */
export type LangCode = 'en' | 'zh-Hans' | 'vi' | 'ar' | 'pa' | 'el' | 'hi' | 'yue' | 'it' | 'es' | 'si' | 'ur' | 'tr' | 'ta';

export interface Language {
  code: LangCode;
  /** The language's name in its own script, shown on the switcher. */
  native: string;
  /** The value for the lang attribute (a BCP 47 tag). */
  tag: string;
  dir: 'ltr' | 'rtl';
  /** True only once a named speaker has checked the whole catalogue. No language ships as reviewed by default. */
  reviewed: boolean;
  /** Who checked it and when; present only with `reviewed: true`. */
  reviewedBy?: string;
  /** Only the keys this language has translated; the rest fall back to English. */
  messages: Partial<Record<MessageKey, string>>;
  /** Food display names by id for this language; any id left out shows its English name. */
  names?: Names;
}

/** Display names for foods, by food id (cravings and swap foods). A missing id falls back to the English name from the data. */
export type Names = Readonly<Record<string, string>>;

export type Params = Readonly<Record<string, string | number>>;
