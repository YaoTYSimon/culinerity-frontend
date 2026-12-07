import { useId, useMemo, useState } from 'react';
import {
  NO_FILTERS, bySuburb, dietTagsFromRules, freeFoodPlaces, hasActiveFilters, nearestFirst, placeMatches, quickMatch,
  type DietRule, type Place, type PlaceFilters, type PlaceNote, type QuickFilters,
} from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { ExternalLink } from './ExternalLink';
import { NearbyFilters } from './NearbyFilters';
import { NearbyPlaceRow, melbourneToday } from './NearbyPlaceRow';
import { OriginControls } from './OriginControls';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';
import { ShowMore } from './ShowMore';
import { PlaceCount } from './PlaceCount';
import { PlaceSources } from './PlaceSources';
import { PlacesStatus } from './PlacesStatus';
import { Chevron, WarnGlyph } from './placeIcons';
import { SpeakButton } from './SpeakButton';
import { HelpDisclosure } from './SupportCard';
import { originPhrase, useOrigin } from './useOrigin';
import { usePlaces } from './usePlaces';

const PAGE = 12;
const NO_QUICK: QuickFilters = { free: false, openToday: false, idNeeded: false };

/** A round on/off pill; on adds a check and the accent fill, so colour is not the only sign. */
function TogglePill({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`focus-ring motion-colors inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-base ${on ? 'bg-accent font-bold text-accent-ink' : 'bg-surface font-semibold text-ink'}`}
    >
      {on && (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5l3.2 3L13 4.5" />
        </svg>
      )}
      {children}
    </button>
  );
}

interface Props {
  profileSuburb?: string;
  /** Today in Melbourne as YYYY-MM-DD. Tests set it. */
  today?: string;
  placeNotes?: PlaceNote[];
  onNotesChange?: (next: PlaceNote[]) => void;
  /** The person's food rules from My food, only used when they tap "Use my food rules". */
  foodRules?: readonly DietRule[];
}

/**
 * Free and low-cost food: every checked food support place. Grouped by suburb until the person gives a starting point,
 * nearest first after that. The location entry and the rows are Nearby's own; the entry is folded behind "Nearest
 * first" so the list starts high on a phone. Filters and position stay in memory.
 */
export function FreeFoodView({ profileSuburb, today, placeNotes, onNotesChange, foodRules }: Props) {
  const t = useT();
  const day = today ?? melbourneToday();
  const { places, sources, failed, retry } = usePlaces();
  const o = useOrigin(profileSuburb);
  const [filter, setFilter] = useState<PlaceFilters>(NO_FILTERS);
  const [quick, setQuick] = useState<QuickFilters>(NO_QUICK);
  const [shown, setShown] = useState(PAGE);
  const [startOpen, setStartOpen] = useState(false);
  const startId = useId();

  const all = useMemo(() => (places ? freeFoodPlaces(places, day) : []), [places, day]);
  const matching = useMemo(() => all.filter((p) => placeMatches(p, filter) && quickMatch(p, quick, day)), [all, filter, quick, day]);
  // One order for both layouts, so paging works the same: by distance, or suburb by suburb.
  const ordered = useMemo<{ place: Place; metres?: number }[]>(
    () => (o.origin ? nearestFirst(matching, o.origin) : bySuburb(matching).flatMap((g) => g.places.map((place) => ({ place })))),
    [matching, o.origin],
  );
  const visible = ordered.slice(0, shown);
  const groups = o.origin ? [] : bySuburb(visible.map((r) => r.place));

  const sourceById = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const myDiet = useMemo(() => dietTagsFromRules(foodRules ?? []), [foodRules]);
  const nothing = (hasActiveFilters(filter) || Object.values(quick).some(Boolean)) && matching.length === 0;
  const holidays = day.slice(5, 7) === '12' || day.slice(5, 7) === '01';

  const refilter = (next: PlaceFilters) => { setFilter(next); setShown(PAGE); };
  const flip = (key: keyof QuickFilters) => { setQuick((q) => ({ ...q, [key]: !q[key] })); setShown(PAGE); };
  const row = (item: { place: Place; metres?: number }, level: 2 | 3) => (
    <NearbyPlaceRow
      key={item.place.id} item={item} today={day} level={level} fullNotices showDiet={filter.diet.length > 0}
      source={sourceById.get(item.place.sourceId)} notes={placeNotes} onNotesChange={onNotesChange}
    />
  );

  return (
    <section aria-labelledby="support-h" className="grid gap-5">
      <PageHeader photo="welcome-pancakes" size={80}>
        <h1 id="support-h" tabIndex={-1} className="font-display text-[1.875rem] leading-tight font-bold text-balance outline-none">{t('support.title')}</h1>
        <div className="flex items-center gap-2">
          <p className="min-w-0 text-base text-pretty text-muted">{t('support.callAhead')}</p>
          <SpeakButton text={`${t('support.title')} ${t('support.callAhead')}`} />
        </div>
      </PageHeader>

      {/* One strong warning here: a "holiday hours not stated" line would repeat on most rows and bury the real notices. */}
      {holidays && (
        <p className="flex items-center gap-3 text-lg leading-[inherit] font-bold text-pretty">
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><WarnGlyph /></span>
          {t('free.holidays')}
        </p>
      )}

      <PlacesStatus loading={places === null} failed={failed} onRetry={retry} />

      {places && (
        <div className="grid gap-4">
          <div role="group" aria-label={t('free.quick')} className="flex flex-wrap gap-2">
            <TogglePill on={quick.free} onClick={() => flip('free')}>{t('price.free')}</TogglePill>
            <TogglePill on={quick.openToday} onClick={() => flip('openToday')}>{t('free.openToday')}</TogglePill>
            <TogglePill on={quick.idNeeded} onClick={() => flip('idNeeded')}>{t('place.idNeeded')}</TogglePill>
            {/* Last in the row, so the entry it opens is next in reading and tab order. */}
            <button
              type="button"
              aria-expanded={startOpen}
              aria-controls={startId}
              onClick={() => setStartOpen((v) => !v)}
              className="focus-ring motion-colors inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 text-base font-semibold text-ink"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              {t('free.nearestFirst')}
              <Chevron open={startOpen} />
            </button>
          </div>
          <div id={startId} hidden={!startOpen}>
            <div className="grid gap-4"><OriginControls state={o} idPrefix="free" profileSuburb={profileSuburb} /></div>
          </div>
          {quick.openToday && <p className="text-sm font-semibold">{t('free.openNote')}</p>}
          {quick.idNeeded && <p className="text-sm font-semibold">{t('free.idNote')}</p>}
          <NearbyFilters
            value={filter}
            onChange={refilter}
            onClear={() => refilter(NO_FILTERS)}
            myDiet={myDiet}
            groups={['type', 'diet', 'food', 'access']}
            types={['relief', 'meal']}
            status={<PlaceCount nothing={nothing} shown={matching.length} total={all.length} parts={[]} />}
          />
          {filter.diet.length > 0 && (
            <div className="grid gap-1 text-sm text-pretty">
              <p className="font-semibold">{t('diet.ask')}</p>
              <p className="text-muted">{t('nearby.dietNote', { n: all.filter((p) => p.diet).length, total: all.length })}</p>
            </div>
          )}
          <div className="grid gap-1 text-sm text-muted">
            {o.origin?.label && <p>{originPhrase(o.origin, t)}</p>}
            <p>{o.origin ? t('free.nearest') : t('free.bySuburb')}</p>
          </div>

          <section aria-label={t('free.listLabel')} className="grid gap-7">
            {o.origin
              ? <ul className="grid gap-7">{visible.map((r) => row(r, 2))}</ul>
              : groups.map((g) => (
                <div key={g.suburb} className="grid gap-4">
                  <h2 className="font-display text-2xl leading-tight font-bold text-balance">{g.suburb}</h2>
                  <ul className="grid gap-7">{g.places.map((place) => row({ place }, 3))}</ul>
                </div>
              ))}
          </section>
          {visible.length < ordered.length && (
            <ShowMore onMore={() => setShown((n) => n + PAGE)} className="justify-self-start">{t('nearby.more')}</ShowMore>
          )}
        </div>
      )}

      <HelpDisclosure />

      {/* The one Foodbank link on this screen: "Need a hand?" above leaves its own out. */}
      <ExternalLink href="https://findfood.foodbank.org.au/?state=vic">{t('nearby.foodbank')}</ExternalLink>

      <PlaceSources sources={sources.filter((s) => all.some((p) => p.sourceId === s.id))} />
    </section>
  );
}
