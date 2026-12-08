import { useStoreName } from './useStoreName';
import { useEffect, useRef, useState } from 'react';
import {
  addPrice, basketTotal, cpiFoodTrend, isPriceEntry, itemKey, itemSummaries, PRICE_STORES, removePrice, restorePrice,
  type ItemSummary, type PriceEntry,
} from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { defaultId, localDay } from './AddSpend';
import { Disclosure } from './Disclosure';
import { EmptyPlate } from './illustrations/EmptyPlate';
import { dayLabel } from './foodCopy';
import { LineSpark } from './LineSpark';
import { formatDollars } from './money';
import { noBreak } from './noBreak';
import { PageHeader } from './PageHeader';
import { ActionPill } from './ActionPill';
import { ACTION_ICONS } from './destinationIcons';
import { PillButton } from './PillButton';
import { PriceAdd } from './PriceAdd';
import { longDay, monthLabel } from './pricesCopy';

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
  const t = useT();
  const storeName = useStoreName();
  const cents = item.series.map((p) => p.cents);
  const first = item.series[0];
  const last = item.series[item.series.length - 1];
  const asText = t('prices.trend', { name: item.name, a: dollars(first.cents), dayA: dayLabel(first.day), b: dollars(last.cents), dayB: dayLabel(last.day) });
  const all = PRICE_STORES.flatMap((s) => (item.latest[s] ? [item.latest[s]!] : []));
  return (
    <li className="grid gap-3">
      <div className="flex items-center gap-2">
        <h3 className="min-w-0 flex-1 font-display text-xl break-words text-balance">{item.name}</h3>
        <PillButton variant="text" className="shrink-0 text-sm" aria-label={t('prices.logAgain', { name: item.name })} onClick={() => onAgain(item.name)}>
          {t('prices.addShort')}
        </PillButton>
      </div>
      <ul aria-label={t('prices.byStore', { name: item.name })} className="flex flex-wrap gap-2">
        {all.map((e) => {
          const cheapest = item.cheapest.includes(e.store);
          return (
            <li key={e.store} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base font-semibold ${cheapest ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}>
              {cheapest && <DownIcon />}
              <span>{storeName(e.store)}</span>
              <span>{dollars(e.cents)}</span>
              {cheapest && <span className="sr-only">{t('prices.cheapest')}</span>}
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
            {t('prices.range', { low: dollars(Math.min(...cents)), high: dollars(Math.max(...cents)) })}
          </p>
        </div>
      )}
      <Disclosure summary={t('prices.entries', { n: item.series.length })} printOpen={false}>
        <ul aria-label={t('prices.entriesOf', { name: item.name })} className="grid pb-2">
          {rows.map((e) => (
            <li key={e.id} className="flex min-h-11 items-center gap-2 py-1">
              <span className="min-w-0 flex-1 text-base">
                <span className="font-semibold">{`${storeName(e.store)} ${dollars(e.cents)}`}</span>
                <span className="text-muted">{` · `}{noBreak(dayLabel(e.day))}</span>
              </span>
              <PillButton variant="text" className="shrink-0 text-sm" aria-label={t('prices.removeLabel', { name: e.item, store: storeName(e.store), price: dollars(e.cents), day: dayLabel(e.day) })} onClick={() => onRemove(e)}>
                {t('common.remove')}
              </PillButton>
            </li>
          ))}
        </ul>
      </Disclosure>
    </li>
  );
}

function Cpi() {
  const t = useT();
  const cpi = cpiFoodTrend();
  const mel = cpi.melbourne;
  const aus = cpi.australia;
  const lastMel = mel[mel.length - 1];
  const lastAus = aus[aus.length - 1];
  const sign = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
  return (
    <section aria-labelledby="cpi-h" className="grid gap-3">
      <h2 id="cpi-h" className="font-display text-xl text-balance">{t('prices.cpiTitle')}</h2>
      <div className="flex items-center gap-4">
        <LineSpark
          values={mel.map((p) => p.pct)}
          label={t('prices.cpiChart', { from: monthLabel(mel[0].month), to: monthLabel(lastMel.month), a: sign(mel[0].pct), b: sign(lastMel.pct) })}
          width={200} height={56}
        />
        <p className="grid text-base">
          <span className="font-display text-2xl">{sign(lastMel.pct)}</span>
          <span className="text-muted">{t('prices.cpiMel', { month: monthLabel(lastMel.month) })}</span>
          <span className="text-muted">{t('prices.cpiAus', { pct: sign(lastAus.pct) })}</span>
        </p>
      </div>
      <p className="text-sm text-muted">{t('prices.cpiSource', { date: longDay(cpi.checked) })}</p>
      <Disclosure summary={t('prices.cpiAbout')} printOpen={false}>
        <div className="grid gap-2 pb-2 text-base text-pretty">
          <p>{t('prices.cpi1')}</p>
          <p>{t('prices.cpi2')}</p>
          <p>
            {`${t('prices.cpiRef', { publisher: cpi.publisher, title: cpi.title, series: cpi.seriesId, licence: cpi.licence, date: longDay(cpi.checked) })} `}
            <a className="focus-ring rounded-full underline underline-offset-4" href={cpi.url} rel="noreferrer noopener" target="_blank">{t('prices.absPage')}</a>
          </p>
        </div>
      </Disclosure>
    </section>
  );
}

/** My prices: what the person logged, the cheapest store from those entries only, and the official food CPI for context. */
export function PricesView({ entries, now, onChange, clock, newId = defaultId }: Props) {
  const t = useT();
  const storeName = useStoreName();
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
    setStatus(t('prices.saved', { item: entry.item, price: dollars(entry.cents), store: storeName(entry.store) }));
  };
  const remove = (e: PriceEntry) => {
    const { entries: next } = removePrice(entries, e.id);
    onChange(next);
    setUndo(e);
    setStatus(t('prices.removed', { item: e.item }));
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
        <h1 ref={heading} tabIndex={-1} className="font-display text-[30px] text-balance outline-none">{t('prices.title')}</h1>
        <p className="text-base text-pretty text-muted">{t('prices.intro')}</p>
      </PageHeader>

      <p className="inline-flex min-h-11 w-fit items-center rounded-full bg-surface px-4 text-sm font-semibold">{t('prices.label')}</p>

      <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 text-base font-semibold empty:hidden">
        {status}
        {undo && <PillButton variant="text" onClick={undoRemove}>{t('common.undo')}</PillButton>}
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
        <ActionPill tone="primary" icon={<ACTION_ICONS.add />} onClick={() => setAdding(true)}>{t('prices.add')}</ActionPill>
      )}

      {all.length === 0 ? (
        <div className="flex items-center gap-4"><EmptyPlate size={72} /><p className="font-display text-xl">{t('prices.empty')}</p></div>
      ) : (
        <>
          <section aria-labelledby="basket-h" className="grid gap-2">
            <h2 id="basket-h" className="text-sm font-medium text-muted">{t('prices.basket')}</h2>
            <p className="font-display text-4xl">{dollars(basket.lowestCents)}</p>
            <p className="text-sm text-muted">{`${t('prices.basketNote')} · ${t('prices.items', { n: basket.itemCount })}`}</p>
            {lowest.length > 0 && (
              <ul aria-label={t('prices.basketOne')} className="flex flex-wrap gap-2">
                {lowest.map(([store, cents]) => (
                  <li key={store} className="inline-flex min-h-11 items-center rounded-full bg-surface px-4 text-base font-semibold">{t('prices.allAt', { store: storeName(store), price: dollars(cents) })}</li>
                ))}
              </ul>
            )}
          </section>
          <ul aria-label={t('prices.byItem')} className="grid gap-8">
            {items.map((i) => <Item key={i.key} item={i} rows={all.filter((e) => itemKey(e.item) === i.key).reverse()} onAgain={(n) => { setAgain(n); setAdding(true); }} onRemove={remove} />)}
          </ul>
        </>
      )}

      <Cpi />

      <Disclosure summary={t('prices.about')} printOpen={false}>
        <div className="grid gap-2 pb-2 text-base text-pretty">
          <p>{t('prices.about1')}</p>
          <p>{t('prices.about2')}</p>
          <p>{t('prices.about3')}</p>
          <p className="text-muted">{t('prices.noOpen')}</p>
        </div>
      </Disclosure>
    </div>
  );
}
