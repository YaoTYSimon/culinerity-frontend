import type { FoodProfile } from '@culinerity/core';
import { formatCalendarDay, isEnglishDates } from '../i18n/dateLocale';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mon 8 Feb" from a calendar day (YYYY-MM-DD), the same in every time zone. */
export function dayLabel(iso: string): string {
  if (!isEnglishDates()) return formatCalendarDay(iso, { weekday: 'short', day: 'numeric', month: 'short' });
  const [y, m, d] = iso.split('-').map(Number);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** Any food rule or allergy is on (the same test as the swaps screen). */
export const hasFoodRules = (food: FoodProfile | undefined): boolean =>
  (food?.rules.length ?? 0) > 0 || (food?.allergies.some((a) => a.trim() !== '') ?? false);
