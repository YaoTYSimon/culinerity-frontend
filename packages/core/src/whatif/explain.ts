import { phrase, sayPhrase, type Phrase, type TextLookup } from '../i18n/phrase';
import { stepDeltas } from './run';
import { WHATIF_TEXT as W } from './text';
import type { Baseline, BaselineField, Bp, Cents, Direction, Per, Recurring, Scenario, Step, WeekFigures, WhatIfResult } from './types';
import { deltaBp, formatCents, toWeeklyCents } from './units';

/**
 * Plain-words explanation of a what-if result. Fixed templates only: no generated text, no network.
 * Every number in a string is an input or a result; amounts go through formatCents of absolute values and
 * the sentence is chosen by sign. Sentences are `Phrase`s so the screen can show them in another language.
 */

type Ok = Extract<WhatIfResult, { status: 'ok' }>;

export type RowKey = 'income' | 'housing' | 'otherFixed' | 'oneOff' | 'food' | 'leftAfterCosts' | 'leftAfterFood';

export interface ExplanationRow {
  key: RowKey;
  label: string;
  before: Cents | null;
  after: Cents | null;
  change: Cents | null;
}

export interface Explanation {
  headline: string;
  rows: ExplanationRow[];
  how: string[];
  assumed: string[];
  unknown: string[];
  shortfall: boolean;
}

/** The same explanation with its sentences still open to translation. */
export interface ExplanationPhrases {
  headline: Phrase;
  rows: ExplanationRow[];
  how: Phrase[];
  assumed: Phrase[];
  unknown: Phrase[];
  shortfall: boolean;
}

export const ROW_KEYS: readonly RowKey[] = ['income', 'housing', 'otherFixed', 'oneOff', 'food', 'leftAfterCosts', 'leftAfterFood'];

const LABELS: Record<RowKey, string> = {
  income: 'Income',
  housing: 'Rent or housing',
  otherFixed: 'Other regular costs',
  oneOff: 'One-off bills',
  food: 'Food budget',
  leftAfterCosts: 'Left after costs',
  leftAfterFood: 'Left after food',
};

/** The plain-words name of each key line, shared with the compare table. */
export const ROW_LABELS: Record<RowKey, string> = LABELS;

const money = (c: Cents): string => formatCents(Math.abs(c));
/** Amount left: money(c) when there is some, "short by $X" when costs are more than income. */
const leftOrShort = (c: Cents): string | Phrase => (c < 0 ? phrase(W.shortBy, { amount: money(c) }) : money(c));
const pct = (bp: Bp): string => `${bp / 100}%`;
const num = (n: number): string => String(n);
const joined = (...parts: Phrase[]): Phrase => ({ parts });

/** The week the figures are shown for: the first one the change touches. */
export function focusFigures(r: Ok): WeekFigures {
  return r.weeks[r.firstAffectedWeek - 1];
}

const PER_LABEL: Record<Per, Phrase> = { week: phrase(W.aWeek), fortnight: phrase(W.aFortnight), month: phrase(W.aMonth) };
const EVERY: Record<1 | 2 | 4, Phrase> = { 1: phrase(W.aWeek), 2: phrase(W.everySecondWeek), 4: phrase(W.everyFourthWeek) };
const inWeek = (week: number): Phrase => phrase(W.inWeek, { week });

// ---- Names ----

const everyShort = (n: 1 | 2 | 4): Phrase => (n === 1 ? phrase(W.aWeek) : phrase(W.everyNWeeks, { n }));

function stepName(s: Step): Phrase {
  const up = 'direction' in s && s.direction === 'up';
  switch (s.kind) {
    case 'lose-work': {
      const template = s.unit === 'shifts' ? (s.count === 1 ? W.nameShift : W.nameShifts) : s.count === 1 ? W.nameHour : W.nameHours;
      return phrase(template, { count: num(s.count), every: everyShort(s.everyWeeks) });
    }
    case 'pay-change':
      return phrase(up ? W.namePayUp : W.namePayDown, { pct: pct(s.bp) });
    case 'payment-change':
      return phrase(up ? W.namePaymentUp : W.namePaymentDown, { amount: money(s.amount.cents), per: PER_LABEL[s.amount.per] });
    case 'one-off-bill':
      return phrase(W.nameBill, { amount: money(s.cents), week: s.week });
    case 'rent-change':
      return s.by.mode === 'percent'
        ? phrase(up ? W.nameRentUp : W.nameRentDown, { amount: pct(s.by.bp) })
        : phrase(up ? W.nameRentPerUp : W.nameRentPerDown, { amount: money(s.by.amount.cents), per: PER_LABEL[s.by.amount.per] });
    case 'food-price-change':
      return phrase(up ? W.nameFoodUp : W.nameFoodDown, { pct: pct(s.bp) });
  }
}

const NAME_MAX = 40;

/** Default name for a saved what-if, at most 40 characters. */
export function DESCRIBE_NAME(scenario: Scenario, lookup?: TextLookup): string {
  const say = (p: Phrase) => sayPhrase(p, lookup);
  const name = scenario.kind === 'combined' ? scenario.steps.map((s) => say(stepName(s))).join(' + ') : say(stepName(scenario));
  const fitted = name.length <= NAME_MAX ? name : scenario.kind === 'combined' ? say(phrase(W.nameCombined, { count: scenario.steps.length })) : name;
  return fitted.slice(0, NAME_MAX);
}

// ---- Steps ----

const stepsOf = (s: Scenario): Step[] => (s.kind === 'combined' ? s.steps : [s]);
const weekly = (r: Recurring): Cents => toWeeklyCents(r);

/** "a week", "every second week" or "in week 3", from which of the four weeks a delta lands in. */
function timing(deltas: number[]): { when: Phrase; total: Cents; amount: Cents; many: boolean } | null {
  const hit = deltas.map((d, i) => (d !== 0 ? i : -1)).filter((i) => i >= 0);
  if (hit.length === 0) return null;
  const when = hit.length === 4 ? phrase(W.aWeek) : hit.length === 2 ? phrase(W.everySecondWeek) : inWeek(hit[0] + 1);
  return { when, total: deltas.reduce((a, d) => a + Math.abs(d), 0), amount: deltas[hit[0]], many: hit.length > 1 };
}

/** The stated effect of one step on the person's numbers, as a sentence; empty if it moves nothing. */
function effectSentences(s: Step, b: Baseline): Phrase[] {
  const d = stepDeltas(s, b);
  const out: Phrase[] = [];
  /** `once` and `repeat` are [up, down]; a change that lands more than once also gives its four-week total. */
  const add = (t: ReturnType<typeof timing>, once: [string, string], repeat: [string, string]) => {
    if (!t) return;
    const template = (t.many ? repeat : once)[t.amount > 0 ? 0 : 1];
    out.push(phrase(template, { amount: money(t.amount), when: t.when, ...(t.many ? { total: money(t.total) } : {}) }));
  };
  add(timing(d.income), [W.incomeUp, W.incomeDown], [W.incomeUpTotal, W.incomeDownTotal]);
  add(timing(d.housing), [W.rentUp, W.rentDown], [W.rentUpTotal, W.rentDownTotal]);
  add(timing(d.food), [W.foodMore, W.foodLess], [W.foodMoreTotal, W.foodLessTotal]);
  const one = timing(d.oneOff);
  if (one) out.push(phrase(W.billLands, { amount: money(one.amount), week: d.oneOff.findIndex((x) => x !== 0) + 1 }));
  return out;
}

function howLines(s: Step, b: Baseline): Phrase[] {
  const up = 'direction' in s && s.direction === 'up';
  switch (s.kind) {
    case 'lose-work': {
      const lost = stepDeltas(s, b).income.find((x) => x !== 0) ?? 0;
      const template = s.unit === 'shifts' ? (s.count === 1 ? W.toldShift : W.toldShifts) : s.count === 1 ? W.toldHour : W.toldHours;
      return [phrase(template, { count: num(s.count), every: EVERY[s.everyWeeks], pay: money(s.payPerUnit), lost: money(lost), where: phrase(s.everyWeeks === 1 ? W.eachWeek : W.inThoseWeeks) })];
    }
    case 'pay-change': {
      const base = b.incomeWeekly ?? 0;
      const delta = deltaBp(base, s.bp);
      const next = Math.max(0, up ? base + delta : base - delta);
      return [phrase(up ? W.toldPayUp : W.toldPayDown, { pct: pct(s.bp), base: money(base), delta: money(delta), next: money(next) })];
    }
    case 'payment-change': {
      const wk = weekly(s.amount);
      const told = phrase(up ? W.toldPaymentUp : W.toldPaymentDown, { amount: money(s.amount.cents), per: PER_LABEL[s.amount.per] });
      const conv = s.amount.per !== 'week';
      if (b.incomeWeekly === undefined) return [conv ? joined(told, phrase(W.weeklyIs, { weekly: money(wk) })) : told];
      const next = Math.max(0, up ? b.incomeWeekly + wk : b.incomeWeekly - wk);
      return [joined(told, conv ? phrase(W.weeklyIsSoIncome, { weekly: money(wk), next: money(next) }) : phrase(W.soIncome, { next: money(next) }))];
    }
    case 'one-off-bill':
      return [phrase(W.toldBill, { amount: money(s.cents), week: s.week })];
    case 'rent-change': {
      if (s.by.mode === 'percent') {
        const base = b.housingWeekly ?? 0;
        const delta = deltaBp(base, s.by.bp);
        const next = up ? base + delta : base - delta;
        return [phrase(W.toldRentPct, { base: money(base), pct: pct(s.by.bp), delta: money(delta), next: money(next) })];
      }
      const wk = weekly(s.by.amount);
      const told = [phrase(up ? W.toldRentUp : W.toldRentDown, { amount: money(s.by.amount.cents), per: PER_LABEL[s.by.amount.per] })];
      if (s.by.amount.per !== 'week') told.push(phrase(W.weeklyIs, { weekly: money(wk) }));
      if (b.housingWeekly !== undefined) {
        const next = Math.max(0, up ? b.housingWeekly + wk : b.housingWeekly - wk);
        told.push(phrase(W.yourRentWouldBe, { rent: money(b.housingWeekly), next: money(next) }));
      }
      return [joined(...told)];
    }
    case 'food-price-change': {
      const base = b.foodBudgetWeekly ?? 0;
      const delta = deltaBp(base, s.bp);
      const next = up ? base + delta : base - delta;
      return [phrase(up ? W.toldFoodUp : W.toldFoodDown, { pct: pct(s.bp), base: money(base), delta: money(delta), next: money(next) })];
    }
  }
}

// ---- Headline ----

/** "each week" if the figure is the same after the change in all four weeks, else the first week it differs. */
function whenOf(r: Ok, key: 'leftAfterCosts' | 'leftAfterFood'): { when: Phrase; index: number } {
  const first = r.weeks.findIndex((w) => w[key] !== r.before[key]);
  if (first < 0) return { when: phrase(W.eachWeek), index: r.firstAffectedWeek - 1 };
  const same = first === 0 && r.weeks.every((w) => w[key] === r.weeks[0][key]);
  return { when: same ? phrase(W.eachWeek) : inWeek(first + 1), index: first };
}

function headline(r: Ok, steps: Step[], b: Baseline): Phrase {
  const effects = steps.flatMap((s) => effectSentences(s, b));
  const left = r.before.leftAfterCosts;
  if (left === null) return effects.length > 0 ? joined(...effects) : phrase(W.noMove);

  const at = whenOf(r, 'leftAfterCosts');
  const w = r.weeks[at.index];
  const after = w.leftAfterCosts as Cents;

  if (after === left && after <= 0) {
    return after < 0 ? phrase(W.stillOver, { amount: money(after), when: at.when }) : phrase(W.stillAll, { when: at.when });
  }
  if (after < 0) return phrase(W.wouldOver, { amount: money(after), when: at.when });
  if (after === 0) return phrase(W.wouldAll, { when: at.when });
  const d = after - left;
  if (d !== 0) return phrase(d < 0 ? W.haveLess : W.haveMore, { amount: money(d), when: at.when, after: money(after), before: leftOrShort(left) });

  const food = r.before.leftAfterFood;
  const atFood = whenOf(r, 'leftAfterFood');
  const wf = r.weeks[atFood.index].leftAfterFood;
  if (food !== null && wf !== null && wf !== food) {
    const df = wf - food;
    return phrase(df < 0 ? W.haveLessFood : W.haveMoreFood, { amount: money(df), when: atFood.when, after: money(wf), before: money(food) });
  }
  if (effects.length === 0) return phrase(W.noMoveLeft, { amount: money(left) });
  return phrase(W.sameLeft, { amount: money(left) });
}

// ---- Lists ----

const FLOOR: Record<Ok['clamped'][number], string> = { housing: W.rentFloor, food: W.foodFloor, income: W.incomeFloor };

function worked(r: Ok, steps: Step[], b: Baseline): Phrase[] {
  const out = steps.flatMap((s) => howLines(s, b));
  for (const c of r.clamped) out.push(phrase(FLOOR[c]));
  if (r.before.leftAfterCosts === null) return out;
  const oneOff = steps.some((s) => s.kind === 'one-off-bill');
  out.push(phrase(oneOff ? W.formulaBills : W.formula));
  const { change4, before4, after4 } = r;
  if (change4.leftAfterCosts !== null && before4.leftAfterCosts !== null && after4.leftAfterCosts !== null) {
    const c = change4.leftAfterCosts;
    out.push(
      c === 0
        ? phrase(after4.leftAfterCosts < 0 ? W.fourShort : W.fourSame, { amount: money(after4.leftAfterCosts) })
        : phrase(c < 0 ? W.fourLess : W.fourMore, { amount: money(c), after: leftOrShort(after4.leftAfterCosts), before: leftOrShort(before4.leftAfterCosts) }),
    );
  }
  const days = focusFigures(r).foodDays;
  if (days !== null) out.push(phrase(W.foodDays, { days }));
  return out;
}

function assumptions(steps: Step[], hasIncome: boolean): Phrase[] {
  const out: string[] = [W.elseSame];
  if (steps.some((s) => s.kind === 'lose-work')) out.push(W.lostPaid);
  if (steps.some((s) => s.kind === 'pay-change' || s.kind === 'food-price-change' || (s.kind === 'rent-change' && s.by.mode === 'percent'))) {
    out.push(W.pctFromToday);
  }
  out.push(W.weeksRun);
  if (hasIncome) out.push(W.paidFirst);
  return out.map((en) => phrase(en));
}

function unknowns(steps: Step[], b: Baseline): Phrase[] {
  const out: string[] = [W.unknownOther];
  const has = (f: BaselineField) => b[f] !== undefined;
  const hasIncome = has('incomeWeekly');
  if (!hasIncome) out.push(W.noIncome);
  if (!has('housingWeekly')) {
    const rentStep = steps.some((s) => s.kind === 'rent-change');
    out.push(rentStep ? W.noRentChange : hasIncome ? W.noHousingZero : W.noHousing);
  }
  if (!has('otherFixedWeekly')) out.push(hasIncome ? W.noOtherZero : W.noOther);
  if (!has('foodBudgetWeekly')) out.push(W.noFood);
  return out.map((en) => phrase(en));
}

export function explainPhrases(result: Ok, scenario: Scenario, baseline: Baseline): ExplanationPhrases {
  const steps = stepsOf(scenario);
  const w = focusFigures(result);
  const row = (key: RowKey): ExplanationRow => {
    const before = key === 'oneOff' ? result.before.oneOff : result.before[key];
    const after = w[key];
    return { key, label: LABELS[key], before, after, change: after === null ? null : after - (before ?? 0) };
  };
  return {
    headline: headline(result, steps, baseline),
    rows: ROW_KEYS.map(row),
    how: worked(result, steps, baseline),
    assumed: assumptions(steps, baseline.incomeWeekly !== undefined),
    unknown: unknowns(steps, baseline),
    shortfall: result.weeks.some((x) => (x.leftAfterCosts ?? 0) < 0 || (x.leftAfterFood ?? 0) < 0),
  };
}

/** The explanation in English. */
export function explain(result: Ok, scenario: Scenario, baseline: Baseline): Explanation {
  const e = explainPhrases(result, scenario, baseline);
  const say = (p: Phrase) => sayPhrase(p);
  return { ...e, headline: say(e.headline), how: e.how.map(say), assumed: e.assumed.map(say), unknown: e.unknown.map(say) };
}
