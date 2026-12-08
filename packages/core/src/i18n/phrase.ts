/**
 * Sentences built at run time (from numbers, dates and names) as data: an English template with `{name}` places and
 * the values that fill them. The screen translates the template and fills it; no number is ever written by a translator.
 */
export type PhraseValue = string | number | Phrase | { readonly day: string };

export type Phrase =
  | { readonly en: string; readonly values?: Readonly<Record<string, PhraseValue>> }
  /** Sentences one after another. */
  | { readonly parts: readonly Phrase[] };

/** The translation of an exact piece of English, or undefined to keep the English. */
export type TextLookup = (english: string) => string | undefined;

export const phrase = (en: string, values?: Record<string, PhraseValue>): Phrase => ({ en, values });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "31 Oct" from "2026-10-31". */
export const englishDay = (iso: string): string => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

export const fillPlaces = (template: string, values: Readonly<Record<string, string | number>>): string =>
  template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));

/**
 * The words of a phrase. A sentence whose template has no translation is English all the way through, so a translated
 * fragment is never dropped into an English sentence.
 */
export function sayPhrase(p: Phrase, lookup?: TextLookup, day: (iso: string) => string = englishDay): string {
  if ('parts' in p) return p.parts.map((x) => sayPhrase(x, lookup, day)).join(' ');
  const translated = lookup?.(p.en);
  const inner = translated === undefined ? undefined : lookup;
  const values = Object.fromEntries(
    Object.entries(p.values ?? {}).map(([name, v]) => [
      name,
      typeof v !== 'object' ? v : 'day' in v ? (inner ? day(v.day) : englishDay(v.day)) : sayPhrase(v, inner, day),
    ]),
  );
  return fillPlaces(translated ?? p.en, values);
}
