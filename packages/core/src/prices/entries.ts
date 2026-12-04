import { cleanText } from '../food/sanitize';
import { MAX_ITEM, MAX_PRICE_CENTS, MAX_PRICES, PRICE_STORES, type PriceEntry, type PriceStore } from './types';

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar day written YYYY-MM-DD (so 2026-02-30 is not one). */
export function isDay(x: unknown): x is string {
  if (typeof x !== 'string') return false;
  const m = DAY.exec(x);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

const isStore = (x: unknown): x is PriceStore => (PRICE_STORES as readonly unknown[]).includes(x);

/** The key that makes "Milk 2L" and "milk  2l" one item. */
export const itemKey = (item: string): string => cleanText(item, MAX_ITEM).toLocaleLowerCase('en-AU');

export function isPriceEntry(x: unknown): x is PriceEntry {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === 'string' && e.id !== '' &&
    typeof e.item === 'string' && cleanText(e.item, MAX_ITEM) !== '' &&
    typeof e.cents === 'number' && Number.isInteger(e.cents) && e.cents > 0 && e.cents <= MAX_PRICE_CENTS &&
    isStore(e.store) && isDay(e.day)
  );
}

const clean = (e: PriceEntry): PriceEntry => ({ id: e.id, item: cleanText(e.item, MAX_ITEM), cents: e.cents, store: e.store, day: e.day });

/** Oldest day first (stable), then keep the newest `MAX_PRICES`. */
const cap = (list: PriceEntry[]): PriceEntry[] =>
  list.map((e, i) => ({ e, i })).sort((a, b) => a.e.day.localeCompare(b.e.day) || a.i - b.i).map((x) => x.e).slice(-MAX_PRICES);

/** `today` is a local YYYY-MM-DD; a price dated after it is refused, as is anything invalid or a repeated id. */
export function addPrice(list: PriceEntry[] | undefined, entry: PriceEntry, today: string): PriceEntry[] {
  const entries = list ?? [];
  if (!isPriceEntry(entry) || entry.day > today || entries.some((e) => e.id === entry.id)) return entries;
  return cap([...entries, clean(entry)]);
}

export function removePrice(list: PriceEntry[] | undefined, id: string): { entries: PriceEntry[]; removed?: PriceEntry } {
  const entries = list ?? [];
  const removed = entries.find((e) => e.id === id);
  return removed ? { entries: entries.filter((e) => e.id !== id), removed } : { entries };
}

/** Undo a removal. */
export function restorePrice(list: PriceEntry[] | undefined, entry: PriceEntry): PriceEntry[] {
  const entries = list ?? [];
  if (!isPriceEntry(entry) || entries.some((e) => e.id === entry.id)) return entries;
  return cap([...entries, clean(entry)]);
}

/** Drop invalid and repeated-id entries (first wins), clean the text, keep the newest `MAX_PRICES`. */
export function sanitizePrices(list: unknown[]): PriceEntry[] {
  const seen = new Set<string>();
  return cap(list.filter(isPriceEntry).filter((e) => !seen.has(e.id) && !!seen.add(e.id)).map(clean));
}
