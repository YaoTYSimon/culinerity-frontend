import { en, type MessageKey, type TradeoffCategory, type TradeoffEntry } from '@culinerity/core';
import type { TFunction } from './I18nProvider';

/** The tradition a person's own tap saves when none of theirs fits. Stored as written; shown in the current language. */
export const OTHER_TRADITION = 'Other';

const has = (key: string): key is MessageKey => Object.prototype.hasOwnProperty.call(en, key);

/** A starter tradition id shows its translated label; the person's own text comes back as they wrote it. */
export function traditionLabel(t: TFunction, id: string): string {
  if (id === OTHER_TRADITION) return t('tradition.other');
  const key = `tradition.${id}`;
  return has(key) ? t(key) : id;
}

/** A known occasion id shows its translated name; anything else shows the fallback (the data's English label). */
export function occasionLabel(t: TFunction, id: string, fallback: string = id): string {
  const key = `occasion.${id}`;
  return has(key) ? t(key) : fallback;
}

export const tradeoffCategoryLabel = (t: TFunction, c: TradeoffCategory): string => t(`tradeoff.cat.${c}` as MessageKey);

/** A trade-off row's name: its category in the current language, and for "Something else" the note the person wrote. */
export function tradeoffName(t: TFunction, e: TradeoffEntry): string {
  const label = tradeoffCategoryLabel(t, e.category);
  return e.category === 'other' && e.note ? `${label}: ${e.note}` : label;
}

/** "Monday, Tuesday and Wednesday" in the current language's own list style. */
export function listNames(names: string[], lang: string): string {
  try {
    return new (Intl as unknown as { ListFormat: new (l: string, o: object) => { format(x: string[]): string } }).ListFormat(lang === 'en' ? 'en-AU' : lang, { style: 'long', type: 'conjunction' }).format(names);
  } catch {
    return names.join(', ');
  }
}
