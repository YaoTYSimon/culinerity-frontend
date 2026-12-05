import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { formatCents, paydayOptions, parsePaydayDays, parsePaydayMoney, perDayCents, planPayday, type PlanOption, type Profile } from '@culinerity/core';
import { useFoodName, useT } from '../i18n/I18nProvider';
import { useServices } from '../services/ServicesContext';
import { Disclosure } from './Disclosure';
import { FocusHeading } from './FocusHeading';
import { PageHeader } from './PageHeader';
import { PaydayPlate } from './PaydayPlate';
import { PillButton } from './PillButton';
import { RoundPhoto } from './RoundPhoto';
import { TextField } from './WhatIfFields';

interface Props {
  profile: Profile;
  onChange: (next: Profile) => void;
  onOpenSupport: () => void;
}

/** Most rows shown per group, cheapest first. */
const SHOWN = 6;
/** At this many a day (core's cap) the "up to" note adds nothing, so only tighter plans say it. */
const MANY = 3;

type Ran = { days: number; cents: number };

/** Days until pay and money left, split by the day, with the sample-priced swaps and meals that fit. All sums run on this device. */
export function PaydayView({ profile, onChange, onOpenSupport }: Props) {
  const t = useT();
  const foodName = useFoodName();
  const services = useServices();
  const last = profile.paydayLast;
  const [daysText, setDaysText] = useState(last ? String(last.days) : '');
  const [moneyText, setMoneyText] = useState(last ? String(last.dollars) : '');
  const [errors, setErrors] = useState<{ days?: string; money?: string }>({});
  const [ran, setRan] = useState<Ran | null>(null);
  const [options, setOptions] = useState<PlanOption[] | null>(null);
  const [status, setStatus] = useState('');
  const [pressed, setPressed] = useState(0);
  const [refused, setRefused] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // The swaps and meals are gathered on this device once the person asks for a plan, and again if their food rules change.
  const wanted = ran !== null;
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    setOptions(null);
    paydayOptions(services, profile).then((o) => live && setOptions(o), () => live && setOptions([]));
    return () => { live = false; };
  }, [wanted, services, profile.foodProfile]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pressed > 0) heading.current?.focus();
  }, [pressed, options]);
  useEffect(() => {
    if (refused > 0) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [refused]);

  const plan = useMemo(() => (ran && options ? planPayday(ran, options) : null), [ran, options]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const days = parsePaydayDays(daysText);
    const cents = parsePaydayMoney(moneyText);
    const next = { days: days === null ? t('payday.daysError') : undefined, money: cents === null ? t('payday.moneyError') : undefined };
    setErrors(next);
    if (days === null || cents === null) {
      setRefused((n) => n + 1);
      return;
    }
    setRan({ days, cents });
    setPressed((n) => n + 1);
    setStatus(`${formatCents(perDayCents(cents, days))} ${t('payday.aDay')}`);
  };
  const remembered = last !== undefined && ran !== null && last.days === ran.days && Math.round(last.dollars * 100) === ran.cents;
  const remember = () => {
    if (!ran) return;
    onChange({ ...profile, paydayLast: { days: ran.days, dollars: ran.cents / 100 } });
    setStatus(t('payday.remembered'));
  };
  const forget = () => {
    const { paydayLast: _gone, ...rest } = profile;
    onChange(rest);
    setStatus(t('payday.forgotten'));
  };

  const amount = plan ? formatCents(plan.perDay) : '';
  const row = (o: PlanOption & { perDay: number }) => (
    <li key={o.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 py-1.5">
      <RoundPhoto itemId={o.id} size={48} />
      <div className="grid min-w-0">
        <span className="text-base font-semibold text-pretty [overflow-wrap:anywhere]">{foodName(o.id, o.name)}</span>
        <span className="text-sm text-muted">
          {t('payday.each', { price: formatCents(o.costCents) })}
          {o.perDay < MANY && ` · ${t('payday.upTo', { n: o.perDay })}`}
        </span>
      </div>
    </li>
  );
  const group = (kind: 'swap' | 'meal', title: string) => {
    const rows = plan?.fits.filter((f) => f.kind === kind).slice(0, SHOWN) ?? [];
    return rows.length === 0 ? null : (
      <section aria-labelledby={`payday-${kind}`} className="grid gap-1">
        <h3 id={`payday-${kind}`} className="font-display text-xl">{title}</h3>
        <ul className="grid">{rows.map(row)}</ul>
      </section>
    );
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-2">
      <PageHeader photo="budget-harvest">
        <FocusHeading>{t('payday.title')}</FocusHeading>
        <p className="text-base text-pretty text-muted">{t('payday.intro')}</p>
      </PageHeader>

      <form ref={form} onSubmit={submit} noValidate className="grid gap-4">
        <TextField label={t('payday.days')} hint={t('payday.daysHint')} value={daysText} error={errors.days} onChange={(v) => { setDaysText(v); setErrors((e) => ({ ...e, days: undefined })); }} />
        <TextField label={t('payday.money')} hint={t('payday.moneyHint')} value={moneyText} error={errors.money} onChange={(v) => { setMoneyText(v); setErrors((e) => ({ ...e, money: undefined })); }} />
        <PillButton type="submit" className="justify-self-start">{t('payday.show')}</PillButton>
      </form>

      <div role="status" className="sr-only">{status}</div>

      {ran && options === null && <p className="text-base text-muted">{t('payday.loading')}</p>}

      {ran && plan && (
        <section className="grid justify-items-start gap-5">
          <PaydayPlate
            days={ran.days}
            amount={amount}
            unit={t('payday.aDay')}
            label={t('payday.plateLabel', { amount, days: ran.days, total: formatCents(ran.cents) })}
          />
          {plan.spareCents > 0 && <p className="text-sm text-muted">{t('payday.spare', { amount: formatCents(plan.spareCents) })}</p>}

          {plan.status === 'ok' && (
            <>
              <h2 ref={heading} tabIndex={-1} className="font-display text-[24px] text-balance outline-none">{t('payday.fitsHeading', { amount })}</h2>
              {group('swap', t('payday.swaps'))}
              {group('meal', t('payday.meals'))}
            </>
          )}
          {plan.status === 'short' && (
            <div className="grid justify-items-start gap-3">
              <h2 ref={heading} tabIndex={-1} className="font-display text-[24px] text-balance outline-none">{t('payday.shortTitle')}</h2>
              <p className="text-base text-pretty">{t('payday.short', { amount })}</p>
              <PillButton onClick={onOpenSupport}>{t('payday.shortLink')}</PillButton>
            </div>
          )}
          {plan.status === 'empty' && <p className="text-base text-pretty">{t('payday.empty')}</p>}

          <Disclosure summary={t('payday.how')} className="w-full">
            <div className="grid gap-2 pb-2 pt-1 text-sm text-pretty text-muted">
              <p>{t('payday.howBody', { total: formatCents(ran.cents), days: ran.days, amount })}</p>
              <p>{t('payday.local')}</p>
            </div>
          </Disclosure>

          {remembered ? (
            <PillButton variant="surface" onClick={forget}>{t('payday.forget')}</PillButton>
          ) : (
            <PillButton variant="surface" onClick={remember}>{t('payday.remember')}</PillButton>
          )}
          {remembered && <p className="text-sm text-muted">{t('payday.remembered')}</p>}
        </section>
      )}

      {last && !ran && <PillButton variant="text" className="justify-self-start" onClick={forget}>{t('payday.forget')}</PillButton>}

      <p className="text-sm text-pretty text-muted">{t('payday.safety')}</p>
    </div>
  );
}
