/**
 * The locale date and month names are written in. English keeps the app's en-AU format; every other language uses
 * its own tag with Latin digits (the catalogue writes digits that way). I18nProvider sets it on each language change,
 * before the screens render, so plain formatting helpers can read it without a hook.
 */
let tag = 'en';

export function setDateLocale(next: string): void {
  tag = next;
}

/** The Intl locale for the current language. */
export function dateLocale(): string {
  return tag === 'en' ? 'en-AU' : `${tag}-u-nu-latn`;
}

export const isEnglishDates = (): boolean => tag === 'en';

/** A calendar day (YYYY-MM-DD) in the current language, the same in every time zone. */
export function formatCalendarDay(iso: string, options: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = iso.split('-').map(Number);
  try {
    return new Intl.DateTimeFormat(dateLocale(), { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return iso;
  }
}
