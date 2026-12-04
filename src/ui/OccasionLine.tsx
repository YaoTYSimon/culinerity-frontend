import type { ActiveOccasion } from '@culinerity/core';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { occasionLabel } from '../i18n/labels';
import { dayLabel } from './foodCopy';
import { noBreak } from './noBreak';
import { PillButton } from './PillButton';

interface Props {
  active: ActiveOccasion | undefined;
  onSeeSwaps: () => void;
  onBudget: () => void;
  onDismiss: (key: string) => void;
}

/** "Ramadan starts about Mon 8 Feb.", "Passover starts Thu 22 Apr (from the evening before).", or "Lent is on now." */
export function occasionSentence(t: TFunction, o: ActiveOccasion): string {
  const label = occasionLabel(t, o.id, o.label);
  if (o.phase === 'now') return t('occ.now', { label });
  const day = noBreak(dayLabel(o.start));
  const approx = o.approx ? t('occ.approx', { when: day }) : day;
  return t('occ.starts', { label, when: o.evening ? t('occ.evening', { when: approx }) : approx });
}

/** One quiet line for the nearest chosen occasion. Plain text and text buttons: no alerts, badges or counters. */
export function OccasionLine({ active, onSeeSwaps, onBudget, onDismiss }: Props) {
  const t = useT();
  if (!active) return null;
  return (
    <section aria-label={t('occ.comingUp')} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 text-ink">
      <p className="text-base text-pretty">
        {occasionSentence(t, active)}
        {active.approx && active.phase === 'soon' && ` ${t('occ.moon')}`}
      </p>
      {active.gathering && <p className="text-base text-pretty text-muted">{t('occ.gathering')}</p>}
      <div className="-ms-3 flex flex-wrap items-center">
        <PillButton variant="text" onClick={onSeeSwaps}>{t('occ.seeSwaps')}</PillButton>
        {active.gathering && <PillButton variant="text" onClick={onBudget}>{t('occ.budget')}</PillButton>}
        <PillButton variant="text" onClick={() => onDismiss(active.key)}>{t('occ.notNow')}</PillButton>
      </div>
    </section>
  );
}
