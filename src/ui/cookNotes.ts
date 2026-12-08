import { translate, ingredientName, scaledGrams, type FoodProfile, type MissingItem, type PantryItem, type Recipe, type RecipeIngredient, type RecipeMatch } from '@culinerity/core';
import type { TFunction } from '../i18n/I18nProvider';
import { dayLabel, hasFoodRules } from './foodCopy';

export { hasFoodRules };
/** Dollars from cents, always two places: "$1.30". */
export const dollars = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

const english: TFunction = (key, params) => translate('en', key, params);
/** Ingredient names are the data's English; screens pass `tx` from `useContentText` to show them translated. */
export type NameWords = (english: string) => string;
const asIs: NameWords = (name) => name;
/** The first part of a name ("Tomatoes, tinned" is "tomatoes"), whichever comma the language writes. */
const firstPart = (name: string): string => name.split(/[,，、،]/)[0].toLowerCase();

export const timeAndServes = (recipe: Recipe, serves: number, t: TFunction = english): string => t('cook.time', { min: recipe.minutes, serves });

/** "Need one more thing: Tomatoes, tinned (about $0.50, sample price)". The price clause is left out when any price is unknown. */
export function statusLine(label: string, match: RecipeMatch, t: TFunction = english, tx: NameWords = asIs): string {
  const names = match.missing.map((m) => tx(ingredientName(m.ingredient))).join('; ');
  return match.missingCostCents === null ? t('cook.status', { label, names }) : t('cook.statusPrice', { label, names, price: dollars(match.missingCostCents) });
}

/** "Uses your spinach (use by Sat 31 Oct)" for each pantry item the recipe uses that is due soon. */
function soonLines(match: RecipeMatch, items: PantryItem[], t: TFunction, tx: NameWords): string[] {
  return match.usesSoon.flatMap((id) => {
    const item = items.find((i) => i.id === id);
    if (!item) return [];
    const name = firstPart(item.ingredientId ? tx(item.name) : item.name);
    if (item.date && (item.dateKind === 'use-by' || item.dateKind === 'best-before')) {
      return [t('recipe.usesWhen', { name, kind: t(item.dateKind === 'use-by' ? 'recipe.useBy' : 'recipe.bestBefore'), day: dayLabel(item.date) })];
    }
    return [t('recipe.uses', { name })];
  });
}

/** "Using green lentils instead of red": in English the words both names share are dropped from the second. */
function subLine(from: string, to: string, t: TFunction, tx: NameWords): string {
  const [fromName, toName] = [ingredientName(from), ingredientName(to)];
  const [x, y] = [tx(fromName), tx(toName)];
  if (x !== fromName || y !== toName) return t('recipe.using', { to: firstPart(y), from: firstPart(x) });
  const a = firstPart(fromName).split(' ');
  const b = firstPart(toName).split(' ');
  let shared = 0;
  while (shared < a.length - 1 && shared < b.length && a[a.length - 1 - shared] === b[b.length - 1 - shared]) shared += 1;
  return t('recipe.using', { to: b.join(' '), from: a.slice(0, a.length - shared).join(' ') });
}

/** The lines under a recipe: what it uses up soon, what it swaps, and which dated items to look at. */
export function noteLines(match: RecipeMatch, items: PantryItem[], t: TFunction = english, tx: NameWords = asIs): string[] {
  const check = match.checkDates.flatMap((id) => {
    const item = items.find((i) => i.id === id);
    return item ? [t('recipe.pastBest', { name: item.ingredientId ? tx(item.name) : item.name })] : [];
  });
  return [...soonLines(match, items, t, tx), ...match.subs.map((s) => subLine(s.from, s.to, t, tx)), ...check];
}

/** How one ingredient row stands: in the pantry, a swap, missing with a price, or optional. */
export function ingredientStatus(row: RecipeIngredient, match: RecipeMatch, t: TFunction = english, tx: NameWords = asIs): string {
  const missing: MissingItem | undefined = match.missing.find((m) => m.ingredient === row.ingredient);
  if (missing) {
    const price = missing.costCents === null ? '' : t('recipe.st.price', { amount: dollars(missing.costCents) });
    if (missing.reason === 'not-enough') return t('recipe.st.notEnough', { grams: missing.grams, price });
    return t(missing.reason === 'past-date' ? 'recipe.st.pastDate' : 'recipe.st.missing', { price });
  }
  const sub = match.subs.find((s) => s.from === row.ingredient);
  if (sub) return t('recipe.st.swap', { name: tx(ingredientName(sub.to)) });
  return t(row.optional ? 'recipe.st.optional' : 'recipe.st.have');
}

export const gramsFor = (row: RecipeIngredient, recipe: Recipe, serves: number): number => scaledGrams(row.grams, serves, recipe.serves);
