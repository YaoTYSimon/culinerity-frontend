import { memo } from 'react';
import { centroidTable, type PlaceSourceRecord } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';

/** The publisher, licence and check date of everything a place list is built from, so attribution is never dropped. */
export const PlaceSources = memo(function PlaceSources({ sources }: { sources: PlaceSourceRecord[] }) {
  const t = useT();
  return (
    <Disclosure summary={t('nearby.whereFrom')} deferred>
      <ul className="grid gap-3 pb-2 text-sm text-pretty text-muted">
        {sources.map((s) => (
          <li key={s.id}>
            <span className="font-semibold text-ink">{s.publisher}</span> · {t('nearby.checkedOn', { date: s.accessed })} <span>{s.licence}</span>
          </li>
        ))}
        <li>
          <span className="font-semibold text-ink">{centroidTable.source.publisher}</span> · {t('nearby.centroids', { date: centroidTable.source.accessed })} <span>{centroidTable.source.licence}</span>
        </li>
      </ul>
    </Disclosure>
  );
});
