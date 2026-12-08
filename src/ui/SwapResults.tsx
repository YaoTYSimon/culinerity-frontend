import { useState } from 'react';
import { type RankedSwap, type RecipeCredit, healthLabel, type DietRule } from '@culinerity/core';
import { dateLocale } from '../i18n/dateLocale';
import { useFoodName, useT } from '../i18n/I18nProvider';
import { savingVsCraving } from './savings';
import { MISC_TEXT } from '../content/uiText';
import { Words } from './Words';
import { noBreak } from './noBreak';
import { FoodFitNotes } from './FoodFitNotes';
import { PillButton } from './PillButton';
import { RoundPhoto } from './RoundPhoto';
import { CREDIT_LINK } from './creditLink';
import { WhereToGetSlot } from './WhereToGetSlot';

export interface WeekSwapInput {
  itemId: string;
  name: string;
  saving: number;
}

/** How one swap relates to the person's food setup, keyed by the swap's item id. */
export interface SwapNote {
  fit: 'fits' | 'check';
  kitchen: boolean;
  certifiedMeat: 'halal' | 'kosher' | null;
}

export const RULES_LINE = 'Showing swaps that avoid what you told us to avoid. This is a guide, not a certification. Check labels.';
export const NUTRITION_NOTE = 'Nutrition estimated from public food tables.';

interface Props {
  swaps: RankedSwap[];
  /** Per-swap food notes. Absent means no food setup: nothing extra is shown. */
  notes?: Record<string, SwapNote>;
  /** Any food rule or allergy is on: shows the guide line. */
  rulesOn?: boolean;
  /** Allergy words that could not be checked, each said back once. */
  unmatchedAllergies?: string[];
  /** A cultural item is on show, so the nutrition source note applies. */
  nutritionNote?: boolean;
  /** Health score of the craving itself, used only to pick a relative label. Null hides the indicator. */
  cravingHealth?: number | null;
  /** Cheapest per-serve price of the craving itself, used only for the "Saves" line. Null hides it. */
  cravingCost?: number | null;
  /** Credit for the published recipe behind a swap, keyed by the swap's item id. Absent means no link. */
  recipes?: Record<string, RecipeCredit>;
  /** Swap ids that are also a Cook recipe, and what to do when 'Cook it' is chosen. Absent means no link. */
  cookable?: ReadonlySet<string>;
  onCook?: (recipeId: string) => void;
  /** The craving these swaps replace. With it, a collapsed "Where to get it" section shows under the list. */
  cravingId?: string;
  /** The person's food rules from My food; "Where to get it" can fill its diet filter from them. */
  foodRules?: readonly DietRule[];
  /** The suburb saved in the profile, offered as the starting text of the suburb box. */
  profileSuburb?: string;
  /** Called when a person taps "Add to my week" on a row with a positive saving. */
  onAddToWeek?: (swap: WeekSwapInput) => void;
}

const HEALTH = { Healthier: MISC_TEXT.healthier, 'Less healthy': MISC_TEXT.lessHealthy, Similar: MISC_TEXT.similar } as const;

function formatDate(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return noBreak(new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d));
}

export function SwapResults({ swaps, notes, rulesOn = false, unmatchedAllergies = [], nutritionNote = false, cravingHealth = null, cravingCost = null, recipes, cookable, onCook, cravingId, profileSuburb, foodRules, onAddToWeek }: Props) {
  const t = useT();
  const foodName = useFoodName();
  const [added, setAdded] = useState<Record<string, number>>({});
  const anySample = swaps.some((s) => s.price?.isSample);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {(rulesOn || unmatchedAllergies.length > 0) && (
        <div className="grid gap-1 text-pretty">
          {rulesOn && <p className="text-sm text-muted">{t('swaps.rules')}</p>}
          {unmatchedAllergies.map((a) => (
            <p key={a} className="text-sm font-semibold">{t('swaps.cantCheck', { name: a })}</p>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-5">
        {swaps.map((s) => {
          const { alternative, note } = s.candidate;
          const health = healthLabel(s.health, cravingHealth);
          const date = s.price ? (formatDate(s.price.observedAt) ?? t('swaps.dateUnknown')) : null;
          const food = notes?.[alternative.id];
          const saving = s.price ? savingVsCraving(cravingCost, s.cost) : null;
          const recipe = recipes?.[alternative.id];
          const shown = foodName(alternative.id, alternative.name);
          return (
            <li key={alternative.id} className="flex items-center gap-3">
              <RoundPhoto itemId={alternative.id} size={58} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-snug text-balance">{shown}</p>
                <p className="text-xs text-muted">{s.price ? t('swaps.perServe', { store: s.price.store }) : <span lang="en">{note}</span>}</p>
                {food && <FoodFitNotes note={food} />}
                {saving !== null && <p className="mt-1.5 text-sm font-semibold">{t('swaps.saves', { amount: saving.toFixed(2) })}</p>}
                <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted empty:hidden">
                  {health && <span><Words of={HEALTH[health]} /></span>}
                  {s.withinBudget !== null && <span>{s.withinBudget ? t('swaps.within') : t('swaps.over')}</span>}
                </p>
                {date && <p className="text-xs text-muted">{t('swaps.priceSeen', { date })}</p>}
                {recipe && (
                  <p className="text-xs text-muted">
                    <a href={recipe.url} target="_blank" rel="noopener noreferrer" className={CREDIT_LINK} aria-label={t('swaps.recipeAria', { title: recipe.title, publisher: recipe.publisher })}>
                      {t('swaps.recipe', { title: recipe.title, publisher: recipe.publisher })}
                    </a>
                  </p>
                )}
                {onCook && cookable?.has(alternative.id) && (
                  <p className="text-xs">
                    <button type="button" onClick={() => onCook(alternative.id)} className="focus-ring rounded-full font-semibold underline underline-offset-2" aria-label={`${t('swaps.cookIt')}: ${shown}`}>{t('swaps.cookIt')}</button>
                  </p>
                )}
                <span role="status" className="block text-xs font-semibold empty:hidden">
                  {added[alternative.id] ? (added[alternative.id] > 1 ? t('swaps.addedN', { n: added[alternative.id] }) : t('swaps.added')) : ''}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {s.cost === null || !s.price ? (
                  <p className="max-w-24 text-end text-sm text-muted">{t('swaps.priceNA')}</p>
                ) : (
                  <p className="text-[22px] font-extrabold leading-none tracking-tight">${s.cost.toFixed(2)}</p>
                )}
                {saving !== null && (
                  <PillButton
                    size="icon"
                    aria-label={t('swaps.add', { name: shown })}
                    onClick={() => {
                      onAddToWeek?.({ itemId: alternative.id, name: alternative.name, saving });
                      setAdded((prev) => ({ ...prev, [alternative.id]: (prev[alternative.id] ?? 0) + 1 }));
                    }}
                  >
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M3 8h10M8 3v10" />
                    </svg>
                  </PillButton>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {cravingId && <WhereToGetSlot key={cravingId} cravingId={cravingId} profileSuburb={profileSuburb} foodRules={foodRules} />}
      {nutritionNote && <p className="text-xs text-muted">{t('swaps.nutritionNote')}</p>}
      {anySample && (
        <p className="text-xs text-muted">
          <span className="font-semibold text-ink">{t('swaps.sample')}</span>
          <span className="ms-2">{t('swaps.sampleBody')}</span>
        </p>
      )}
    </div>
  );
}
