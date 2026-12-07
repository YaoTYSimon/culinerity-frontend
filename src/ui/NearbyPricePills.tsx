import { useId } from 'react';
import { PRICE_GROUPS, priceShown, togglePrice, type PlaceFilters, type PriceGroup } from '@culinerity/core';
import { keyOf, useT } from '../i18n/I18nProvider';
import { counted, grouped } from './PlaceCount';
import { PRICE_TEXT, PriceMarkIcon } from './priceMarks';

interface Props {
  value: PlaceFilters;
  onChange: (next: PlaceFilters) => void;
  /** Places of each group the page has under the other filters. */
  counts: Record<PriceGroup, number>;
}

const PILL = 'focus-ring motion-colors inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold whitespace-nowrap';
/*
 * One row that scrolls sideways on a narrow screen (a Tab brings the next pill into view, and right-to-left starts at
 * the right), wrapping once there is room. The padding, taken back by the margin, keeps focus rings from being clipped.
 */
const ROW = '-m-1 flex gap-1.5 overflow-x-auto p-1 [scrollbar-width:none] scroll-px-1 sm:flex-wrap sm:overflow-visible';

/**
 * The key to the colours and shapes, as the control. With All, every group is shown and a tap shows only that one;
 * further taps add or take out groups. A hidden group loses its fill and has its word struck through, so colour is never
 * the only sign. `aria-pressed` says what is picked, which under All is All alone.
 */
export function NearbyPricePills({ value, onChange, counts }: Props) {
  const t = useT();
  const all = value.price.length === 0;
  const hint = useId();
  return (
    <div className="grid min-w-0">
      <p id={hint} className="sr-only">{t('quick.hint')}</p>
      <div role="group" aria-label={t('quick.label')} aria-describedby={hint} className={ROW}>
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
              aria-label={`${label}, ${counted(t, 'nearby.count', counts[g])}`}
              onClick={() => onChange(togglePrice(value, g))}
              className={`${PILL} ${on ? `bg-surface ${PRICE_TEXT[g]}` : 'text-muted'}`}
            >
              <PriceMarkIcon group={g} plain={!on} />
              <span className={on ? '' : 'line-through'}>{label}</span>
              <span className="font-semibold text-muted">{grouped(counts[g])}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
