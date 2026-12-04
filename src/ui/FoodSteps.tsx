import type { ReactNode } from 'react';
import {
  DIET_RULES, MAX_TAGS, matchAllergies, normaliseTradition, occasionDefs, traditions,
  type DietRule, type FoodProfile, type OccasionId,
} from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { occasionLabel, traditionLabel } from '../i18n/labels';
import { FoodSections, type FoodSection } from './FoodSections';
import { PillButton } from './PillButton';
import { TagInput } from './TagInput';

/** The steps in order; each section's "Change" opens the step with the same index. */
export const STEP_COUNT = 5;
export const REVIEW_STEP = STEP_COUNT - 1;
export const SECTION_STEP: Record<FoodSection, number> = { traditions: 0, rules: 1, allergies: 2, occasions: 3 };

export const emptyDraft = (from?: FoodProfile): FoodProfile => ({
  traditions: [...(from?.traditions ?? [])],
  rules: [...(from?.rules ?? [])],
  allergies: [...(from?.allergies ?? [])],
  occasions: [...(from?.occasions ?? [])],
  dismissed: [...(from?.dismissed ?? [])],
});

interface StepProps {
  draft: FoodProfile;
  onDraft: (next: FoodProfile) => void;
}

/** A round pill that toggles; the colour change is backed by aria-pressed, never colour alone. */
function Pill({ label, selected, onToggle, disabled, describedBy }: {
  label: string; selected: boolean; onToggle: () => void; disabled?: boolean; describedBy?: string;
}) {
  return (
    <PillButton
      variant={selected ? 'primary' : 'surface'}
      aria-pressed={selected}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      className="max-w-full px-5"
    >
      {label}
    </PillButton>
  );
}

const toggled = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

function Lead({ children }: { children: ReactNode }) {
  return <p className="text-base text-pretty text-muted">{children}</p>;
}

export function TraditionsStep({ draft, onDraft }: StepProps) {
  const t = useT();
  const starters = traditions();
  const isStarter = (id: string) => starters.some((s) => s.id === id);
  const own = draft.traditions.filter((id) => !isStarter(id));
  const chosenStarters = draft.traditions.length - own.length;
  const atCap = draft.traditions.length >= MAX_TAGS;
  const set = (list: string[]) => onDraft({ ...draft, traditions: list });
  // Own text that equals a starter becomes that starter's pill, never a second tag.
  const setOwn = (list: string[]) => {
    const merged = [...draft.traditions.filter(isStarter), ...list.map((x) => normaliseTradition(x, starters))];
    const seen = new Set<string>();
    set(merged.filter((x) => !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())));
  };
  return (
    <>
      <Lead>{t('food.traditions.lead')}</Lead>
      <div role="group" aria-label={t('food.sec.traditions')} className="flex flex-wrap gap-2">
        {starters.map((s) => {
          const selected = draft.traditions.includes(s.id);
          return <Pill key={s.id} label={traditionLabel(t, s.id)} selected={selected} disabled={!selected && atCap} onToggle={() => set(toggled(draft.traditions, s.id))} />;
        })}
      </div>
      <TagInput
        label={t('food.addOwn')}
        values={own}
        onChange={setOwn}
        max={MAX_TAGS - chosenStarters}
        hint={t('food.tagHint', { max: MAX_TAGS })}
      />
    </>
  );
}

export function RulesStep({ draft, onDraft }: StepProps) {
  const t = useT();
  return (
    <>
      <Lead>{t('food.rules.lead')}</Lead>
      <div role="group" aria-label={t('food.sec.rules')} className="grid gap-4">
        {DIET_RULES.map((rule: DietRule) => (
          <div key={rule} className="grid gap-1">
            <Pill
              label={t(`rule.${rule}.label`)}
              selected={draft.rules.includes(rule)}
              describedBy={`rule-${rule}`}
              onToggle={() => onDraft({ ...draft, rules: toggled(draft.rules, rule) })}
            />
            <p id={`rule-${rule}`} className="px-3 text-center text-sm text-pretty text-muted">{t(`rule.${rule}.meaning`)}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function AllergiesStep({ draft, onDraft }: StepProps) {
  const t = useT();
  const { unmatched } = matchAllergies(draft.allergies);
  return (
    <>
      <Lead>{t('food.allergies.lead')}</Lead>
      <TagInput
        label={t('food.allergies.label')}
        values={draft.allergies}
        onChange={(allergies) => onDraft({ ...draft, allergies })}
        max={MAX_TAGS}
        hint={t('food.allergies.hint')}
      />
      {unmatched.length > 0 && (
        <p className="min-w-0 text-sm text-pretty text-muted [overflow-wrap:anywhere]">
          {t('food.allergies.unknown', { list: unmatched.join(', ') })}
        </p>
      )}
    </>
  );
}

export function OccasionsStep({ draft, onDraft }: StepProps) {
  const t = useT();
  const defs = occasionDefs().filter((o) => o.selectable);
  return (
    <>
      <Lead>{t('food.occasions.lead')}</Lead>
      <div role="group" aria-label={t('food.sec.occasions')} className="flex flex-wrap gap-2">
        {defs.map((o) => (
          <Pill
            key={o.id}
            label={occasionLabel(t, o.id, o.label)}
            selected={draft.occasions.includes(o.id as OccasionId)}
            onToggle={() => onDraft({ ...draft, occasions: toggled(draft.occasions, o.id as OccasionId) })}
          />
        ))}
      </div>
      <p className="text-sm text-pretty text-muted">{t('food.occasions.notListed')}</p>
    </>
  );
}

export function ReviewStep({ draft, onChange }: { draft: FoodProfile; onChange: (section: FoodSection) => void }) {
  const t = useT();
  return (
    <>
      <Lead>{t('food.review.lead')}</Lead>
      <FoodSections food={draft} onChange={onChange} />
    </>
  );
}
