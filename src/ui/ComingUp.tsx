import { calendar, upcomingOccasions, type FoodProfile, type UpcomingOccasion } from '@culinerity/core';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { occasionLabel } from '../i18n/labels';
import { dayLabel } from './foodCopy';
import { noBreak } from './noBreak';
import { HebcalCredit } from './HebcalCredit';

/** "about Mon 8 Feb to Mon 8 Mar 2027", "Tue 9 Mar 2027" for one day. The year is the end's. */
function range(t: TFunction, o: UpcomingOccasion): string {
  const year = o.end.slice(0, 4);
  const day = (iso: string, y = '') => noBreak(`${dayLabel(iso)}${y}`);
  const when = o.start === o.end ? day(o.end, ` ${year}`) : t('occ.range', { start: day(o.start), end: day(o.end, ` ${year}`) });
  return o.approx ? t('occ.approx', { when }) : when;
}

function line(t: TFunction, o: UpcomingOccasion): string {
  const when = range(t, o);
  return t('occ.line', { label: occasionLabel(t, o.id, o.label), when: o.evening ? t('occ.evening', { when }) : when });
}

const hebcalIds = new Set(calendar().filter((r) => r.method === 'hebcal').map((r) => r.occasion));

/** The chosen occasions in the next twelve months, as plain lines. Nothing here is a reminder or a notification. */
export function ComingUp({ food, now }: { food: FoodProfile | undefined; now: Date }) {
  const t = useT();
  const items = food ? upcomingOccasions(calendar(), food.occasions, now) : [];
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="coming-up-h" className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <h2 id="coming-up-h" className="text-base font-semibold">{t('occ.comingUp')}</h2>
      <ul className="grid gap-2">
        {items.map((o) => (
          <li key={o.key} className="text-base text-pretty">{line(t, o)}</li>
        ))}
      </ul>
      {items.some((o) => hebcalIds.has(o.id)) && <HebcalCredit className="text-sm text-pretty text-muted" />}
      {items.some((o) => o.approx) && <p className="text-sm text-pretty text-muted">{t('occ.moon')}</p>}
    </section>
  );
}
