import type { Ref } from 'react';
import { formatCents, type Baseline, type ExplanationPhrases, type Phrase, type ExplanationRow, type RowKey, type Scenario, type WhatIfResult } from '@culinerity/core';
import { useI18n, type TFunction } from '../i18n/I18nProvider';
import type { MessageKey } from '@culinerity/core';
import { dayText } from './AddSpend';
import { Disclosure } from './Disclosure';
import { WhatIfTable } from './WhatIfTable';
import { WhatIfPlates } from './WhatIfPlates';
import { WhatIfWeeks } from './WhatIfWeeks';
import { WhatIfContext } from './WhatIfContext';
import { WhatIfHelp } from './WhatIfHelp';
import { WithEnglish, Words } from './Words';
import { needsSentence, whatIfCopy } from './whatIfCopy';

type Help = Parameters<typeof WhatIfHelp>[0];

interface Props {
  scenario: Scenario;
  result: WhatIfResult;
  explanation: ExplanationPhrases | null;
  now: Date;
  headingRef: Ref<HTMLHeadingElement>;
  help: Help;
}

const LEFT_ROWS: RowKey[] = ['leftAfterCosts', 'leftAfterFood'];
const abs = (c: number): string => formatCents(Math.abs(c));

/** A figure as words: negative amounts left over read "short by", never a bare minus. */
function figure(t: TFunction, row: ExplanationRow, c: number | null): string {
  if (c === null) return t('wi.notKnown');
  return LEFT_ROWS.includes(row.key) && c < 0 ? t('wi.shortBy', { amount: abs(c) }) : formatCents(c);
}
const changeText = (t: TFunction, c: number | null): string => (c === null ? '' : c === 0 ? t('wi.noChange') : t(c < 0 ? 'wi.less' : 'wi.more', { amount: abs(c) }));

const shown = (r: ExplanationRow, hasBill: boolean): boolean =>
  (r.before !== null || r.after !== null) && (r.key !== 'oneOff' || hasBill);

function Table({ rows, weekStart }: { rows: ExplanationRow[]; weekStart: string }) {
  const { t } = useI18n();
  return (
    <WhatIfTable
      caption={t('wi.caption', { day: dayText(weekStart) })}
      headers={[null, t('wi.before'), t('wi.after'), t('wi.change')]}
      rows={rows.map((r) => ({
        key: r.key,
        label: t(`wi.row.${r.key}` as MessageKey),
        cells: [
          { label: t('wi.before'), text: r.before === null ? t('wi.notEntered') : figure(t, r, r.before) },
          { label: t('wi.after'), text: r.before === null ? t('wi.notKnown') : figure(t, r, r.after) },
          { label: t('wi.change'), text: changeText(t, r.change) },
        ],
      }))}
    />
  );
}

/** The explanation sentences: built by core as templates, so they can be shown in another language. */
function List({ items }: { items: Phrase[] }) {
  return <ul className="grid list-disc gap-1 ps-5 text-base text-pretty">{items.map((p, i) => <li key={i}><Words of={p} /></li>)}</ul>;
}

/** The answer: headline, before and after, how it was worked out, context and help. Help comes first when the sums fall short. */
export function WhatIfResults({ scenario, result, explanation, now, headingRef, help }: Props) {
  const { t, language } = useI18n();
  const WHATIF_COPY = whatIfCopy(t, language.tag);
  const rentPercent = (s: Scenario) => (s.kind === 'combined' ? s.steps : [s]).some((x) => x.kind === 'rent-change' && x.by.mode === 'percent');
  const hasBill = (scenario.kind === 'combined' ? scenario.steps : [scenario]).some((x) => x.kind === 'one-off-bill');
  return (
    <section aria-labelledby="whatif-results" className="grid gap-4">
      <h2 id="whatif-results" ref={headingRef} tabIndex={-1} className="font-display text-[24px] outline-none">{WHATIF_COPY.resultsHeading}</h2>
      {result.status === 'needs' && <p className="text-base text-pretty">{needsSentence(result.missing, rentPercent(scenario) && result.missing.includes('housingWeekly'), t, language.tag)}</p>}
      {result.status === 'invalid' && <p className="text-base text-pretty">{WHATIF_COPY.invalidForm}</p>}
      {result.status === 'ok' && explanation && (
        <>
          <WithEnglish>
            <p className="text-lg font-semibold text-pretty"><Words of={explanation.headline} /></p>
          </WithEnglish>
          <WhatIfPlates beforeDays={result.before.foodDays} afterDays={result.weeks[result.firstAffectedWeek - 1].foodDays} />
          {explanation.shortfall && (
            <div className="grid gap-2">
              <p className="text-base text-pretty">{WHATIF_COPY.shortfall}</p>
              <WhatIfHelp {...help} />
            </div>
          )}
          <Table rows={explanation.rows.filter((r) => shown(r, hasBill))} weekStart={result.weekStarts[result.firstAffectedWeek - 1]} />
          <WhatIfWeeks result={result} />
          {result.before.leftAfterCosts === null && <p className="text-base text-pretty">{WHATIF_COPY.addIncome}</p>}
          <WithEnglish>
            <div className="grid gap-2">
              <h3 className="text-lg font-semibold">{WHATIF_COPY.howHeading}</h3>
              <List items={explanation.how} />
            </div>
            <Disclosure summary={WHATIF_COPY.assumedHeading}><div className="pb-2"><List items={explanation.assumed} /></div></Disclosure>
            <Disclosure summary={WHATIF_COPY.unknownHeading}><div className="pb-2"><List items={explanation.unknown} /></div></Disclosure>
          </WithEnglish>
          <WhatIfContext scenario={scenario} now={now} />
          {!explanation.shortfall && (
            <div className="grid gap-2">
              <h3 className="text-lg font-semibold">{WHATIF_COPY.helpHeading}</h3>
              <WhatIfHelp {...help} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
