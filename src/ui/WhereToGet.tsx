import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  NO_FILTERS, PRICE_GROUPS, dietTagsFromRules, eateryKindsFor, hasActiveFilters, placeData, priceAndDietMatch, registerEateries, whereToGet, withFreshPrices,
  type CheckedEatery, type DietRule, type PlaceFilters, type RankedBulk, type RankedRegister, type RegisterPlace,
} from '@culinerity/core';
import { distanceText } from '../i18n/format';
import { useT } from '../i18n/I18nProvider';
import { useBulkSource } from '../location/BulkContext';
import { Disclosure } from './Disclosure';
import { GroupNote } from './NearbyBulk';
import { NearbyBulkRow } from './NearbyBulkRow';
import { NearbyFilters } from './NearbyFilters';
import { NearbyMapsLink } from './NearbyMapsLink';
import { CheckedMarks, melbourneToday } from './NearbyPlaceRow';
import { NearbyPricePills } from './NearbyPricePills';
import { RegisterRow } from './NearbyRegister';
import { NearbySortSwitch, type NearbySort } from './NearbyViewSwitch';
import { OriginControls } from './OriginControls';
import { PillButton } from './PillButton';
import { ShowMore } from './ShowMore';
import { PlaceCount, counted } from './PlaceCount';
import { BulkKindGlyph, Chevron, PinGlyph } from './placeIcons';
import { PriceKey } from './priceMarks';
import { bulkView } from './bulkView';
import { cheapestFirst, countByGroup, inPills, type TierRow } from './nearbyRows';
import { registerText, useRegisterTiers } from './registerTiers';
import { useBulkPlaces } from './useBulkPlaces';
import { originPhrase, useOrigin } from './useOrigin';

/** Rows of one source shown at first; "Show more" adds the same again. */
const PAGE = 3;

export const WHERE_LABEL = 'Where to get it';

/** One source's places that fit: a heading, a few rows and the rest behind "Show more". */
function Group<T>({ title, kind, note, credit, source, rows, resetKey, row }: { title: string; kind: 'supermarket' | 'takeaway'; note?: string; credit?: string; source?: string; rows: T[]; resetKey: unknown; row: (item: T) => ReactNode }) {
  const t = useT();
  const id = useId();
  const page = kind === 'supermarket' ? rows.length : PAGE;
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { setShown(PAGE); }, [resetKey]);
  if (rows.length === 0) return null;
  const visible = rows.slice(0, Math.max(page, shown));
  return (
    <div className="grid gap-3">
      <h3 id={id} className="flex items-center gap-2 text-base font-semibold"><BulkKindGlyph kind={kind} />{title}</h3>
      {note && <GroupNote text={note} />}
      {credit && <p className="text-sm text-muted">{credit}</p>}
      <ul aria-labelledby={id} className="grid gap-4">{visible.map(row)}</ul>
      {visible.length < rows.length && (
        <ShowMore aria-describedby={id} onMore={() => setShown((n) => n + PAGE)} className="justify-self-start">{t('nearby.more')}</ShowMore>
      )}
      {source && <p className="text-sm text-muted">{source}</p>}
    </div>
  );
}

/** A venue we have read the menu of. Same short row: name, distance, round Maps button, price group. */
function CheckedRow({ item: { place: p, distanceM }, today, showDiet }: { item: CheckedEatery; today: string; showDiet: boolean }) {
  const t = useT();
  return (
    <li className="grid gap-1">
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <h4 className="line-clamp-2 text-base font-semibold text-pretty break-words">{p.name}</h4>
          <p className="text-sm text-muted">{[p.suburb, distanceText(t, distanceM)].join(' · ')}</p>
        </div>
        <NearbyMapsLink name={p.name} address={p.address} compact />
      </div>
      <CheckedMarks place={p} today={today} showDiet={showDiet} />
    </li>
  );
}

/**
 * A collapsed "Where to get it" under a craving's swaps: the nearest supermarket of each brand and, for ready-made cravings,
 * the takeaways that fit, from the checked list, the not-checked list and both registers. Ready-made cravings also get
 * Nearby's diet filter, price pills and cheapest-first sort (a shop-bought one has only supermarkets, which have no price
 * or diet to tell apart). The filters live in memory only. Nothing loads until it is opened and a place is chosen; the
 * position stays on the device and shows as distance only once the person has chosen it.
 */
export function WhereToGet({ cravingId, profileSuburb, today, register, foodRules, initialOpen = false }: { cravingId: string; profileSuburb?: string; today?: string; register?: readonly RegisterPlace[]; foodRules?: readonly DietRule[]; initialOpen?: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(initialOpen);
  const section = useRef<HTMLElement>(null);
  // Opened from the stand-in pill (WhereToGetSlot), which this one replaces: the focus stays on the pill.
  // A layout effect, so the focus moves in the same turn as the swap and is never left on the page body.
  useLayoutEffect(() => { if (initialOpen) section.current?.querySelector('button')?.focus(); }, []);
  const [details, setDetails] = useState(false);
  const [filter, setFilter] = useState<PlaceFilters>(NO_FILTERS);
  const [sort, setSort] = useState<NearbySort>('nearest');
  const panel = useId();
  const o = useOrigin(profileSuburb);
  const { origin } = o;
  const source = useBulkSource();
  const day = today ?? melbourneToday();
  const bulkState = useBulkPlaces(open ? origin : null, source);
  const view = useMemo(
    () => (origin ? bulkView(bulkState, origin, NO_FILTERS, day) : ({ mode: 'none' } as const)),
    [bulkState, origin, day],
  );
  const readyMade = eateryKindsFor(cravingId).length > 0;
  const found = useMemo(
    () => (view.mode === 'shown' ? whereToGet(view.ranked, cravingId, Infinity, { checked: placeData.places.map((p) => withFreshPrices(p, day)), origin: origin ?? undefined, today: day }) : null),
    [view, cravingId, origin, day],
  );
  // The registers show even when the not-checked list is off. Only a ready-made craving asks for them.
  const tiers = useRegisterTiers(open && readyMade ? origin : null, source.liquor, day, register);
  const registers = useMemo(
    () => (origin ? tiers.map((tier) => ({ tier, rows: registerEateries(tier.places, origin, cravingId, Infinity) })) : []),
    [tiers, origin, cravingId],
  );

  // The same two steps as Nearby: the diet filter first, which the pill counts follow, then the pills and the order.
  const lists = useMemo(() => {
    const diet = <T extends TierRow>(rows: readonly T[]) => rows.filter((r) => priceAndDietMatch(r.place, { ...filter, price: [] }));
    return {
      supermarkets: diet<RankedBulk>(found?.supermarkets ?? []),
      checked: diet<CheckedEatery>(found?.checkedEateries ?? []),
      eateries: diet<RankedBulk>(found?.eateries ?? []),
      registers: registers.map((g) => ({ tier: g.tier, rows: diet<RankedRegister>(g.rows) })),
    };
  }, [found, registers, filter]);
  const picked = useMemo(() => {
    const pick = <T extends TierRow>(rows: T[]) => (sort === 'cheapest' ? cheapestFirst(inPills(rows, filter)) : inPills(rows, filter));
    return {
      supermarkets: pick(lists.supermarkets),
      checked: pick(lists.checked),
      eateries: pick(lists.eateries),
      registers: lists.registers.map((g) => ({ tier: g.tier, rows: pick(g.rows) })),
    };
  }, [lists, filter, sort]);
  const counts = countByGroup([lists.supermarkets, lists.checked, lists.eateries, ...lists.registers.map((g) => g.rows)]);
  const total = PRICE_GROUPS.reduce((n, g) => n + counts[g], 0);
  const unchecked = picked.supermarkets.length + picked.eateries.length;
  const shown = unchecked + picked.checked.length + picked.registers.reduce((n, g) => n + g.rows.length, 0);
  const parts = [
    ...(picked.checked.length > 0 ? [counted(t, 'count.checked', picked.checked.length)] : []),
    ...(unchecked > 0 ? [counted(t, 'nearby.notChecked', unchecked)] : []),
    ...picked.registers.filter((g) => g.rows.length > 0).map((g) => registerText(t, g.tier).count(g.rows.length)),
  ];
  // Whether there is anything at all here, whatever is filtered out of it.
  const any = (found !== null && (found.supermarkets.length > 0 || found.eateries.length > 0 || found.checkedEateries.length > 0)) || registers.some((g) => g.rows.length > 0);
  const filtering = hasActiveFilters(filter);
  // A new starting point, craving, filter or sort is a new list: "Show more" starts again.
  const listKey = useMemo(() => ({}), [origin, cravingId, filter, sort]);
  const showDiet = filter.diet.length > 0;
  const registerRow = (r: RankedRegister) => <RegisterRow key={r.place.id} item={r} level={4} showDetails={details} />;
  const bulkRow = (r: RankedBulk) => <NearbyBulkRow key={r.place.id} item={r} level={4} showDetails={details} showPrice />;
  return (
    <section ref={section} aria-label={t('where.title')} className="grid gap-4">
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
            {(found || registers.some((g) => g.rows.length > 0)) && (
              <div className="grid min-w-0 gap-5">
                {any && readyMade && (
                  <div className="grid min-w-0 gap-4">
                    <NearbyFilters
                      value={filter}
                      onChange={setFilter}
                      onClear={() => setFilter(NO_FILTERS)}
                      myDiet={dietTagsFromRules(foodRules ?? [])}
                      groups={['diet']}
                      status={<PlaceCount nothing={filtering && shown === 0} shown={shown} total={total} parts={parts} />}
                    />
                    {showDiet && <p className="text-sm font-semibold text-pretty">{t('diet.ask')}</p>}
                    {total > 0 && <NearbyPricePills value={filter} onChange={setFilter} counts={counts} />}
                    {total > 0 && <NearbySortSwitch value={sort} onChange={setSort} />}
                    <Disclosure summary={t('key.title')}><div className="pb-2"><PriceKey /></div></Disclosure>
                  </div>
                )}
                {found && <GroupNote text={t('bulk.tier')} />}
                {any ? (
                  <>
                    <Group title={t('where.supermarkets')} kind="supermarket" rows={picked.supermarkets} resetKey={listKey} row={bulkRow} />
                    <Group title={t('where.takeaway')} kind="takeaway" note={t('nearby.checkedTier')} rows={picked.checked} resetKey={listKey} row={(r) => <CheckedRow key={r.place.id} item={r} today={day} showDiet={showDiet} />} />
                    <Group title={picked.checked.length > 0 ? t('where.moreTakeaway') : t('where.takeaway')} kind="takeaway" rows={picked.eateries} resetKey={listKey} row={bulkRow} />
                    {picked.registers.map((g) => (
                      <Group key={g.tier.id} title={registerText(t, g.tier).tier} kind="takeaway" note={t('bulk.groupText')} credit={registerText(t, g.tier).credit} source={registerText(t, g.tier).source} rows={g.rows} resetKey={listKey} row={registerRow} />
                    ))}
                    {shown > 0 && <button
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
