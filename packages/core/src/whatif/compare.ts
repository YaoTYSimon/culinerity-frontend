import { phrase, sayPhrase, type Phrase } from '../i18n/phrase';
import { focusFigures, ROW_KEYS, type RowKey } from './explain';
import { WHATIF_TEXT as W } from './text';
import type { Cents, WhatIfResult } from './types';
import { formatCents } from './units';

type Ok = Extract<WhatIfResult, { status: 'ok' }>;

export interface ComparisonRow {
  key: RowKey;
  a: Cents | null;
  b: Cents | null;
  diff: Cents | null;
  sentence: string | null;
  /** `sentence`, still open to translation. */
  say: Phrase | null;
}

export interface Comparison {
  rows: ComparisonRow[];
  foodDays: { a: number | null; b: number | null };
  sentence: string;
  say: Phrase;
}

/** Which key lines get a sentence: [a week less, a week more, less, more]. */
const SENTENCES: Partial<Record<RowKey, [string, string, string, string]>> = {
  leftAfterCosts: [W.secondWeekLess, W.secondWeekMore, W.secondLess, W.secondMore],
  leftAfterFood: [W.secondWeekLessFood, W.secondWeekMoreFood, W.secondLessFood, W.secondMoreFood],
};

/**
 * "a week" only when the second differs from the first by this same amount in all four weeks; otherwise the
 * period is named: the shared first affected week, or the first week each change touches when they differ.
 */
function sentence(diff: Cents, forms: [string, string, string, string], when: 'weekly' | number | null): Phrase {
  if (diff === 0) return phrase(W.bothSame);
  const amount = formatCents(Math.abs(diff));
  const more = diff < 0 ? 0 : 1;
  if (when === 'weekly') return phrase(forms[more], { amount });
  return phrase(forms[2 + more], { amount, where: when === null ? phrase(W.inFirstTouched) : phrase(W.inWeek, { week: when }) });
}

function period(a: Ok, b: Ok, key: 'leftAfterCosts' | 'leftAfterFood', diff: Cents): 'weekly' | number | null {
  const recurs = a.weeks.every((wa, i) => {
    const x = wa[key];
    const y = b.weeks[i][key];
    return x !== null && y !== null && y - x === diff;
  });
  if (recurs) return 'weekly';
  return a.firstAffectedWeek === b.firstAffectedWeek ? a.firstAffectedWeek : null;
}

/** Two results run against today's numbers, line by line, in each one's first affected week. */
export function compare(a: Ok, b: Ok): Comparison {
  const fa = focusFigures(a);
  const fb = focusFigures(b);
  const rows = ROW_KEYS.map((key): ComparisonRow => {
    const va = fa[key];
    const vb = fb[key];
    const diff = va === null || vb === null ? null : vb - va;
    const forms = SENTENCES[key];
    const say = diff === null || !forms ? null : sentence(diff, forms, period(a, b, key as 'leftAfterCosts' | 'leftAfterFood', diff));
    return { key, a: va, b: vb, diff, sentence: say && sayPhrase(say), say };
  });
  const say = rows.find((r) => r.key === 'leftAfterCosts')?.say ?? rows.find((r) => r.key === 'leftAfterFood')?.say ?? phrase(W.needIncome);
  return { rows, foodDays: { a: fa.foodDays, b: fb.foodDays }, sentence: sayPhrase(say), say };
}
