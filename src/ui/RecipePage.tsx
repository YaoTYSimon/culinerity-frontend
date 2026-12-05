import type { ReactNode } from 'react';
import { ingredientName, priceTable, recipeCostPerServeCents, safetyLines, type Recipe, type RecipeMatch } from '@culinerity/core';
import { useMemo } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { groupedText } from '../i18n/format';
import { listNames } from '../i18n/labels';
import { dollars, gramsFor, ingredientStatus, timeAndServes } from './cookNotes';
import { FocusHeading } from './FocusHeading';
import { FoodFitNotes, type FitNote } from './FoodFitNotes';
import { NutritionCredit } from './NutritionCredit';
import { NSW_ATTRIBUTION } from './pantryCopy';
import { PillButton } from './PillButton';
import { RecipeImage } from './RecipeImage';

interface Props {
  recipe: Recipe;
  /** The pantry match. Left out on Home dishes, which has no pantry: then `fit` is given and no have/missing words or add button show. */
  match?: RecipeMatch;
  /** Home dishes: the food-rule notes only. */
  fit?: FitNote;
  serves: number;
  onBack: () => void;
  onAddMissing?: () => void;
  /** Home dishes: where the ingredients can be bought, printed under the list. */
  buyLine?: string;
  /** Lines from `noteLines` (uses soon, swaps, look-and-smell). */
  notes?: string[];
  /** The serves stepper, so grams can be rescaled here. */
  servesControl?: ReactNode;
  /** The status line that follows an add, with Undo. */
  status?: ReactNode;
}

const kj = (n: number): string => `${groupedText(Math.round(n))} kJ`;
const grams1 = (n: number): string => `${Math.round(n * 10) / 10} g`;

/** The recipe: steps and safety lines exactly as the dataset has them; nothing here invents a time or a temperature. */
export function RecipePage({ recipe, match, fit, serves, onBack, onAddMissing, buyLine, notes = [], servesControl, status }: Props) {
  const { t, language, foodName } = useI18n();
  const prices = useMemo(() => priceTable(), []);
  const perServeCents = recipeCostPerServeCents(recipe, prices);
  const safety = safetyLines(recipe);
  const n = recipe.nutrition.perServe;
  const facts: Array<[string, string]> = [[t('recipe.energy'), kj(n.energyKj)], [t('recipe.protein'), grams1(n.proteinG)], [t('recipe.fibre'), grams1(n.fibreG)], [t('recipe.sugars'), grams1(n.sugarG)]];
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <div className="grid justify-items-start gap-3">
        <PillButton variant="text" className="-ms-3" onClick={onBack}>{t('recipe.back')}</PillButton>
        <RecipeImage recipeId={recipe.id} size="lg" />
        <FocusHeading>{foodName(recipe.id, recipe.name)}</FocusHeading>
        <p className="text-base text-pretty text-muted">{recipe.blurb}</p>
        <p className="text-base font-semibold">{timeAndServes(recipe, serves, t)}</p>
        {servesControl}
        {notes.map((line) => <p key={line} className="text-sm text-pretty text-muted">{line}</p>)}
        <div><FoodFitNotes note={(match ?? fit)!} /></div>
      </div>

      <section aria-labelledby="recipe-ingredients" className="grid gap-2">
        <h2 id="recipe-ingredients" className="font-display text-[24px]">{t('recipe.ingredients')}</h2>
        <ul aria-label={t('recipe.ingredients')} className="grid">
          {recipe.ingredients.map((row) => (
            <li key={row.ingredient} className="grid py-1">
              <span className="text-base font-semibold">{ingredientName(row.ingredient)}</span>
              <span className="text-sm text-muted">{match ? `${gramsFor(row, recipe, serves)} g · ${ingredientStatus(row, match, t)}` : `${gramsFor(row, recipe, serves)} g${row.optional ? ` · ${t('recipe.st.optional')}` : ''}`}</span>
            </li>
          ))}
        </ul>
        {recipe.seasonings.length > 0 && <p className="text-sm text-muted">{t('recipe.season', { list: listNames(recipe.seasonings, 'en') })}</p>}
        {recipe.uncounted && recipe.uncounted.length > 0 && <p className="text-sm text-muted">{t('recipe.also', { list: recipe.uncounted.map((id) => ingredientName(id).toLowerCase()).join(', ') })}</p>}
        {match && onAddMissing && match.missing.length > 0 && <div><PillButton variant="surface" onClick={onAddMissing}>{t('recipe.addMissing')}</PillButton></div>}
        {buyLine && <p className="text-sm text-pretty text-muted">{buyLine}</p>}
        {status}
      </section>

      <section aria-labelledby="recipe-steps" className="grid gap-2">
        <h2 id="recipe-steps" className="font-display text-[24px]">{t('recipe.steps')}</h2>
        {language.code !== 'en' && <p className="text-sm text-pretty text-muted">{t('official.english')}</p>}
        <ol aria-label={t('recipe.steps')} lang="en" dir="ltr" className="grid list-decimal gap-2 ps-6 text-start text-base text-pretty marker:font-semibold">
          {recipe.steps.map((s, i) => <li key={i} className="pl-1">{s}</li>)}
        </ol>
      </section>

      {safety.length > 0 && (
        <section aria-labelledby="recipe-safety" className="grid gap-2">
          <h2 id="recipe-safety" className="font-display text-[24px]">{t('dest.foodsafety')}</h2>
          <ul lang="en" dir="ltr" className="grid list-disc gap-1 ps-6 text-start text-base text-pretty">
            {safety.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <p lang="en" dir="ltr" className="text-start text-sm text-pretty text-muted">{NSW_ATTRIBUTION}</p>
        </section>
      )}

      <section aria-labelledby="recipe-nutrition" className="grid gap-2">
        <h2 id="recipe-nutrition" className="font-display text-[24px]">{t('recipe.nutrition')}</h2>
        <dl role="group" aria-label={t('recipe.perServe')} className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-base font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">{t('recipe.salt')}</p>
        {perServeCents !== null && <p className="text-base font-semibold">{t('recipe.cost', { amount: dollars(perServeCents) })}</p>}
        <div className="text-sm text-muted"><NutritionCredit /></div>
        {recipe.credit && <p className="text-sm text-pretty text-muted">{recipe.credit}</p>}
      </section>
    </article>
  );
}
