import type { DietRule } from '../food/types';
import { nameWords } from './nameTokens';
import { DIET_TAGS, type DietTag, type PlaceDiet } from './types';

/** Diets a venue's own name can say. Gluten free is left out: a name is no basis for it. */
export const NAME_DIETS: readonly DietTag[] = ['halal', 'vegetarian', 'vegan', 'kosher'];
const NEGATIONS = new Set(['non', 'not', 'no']);

/** Diet words in the venue's name, whole words only. It is what the name says, never a certification. */
export function dietNamedIn(name: string): DietTag[] {
  const words = nameWords(name);
  return DIET_TAGS.filter((d) => NAME_DIETS.includes(d) && words.some((w, i) => w === d && !NEGATIONS.has(words[i - 1])));
}

/** What a place's own page states, kept apart from what only its name says. Neither list ever means "no" by absence. */
export function dietEvidence(p: { name: string; diet?: PlaceDiet }): { stated: DietTag[]; named: DietTag[] } {
  const stated = p.diet?.tags ?? [];
  return { stated: [...stated], named: dietNamedIn(p.name).filter((d) => !stated.includes(d)) };
}

const RULE_TAG: Partial<Record<DietRule, DietTag>> = { halal: 'halal', kosher: 'kosher', vegetarian: 'vegetarian', vegan: 'vegan', glutenFree: 'gluten-free' };

/** The diet filters that match a person's own food rules. Read on the device only. */
export function dietTagsFromRules(rules: readonly DietRule[]): DietTag[] {
  return rules.flatMap((r) => RULE_TAG[r] ?? []);
}
