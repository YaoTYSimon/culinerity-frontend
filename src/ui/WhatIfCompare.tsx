import { compare, formatCents, runWhatIf, type MessageKey, type Baseline, type Cents, type RowKey, type SavedWhatIf, type Scenario } from '@culinerity/core';
import { useI18n, type TFunction } from '../i18n/I18nProvider';
import { PillRadio, type Option } from './WhatIfFields';
import { WhatIfTable } from './WhatIfTable';
import { needsSentence, whatIfCopy } from './whatIfCopy';
import { WithEnglish, Words } from './Words';

type Pick = SavedWhatIf | 'draft';

interface Props {
  a: Pick;
  b: Pick;
  baseline: Baseline;
  now: Date;
  /** The change just tried, used when either side is 'draft'. */
  draft?: { scenario: Scenario; name: string } | null;
}

const LEFT: RowKey[] = ['leftAfterCosts', 'leftAfterFood'];
const abs = (c: Cents): string => formatCents(Math.abs(c));

function figure(t: TFunction, key: RowKey, c: Cents | null): string {
  if (c === null) return t('wi.notKnown');
  return LEFT.includes(key) && c < 0 ? t('wi.shortBy', { amount: abs(c) }) : formatCents(c);
}
const diffText = (t: TFunction, c: Cents | null): string => (c === null ? '' : c === 0 ? t('wi.same') : t(c < 0 ? 'wi.less' : 'wi.more', { amount: abs(c) }));

function resolve(p: Pick, draft: Props['draft']): { scenario: Scenario; name: string } | null {
  if (p === 'draft') return draft ?? null;
  return { scenario: p.scenario, name: p.name };
}

/**
 * Two changes, each worked out with today's numbers, line by line.
 */
export function WhatIfCompare({ a, b, baseline, now, draft }: Props) {
  const { t, language } = useI18n();
  const WHATIF_COPY = whatIfCopy(t, language.tag);
  const ra = resolve(a, draft);
  const rb = resolve(b, draft);
  if (!ra || !rb) return null;
  const results = [ra, rb].map((x) => ({ ...x, result: runWhatIf(baseline, x.scenario, now) }));
  const problems = results.flatMap((x) => {
    if (x.result.status === 'needs') return [WHATIF_COPY.compareNeeds(x.name, needsSentence(x.result.missing, false, t, language.tag))];
    if (x.result.status === 'invalid') return [WHATIF_COPY.compareNeeds(x.name, WHATIF_COPY.invalidForm)];
    return [];
  });
  const [x, y] = results;
  if (problems.length > 0 || x.result.status !== 'ok' || y.result.status !== 'ok') {
    return <section aria-labelledby="whatif-compare" className="grid gap-3">
      <h3 id="whatif-compare" className="text-lg font-semibold">{WHATIF_COPY.compareResultHeading}</h3>
      {problems.map((p) => <p key={p} className="text-base text-pretty">{p}</p>)}
    </section>;
  }
  const c = compare(x.result, y.result);
  const rows = c.rows.filter((r) => (r.a !== null || r.b !== null) && (r.key !== 'oneOff' || r.a !== 0 || r.b !== 0));
  return (
    <section aria-labelledby="whatif-compare" className="grid gap-3">
      <h3 id="whatif-compare" className="text-lg font-semibold">{WHATIF_COPY.compareResultHeading}</h3>
      <WithEnglish>
        <p className="text-lg font-semibold text-pretty"><Words of={c.say} /></p>
      </WithEnglish>
      <p className="text-base text-pretty break-words">{t('wi.compareNames', { a: x.name, b: y.name })}</p>
      <WhatIfTable
        caption={WHATIF_COPY.compareCaption}
        headers={[WHATIF_COPY.compareLine, WHATIF_COPY.compareFirst, WHATIF_COPY.compareSecond, WHATIF_COPY.compareDifference]}
        rows={rows.map((r) => ({
          key: r.key,
          label: t(`wi.row.${r.key}` as MessageKey),
          cells: [
            { label: WHATIF_COPY.compareFirst, text: figure(t, r.key, r.a) },
            { label: WHATIF_COPY.compareSecond, text: figure(t, r.key, r.b) },
            { label: WHATIF_COPY.compareDifference, text: diffText(t, r.diff) },
          ],
        }))}
      />
    </section>
  );
}

/** Choose the two to compare: the saved ones, and the change just tried. */
export function ComparePicker({ options, first, second, onFirst, onSecond }: {
  options: Option<string>[]; first: string | null; second: string | null; onFirst: (v: string) => void; onSecond: (v: string) => void;
}) {
  const { t, language } = useI18n();
  const WHATIF_COPY = whatIfCopy(t, language.tag);
  return (
    <div className="grid gap-4">
      <p className="text-base text-pretty text-muted">{WHATIF_COPY.compareIntro}</p>
      <div className="grid gap-2">
        <span aria-hidden="true" className="text-sm text-muted">{WHATIF_COPY.compareFirst}</span>
        <PillRadio name={WHATIF_COPY.compareFirst} options={options} value={first} onChange={onFirst} />
      </div>
      <div className="grid gap-2">
        <span aria-hidden="true" className="text-sm text-muted">{WHATIF_COPY.compareSecond}</span>
        <PillRadio name={WHATIF_COPY.compareSecond} options={options} value={second} onChange={onSecond} />
      </div>
      {(first === null || second === null) && <p className="text-base text-pretty">{WHATIF_COPY.comparePick}</p>}
    </div>
  );
}
