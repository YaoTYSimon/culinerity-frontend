import { useEffect, useRef, useState } from 'react';
import {
  addPrice, basketTotal, cpiFoodTrend, isPriceEntry, itemKey, itemSummaries, PRICE_STORES, removePrice, restorePrice,
  type ItemSummary, type PriceEntry,
} from '@culinerity/core';
import { defaultId, localDay } from './AddSpend';
import { Disclosure } from './Disclosure';
import { EmptyPlate } from './illustrations/EmptyPlate';
import { dayLabel } from './foodCopy';
import { LineSpark } from './LineSpark';
import { formatDollars } from './money';
import { noBreak } from './noBreak';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';
import { PriceAdd } from './PriceAdd';
import {
  ABOUT, ABOUT_LINES, ADD, BASKET, BASKET_NOTE, CHEAPEST, CPI_ABOUT, CPI_LINES, CPI_TITLE, EMPTY, INTRO, LABEL, longDay,
  monthLabel, NO_OPEN_PRICES, statusRemoved, statusSaved, TITLE,
} from './pricesCopy';

interface Props {
  entries: PriceEntry[] | undefined;
  now: Date;
  /** Called with the whole updated list; `[]` means nothing left. */
  onChange: (next: PriceEntry[]) => void;
  /** Reads the real time when an entry is saved (defaults to `now`). */
  clock?: () => Date;
  /** Injected in tests. */
  newId?: () => string;
}

const dollars = (cents: number): string => formatDollars(cents / 100);

function DownIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" />
    </svg>
  );
}

function Item({ item, rows, onAgain, onRemove }: { item: ItemSummary; rows: PriceEntry[]; onAgain: (name: string) => void; onRemove: (e: PriceEntry) => void }) {
  const cents = item.series.map((p) => p.cents);
  const first = item.series[0];
  const last = item.series[item.series.length - 1];
  const asText = `${item.name}: ${dollars(first.cents)} on ${dayLabel(first.day)}, ${dollars(last.cents)} on ${dayLabel(last.day)}`;
  const all = PRICE_STORES.flatMap((s) => (item.latest[s] ? [item.latest[s]!] : []));
  return (
    <li className="grid gap-3">
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 font-display text-xl break-words text-balance">{item.name}</h3>
        <PillButton variant="text" className="shrink-0 text-sm" aria-label={`Log ${item.name} again`} onClick={() => onAgain(item.name)}>
          + Add
        </PillButton>
      </div>
      <ul aria-label={`${item.name} by store`} className="flex flex-wrap gap-2">
        {all.map((e) => {
          const cheapest = item.cheapest.includes(e.store);
          return (
            <li key={e.store} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base font-semibold ${cheapest ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}>
              {cheapest && <DownIcon />}
              <span>{e.store}</span>
              <span>{dollars(e.cents)}</span>
              {cheapest && <span className="sr-only">{CHEAPEST}</span>}
              <span className="sr-only">{`, ${dayLabel(e.day)}`}</span>
            </li>
          );
        })}
      </ul>
      {item.series.length >= 2 && (
        <div className="flex items-center gap-3">
          <LineSpark
            values={item.series.map((p) => p.cents)} xs={item.series.map((p) => Date.parse(`${p.day}T00:00:00Z`))}
            label={asText} width={160} height={44}
          />
          <p className="text-sm text-muted">
            {`${dollars(Math.min(...cents))} to ${dollars(Math.max(...cents))}`}
          </p>
        </div>
      )}
      <Disclosure summary={`${item.series.length} ${item.series.length === 1 ? 'entry' : 'entries'}`} printOpen={false}>
        <ul aria-label={`${item.name} entries`} className="grid pb-2">
          {rows.map((e) => (
            <li key={e.id} className="flex min-h-11 items-center gap-2 py-1">
              <span className="min-w-0 flex-1 text-base">
                <span className="font-semibold">{`${e.store} ${dollars(e.cents)}`}</span>
                <span className="text-muted">{` · `}{noBreak(dayLabel(e.day))}</span>
              </span>
              <PillButton variant="text" className="shrink-0 text-sm" aria-label={`Remove ${e.item}, ${e.store} ${dollars(e.cents)}, ${dayLabel(e.day)}`} onClick={() => onRemove(e)}>
                Remove
              </PillButton>
            </li>
          ))}
        </ul>
      </Disclosure>
    </li>
  );
}

function Cpi() {
  const cpi = cpiFoodTrend();
  const mel = cpi.melbourne;
  const aus = cpi.australia;
  const lastMel = mel[mel.length - 1];
  const lastAus = aus[aus.length - 1];
  const sign = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
  return (
    <section aria-labelledby="cpi-h" className="grid gap-3">
      <h2 id="cpi-h" className="font-display text-xl text-balance">{CPI_TITLE}</h2>
      <div className="flex items-center gap-4">
        <LineSpark
          values={mel.map((p) => p.pct)}
          label={`Melbourne food prices, change over 12 months, ${monthLabel(mel[0].month)} to ${monthLabel(lastMel.month)}: from ${sign(mel[0].pct)} to ${sign(lastMel.pct)}`}
          width={200} height={56}
        />
        <p className="grid text-base">
          <span className="font-display text-2xl">{sign(lastMel.pct)}</span>
          <span className="text-muted">{`Melbourne, ${monthLabel(lastMel.month)}`}</span>
          <span className="text-muted">{`Australia ${sign(lastAus.pct)}`}</span>
        </p>
      </div>
      <p className="text-sm text-muted">{`ABS · CC BY 4.0 · checked ${longDay(cpi.checked)}`}</p>
      <Disclosure summary={CPI_ABOUT} printOpen={false}>
        <div className="grid gap-2 pb-2 text-base text-pretty">
          {CPI_LINES.map((l) => <p key={l}>{l}</p>)}
          <p>
            {`${cpi.publisher}, ${cpi.title}. Series ${cpi.seriesId}. Licence: ${cpi.licence}. Checked ${longDay(cpi.checked)}. `}
            <a className="focus-ring rounded-full underline underline-offset-4" href={cpi.url} rel="noreferrer noopener" target="_blank">ABS page</a>
          </p>
        </div>
      </Disclosure>
    </section>
  );
}

/** My prices: what the person logged, the cheapest store from those entries only, and the official food CPI for context. */
export function PricesView({ entries, now, onChange, clock, newId = defaultId }: Props) {
  const all = (entries ?? []).filter(isPriceEntry);
  const items = itemSummaries(all);
  const basket = basketTotal(items);
  const [adding, setAdding] = useState(all.length === 0);
  const [again, setAgain] = useState('');
  const [status, setStatus] = useState('');
  const [undo, setUndo] = useState<PriceEntry | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = () => clock?.() ?? now;
  const today = localDay(current());

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  const save = (e: Omit<PriceEntry, 'id'>) => {
    const entry = { ...e, id: newId() };
    const next = addPrice(entries, entry, localDay(current()));
    if (!next.some((x) => x.id === entry.id)) return;
    onChange(next);
    setUndo(null);
    setAgain('');
    setStatus(statusSaved(entry.item, dollars(entry.cents), entry.store));
  };
  const remove = (e: PriceEntry) => {
    const { entries: next } = removePrice(entries, e.id);
    onChange(next);
    setUndo(e);
    setStatus(statusRemoved(e.item));
  };
  const undoRemove = () => {
    if (!undo) return;
    onChange(restorePrice(entries, undo));
    setStatus('');
    setUndo(null);
  };
  const lowest = Object.entries(basket.byStore);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <PageHeader photo="budget-harvest">
        <h1 ref={heading} tabIndex={-1} className="font-display text-[30px] text-balance outline-none">{TITLE}</h1>
        <p className="text-base text-pretty text-muted">{INTRO}</p>
      </PageHeader>

      <p className="inline-flex min-h-11 w-fit items-center rounded-full bg-surface px-4 text-sm font-semibold">{LABEL}</p>

      <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 text-base font-semibold empty:hidden">
        {status}
        {undo && <PillButton variant="text" onClick={undoRemove}>Undo</PillButton>}
      </div>

      {adding ? (
        <PriceAdd
          key={again}
          today={today}
          known={items.map((i) => i.name)}
          item={again}
          onSave={save}
          onCancel={() => { setAdding(false); setAgain(''); }}
        />
      ) : (
        <div><PillButton onClick={() => setAdding(true)}>{ADD}</PillButton></div>
      )}

      {all.length === 0 ? (
        <div className="flex items-center gap-4"><EmptyPlate size={72} /><p className="font-display text-xl">{EMPTY}</p></div>
      ) : (
        <>
          <section aria-labelledby="basket-h" className="grid gap-2">
            <h2 id="basket-h" className="text-sm font-medium text-muted">{BASKET}</h2>
            <p className="font-display text-4xl">{dollars(basket.lowestCents)}</p>
            <p className="text-sm text-muted">{`${BASKET_NOTE} · ${basket.itemCount} ${basket.itemCount === 1 ? 'item' : 'items'}`}</p>
            {lowest.length > 0 && (
              <ul aria-label="Whole basket at one store" className="flex flex-wrap gap-2">
                {lowest.map(([store, cents]) => (
                  <li key={store} className="inline-flex min-h-11 items-center rounded-full bg-surface px-4 text-base font-semibold">{`All at ${store} ${dollars(cents)}`}</li>
                ))}
              </ul>
            )}
          </section>
          <ul aria-label="Prices by item" className="grid gap-8">
            {items.map((i) => <Item key={i.key} item={i} rows={all.filter((e) => itemKey(e.item) === i.key).reverse()} onAgain={(n) => { setAgain(n); setAdding(true); }} onRemove={remove} />)}
          </ul>
        </>
      )}

      <Cpi />

      <Disclosure summary={ABOUT} printOpen={false}>
        <div className="grid gap-2 pb-2 text-base text-pretty">
          {ABOUT_LINES.map((l) => <p key={l}>{l}</p>)}
          <p className="text-muted">{NO_OPEN_PRICES}</p>
        </div>
      </Disclosure>
    </div>
  );
}
