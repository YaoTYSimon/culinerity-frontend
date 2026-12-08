import { periodText, StaticBenchmarkSource, unitText, verificationLabel } from '../benchmarks/source';
import { SHARE_TEXT } from '../domain/week';
import { foodSafetyData } from '../foodsafety/source';
import { PANTRY_DATE_TEXT } from '../pantry/dates';
import { safetyLines } from '../pantry/safety';
import { hasWords } from '../places/text';
import { rankSentence } from '../places/rank';
import { BULK_KINDS, bulkKindLabel } from '../places/tier';
import { allRecipes, pantryIngredients } from '../recipes/source';
import { MockCatalogue } from '../sources/mock/mockCatalogue';
import { WHATIF_HELP } from '../whatif/context';
import { WHATIF_TEXT } from '../whatif/text';

/** Official names that are never translated. */
export const KEEP_NAMES = ['National Debt Helpline', 'Kids Helpline', 'Lifeline', 'Safe Steps', 'Foodbank', 'Nurse-on-Call', 'Culinerity', 'WCAG', 'SEIFA', 'ABS', 'VoiceOver', 'NVDA', 'TalkBack'] as const;

/** Help entries and phone contacts whose label is only a service's name, so it stays as the service writes it. */
const NAMES_ONLY = new Set(['Foodbank Find Food', 'Nurse-on-Call']);

const words = (list: ReadonlyArray<string | undefined>): string[] =>
  [...new Set(list.filter((s): s is string => !!s && hasWords(s) && !NAMES_ONLY.has(s)))];

/**
 * Every piece of English that the bundled data and core sentences can put on screen and that is translated by hash.
 * `safety` is the food safety, help line, pantry date and money-sum wording, listed apart so it can be reviewed first.
 * Licences, credits, publisher names, page titles, place and area names are not listed: they stay as written.
 */
export function contentStrings(): { general: string[]; safety: string[] } {
  const bench = new StaticBenchmarkSource();
  const recipes = allRecipes();
  const general = words([
    ...bench.indicators().flatMap((i) => [i.label, i.display, unitText(i), i.scope, periodText(i), i.measure, i.note, i.previous?.period]),
    ...(['primary', 'secondary', 'press'] as const).map(verificationLabel),
    ...bench.interventions().flatMap((i) => [i.label, i.summary]),
    ...bench.caveats(),
    ...bench.notFound(),
    ...Object.values(SHARE_TEXT),
    ...[0, 50, 100, undefined].map(rankSentence),
    ...BULK_KINDS.map(bulkKindLabel),
    ...new MockCatalogue().popularCravings().map((c) => c.category),
    ...pantryIngredients().map((i) => i.name),
    ...recipes.map((r) => r.blurb),
  ]);
  const safety = words([
    ...recipes.flatMap((r) => r.steps),
    ...recipes.flatMap(safetyLines),
    ...Object.values(PANTRY_DATE_TEXT),
    ...foodSafetyData.sections.flatMap((s) => [s.title, ...s.lines.map((l) => l.text)]),
    ...foodSafetyData.contacts.flatMap((c) => [c.name, c.hours]),
    ...Object.values(WHATIF_TEXT),
    ...WHATIF_HELP.flatMap((h) => [h.label, h.hours]),
  ]);
  return { general, safety: safety.filter((s) => !general.includes(s)) };
}
