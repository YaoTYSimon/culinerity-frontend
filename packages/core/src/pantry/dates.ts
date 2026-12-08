import { addLocalDays } from '../budget/week';
import { englishDay, phrase, sayPhrase, type Phrase } from '../i18n/phrase';
import type { PantryItem } from './types';

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const SOON_DAYS = 3;
const EAT_BY_DAYS = 3;
const EAT_BY_DAYS_RICE_PASTA = 2;
const RICE_OR_PASTA = /rice|pasta|spaghetti|noodle/i;
/** Words that make a free-text item high risk, matching the ingredient table's highRisk set (egg, dairy, poultry, mince, meat, fish, rice). */
const HIGH_RISK_WORDS = /\b(chicken|mince|beef|lamb|pork|fish|tuna|salmon|prawns?|eggs?|milk|yoghurt|yogurt|ricotta|feta|cream|cooked rice)\b/i;
const isHighRisk = (item: PantryItem, highRisk: boolean): boolean => highRisk || (item.ingredientId === undefined && HIGH_RISK_WORDS.test(item.name));

export const PAST_USE_BY = "Past its use-by date. It shouldn't be eaten.";
export const PAST_BEST_BEFORE_CHECK = 'Past its best-before. Check it looks and smells right.';
export const PAST_GUIDE = 'Past the guide. Best to throw it out.';
export const PAST_BEST_BEFORE_BIN = "Past its best-before. It shouldn't be eaten.";

/** Every sentence a pantry date can say, for the translation list. */
export const PANTRY_DATE_TEXT = {
  pastUseBy: PAST_USE_BY,
  pastBestCheck: PAST_BEST_BEFORE_CHECK,
  pastBestBin: PAST_BEST_BEFORE_BIN,
  pastGuide: PAST_GUIDE,
  eatBy: 'Eat by {day}',
  useByToday: 'Use by today',
  useByTomorrow: 'Use by tomorrow',
  useByDays: 'Use by in {n} days',
  useByDay: 'Use by {day}',
  bestToday: 'Best before today',
  bestTomorrow: 'Best before tomorrow',
  bestDays: 'Best before in {n} days',
  bestDay: 'Best before {day}',
  openedToday: 'Opened today',
  openedYesterday: 'Opened yesterday',
  openedDays: 'Opened {n} days ago',
} as const;
const D = PANTRY_DATE_TEXT;

export type DateStatusKind = 'none' | 'ok' | 'soon' | 'today' | 'past' | 'check-look';
export interface DateStatus {
  status: DateStatusKind;
  label: string;
  usable: boolean;
}

/** A real calendar day written YYYY-MM-DD. */
export function isIsoDay(text: unknown): text is string {
  if (typeof text !== 'string') return false;
  const m = DAY.exec(text);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, mo - 1, d));
  return day.getUTCFullYear() === y && day.getUTCMonth() === mo - 1 && day.getUTCDate() === d;
}

/** Whole days since 1970-01-01 for a YYYY-MM-DD string. Zone-free, so daylight-saving changes cannot shift it. */
function isoDayNumber(iso: string): number {
  const m = DAY.exec(iso) as RegExpExecArray;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / MS_PER_DAY;
}

/** The same number for the local calendar day of `now`. */
const todayNumber = (now: Date): number => Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS_PER_DAY;

/** Days from today (local) to the day: negative when it has passed. */
export const daysFromToday = (iso: string, now: Date): number => isoDayNumber(iso) - todayNumber(now);

/** True when the day is no more than five years after today. */
export function withinFiveYears(iso: string, now: Date): boolean {
  const limit = Date.UTC(now.getFullYear() + 5, now.getMonth(), now.getDate()) / MS_PER_DAY;
  return isoDayNumber(iso) <= limit;
}

function localDay(iso: string): Date {
  const m = DAY.exec(iso) as RegExpExecArray;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

const eatByDays = (item: PantryItem): number => (RICE_OR_PASTA.test(`${item.ingredientId ?? ''} ${item.name}`) ? EAT_BY_DAYS_RICE_PASTA : EAT_BY_DAYS);

function eatByPhrase(item: PantryItem, now: Date): { say: Phrase; past: boolean } | null {
  if (item.dateKind !== 'cooked' || !item.date || !isIsoDay(item.date)) return null;
  const last = addLocalDays(localDay(item.date), eatByDays(item));
  const iso = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
  const past = daysFromToday(iso, now) < 0;
  return { say: past ? phrase(D.pastGuide) : phrase(D.eatBy, { day: { day: iso } }), past };
}

/** The NSW leftovers guide for a cooked item: 3 days, rice and pasta 2. Null when the item is not cooked with a date. */
export function eatBy(item: PantryItem, now: Date): { label: string; past: boolean } | null {
  const e = eatByPhrase(item, now);
  return e && { label: sayPhrase(e.say, undefined, englishDay), past: e.past };
}

type Verdict = { status: DateStatusKind; say: Phrase | null; usable: boolean };

/** [today, tomorrow, in n days, on a day] */
function countdown(forms: [string, string, string, string], left: number, date: string): Verdict {
  if (left === 0) return { status: 'today', say: phrase(forms[0]), usable: true };
  if (left === 1) return { status: 'soon', say: phrase(forms[1]), usable: true };
  if (left <= SOON_DAYS) return { status: 'soon', say: phrase(forms[2], { n: left }), usable: true };
  return { status: 'ok', say: phrase(forms[3], { day: { day: date } }), usable: true };
}

const past = (en: string): Verdict => ({ status: 'past', say: phrase(en), usable: false });

function judge(item: PantryItem, now: Date, highRisk: boolean): Verdict {
  if (!item.dateKind || !item.date || !isIsoDay(item.date)) return { status: 'none', say: null, usable: true };
  const left = daysFromToday(item.date, now);
  const risky = isHighRisk(item, highRisk);
  switch (item.dateKind) {
    case 'use-by':
      return left < 0 ? past(D.pastUseBy) : countdown([D.useByToday, D.useByTomorrow, D.useByDays, D.useByDay], left, item.date);
    case 'best-before':
      if (left >= 0) return countdown([D.bestToday, D.bestTomorrow, D.bestDays, D.bestDay], left, item.date);
      return risky ? past(D.pastBestBin) : { status: 'check-look', say: phrase(D.pastBestCheck), usable: true };
    case 'cooked': {
      const e = eatByPhrase(item, now)!;
      if (e.past) return { status: 'past', say: e.say, usable: false };
      const toGo = eatByDays(item) + left;
      return { status: toGo === 0 ? 'today' : toGo <= SOON_DAYS ? 'soon' : 'ok', say: e.say, usable: true };
    }
    case 'opened': {
      const ago = -left;
      if (risky && ago > eatByDays(item)) return past(D.pastGuide);
      const say = ago <= 0 ? phrase(D.openedToday) : ago === 1 ? phrase(D.openedYesterday) : phrase(D.openedDays, { n: ago });
      return { status: 'ok', say, usable: true };
    }
  }
}

/** What a date means for one item. A guide, never a safety verdict beyond the FSANZ use-by rule. */
export function dateStatus(item: PantryItem, now: Date, highRisk: boolean): DateStatus {
  const { status, say, usable } = judge(item, now, highRisk);
  return { status, label: say ? sayPhrase(say) : '', usable };
}

/** The same label, still open to translation; null when there is nothing to say. */
export const dateStatusPhrase = (item: PantryItem, now: Date, highRisk: boolean): Phrase | null => judge(item, now, highRisk).say;
