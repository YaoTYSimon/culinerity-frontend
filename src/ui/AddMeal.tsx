import { useEffect, useId, useRef, useState } from 'react';
import { cleanText, MAX_TEXT, type CulturalMeal } from '@culinerity/core';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { OTHER_TRADITION, traditionLabel } from '../i18n/labels';
import { atFor, earliestDay, localDay } from './AddSpend';
import { dayLabel as dayText } from './foodCopy';
import { INPUT_CLASS } from './formParts';
import { PillButton } from './PillButton';

export { OTHER_TRADITION };

type With = NonNullable<CulturalMeal['with']>;
const WITH_OPTIONS: With[] = ['family', 'friends', 'community', 'alone'];

interface AddProps {
  now: Date;
  /** Reads the real time when saving, so a meal logged today is stamped with that moment. */
  clock?: () => Date;
  /** The person's traditions (starter ids or their own text). */
  traditions: string[];
  /** Saves at once. `dayLabel` is how the day reads in the status line. */
  onPick: (tradition: string, at: string, dayLabel: string) => void;
  onSetUpFood: () => void;
  onCancel: () => void;
}

/** Tap a tradition to save: the day defaults to today and can be changed first. */
export function AddMeal({ now, clock, traditions, onPick, onSetUpFood, onCancel }: AddProps) {
  const t = useT();
  const ids = useId();
  const today = localDay(now);
  const [day, setDay] = useState(today);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState('');
  const dayRef = useRef<HTMLInputElement>(null);
  const first = earliestDay(now);

  useEffect(() => {
    if (changing) dayRef.current?.focus();
  }, [changing]);

  const pick = (tradition: string) => {
    if (day === '') return setError(t('common.chooseDay'));
    if (day < first || day > today) return setError(t('spend.dayRange', { from: dayText(first) }));
    setError('');
    onPick(tradition, atFor(day, clock?.() ?? now), day === today ? t('common.todayInline') : dayText(day));
  };

  const options = traditions.includes(OTHER_TRADITION) ? traditions : [...traditions, OTHER_TRADITION];
  return (
    <section aria-label={t('meals.add')} className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-2">
        <p className="text-base font-semibold">{day === today ? t('common.today') : dayText(day)}</p>
        <PillButton variant="text" aria-expanded={changing} onClick={() => setChanging((c) => !c)}>{t('common.changeDay')}</PillButton>
      </div>
      {changing && (
        <div>
          <label htmlFor={`${ids}-day`} className="mb-2 block text-sm font-medium">{t('common.day')}</label>
          <input
            ref={dayRef} id={`${ids}-day`} type="date" className={INPUT_CLASS} value={day} min={first} max={today}
            aria-invalid={error !== ''} aria-describedby={error ? `${ids}-error` : undefined}
            onChange={(e) => { setDay(e.target.value); setError(''); }}
          />
        </div>
      )}
      {error && <p id={`${ids}-error`} className="px-5 text-sm font-semibold">{error}</p>}
      <div role="group" aria-label={t('meals.tradition')} className="flex flex-wrap gap-2">
        {options.map((o) => (
          <PillButton key={o} variant="surface" onClick={() => pick(o)}>{traditionLabel(t, o)}</PillButton>
        ))}
      </div>
      {traditions.length === 0 && (
        <div>
          <PillButton variant="text" className="-ms-3" onClick={onSetUpFood}>{t('meals.setUp')}</PillButton>
        </div>
      )}
      <div>
        <PillButton variant="text" className="-ms-3" onClick={onCancel}>{t('common.cancel')}</PillButton>
      </div>
    </section>
  );
}

interface DetailsProps {
  onSave: (details: { dish?: string; with?: With }) => void;
  onSkip: () => void;
}

/** The optional dish name and who it was shared with. */
export function MealDetails({ onSave, onSkip }: DetailsProps) {
  const t = useT();
  const ids = useId();
  const dishRef = useRef<HTMLInputElement>(null);
  const [dish, setDish] = useState('');
  const [who, setWho] = useState<With | undefined>();
  useEffect(() => dishRef.current?.focus(), []);

  const save = () => {
    const text = cleanText(dish).trim();
    onSave({ ...(text ? { dish: text } : {}), ...(who ? { with: who } : {}) });
  };
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div>
        <label htmlFor={`${ids}-dish`} className="mb-2 block text-sm font-medium">{t('meals.dish')}</label>
        <input ref={dishRef} id={`${ids}-dish`} type="text" maxLength={MAX_TEXT} className={INPUT_CLASS} value={dish} onChange={(e) => setDish(e.target.value)} />
      </div>
      <div role="group" aria-label={t('meals.who')} className="flex flex-wrap gap-2">
        {WITH_OPTIONS.map((o) => (
          <PillButton key={o} variant={who === o ? 'primary' : 'surface'} aria-pressed={who === o} onClick={() => setWho(who === o ? undefined : o)}>
            {t(`meals.with.${o}`)}
          </PillButton>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <PillButton type="submit">{t('meals.saveDetails')}</PillButton>
        <PillButton variant="text" onClick={onSkip}>{t('common.skip')}</PillButton>
      </div>
    </form>
  );
}

export const withText = (t: TFunction, w: With): string => t(`meals.withText.${w}`);
