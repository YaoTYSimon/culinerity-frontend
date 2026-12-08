import { useMemo } from 'react';
import { clearList, listTotalCents, priceTable, removeEntry, type ShoppingEntry } from '@culinerity/core';
import { useContentText } from '../i18n/contentText';
import { useT } from '../i18n/I18nProvider';
import { formatDollars } from './money';
import { PillButton } from './PillButton';
import type { NavTarget } from './views';

interface Props {
  list: ShoppingEntry[];
  /** The new list and a sentence for the status line; the host saves it and offers Undo. */
  onChange: (next: ShoppingEntry[], message: string) => void;
  onNavigate: (to: NavTarget) => void;
}

/** What the person chose to buy. Device only; the sample total shows only when every entry is priced. */
export function ShoppingList({ list, onChange, onNavigate }: Props) {
  const t = useT();
  const prices = useMemo(() => priceTable(), []);
  const total = listTotalCents(list, prices);
  const { tx } = useContentText();
  const nameOf = (e: ShoppingEntry) => (e.ingredientId ? tx(e.name) : e.name);
  return (
    <section aria-labelledby="shopping-list" className="grid gap-2">
      <h2 id="shopping-list" className="font-display text-[24px]">{t('shopping.title')}</h2>
      <ul aria-label={t('shopping.title')} className="grid">
        {list.map((e) => (
          <li key={e.id} className="flex min-h-11 items-center gap-2 py-1">
            <span className="min-w-0 flex-1 break-words text-base font-semibold [overflow-wrap:anywhere]">{nameOf(e)}</span>
            <PillButton variant="text" className="shrink-0 text-sm" aria-label={t('shopping.removeLabel', { name: nameOf(e) })} onClick={() => onChange(removeEntry(list, e.id).list, t('shopping.removed', { name: nameOf(e) }))}>{t('common.remove')}</PillButton>
          </li>
        ))}
      </ul>
      {total !== null && <p className="text-base font-semibold">{t('shopping.total', { amount: formatDollars(total / 100) })}</p>}
      <div><PillButton variant="text" className="-ms-3" onClick={() => onChange(clearList(list).list, t('shopping.cleared'))}>{t('shopping.clear')}</PillButton></div>
      <p className="flex flex-wrap items-center gap-x-1 text-base text-muted">
        {t('shopping.cheaper')}
        <PillButton variant="text" onClick={() => onNavigate('swaps')}>{t('week.seeSwaps')}</PillButton>
        <PillButton variant="text" onClick={() => onNavigate('budget')}>{t('dest.budget')}</PillButton>
      </p>
    </section>
  );
}
