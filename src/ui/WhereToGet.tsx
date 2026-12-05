import { useId, useMemo, useState } from 'react';
import { NO_FILTERS, REGISTER_CENSUS_YEAR, placeData, registerEateries, registerPlaces, registerStaleness, whereToGet, type CheckedEatery, type RankedBulk, type RankedRegister, type RegisterPlace } from '@culinerity/core';
import { distanceText } from '../i18n/format';
import { useT } from '../i18n/I18nProvider';
import { useBulkSource } from '../location/BulkContext';
import { GroupNote } from './NearbyBulk';
import { NearbyBulkRow } from './NearbyBulkRow';
import { NearbyMapsLink } from './NearbyMapsLink';
import { melbourneToday } from './NearbyPlaceRow';
import { OriginControls } from './OriginControls';
import { PillButton } from './PillButton';
import { BulkKindGlyph, Chevron, PinGlyph } from './placeIcons';
import { bulkView } from './bulkView';
import { useBulkPlaces } from './useBulkPlaces';
import { originPhrase, useOrigin } from './useOrigin';

export const WHERE_LABEL = 'Where to get it';

function Group({ title, kind, rows, showDetails }: { title: string; kind: 'supermarket' | 'takeaway'; rows: RankedBulk[]; showDetails: boolean }) {
  const id = useId();
  if (rows.length === 0) return null;
  return (
    <div className="grid gap-3">
      <h3 id={id} className="flex items-center gap-2 text-base font-semibold"><BulkKindGlyph kind={kind} />{title}</h3>
      <ul aria-labelledby={id} className="grid gap-4">
        {rows.map((r) => <NearbyBulkRow key={r.place.id} item={r} level={4} showDetails={showDetails} />)}
      </ul>
    </div>
  );
}

/** Venues we have read the menu of. Same short row: name, distance, round Maps button. */
function CheckedGroup({ rows }: { rows: CheckedEatery[] }) {
  const t = useT();
  const id = useId();
  if (rows.length === 0) return null;
  return (
    <div className="grid gap-3">
      <h3 id={id} className="flex items-center gap-2 text-base font-semibold"><BulkKindGlyph kind="takeaway" />{t('where.takeaway')}</h3>
      <GroupNote text={t('nearby.checkedTier')} />
      <ul aria-labelledby={id} className="grid gap-4">
        {rows.map(({ place: p, distanceM }) => (
          <li key={p.id} className="flex items-start justify-between gap-3">
            <div className="grid min-w-0 gap-0.5">
              <h4 className="line-clamp-2 text-base font-semibold text-pretty break-words">{p.name}</h4>
              <p className="text-sm text-muted">{[p.suburb, distanceText(t, distanceM)].join(' · ')}</p>
            </div>
            <NearbyMapsLink name={p.name} address={p.address} compact />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Council census places that fit the craving. Never called checked: the heading says it may be out of date. */
function RegisterGroup({ rows }: { rows: RankedRegister[] }) {
  const t = useT();
  const id = useId();
  if (rows.length === 0) return null;
  return (
    <div className="grid gap-3">
      <h3 id={id} className="flex items-center gap-2 text-base font-semibold"><BulkKindGlyph kind="takeaway" />{t('register.tier', { year: REGISTER_CENSUS_YEAR })}</h3>
      <GroupNote text={t('bulk.groupText')} />
      <p className="text-sm text-muted">{t('register.credit', { year: REGISTER_CENSUS_YEAR })}</p>
      <ul aria-labelledby={id} className="grid gap-4">
        {rows.map(({ place: p, distanceM }) => (
          <li key={p.id} className="flex items-start justify-between gap-3">
            <div className="grid min-w-0 gap-0.5">
              <h4 className="line-clamp-2 text-base font-semibold text-pretty break-words">{p.name}</h4>
              <p className="text-sm text-muted">{[p.postcode, distanceText(t, distanceM)].join(' · ')}</p>
            </div>
            <NearbyMapsLink name={p.name} address={`${p.address} ${p.postcode}`} compact />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A collapsed "Where to get it" under a craving's swaps: the nearest supermarket of each brand and, for ready-made cravings,
 * the nearest takeaways, all from the "Not checked by us" list. Nothing loads until it is opened and a place is chosen;
 * the position stays on the device and shows as distance only once the person has chosen it.
 */
export function WhereToGet({ cravingId, profileSuburb, today, register }: { cravingId: string; profileSuburb?: string; today?: string; register?: readonly RegisterPlace[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const panel = useId();
  const o = useOrigin(profileSuburb);
  const { origin } = o;
  const bulkState = useBulkPlaces(open ? origin : null, useBulkSource());
  const view = useMemo(
    () => (origin ? bulkView(bulkState, origin, NO_FILTERS, today ?? melbourneToday()) : ({ mode: 'none' } as const)),
    [bulkState, origin, today],
  );
  const found = useMemo(() => (view.mode === 'shown' ? whereToGet(view.ranked, cravingId, undefined, { checked: placeData.places, origin: origin ?? undefined, today: today ?? melbourneToday() }) : null), [view, cravingId, origin, today]);
  // Bundled with the app, so it needs no request and shows even when the not-checked list is off; hidden once a year old.
  const census = useMemo(
    () => (origin && registerStaleness(today ?? melbourneToday()) !== 'hidden' ? registerEateries(register ?? registerPlaces(), origin, cravingId) : []),
    [origin, today, cravingId, register],
  );
  const any = (found !== null && (found.supermarkets.length > 0 || found.eateries.length > 0 || found.checkedEateries.length > 0)) || census.length > 0;
  return (
    <section aria-label={t('where.title')} className="grid gap-4">
      <PillButton
        variant="surface"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((v) => !v)}
        className="min-h-12 justify-between gap-3 justify-self-start"
      >
        <span className="inline-flex items-center gap-2"><PinGlyph />{t('where.title')}</span>
        <Chevron open={open} />
      </PillButton>
      <div id={panel} hidden={!open} className="grid gap-4">
        {open && (
          <>
            <OriginControls state={o} idPrefix={`where-${cravingId}`} profileSuburb={profileSuburb} />
            {origin?.label && <p className="text-sm text-muted">{originPhrase(origin, t)}</p>}
            {(found || census.length > 0) && (
              <div className="grid gap-5">
                {found && <GroupNote text={t('bulk.tier')} />}
                {any ? (
                  <>
                    {found && <Group title={t('where.supermarkets')} kind="supermarket" rows={found.supermarkets} showDetails={details} />}
                    {found && <CheckedGroup rows={found.checkedEateries} />}
                    {found && <Group title={found.checkedEateries.length > 0 ? t('where.moreTakeaway') : t('where.takeaway')} kind="takeaway" rows={found.eateries} showDetails={details} />}
                    <RegisterGroup rows={census} />
                    {found && <button
                      type="button"
                      aria-expanded={details}
                      onClick={() => setDetails((d) => !d)}
                      className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full text-sm font-semibold"
                    >
                      {details ? t('where.hide') : t('where.show')}
                      <Chevron open={details} />
                    </button>}
                  </>
                ) : (
                  <p className="text-base font-semibold">{t('where.none')}</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
