import { createElement, useEffect, useId, useState } from 'react';
import { REGISTER_CENSUS_YEAR, dietNamedIn, priceGroupOf, type RankedRegister } from '@culinerity/core';
import { distanceText } from '../i18n/format';
import { keyOf, useT } from '../i18n/I18nProvider';
import { REPORT_PROBLEM_CONTACT, reportProblemHref } from '../content/reportProblem';
import { GroupNote } from './NearbyBulk';
import { NearbyMapsLink } from './NearbyMapsLink';
import { DietNamed, PriceLine } from './priceMarks';
import { BulkKindGlyph, Chevron } from './placeIcons';
import { PillButton } from './PillButton';

const PAGE = 12;

function RegisterRow({ item, reportContact }: { item: RankedRegister; reportContact: string }) {
  const t = useT();
  const { place: p, distanceM } = item;
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const report = reportProblemHref(p, reportContact);
  return (
    <li className="grid gap-1">
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          {createElement('h3', { className: 'line-clamp-2 text-base font-semibold text-pretty break-words' }, p.name)}
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <BulkKindGlyph kind={p.kind} />
            <span className="sr-only">{t(keyOf('place.kind', p.kind))}. </span>
            <span>{[p.postcode, distanceText(t, distanceM).replace(/ /g, ' ')].join(' · ')}</span>
          </p>
        </div>
        <NearbyMapsLink name={p.name} address={`${p.address} ${p.postcode}`} compact />
      </div>
      <PriceLine info={priceGroupOf(p)} tier="register" />
      <DietNamed tags={dietNamedIn(p.name)} />
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        aria-label={t('place.detailsFor', { name: p.name })}
        onClick={() => setOpen((o) => !o)}
        className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full text-sm font-semibold"
      >
        {t('place.details')}
        <span className="inline-flex size-11 items-center justify-center rounded-full bg-surface"><Chevron open={open} /></span>
      </button>
      <div id={detailsId} hidden={!open}>
        <div className="grid justify-items-start gap-1 pb-2 text-sm text-pretty">
          <p>{p.address} · {p.postcode}</p>
          <p className="text-muted">{t('register.credit', { year: REGISTER_CENSUS_YEAR })}</p>
          {report && (
            <a href={report} className="focus-ring motion-colors inline-flex min-h-11 items-center text-sm font-semibold text-ink underline underline-offset-4">
              {t('bulk.report')}
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * The council census tier, drawn after the checked and not-checked lists. It is bundled, so it needs no request.
 * Its name says it is a yearly census and may be out of date; it is never called checked.
 */
export function NearbyRegister({ rows, old, reportContact = REPORT_PROBLEM_CONTACT, resetKey }: { rows: RankedRegister[]; old: boolean; reportContact?: string; resetKey?: unknown }) {
  const t = useT();
  const [shown, setShown] = useState(PAGE);
  // A new starting point or filter is a new list: start again at the first page. Following only re-ranks it.
  useEffect(() => { setShown(PAGE); }, [resetKey]);
  if (rows.length === 0) return null;
  return (
    <section aria-labelledby="nearby-register-h" data-testid="register-tier" className="mt-8 grid gap-4">
      <h2 id="nearby-register-h" className="font-display text-2xl leading-tight font-bold text-balance">{t('register.tier', { year: REGISTER_CENSUS_YEAR })}</h2>
      {old && <p className="text-base font-semibold text-pretty">{t('bulk.old')}</p>}
      <GroupNote text={t('bulk.groupText')} />
      <ul aria-labelledby="nearby-register-h" className="grid gap-6">
        {rows.slice(0, shown).map((r) => <RegisterRow key={r.place.id} item={r} reportContact={reportContact} />)}
      </ul>
      {shown < rows.length && (
        <PillButton variant="surface" onClick={() => setShown((n) => n + PAGE)} className="justify-self-start">{t('nearby.more')}</PillButton>
      )}
      <p className="text-sm text-muted">{t('register.source', { year: REGISTER_CENSUS_YEAR })}</p>
    </section>
  );
}
