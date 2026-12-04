import { en, type MessageKey } from './en';
import { LANGUAGES, languageOf } from './languages';
import type { LangCode, Params } from './types';

const CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;

/** Picks one of the "|" forms for the number n, using the language's own plural categories. */
function pickForm(text: string, tag: string, n: number): string {
  const forms = text.split('|');
  if (forms.length === 1) return text;
  let category = 'other';
  let categories: string[] = ['one', 'other'];
  try {
    const rules = new Intl.PluralRules(tag);
    category = rules.select(n);
    categories = CATEGORIES.filter((c) => rules.resolvedOptions().pluralCategories.includes(c));
  } catch {
    category = n === 1 ? 'one' : 'other';
  }
  const at = categories.indexOf(category as (typeof CATEGORIES)[number]);
  return forms[at >= 0 && at < forms.length ? at : forms.length - 1];
}

/**
 * The text for a key in a language. A key the language has not translated (or has left empty) falls back to
 * English, so a missing translation is never a blank. `{name}` placeholders are filled from params; a numeric
 * `n` also picks the plural form.
 */
export function translate(lang: LangCode, key: MessageKey, params?: Params): string {
  const language = languageOf(lang);
  const own = language.messages[key];
  const usingOwn = typeof own === 'string' && own.trim() !== '';
  const raw = usingOwn ? own : en[key];
  const n = params?.n;
  const text = typeof n === 'number' ? pickForm(raw, usingOwn ? language.tag : 'en', n) : raw;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}

/**
 * The display name for a food id in a language. An id the language has no name for (or leaves empty) shows the
 * English name the data gives, so a new food is never blank.
 */
export function foodName(lang: LangCode, id: string, english: string): string {
  const own = languageOf(lang).names?.[id];
  return typeof own === 'string' && own.trim() !== '' ? own : english;
}

/** The ids of every language, English first. */
export const LANG_CODES: readonly LangCode[] = LANGUAGES.map((l) => l.code);
