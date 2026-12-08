import { benchmarkData } from './generated/benchmarks.generated';
import type { BenchmarkData, BenchmarkSource, Indicator, IndicatorGroup, Verification } from './types';

const OLDER_THAN_YEARS = 5;

const VERIFICATION_LABELS: Record<Verification, string> = {
  primary: 'Read from the source itself',
  secondary: 'Read from a published report that cites it',
  press: 'Press report only (not checked against the study)',
};

/** The unit as shown beside the figure: the "$" or "%" is written on the number itself. */
export function unitText(i: Indicator): string {
  if (i.display) return i.unit.replace(/^%\s*/, '');
  if (i.unit.startsWith('AUD')) return i.unit.slice('AUD'.length).trim();
  return i.unit.startsWith('%') ? i.unit.slice(1).trim() : i.unit;
}

export const PERIOD_NOT_STATED = 'Period not stated';

/** The period as a sentence: capitalised, and "Period not stated" when the source gives none. */
export function periodText(i: Indicator): string {
  return /^not stated/i.test(i.period) ? PERIOD_NOT_STATED : i.period.charAt(0).toUpperCase() + i.period.slice(1);
}

export function verificationLabel(v: Verification): string {
  return VERIFICATION_LABELS[v];
}

/** True when a figure is flagged dated or its reference year is more than five years before `now`. */
export function isOlderData(i: Indicator, now: Date): boolean {
  return i.dated === true || (i.year !== undefined && now.getFullYear() - i.year > OLDER_THAN_YEARS);
}

/** Callers get their own copy, so they cannot change the shared dataset. */
function copy<T>(v: T): T {
  return structuredClone(v);
}

/** Reads the generated, sourced dataset. Static: no runtime requests. */
export class StaticBenchmarkSource implements BenchmarkSource {
  constructor(private readonly data: BenchmarkData = benchmarkData) {}

  indicators(group?: IndicatorGroup) {
    return this.data.indicators.filter((i) => !group || i.group === group).map(copy);
  }
  areas() {
    return copy(this.data.areas);
  }
  interventions() {
    return copy(this.data.interventions);
  }
  sources() {
    return copy(this.data.sources);
  }
  updated() {
    return this.data.generatedAt;
  }
  caveats() {
    return copy(this.data.caveats);
  }
  notFound(group?: IndicatorGroup) {
    return this.data.notFound.filter((n) => !group || n.group === group).map((n) => n.text);
  }
}
