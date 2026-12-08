import { useId, useState } from 'react';
import { activeNotices, dietEvidence, hasWords, hourLines, latestNoteFor, priceGroupOf, withFreshPrices, endsSoon, hoursSummary, noticeHeadline, placeStrings, pricesState, pricesText, statedCost, type Place, type PlaceFit, type PlaceKind, type PlaceNote, type PlaceSourceRecord, type RankedPlace } from '@culinerity/core';
import { distanceText, shortDate } from '../i18n/format';
import { keyOf, useT } from '../i18n/I18nProvider';
import { usePlaceText } from '../i18n/placeText';
import { ExternalLink } from './ExternalLink';
import { NearbyMapsLink } from './NearbyMapsLink';
import { DietNamed, PriceLine } from './priceMarks';
import { DietList, IdNeeded, LatestNote, NoteControl } from './NearbyRelief';
import { AccessGlyph, Chevron, ClockGlyph, FitGlyph, KindGlyph, WarnGlyph } from './placeIcons';
import { PlaceWords } from './PlaceWords';

export const KIND: Record<PlaceKind, string> = {
  market: 'Market',
  grocer: 'Grocer',
  'social-supermarket': 'Social supermarket',
  'community-meal': 'Community meal',
  'food-relief': 'Food relief',
  'co-op': 'Food co-op',
  takeaway: 'Takeaway',
  'cafe-restaurant': 'Cafe or restaurant',
};

/** A stable id for a checked place's row, so the map can move focus to it. */
export const nearbyRowId = (placeId: string) => `nearby-place-${placeId}`;

/** Today's date in Melbourne as YYYY-MM-DD, so a dated notice ends on Melbourne's calendar. */
export function melbourneToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const checkedOn = shortDate;

/**
 * A checked place's price group and diet words, the same on every list that has one. `showDiet`: a diet filter is on,
 * so it also says what the place's own page states.
 */
export function CheckedMarks({ place: p, today, showDiet }: { place: Place; today: string; showDiet?: boolean }) {
  const t = useT();
  const price = priceGroupOf(withFreshPrices(p, today));
  const diet = dietEvidence(p);
  const says = statedCost(p, today);
  // Most amounts are bare figures ("$4"), which need no translation file.
  const lookup = usePlaceText(!!p.charge && hasWords(p.charge.amount));
  const amount = p.charge && (lookup(p.charge.amount) ?? p.charge.amount);
  const charged = p.charge ? (p.charge.donation ? t('price.donation', { amount: amount! }) : amount) : t('price.lowCost');
  const cost = price.group !== 'support' ? undefined : says === 'free' ? t('price.free') : says === 'charge' ? charged : t('price.notStated');
  return (
    <>
      <PriceLine info={price} cost={cost} />
      <DietNamed tags={diet.named} />
      {showDiet && diet.stated.length > 0 && (
        <p className="text-sm"><span className="text-muted">{t('diet.stated')}</span> <span className="font-semibold">{diet.stated.map((d) => t(keyOf('filter.diet', d))).join(', ')}</span></p>
      )}
    </>
  );
}

/** A translated notice may put "closed" at its end, so its one-line version keeps more words than the English one. */
const TRANSLATED_HEADLINE_WORDS = 16;

/**
 * One place, short by default: name, one meta line, price, food and access as icon plus one word, one hours line,
 * and a round Maps button. Details opens the note, full hours, notices, the check date and the source.
 * The place's own words show in the chosen language where there is a translation. Those are unchecked drafts of
 * things people act on, so Details says so and can put the whole row back into English.
 * The Maps link names the place only, never the person.
 */
/** Kinds where a visit note (empty, fresh produce, closed) makes sense. */
const NOTE_KINDS: ReadonlySet<PlaceKind> = new Set(['food-relief', 'community-meal', 'social-supermarket', 'co-op']);

interface RowProps {
  /** `metres` is left out when there is no starting point, and no distance is shown. */
  item: { place: Place; metres?: RankedPlace['metres'] };
  /** Show every active notice in full on the row, for a list where a closure decides whether to go. */
  fullNotices?: boolean;
  today?: string;
  level?: 2 | 3;
  source?: PlaceSourceRecord;
  /** The person's private visit notes (device only). With `onNotesChange` they can add and remove notes here. */
  notes?: PlaceNote[];
  onNotesChange?: (next: PlaceNote[]) => void;
  newId?: () => string;
  /** A diet filter is on, so the row also says what the place's own page states. */
  showDiet?: boolean;
}

export function NearbyPlaceRow({ item, today, level = 2, source, notes, onNotesChange, newId, showDiet, fullNotices }: RowProps) {
  const t = useT();
  const Heading = level === 3 ? 'h3' : 'h2';
  const { place: p, metres } = item;
  const now = today ?? melbourneToday();
  const notices = activeNotices(p, now);
  const priceState = p.prices ? pricesState(p.prices, now) : 'hidden';
  const myNote = latestNoteFor(notes, p.id);
  const canNote = !!onNotesChange && NOTE_KINDS.has(p.kind);
  const soon = fullNotices ? undefined : notices.find((n) => endsSoon(n, now));
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const lookup = usePlaceText();
  const [original, setOriginal] = useState(false);
  const translationOf = (english: string) => (original ? undefined : lookup(english));
  const translated = placeStrings(p).some((s) => lookup(s) !== undefined);
  const words = (english: string) => <PlaceWords english={english} translated={translationOf(english)} />;
  const headline = (english: string) => {
    const full = translationOf(english);
    return <PlaceWords english={noticeHeadline(english)} translated={full === undefined ? undefined : noticeHeadline(full, TRANSLATED_HEADLINE_WORDS)} />;
  };
  return (
    <li id={nearbyRowId(p.id)} tabIndex={-1} className="grid gap-1.5 outline-none">
      <div className="flex items-start justify-between gap-3">
        <div className="grid min-w-0 gap-0.5">
          <Heading className="line-clamp-2 text-base font-semibold text-pretty break-words">{p.name}</Heading>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <KindGlyph kind={p.kind} />
            <span><span className="sr-only">{t(keyOf('place.kind', p.kind))}, </span>{p.suburb}{metres !== undefined && ` · ${distanceText(t, metres)}`}</span>
          </p>
        </div>
        <NearbyMapsLink name={p.name} address={p.address} compact />
      </div>
      <CheckedMarks place={p} today={now} showDiet={showDiet} />
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold">
        {p.fit.map((f) => <span key={f} className="inline-flex items-center gap-1"><FitGlyph fit={f} />{t(keyOf('place.fit', f))}</span>)}
        <span className="inline-flex items-center gap-1"><AccessGlyph access={p.access} />{t(keyOf('place.access', p.access))}</span>
        {p.idNeeded && <IdNeeded />}
      </p>
      <p className="flex items-center gap-1.5 text-sm">
        <ClockGlyph />
        {p.hours ? <span><span className="sr-only">{t('place.hoursSr')} </span>{words(hoursSummary(p.hours))}</span> : <span className="text-muted">{t('place.noHours')}</span>}
      </p>
      {myNote && <LatestNote note={myNote} />}
      {soon && (
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <WarnGlyph />
          <span><span className="sr-only">{t('place.notice')} </span>{headline(soon.text)}</span>
        </p>
      )}
      {fullNotices && notices.map((n) => (
        <p key={n.text} className="flex items-start gap-2 text-base font-bold text-pretty">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><WarnGlyph /></span>
          <span className="min-w-0 break-words"><span className="sr-only">{t('place.notice')} </span>{words(n.text)}</span>
        </p>
      ))}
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
        <div className="grid justify-items-start gap-2 pb-2 text-sm text-pretty">
          {translated && (
            <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
              <span>{t('lang.draft')}</span>
              <button
                type="button"
                lang="en"
                aria-pressed={original}
                onClick={() => setOriginal((v) => !v)}
                className={`focus-ring motion-colors inline-flex min-h-11 items-center rounded-full px-4 font-semibold ${original ? 'bg-accent text-accent-ink' : 'bg-surface text-ink'}`}
              >
                English
              </button>
            </p>
          )}
          {p.note && <p>{words(p.note)}</p>}
          {p.diet && <DietList tags={p.diet.tags} checked={p.diet.checked} />}
          {p.prices && priceState !== 'hidden' && (
            <p>
              <span className="font-semibold">{t('place.menu')} </span>{words(pricesText(p.prices))}{' '}
              <span className="text-muted">{t(priceState === 'old' ? 'place.menuOld' : 'place.menuChecked', { date: checkedOn(p.prices.checked) })}</span>
            </p>
          )}
          {!fullNotices && notices.map((n) => (
            <p key={n.text}>
              <span className="font-bold">{t('place.until', { date: checkedOn(n.until) })} </span>
              <span className="font-semibold">{words(n.text)}</span>
            </p>
          ))}
          {p.hours && (
            <div className="grid gap-0.5">
              <p className="font-semibold">{t('place.hours')} <span className="font-normal text-muted">{t('place.hoursCheck')}</span></p>
              {hourLines(p.hours).map((line) => <p key={line}>{words(line)}</p>)}
            </div>
          )}
          {canNote && <NoteControl placeId={p.id} name={p.name} notes={notes ?? []} onChange={onNotesChange} today={now} newId={newId} />}
          <p className="text-xs text-muted">{t('place.checked', { date: checkedOn(p.checked) })}</p>
          {source && <ExternalLink href={source.url}>{source.publisher}</ExternalLink>}
        </div>
      </div>
    </li>
  );
}
