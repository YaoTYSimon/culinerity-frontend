import { parseMoney } from '../budget/money';
import { LIMITS } from '../whatif/scenario';
import { toCents } from '../whatif/units';
import type { Cents } from '../whatif/types';

/** Whole days until the next pay: 1 to 28. */
export const MAX_PAYDAY_DAYS = 28;
/** The money left now is capped at the what-if one-off limit ($100,000), in cents. */
export const MAX_PAYDAY_CENTS: Cents = LIMITS.oneOff;
/** At most this many of one food are suggested for a day. */
const MAX_PER_DAY = 3;

/** Typed days to a whole number 1 to 28; null for anything else (never clamped). */
export function parsePaydayDays(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= MAX_PAYDAY_DAYS ? n : null;
}

/** Typed dollars to cents, $0 allowed, up to the limit; null otherwise. Reuses the budget's `parseMoney`. */
export function parsePaydayMoney(text: string): Cents | null {
  const dollars = parseMoney(text, { max: MAX_PAYDAY_CENTS / 100 });
  return dollars === null ? null : toCents(dollars);
}

/** Money left divided by days, rounded down to the cent. Invalid input gives 0, never NaN. */
export function perDayCents(cents: Cents, days: number): Cents {
  if (!Number.isSafeInteger(cents) || cents < 0 || !Number.isInteger(days) || days < 1) return 0;
  return Math.floor(cents / days);
}

/** One sample-priced thing the app already knows: a swap or a meal. */
export interface PlanOption {
  id: string;
  kind: 'swap' | 'meal';
  name: string;
  /** Sample estimate per serve, whole cents. */
  costCents: Cents;
}

export interface PaydayPlan {
  days: number;
  cents: Cents;
  perDay: Cents;
  /** Cents left over after `days` equal days. */
  spareCents: Cents;
  /** `ok`: something fits. `short`: even the cheapest known option costs more than a day's amount. `empty`: no options to compare. */
  status: 'ok' | 'short' | 'empty';
  cheapestCents: Cents | null;
  /** Options at or under the daily amount, cheapest first then by name, each with how many a day fit (1 to 3). */
  fits: Array<PlanOption & { perDay: number }>;
}

/** The plan for `cents` over `days`: the daily amount and which sample-priced options fit under it. Pure; does not change `options`. */
export function planPayday(input: { cents: Cents; days: number }, options: readonly PlanOption[]): PaydayPlan {
  const { cents, days } = input;
  const perDay = perDayCents(cents, days);
  const sorted = [...options].sort((a, b) => a.costCents - b.costCents || a.name.localeCompare(b.name));
  const cheapestCents = sorted.length > 0 ? sorted[0].costCents : null;
  const fits = sorted
    .filter((o) => o.costCents <= perDay)
    .map((o) => ({ ...o, perDay: o.costCents === 0 ? MAX_PER_DAY : Math.min(MAX_PER_DAY, Math.floor(perDay / o.costCents)) }));
  const status = sorted.length === 0 ? 'empty' : fits.length > 0 ? 'ok' : 'short';
  return { days, cents, perDay, spareCents: cents - perDay * days, status, cheapestCents, fits };
}

/** The last numbers a person chose to remember. Dollars rounded to a cent. */
export interface PaydayLast {
  days: number;
  dollars: number;
}

/** Keep a stored value only if it is a valid pair of days and dollars; otherwise undefined. */
export function sanitizePaydayLast(value: unknown): PaydayLast | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const { days, dollars } = value as Record<string, unknown>;
  if (typeof days !== 'number' || !Number.isInteger(days) || days < 1 || days > MAX_PAYDAY_DAYS) return undefined;
  if (typeof dollars !== 'number' || !Number.isFinite(dollars) || dollars < 0 || dollars > MAX_PAYDAY_CENTS / 100) return undefined;
  return { days, dollars: toCents(dollars) / 100 };
}
