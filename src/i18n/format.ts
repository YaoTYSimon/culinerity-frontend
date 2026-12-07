import type { Place, PriceBand } from '@culinerity/core';
import { dateLocale } from './dateLocale';
import type { TFunction } from './I18nProvider';

// A new Intl formatter costs far more than using one, and a place list formats a distance for every row.
const formats = new Map<string, Intl.NumberFormat>();

/** A number in the current language with Latin digits and at most one decimal. */
export function numberText(n: number, maxFraction = 1): string {
  try {
    const locale = dateLocale();
    const key = `${locale} ${maxFraction}`;
    let format = formats.get(key);
    if (!format) formats.set(key, (format = new Intl.NumberFormat(locale, { maximumFractionDigits: maxFraction })));
    return format.format(n);
  } catch {
    return String(n);
  }
}

/** A whole-number figure with the language's own grouping ("1,234"). */
export const groupedText = (n: number): string => numberText(n, 0);

/** The same distance wording as core's `formatDistance`, from the catalogue: "under 100 m", "350 m", "1.5 km". */
export function distanceText(t: TFunction, m: number): string {
  if (!Number.isFinite(m) || m < 0) return t('dist.unknown');
  if (m < 100) return t('dist.under');
  if (m < 1000) {
    const r = Math.round(m / 50) * 50;
    return r >= 1000 ? t('dist.km', { n: numberText(1) }) : t('dist.m', { n: numberText(r, 0) });
  }
  if (m < 10_000) return t('dist.km', { n: numberText(Math.round(m / 100) / 10) });
  return t('dist.km', { n: numberText(Math.round(m / 1000), 0) });
}


/** A calendar day (YYYY-MM-DD) as "5 Dec 2026" in the current language, the same in every time zone. */
export function shortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(dateLocale(), { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${iso}T00:00:00Z`));
  } catch {
    return iso;
  }
}
