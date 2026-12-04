import { occasionDefs, type FoodProfile } from '@culinerity/core';
import { useT, type TFunction } from '../i18n/I18nProvider';
import { occasionLabel, traditionLabel } from '../i18n/labels';
import { PillButton } from './PillButton';

export type FoodSection = 'traditions' | 'rules' | 'allergies' | 'occasions';

const SECTIONS: FoodSection[] = ['traditions', 'rules', 'allergies', 'occasions'];

/** The person's choices in their own words, one list per section. Own text is shown back verbatim. */
function lines(t: TFunction, food: FoodProfile, section: FoodSection): string[] {
  switch (section) {
    case 'traditions':
      return food.traditions.map((id) => traditionLabel(t, id));
    case 'rules':
      return food.rules.map((r) => t(`rule.${r}.label`));
    case 'allergies':
      return food.allergies;
    case 'occasions': {
      const defs = occasionDefs();
      return food.occasions.map((id) => occasionLabel(t, id, defs.find((d) => d.id === id)?.label ?? id));
    }
  }
}

interface Props {
  food: FoodProfile | undefined;
  /** Opens the step for that section. */
  onChange: (section: FoodSection) => void;
}

/** What the person chose, section by section, each with a "Change" button. Shared by the review step and the summary. */
export function FoodSections({ food, onChange }: Props) {
  const t = useT();
  const sections = SECTIONS;
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {sections.map((section) => {
        const items = food ? lines(t, food, section) : [];
        return (
          <div key={section} className="grid min-w-0 gap-1">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-base font-semibold">{t(`food.sec.${section}`)}</dt>
              <PillButton variant="text" aria-label={t(`food.change.${section}`)} onClick={() => onChange(section)} className="-mr-3 shrink-0">
                {t('common.change')}
              </PillButton>
            </div>
            <dd className="min-w-0 text-base text-pretty [overflow-wrap:anywhere]">
              {items.length > 0 ? items.join(', ') : <span className="text-muted">{t('food.nothingChosen')}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
