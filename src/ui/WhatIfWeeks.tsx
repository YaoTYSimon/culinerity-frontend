import { useState } from 'react';
import { formatCents, type WhatIfResult } from '@culinerity/core';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { formatCalendarDay } from '../i18n/dateLocale';
import { PillRadio, type Option } from './WhatIfFields';

type Ok = Extract<WhatIfResult, { status: 'ok' }>;
type View = 'each' | 'four';
const left = (t: TFunction, c: number): string => (c < 0 ? t('wi.shortBy', { amount: formatCents(-c) }) : t('wi.left', { amount: formatCents(c) }));
const dayLabel = (iso: string): string => formatCalendarDay(iso, { day: 'numeric', month: 'short' });

/** What is left after costs, week by week or over the four weeks. Whole-cent sums, so nothing is rounded. */
export function WhatIfWeeks({ result }: { result: Ok }) {
  const t = useT();
  const VIEWS: Option<View>[] = [{ value: 'each', label: t('wi.view.each') }, { value: 'four', label: t('wi.view.four') }];
  const [view, setView] = useState<View>('each');
  if (result.before.leftAfterCosts === null) return null;
  const change = result.change4.leftAfterCosts;
  return (
    <div className="grid gap-3">
      <PillRadio name={t('wi.showResult')} options={VIEWS} value={view} onChange={setView} compact />
      {view === 'each' ? (
        <ul className="grid">
          {result.weeks.map((w, i) => (
            <li key={result.weekStarts[i]} className="flex items-baseline justify-between gap-3 px-4 py-2 text-base odd:bg-surface">
              <span>{t('wi.weekOf', { day: dayLabel(result.weekStarts[i]) })}</span>
              <span className="font-semibold">{w.leftAfterCosts === null ? t('wi.notKnown') : left(t, w.leftAfterCosts)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid">
          <li className="flex items-baseline justify-between gap-3 px-4 py-2 text-base odd:bg-surface"><span>{t('wi.nowFour')}</span><span className="font-semibold">{result.before4.leftAfterCosts === null ? t('wi.notKnown') : left(t, result.before4.leftAfterCosts)}</span></li>
          <li className="flex items-baseline justify-between gap-3 px-4 py-2 text-base odd:bg-surface"><span>{t('wi.withChange')}</span><span className="font-semibold">{result.after4.leftAfterCosts === null ? t('wi.notKnown') : left(t, result.after4.leftAfterCosts)}</span></li>
          {change !== null && (
            <li className="flex items-baseline justify-between gap-3 px-4 py-2 text-base odd:bg-surface"><span>{t('wi.changeFromNow')}</span><span className="font-semibold">{change === 0 ? t('wi.noChange') : t(change < 0 ? 'wi.less' : 'wi.more', { amount: formatCents(Math.abs(change)) })}</span></li>
          )}
        </ul>
      )}
    </div>
  );
}
