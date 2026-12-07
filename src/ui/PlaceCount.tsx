import { useEffect, useId, useState } from 'react';
import type { MessageKey, Params } from '@culinerity/core';
import { dateLocale } from '../i18n/dateLocale';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { Chevron } from './placeIcons';

export const grouped = (n: number) => n.toLocaleString(dateLocale());

/** A counted line with its number grouped ("1,682 places"). The plain number still picks the plural form. */
export const counted = (t: TFunction, key: MessageKey, n: number, params?: Params) => t(key, { ...params, n }).replace(String(n), grouped(n));

interface Props {
  /** Places listed (or drawn) now, and how many there are before the price pills. */
  shown: number;
  total: number;
  /** One line for each source that has places; when given, a round button beside the count opens them. */
  parts: string[];
  /** Filters are on and leave no place: said in words instead of "0 places". */
  nothing: boolean;
  /** Following: the count changes with every step, so it is not announced. */
  quiet?: boolean;
}

/**
 * The one count of a place list, for every screen that has one: "1,682 places", or "312 of 1,682 places". The polite
 * live region mounts empty and is filled after mount, so the first result is announced. The split by source stays folded.
 */
export function PlaceCount({ shown, total, parts, nothing, quiet = false }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const panel = useId();
  const text = nothing ? t('nearby.nothing') : shown === total ? counted(t, 'nearby.count', shown) : counted(t, 'count.of', total, { shown: grouped(shown) });
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(text); }, [text]);
  return (
    <>
      <div className="flex items-center gap-2">
        {/* The same element whether or not there is a split to open, so a change is always announced. */}
        <p data-testid="place-count" aria-live={quiet ? 'off' : 'polite'} className="text-base font-semibold">{said}</p>
        {parts.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panel}
            aria-label={t('count.bySource')}
            onClick={() => setOpen((v) => !v)}
            className="focus-ring motion-colors inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface"
          >
            <Chevron open={open} />
          </button>
        )}
      </div>
      {open && parts.length > 0 && (
        <ul id={panel} aria-label={t('count.bySource')} className="order-last grid basis-full gap-1 text-sm text-muted">
          {parts.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
    </>
  );
}
