import { itemKey } from './entries';
import { PRICE_STORES, type PriceEntry, type PriceStore } from './types';

export interface PriceSeriesPoint {
  day: string;
  cents: number;
}

export interface ItemSummary {
  key: string;
  /** The item as it was last written. */
  name: string;
  /** Each store's most recent entry for this item (a later day wins; on the same day the later-added one). */
  latest: Partial<Record<PriceStore, PriceEntry>>;
  /** The store(s) with the lowest latest price, only when at least two stores have a price and they are not all equal. Else empty. */
  cheapest: PriceStore[];
  /** Every entry for the item, oldest first. */
  series: PriceSeriesPoint[];
  /** Lowest of the latest prices (any one store counts), for the basket. */
  lowestCents: number;
}

/** Items from the person's own entries only, most recently priced first. Nothing is looked up or filled in. */
export function itemSummaries(entries: PriceEntry[] | undefined): ItemSummary[] {
  const groups = new Map<string, PriceEntry[]>();
  for (const e of entries ?? []) {
    const k = itemKey(e.item);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const out: (ItemSummary & { last: string })[] = [];
  for (const [key, list] of groups) {
    const ordered = list.map((e, i) => ({ e, i })).sort((a, b) => a.e.day.localeCompare(b.e.day) || a.i - b.i).map((x) => x.e);
    const latest: Partial<Record<PriceStore, PriceEntry>> = {};
    for (const e of ordered) latest[e.store] = e;
    const priced = PRICE_STORES.filter((s) => latest[s]);
    const lows = priced.map((s) => latest[s]!.cents);
    const lowestCents = Math.min(...lows);
    const cheapest = priced.length >= 2 && Math.max(...lows) !== lowestCents ? priced.filter((s) => latest[s]!.cents === lowestCents) : [];
    out.push({
      key, name: ordered[ordered.length - 1].item, latest, cheapest, lowestCents,
      series: ordered.map((e) => ({ day: e.day, cents: e.cents })),
      last: ordered[ordered.length - 1].day,
    });
  }
  return out.sort((a, b) => b.last.localeCompare(a.last) || a.name.localeCompare(b.name)).map(({ last: _l, ...s }) => s);
}

export interface Basket {
  itemCount: number;
  /** Each item at its lowest latest price from the person's entries. */
  lowestCents: number;
  /** A store's total, only for a store that has a latest price for every item (and only with two or more items). */
  byStore: Partial<Record<PriceStore, number>>;
}

export function basketTotal(items: ItemSummary[]): Basket {
  const byStore: Partial<Record<PriceStore, number>> = {};
  if (items.length >= 2) {
    for (const s of PRICE_STORES) {
      if (items.every((i) => i.latest[s])) byStore[s] = items.reduce((sum, i) => sum + i.latest[s]!.cents, 0);
    }
  }
  return { itemCount: items.length, lowestCents: items.reduce((sum, i) => sum + i.lowestCents, 0), byStore };
}
