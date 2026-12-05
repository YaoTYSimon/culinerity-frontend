import { traditions } from '../cultural/source';
import { allRecipes } from './source';
import type { Recipe } from './types';

export interface HomeCuisine {
  /** A tradition id from the cultural data. */
  tradition: string;
  /** The recipes of that tradition, in file order. */
  recipeIds: string[];
}

/**
 * The cuisines "Home dishes" starts from: every tradition that has at least one recipe with a sample price,
 * in the cultural table's order. A cuisine with no recipe is not listed, so nothing is promised that is not there.
 */
export function homeCuisines(recipes: Recipe[] = allRecipes()): HomeCuisine[] {
  return traditions()
    .map((t) => ({ tradition: t.id, recipeIds: recipes.filter((r) => r.traditions.includes(t.id)).map((r) => r.id) }))
    .filter((c) => c.recipeIds.length > 0);
}
