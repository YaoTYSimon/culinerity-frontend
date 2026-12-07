import { useId } from 'react';
import { PRICE_GROUPS, priceShown, togglePrice, type PlaceFilters, type PriceGroup } from '@culinerity/core';
import { keyOf, useT } from '../i18n/I18nProvider';
import { PRICE_TEXT, PriceMarkIcon } from './priceMarks';

interface Props {
  value: PlaceFilters;
  onChange: (next: PlaceFilters) => void;
  /** Places of each group the page has under the other filters. */
  counts: Record<PriceGroup, number>;
  shown: number;
  total: number;
}

const PILL = 'focus-ring motion-colors inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold';

/**
 * The key to the colours and shapes, as the control. With All, every group is shown and a tap shows only that one;
 * further taps add or take out groups. A hidden group loses its fill and has its word struck through, so colour is never
 * the only sign. `aria-pressed` says what is picked, which under All is All alone.
 */
export function NearbyPricePills({ value, onChange, counts, shown, total }: Props) {
  const t = useT();
  const all = value.price.length === 0;
  const hint = useId();
  return (
    <div className="grid gap-1.5">
      <p id={hint} className="sr-only">{t('quick.hint')}</p>
      <div role="group" aria-label={t('quick.label')} aria-describedby={hint} className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={all} onClick={() => onChange({ ...value, price: [] })} className={`${PILL} ${all ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}>
          {t('quick.all')}
        </button>
        {PRICE_GROUPS.map((g) => {
          const on = priceShown(value, g);
          const label = t(keyOf('price.group', g));
          return (
            <button
              key={g}
              type="button"
              aria-pressed={value.price.includes(g)}
              aria-label={`${label}, ${t('nearby.count', { n: counts[g] })}`}
              onClick={() => onChange(togglePrice(value, g))}
              className={`${PILL} ${on ? `bg-surface ${PRICE_TEXT[g]}` : 'text-muted'}`}
            >
              <PriceMarkIcon group={g} plain={!on} />
              <span className={on ? '' : 'line-through'}>{label}</span>
              <span className="font-semibold text-muted tabular-nums">{counts[g]}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted">{t('quick.shown', { n: shown, total })}</p>
    </div>
  );
}
