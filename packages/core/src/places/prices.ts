import type { Place, PriceBand } from './types';

const DOLLARS = /^\$(\d{1,4})(?:\.(\d{2}))?$/;

/** A price exactly as printed ("$16.50", "$6"), in dollars; NaN when it is not a plain dollar figure. */
export function parseDollars(price: string): number {
  const m = DOLLARS.exec(price);
  return m ? Number(m[1]) + (m[2] ? Number(m[2]) / 100 : 0) : NaN;
}

/**
 * Price band from printed prices only (rule in docs/superpowers/research/README.md): the median of the printed
 * main-dish prices, at most $15 budget, over $15 up to $35 mid, over $35 pricier. Fewer than 2 printed prices: null.
 */
export function bandFromPrices(items: { price: string }[]): PriceBand | null {
  const v = items.map((i) => parseDollars(i.price)).sort((a, b) => a - b);
  if (v.length < 2 || v.some(Number.isNaN)) return null;
  const median = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  return median <= 15 ? 'budget' : median <= 35 ? 'mid' : 'pricier';
}

function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Printed prices are shown for 12 months after they were read, and flagged "may be out of date" after 6. */
export function pricesState(prices: NonNullable<Place['prices']>, today: string): 'fresh' | 'old' | 'hidden' {
  if (today > addMonths(prices.checked, 12)) return 'hidden';
  return today > addMonths(prices.checked, 6) ? 'old' : 'fresh';
}

/** The dish names and prices as one short line: "Burger $16.50 · Fries $6". */
export function pricesText(prices: NonNullable<Place['prices']>): string {
  return prices.items.map((i) => `${i.name} ${i.price}`).join(' · ');
}
