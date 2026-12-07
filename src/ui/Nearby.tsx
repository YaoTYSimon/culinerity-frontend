import { useEffect, useMemo, useState } from 'react';
import {
  NO_FILTERS, buildMapDots, haversineMetres, centroidTable, coverage, dietTagsFromRules, hasActiveFilters, rankPlaces, rankRegister, registerMatches, runningPlaces, rankSentence,
  withFreshPrices, priceShown, PRICE_GROUPS, type DietRule, type Place, type PlaceFilters, type RegisterPlace, type PlaceNote, type PlaceSourceRecord,
} from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { useBulkSource } from '../location/BulkContext';
import { useFollow } from '../location/useFollow';
import { useServices } from '../services/ServicesContext';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';
import { NearbyBulk } from './NearbyBulk';
import { NearbyRegister } from './NearbyRegister';
import { registerText, useRegisterTiers } from './registerTiers';
import { OriginControls } from './OriginControls';
import { originPhrase, useOrigin } from './useOrigin';
import { NearbyFilters } from './NearbyFilters';
import { NearbyFollowStatus } from './NearbyFollowStatus';
import { NearbyMap } from './NearbyMap';
import { NearbyPlaceRow, melbourneToday, nearbyRowId } from './NearbyPlaceRow';
import { NearbyPricePills } from './NearbyPricePills';
import { NearbySortSwitch, NearbyViewSwitch, type NearbyMode, type NearbySort } from './NearbyViewSwitch';
import { PageHeader } from './PageHeader';
import { PillButton } from './PillButton';
import { PriceKey } from './priceMarks';
import { bulkView } from './bulkView';
import { cheapestFirst, countByGroup, inPills } from './nearbyRows';
import { useBulkPlaces } from './useBulkPlaces';
import type { View } from './views';

const PAGE = 12;
const NEAR_M = 10_000;
const FAR_M = 50_000;
const FALLBACK_COUNT = 5;
/** Following further than this from the starting point, the not-checked cells loaded for it no longer cover you. */
const BULK_REACH_M = 1500;

/** A polite live region that mounts empty and is filled after mount, so the first result is announced. Quiet while following. */
function LiveCount({ text, quiet }: { text: string; quiet: boolean }) {
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(text); }, [text]);
  return <div aria-live={quiet ? 'off' : 'polite'} className="text-base font-semibold">{said}</div>;
}


interface Props {
  score?: number;
  profileSuburb?: string;
  /** When given, the view links to Food support (Nearby itself never decides where "elsewhere" is). */
  onNavigate?: (view: View) => void;
  /** Today in Melbourne as YYYY-MM-DD; decides whether the not-checked list is fresh, old or hidden. Tests set it. */
  today?: string;
  /** The person's private visit notes, from their own profile (device only). With `onNotesChange` the rows can add and remove them. */
  placeNotes?: PlaceNote[];
  onNotesChange?: (next: PlaceNote[]) => void;
  /** The council census places. The bundled census by default; tests give their own. */
  register?: readonly RegisterPlace[];
  /** The person's food rules from My food, on this device. Only used when they tap "Use my food rules". */
  foodRules?: readonly DietRule[];
}

export function Nearby({ score, profileSuburb, onNavigate, today, placeNotes, onNotesChange, register: registerSource, foodRules }: Props) {
  const t = useT();
  const { places: source } = useServices();
  const bulkSource = useBulkSource();
  const o = useOrigin(profileSuburb);
  const chosen = o.origin;
  const follow = useFollow(chosen);
  // Distances and "You" follow the device; what is loaded stays with the chosen starting point, so following asks for nothing.
  const origin = follow.here ?? chosen;
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [sources, setSources] = useState<PlaceSourceRecord[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Filters (a diet can say a person's religion) and sort live in memory only: never stored, never in the URL.
  const [filter, setFilter] = useState<PlaceFilters>(NO_FILTERS);
  const [sort, setSort] = useState<NearbySort>('nearest');
  const [shown, setShown] = useState(PAGE);
  const [mode, setMode] = useState<NearbyMode>('list');
  const [focusRow, setFocusRow] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setLoadFailed(false);
    Promise.all([source.list(), source.sources()]).then(
      ([p, s]) => { if (live) { setPlaces(p); setSources(s); } },
      () => { if (live) setLoadFailed(true); },
    );
    return () => { live = false; };
  }, [source, attempt]);

  useEffect(() => { setShown(PAGE); }, [chosen]);

  // A place whose source-stated end date has passed is never listed as open.
  const running = useMemo(() => {
    const day = today ?? melbourneToday();
    return places ? runningPlaces(places, day).map((p) => withFreshPrices(p, day)) : null;
  }, [places, today]);

  // Everything but the price pills. They hide groups from these same lists, so their counts are exact.
  const others = useMemo(() => ({ ...filter, price: [] }), [filter]);
  const base = useMemo(() => {
    if (!origin || !running) return null;
    const ranked = rankPlaces(running, origin, score, others);
    if (ranked.length === 0) return { rows: [], note: '', paged: false };
    if (ranked.some((r) => r.metres < NEAR_M)) return { rows: ranked, note: '', paged: true };
    const closest = [...ranked].sort((a, b) => a.metres - b.metres).slice(0, FALLBACK_COUNT);
    const far = closest[0].metres > FAR_M;
    return { rows: closest, note: `${t('nearby.noneIn10')}${far ? ` ${t('nearby.starterOnly')}` : ''}`, paged: false };
  }, [origin, running, score, others, t]);

  const bulkState = useBulkPlaces(chosen, bulkSource);
  const bulkBase = useMemo(
    () => (origin ? bulkView(bulkState, origin, others, today ?? melbourneToday()) : ({ mode: 'none' } as const)),
    [bulkState, origin, others, today],
  );
  // The official registers: the council census (bundled, no request) and the liquor licence register (by cell, for the
  // chosen starting point only).
  const tiers = useRegisterTiers(chosen, bulkSource.liquor, today ?? melbourneToday(), registerSource);
  const registerBase = useMemo(
    () => (origin ? tiers.map((tier) => ({ tier: { ...tier, failed: tier.failed && registerMatches(others) }, rows: rankRegister(tier.places, origin, others) })) : []),
    [tiers, origin, others],
  );

  // The price pills: one rule for every tier.
  const view = useMemo(() => base && { ...base, rows: inPills(base.rows, filter) }, [base, filter]);
  const bulk = useMemo(() => {
    if (bulkBase.mode !== 'shown') return bulkBase;
    const ranked = inPills(bulkBase.ranked, filter);
    // A filter that leaves nothing here is said once, by the page's own count.
    return hasActiveFilters(filter) && ranked.length === 0 && !bulkBase.failed ? ({ mode: 'none' } as const) : { ...bulkBase, ranked };
  }, [bulkBase, filter]);
  const registers = useMemo(() => registerBase.map((g) => ({ ...g, rows: inPills(g.rows, filter) })), [registerBase, filter]);
  const registerRows = useMemo(() => registers.flatMap((g) => g.rows), [registers]);
  const counts = useMemo(
    () => countByGroup([base?.rows ?? [], bulkBase.mode === 'shown' ? bulkBase.ranked : [], ...registerBase.map((g) => g.rows)]),
    [base, bulkBase, registerBase],
  );
  const total = PRICE_GROUPS.reduce((n, g) => n + counts[g], 0);
  const frame = useMemo(() => [...(base?.rows ?? [])].sort((a, b) => a.metres - b.metres).map((r) => r.place), [base]);
  // The two tier headings appear together, only when the not-checked tier is on the page.
  const tiered = bulk.mode === 'shown';
  // Tiers loaded by cell, which stay with the starting point while the person walks on.
  const cellTiers = tiered || tiers.some((tier) => tier.id === 'liquor');

  const sourceById = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const stats = useMemo(() => (running ? coverage(running) : null), [running]);

  const dietCount = useMemo(() => (running ? running.filter((p) => p.diet).length : 0), [running]);
  const rows = view?.rows ?? [];
  const cheapest = sort === 'cheapest';
  // Cheapest first keeps to 10 km (or the closest few the view fell back to), so a free meal across town is not on top.
  const listRows = useMemo(() => {
    const all = view?.rows ?? [];
    if (!cheapest) return all;
    return cheapestFirst(view?.paged ? all.filter((r) => r.metres < NEAR_M) : all);
  }, [view, cheapest]);
  // Each tier keeps its own section and is sorted inside itself.
  const bulkList = useMemo(
    () => (cheapest && bulk.mode === 'shown' ? { ...bulk, ranked: cheapestFirst(bulk.ranked) } : bulk),
    [bulk, cheapest],
  );
  const registerLists = useMemo(
    () => (cheapest ? registers.map((g) => ({ ...g, rows: cheapestFirst(g.rows) })) : registers),
    [registers, cheapest],
  );
  const myDiet = useMemo(() => dietTagsFromRules(foodRules ?? []), [foodRules]);
  const filtering = hasActiveFilters(filter);
  const nothing = filtering && rows.length === 0 && (bulk.mode !== 'shown' || bulk.ranked.length === 0) && registerRows.length === 0;
  const visible = view?.paged ? listRows.slice(0, shown) : listRows;
  // A new starting point, filter or sort is a new list: paging starts again. Following only re-ranks it.
  const listKey = useMemo(() => ({}), [chosen, filter, sort]);
  const dots = useMemo(() => buildMapDots(rows, bulk.mode === 'shown' ? bulk.ranked : [], undefined, registerRows), [rows, bulk, registerRows]);
  const mapOn = mode === 'map' && total > 0;
  const showInList = (id: string) => {
    let at = listRows.findIndex((r) => r.place.id === id);
    // A dot beyond the cheapest-first radius is only in the nearest-first list.
    if (at < 0 && cheapest) {
      setSort('nearest');
      at = rows.findIndex((r) => r.place.id === id);
    }
    if (view?.paged && at >= 0) setShown((n) => Math.max(n, at + 1));
    setMode('list');
    setFocusRow(id);
  };
  // After the list has drawn the row, move focus to it (a place past the first page was just revealed).
  useEffect(() => {
    if (focusRow && mode === 'list') {
      document.getElementById(nearbyRowId(focusRow))?.focus();
      setFocusRow(null);
    }
  }, [focusRow, mode, shown]);

  return (
    <section aria-labelledby="nearby-h" className="grid gap-5">
      <PageHeader photo="nearby-market">
        <h1 id="nearby-h" tabIndex={-1} className="font-display text-[30px] leading-tight font-bold text-balance outline-none">{t('nearby.title')}</h1>
        <p className="text-base text-pretty text-muted">{t('nearby.private')}</p>
      </PageHeader>

      <OriginControls state={o} idPrefix="nearby" profileSuburb={profileSuburb} />

      {places === null && !loadFailed && <p role="status" className="text-base text-muted">{t('nearby.loading')}</p>}
      {loadFailed && (
        <div role="alert" className="grid justify-items-start gap-3">
          <p className="text-base font-semibold text-pretty">{t('nearby.loadFail')}</p>
          <PillButton onClick={() => setAttempt((n) => n + 1)}>{t('nearby.retry')}</PillButton>
        </div>
      )}

      {places && !origin && (
        <p className="text-base text-pretty">{t('nearby.useLocation')}</p>
      )}

      {places && origin && (
        <div className="grid gap-4">
          <NearbyFilters
            value={filter}
            onChange={(v) => { setFilter(v); setShown(PAGE); }}
            onClear={() => { setFilter(NO_FILTERS); setShown(PAGE); }}
            myDiet={myDiet}
            status={<LiveCount quiet={follow.active} text={nothing ? t('nearby.nothing') : t('nearby.count', { n: listRows.length }) + (bulk.mode === 'shown' ? `, ${t('nearby.notChecked', { n: bulk.ranked.length })}` : '') + registers.filter((g) => g.rows.length > 0).map((g) => `, ${registerText(t, g.tier).count(g.rows.length)}`).join('')} />}
          />
          {filter.diet.length > 0 && (
            <div className="grid gap-1 text-sm text-pretty">
              <p className="font-semibold">{t('diet.ask')}</p>
              <p className="text-muted">{t('nearby.dietNote', { n: dietCount, total: running?.length ?? 0 })}</p>
            </div>
          )}
          {!follow.here && chosen?.label && <p className="text-sm text-muted">{originPhrase(chosen, t)}</p>}
          {total > 0 && <NearbyViewSwitch value={mapOn ? 'map' : 'list'} onChange={setMode} />}
          {total > 0 && (
            <NearbyPricePills
              value={filter}
              onChange={(v) => { setFilter(v); setShown(PAGE); }}
              counts={counts}
              shown={PRICE_GROUPS.reduce((n, g) => n + (priceShown(filter, g) ? counts[g] : 0), 0)}
              total={total}
            />
          )}
          {!mapOn && total > 0 && (
            <>
              <NearbySortSwitch value={sort} onChange={(v) => { setSort(v); setShown(PAGE); }} />
              {cheapest && <p className="text-sm font-semibold">{t('sort.within')}</p>}
              <Disclosure summary={t('key.title')}><div className="pb-2"><PriceKey /></div></Disclosure>
            </>
          )}
          <NearbyFollowStatus status={follow.status} onStop={follow.stop} farFromStart={cellTiers && follow.here !== null && chosen !== null && haversineMetres(chosen, follow.here) > BULK_REACH_M} />
          {mapOn && origin && (
            <NearbyMap
              dots={dots}
              origin={origin}
              frame={frame}
              onShowInList={showInList}
              registerNames={Object.fromEntries(tiers.map((tier) => [tier.id, registerText(t, tier).tier]))}
              follow={follow.supported ? { on: follow.active, held: follow.here !== null, toggle: follow.active ? follow.stop : follow.start } : undefined}
            />
          )}
          {mapOn && (registers.some((g) => g.tier.old && g.rows.length > 0) || (bulk.mode === 'shown' && bulk.old)) && <p className="text-base font-semibold text-pretty">{t('bulk.old')}</p>}
          {!mapOn && tiered && rows.length > 0 && <h2 className="mt-2 font-display text-2xl leading-tight font-bold text-balance">{t('nearby.checkedTier')}</h2>}
          {!mapOn && view?.note && <p className="text-base font-semibold text-pretty">{view.note}</p>}
          {!mapOn && rows.length > 0 && (
            <>
              <ul aria-label={t('nearby.listLabel')} className="grid gap-7">
                {visible.map((r) => <NearbyPlaceRow key={r.place.id} item={r} showDiet={filter.diet.length > 0} level={tiered ? 3 : 2} source={sourceById.get(r.place.sourceId)} notes={placeNotes} onNotesChange={onNotesChange} />)}
              </ul>
              {view?.paged && visible.length < listRows.length && (
                <PillButton variant="surface" onClick={() => setShown((n) => n + PAGE)} className="justify-self-start">{t('nearby.more')}</PillButton>
              )}
              <p className="text-sm text-muted">{t('nearby.straight')}</p>
            </>
          )}
          {!mapOn && <div className={tiered ? 'mt-8' : undefined}><NearbyBulk view={bulkList} resetKey={listKey} /></div>}
          {!mapOn && registerLists.map((g) => <NearbyRegister key={g.tier.id} tier={g.tier} rows={g.rows} resetKey={listKey} />)}
        </div>
      )}

      {stats && stats.count > 0 && (
        <Disclosure summary={t('nearby.aboutList')}>
          <div className="grid gap-1 pb-2 text-sm text-pretty text-muted">
            <p>{t('nearby.aboutCount', { n: stats.count })}</p>
            <p>{cheapest ? t('key.order') : rankSentence(score)}</p>
          </div>
        </Disclosure>
      )}

      <div className="grid gap-1">
        <ExternalLink href="https://findfood.foodbank.org.au/?state=vic">{t('nearby.foodbank')}</ExternalLink>
        {onNavigate && (
          <PillButton variant="text" onClick={() => onNavigate('support')} className="-ms-3 justify-self-start">{t('nearby.freeFood')}</PillButton>
        )}
      </div>

      <Disclosure summary={t('nearby.whereFrom')}>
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
    </section>
  );
}
