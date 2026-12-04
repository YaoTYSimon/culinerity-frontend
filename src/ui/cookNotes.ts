import { translate, ingredientName, scaledGrams, type FoodProfile, type MissingItem, type PantryItem, type Recipe, type RecipeIngredient, type RecipeMatch } from '@culinerity/core';
import type { TFunction } from '../i18n/I18nProvider';
import { dayLabel, hasFoodRules } from './foodCopy';

export { hasFoodRules };
/** Dollars from cents, always two places: "$1.30". */
export const dollars = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

const english: TFunction = (key, params) => translate('en', key, params);

export const timeAndServes = (recipe: Recipe, serves: number, t: TFunction = english): string => t('cook.time', { min: recipe.minutes, serves });

/** "Need one more thing: Tomatoes, tinned (about $0.50, sample price)". The price clause is left out when any price is unknown. */
export function statusLine(label: string, match: RecipeMatch, t: TFunction = english): string {
  const names = match.missing.map((m) => ingredientName(m.ingredient)).join('; ');
  return match.missingCostCents === null ? t('cook.status', { label, names }) : t('cook.statusPrice', { label, names, price: dollars(match.missingCostCents) });
}

/** "Uses your spinach (use by Sat 31 Oct)" for each pantry item the recipe uses that is due soon. */
function soonLines(match: RecipeMatch, items: PantryItem[], t: TFunction): string[] {
  return match.usesSoon.flatMap((id) => {
    const item = items.find((i) => i.id === id);
    if (!item) return [];
    const name = item.name.split(',')[0].toLowerCase();
    if (item.date && (item.dateKind === 'use-by' || item.dateKind === 'best-before')) {
      return [t('recipe.usesWhen', { name, kind: t(item.dateKind === 'use-by' ? 'recipe.useBy' : 'recipe.bestBefore'), day: dayLabel(item.date) })];
    }
    return [t('recipe.uses', { name })];
  });
}

const shortName = (id: string): string => ingredientName(id).split(',')[0].toLowerCase();

/** "Using green lentils instead of red": the words both names share are dropped from the second. */
function subLine(from: string, to: string, t: TFunction): string {
  const a = shortName(from).split(' ');
  const b = shortName(to).split(' ');
  let shared = 0;
  while (shared < a.length - 1 && shared < b.length && a[a.length - 1 - shared] === b[b.length - 1 - shared]) shared += 1;
  return t('recipe.using', { to: b.join(' '), from: a.slice(0, a.length - shared).join(' ') });
}

/** The lines under a recipe: what it uses up soon, what it swaps, and which dated items to look at. */
export function noteLines(match: RecipeMatch, items: PantryItem[], t: TFunction = english): string[] {
  const check = match.checkDates.flatMap((id) => {
    const item = items.find((i) => i.id === id);
    return item ? [t('recipe.pastBest', { name: item.name })] : [];
  });
  return [...soonLines(match, items, t), ...match.subs.map((s) => subLine(s.from, s.to, t)), ...check];
}

/** How one ingredient row stands: in the pantry, a swap, missing with a price, or optional. */
export function ingredientStatus(row: RecipeIngredient, match: RecipeMatch, t: TFunction = english): string {
  const missing: MissingItem | undefined = match.missing.find((m) => m.ingredient === row.ingredient);
  if (missing) {
    const price = missing.costCents === null ? '' : t('recipe.st.price', { amount: dollars(missing.costCents) });
    if (missing.reason === 'not-enough') return t('recipe.st.notEnough', { grams: missing.grams, price });
    return t(missing.reason === 'past-date' ? 'recipe.st.pastDate' : 'recipe.st.missing', { price });
  }
  const sub = match.subs.find((s) => s.from === row.ingredient);
  if (sub) return t('recipe.st.swap', { name: ingredientName(sub.to) });
  return t(row.optional ? 'recipe.st.optional' : 'recipe.st.have');
}

export const gramsFor = (row: RecipeIngredient, recipe: Recipe, serves: number): number => scaledGrams(row.grams, serves, recipe.serves);
