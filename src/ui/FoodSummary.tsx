import type { FoodProfile } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { ComingUp } from './ComingUp';
import { FoodSections, type FoodSection } from './FoodSections';
import { FocusHeading } from './FocusHeading';
import { PillButton } from './PillButton';

/** What the status line is saying: a clear that can be undone, or a plain saved message. */
export type Notice = { kind: 'food' | 'meals' } | { kind: 'saved'; text: 'saved' | 'nothing' };

interface Props {
  food: FoodProfile | undefined;
  now: Date;
  hasMeals: boolean;
  notice: Notice | null;
  onChange: (section: FoodSection) => void;
  onSetUp: () => void;
  onClearFood: () => void;
  onClearMeals: () => void;
  onUndo: () => void;
  onOpenMeals?: () => void;
  onDone: () => void;
}

/** The view once food settings exist: each section with "Change", then the clear controls. */
export function FoodSummary({ food, now, hasMeals, notice, onChange, onSetUp, onClearFood, onClearMeals, onUndo, onOpenMeals, onDone }: Props) {
  const t = useT();
  return (
    <section aria-label={t('dest.food')} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 text-ink">
      <div className="grid gap-3">
        <FocusHeading>{t('dest.food')}</FocusHeading>
        <p className="text-base text-pretty text-muted">
          {t('food.lead')}
        </p>
        <p className="text-sm text-pretty text-muted">{t('food.stays')}</p>
      </div>

      <div role="status" className="empty:hidden text-base font-semibold text-pretty">
        {notice?.kind === 'saved' && t(notice.text === 'saved' ? 'food.saved' : 'food.nothingSaved')}
        {(notice?.kind === 'food' || notice?.kind === 'meals') && (
          <span className="inline-flex flex-wrap items-center gap-x-1">
            {t('common.cleared')}
            <PillButton variant="text" onClick={onUndo} className="px-2">{t('common.undo')}</PillButton>
          </span>
        )}
      </div>

      {food ? (
        <FoodSections food={food} onChange={onChange} />
      ) : (
        <div className="grid justify-items-start gap-2">
          <p className="text-base text-pretty text-muted">{t('food.none')}</p>
          <PillButton onClick={onSetUp}>{t('food.setUp')}</PillButton>
        </div>
      )}

      <ComingUp food={food} now={now} />

      <div className="grid justify-items-start gap-1">
        {food && <PillButton variant="surface" onClick={onClearFood}>{t('food.clearFood')}</PillButton>}
        {hasMeals && <PillButton variant="surface" onClick={onClearMeals} className="mt-2">{t('food.clearMeals')}</PillButton>}
      </div>

      {onOpenMeals && (
        <div>
          <PillButton variant="text" className="-ms-3" onClick={onOpenMeals}>{t('dest.meals')}</PillButton>
        </div>
      )}

      <p className="text-sm text-pretty text-muted">{t('common.sharedDevice')}</p>
      <PillButton onClick={onDone} className="w-full">{t('common.done')}</PillButton>
    </section>
  );
}
