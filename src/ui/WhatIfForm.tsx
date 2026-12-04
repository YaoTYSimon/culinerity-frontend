import type { ReactNode, Ref } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '@culinerity/core';
import { PillButton } from './PillButton';
import { PillRadio, TextField, TryRow, type Option } from './WhatIfFields';
import { kindLabel, STEP_KINDS, type Errors, type FieldKey, type Kind, type StepKind, type Values } from './whatIfDraft';
import { whatIfCopy } from './whatIfCopy';

interface Props {
  kind: Kind | null;
  picked: StepKind[];
  values: Values;
  errors: Errors;
  formError?: string;
  /** Wraps the kind pills so "Start again" can return focus to the first one. */
  kindRef: Ref<HTMLDivElement>;
  onKind: (k: Kind) => void;
  onPick: (k: StepKind) => void;
  onValue: (key: FieldKey, value: string) => void;
  onSubmit: () => void;
  onStartAgain: () => void;
}

type Tr = (key: string, params?: Record<string, string | number>) => string;
const opts = (tr: Tr, prefix: string, values: string[]): Option<string>[] => values.map((value) => ({ value, label: tr(`${prefix}.${value}`) }));

/** The inputs for one kind of change. */
function Block({ kind, v, errors, set, title }: { kind: StepKind; v: Values; errors: Errors; set: (k: FieldKey, value: string) => void; title?: string }) {
  const { t } = useI18n();
  const tr: Tr = (key, params) => t(`wi.${key}` as MessageKey, params);
  const DIRECTION: Option<string>[] = [{ value: 'up', label: tr('up') }, { value: 'down', label: tr('down') }];
  const PER = opts(tr, 'per', ['week', 'fortnight', 'month']);
  const PCT_HINT = tr('hint.percent');
  const MONEY_HINT = tr('hint.money');
  const radio = (key: FieldKey, name: string, options: Option<string>[]) => (
    <PillRadio name={name} options={options} value={v[key]} onChange={(next) => set(key, next)} />
  );
  const text = (key: FieldKey, label: string, hint: string) => (
    <TextField label={label} hint={hint} value={v[key]} error={errors[key]} onChange={(next) => set(key, next)} />
  );
  const tryRow = (key: FieldKey) => <TryRow label={tr('tryNumber')} onPick={(n) => set(key, n)} />;
  let body: ReactNode;
  switch (kind) {
    case 'lose-work': {
      const hours = v['lose.unit'] === 'hours';
      body = (
        <>
          {radio('lose.unit', tr('lose.unit'), opts(tr, 'unit', ['shifts', 'hours']))}
          {text('lose.count', tr(hours ? 'lose.countHours' : 'lose.countShifts'), tr('lose.countHint'))}
          {text('lose.pay', tr(hours ? 'lose.payHour' : 'lose.payShift'), tr('lose.payHint'))}
          {radio('lose.every', tr('lose.often'), opts(tr, 'every', ['1', '2', '4']))}
        </>
      );
      break;
    }
    case 'pay-change':
      body = <>{radio('pay.dir', tr('direction'), DIRECTION)}{text('pay.pct', tr('pay.pct'), PCT_HINT)}{tryRow('pay.pct')}</>;
      break;
    case 'food-price-change':
      body = <>{radio('food.dir', tr('direction'), DIRECTION)}{text('food.pct', tr('food.pct'), PCT_HINT)}{tryRow('food.pct')}</>;
      break;
    case 'payment-change':
      body = <>{radio('payment.dir', tr('direction'), DIRECTION)}{text('payment.amt', tr('payment.amt'), MONEY_HINT)}{radio('payment.per', tr('payment.per'), PER)}</>;
      break;
    case 'one-off-bill':
      body = <>{text('bill.amt', tr('bill.amt'), MONEY_HINT)}{radio('bill.week', tr('bill.week'), [1, 2, 3, 4].map((n) => ({ value: String(n), label: tr('weekN', { n }) })))}</>;
      break;
    case 'rent-change':
      body = (
        <>
          {radio('rent.dir', tr('direction'), DIRECTION)}
          {radio('rent.mode', tr('rent.by'), opts(tr, 'mode', ['percent', 'dollars']))}
          {v['rent.mode'] === 'dollars' ? (
            <>{text('rent.amt', tr('rent.amt'), MONEY_HINT)}{radio('rent.per', tr('rent.per'), PER)}</>
          ) : (
            <>{text('rent.pct', tr('rent.pct'), PCT_HINT)}{tryRow('rent.pct')}</>
          )}
        </>
      );
      break;
  }
  return (
    <fieldset className="grid min-w-0 gap-4">
      {title && <legend className="mb-3 font-display text-[20px]">{title}</legend>}
      {body}
    </fieldset>
  );
}

/** Pick a change, fill in its inputs, press the button. Nothing is worked out until the button is pressed. */
export function WhatIfForm({ kind, picked, values, errors, formError, kindRef, onKind, onPick, onValue, onSubmit, onStartAgain }: Props) {
  const { t, language } = useI18n();
  const WHATIF_COPY = whatIfCopy(t, language.tag);
  const KIND_OPTIONS: Option<Kind>[] = [...STEP_KINDS, 'combined' as const].map((k) => ({ value: k, label: kindLabel(t, k) }));
  const active: StepKind[] = kind === null ? [] : kind === 'combined' ? STEP_KINDS.filter((k) => picked.includes(k)) : [kind];
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
    >
      <h2 className="font-display text-[24px]">{WHATIF_COPY.pickHeading}</h2>
      <div ref={kindRef}>
        <PillRadio name={WHATIF_COPY.pickHeading} options={KIND_OPTIONS} value={kind} onChange={onKind} />
      </div>
      {kind === 'combined' && (
        <div role="group" aria-label={WHATIF_COPY.whichChanges} className="flex flex-wrap gap-2">
          {STEP_KINDS.map((k) => (
            <PillButton key={k} variant={picked.includes(k) ? 'primary' : 'surface'} aria-pressed={picked.includes(k)} onClick={() => onPick(k)}>
              {kindLabel(t, k)}
            </PillButton>
          ))}
        </div>
      )}
      {active.map((k) => (
        <Block key={k} kind={k} v={values} errors={errors} set={onValue} title={kind === 'combined' ? kindLabel(t, k) : undefined} />
      ))}
      {formError && <p className="text-base font-semibold text-pretty">{formError}</p>}
      {kind !== null && (
        <div className="flex flex-wrap items-center gap-3">
          <PillButton type="submit">{WHATIF_COPY.show}</PillButton>
          <PillButton variant="text" onClick={onStartAgain}>{WHATIF_COPY.startAgain}</PillButton>
        </div>
      )}
    </form>
  );
}
