import { formatCalendarDay } from '../i18n/dateLocale';

// Every sentence on My prices lives in the catalogue (prices.* in packages/core/src/i18n/en.ts). Only date wording is here.

/** "Oct 2026" from "2026-10", in the current language. */
export const monthLabel = (m: string): string => formatCalendarDay(`${m}-01`, { month: 'short', year: 'numeric' });
/** "5 Dec 2026" from "2026-12-05", in the current language. */
export const longDay = (iso: string): string => formatCalendarDay(iso, { day: 'numeric', month: 'short', year: 'numeric' });
