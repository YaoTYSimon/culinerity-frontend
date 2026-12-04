import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DOMAINS, FIES_QUESTIONS, type MessageKey, type Answers, type DomainId, computeScore } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { photoUrl } from '../assets/photos';
import { ActionPill } from './ActionPill';
import { ACTION_ICONS, LevelIcon } from './destinationIcons';
import { PillButton } from './PillButton';
import { RoundPhoto } from './RoundPhoto';
import { SpeakButton } from './SpeakButton';
import { StepProgress } from './StepProgress';

interface Props {
  onComplete: (score: number) => void;
  onSkip: () => void;
}

const DOMAIN_IDS = Object.keys(DOMAINS) as DomainId[];

type Step =
  | { kind: 'fies'; index: number; key: MessageKey }
  | { kind: 'domain'; id: DomainId; index: number; key: MessageKey };

/**
 * FIES first, then each domain's items in order. Scoring stays in core; the wording is in the catalogue
 * (q.fies.N and q.B.N ...), and a test checks the English there is the core wording.
 */
const STEPS: Step[] = [
  ...FIES_QUESTIONS.map((_, index): Step => ({ kind: 'fies', index, key: `q.fies.${index}` as MessageKey })),
  ...DOMAIN_IDS.flatMap((id) => DOMAINS[id].map((_, index): Step => ({ kind: 'domain', id, index, key: `q.${id}.${index}` as MessageKey }))),
];
const TOTAL = STEPS.length;

const empty = (): Answers => ({
  fies: FIES_QUESTIONS.map(() => null),
  domains: Object.fromEntries(DOMAIN_IDS.map((id) => [id, DOMAINS[id].map(() => null)])) as Answers['domains'],
});

/** One answer: a large round icon first, the words after it. The chosen answer fills with the accent. */
function Pill({ label, icon, selected, onSelect }: { label: string; icon: ReactNode; selected: boolean; onSelect: () => void }) {
  return (
    <ActionPill tone={selected ? 'primary' : 'surface'} icon={icon} aria-pressed={selected} onClick={onSelect}>
      {label}
    </ActionPill>
  );
}

/** One question per screen. Answering moves on; Back keeps earlier answers selected. */
export function Questionnaire({ onComplete, onSkip }: Props) {
  const t = useT();
  const [answers, setAnswers] = useState<Answers>(empty);
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = STEPS[step];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const answered = (): number | boolean | null =>
    current.kind === 'fies' ? answers.fies[current.index] : answers.domains[current.id][current.index];

  function commit(next: Answers) {
    setAnswers(next);
    if (step < TOTAL - 1) {
      setStep(step + 1);
      return;
    }
    const score = computeScore(next);
    if (score !== null) onComplete(score);
  }

  const answerFies = (v: boolean) =>
    commit({ ...answers, fies: answers.fies.map((x, j) => (current.kind === 'fies' && j === current.index ? v : x)) });
  const answerDomain = (v: number) => {
    if (current.kind !== 'domain') return;
    const { id, index } = current;
    commit({ ...answers, domains: { ...answers.domains, [id]: answers.domains[id].map((x, j) => (j === index ? v : x)) } });
  };

  const value = answered();

  return (
    <section className="flex min-h-[calc(100svh-9rem)] flex-col text-ink" aria-label={t('checkin.label')}>
      <StepProgress label={t('checkin.progress')} noun={t('checkin.noun')} step={step + 1} total={TOTAL} />
      <div role="status" aria-live="polite" className="sr-only">
        {t('checkin.question', { step: step + 1, total: TOTAL })}: {t(current.key)}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <SpeakButton text={t(current.key)} />
        <RoundPhoto src={photoUrl('welcome-soup')} size={132} eager />
      </div>

      <div className="mt-3 grid gap-3">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-[27px] leading-tight font-bold text-balance outline-none"
        >
          {t(current.key)}
        </h1>
        <p className="text-sm text-pretty text-muted">
          {t(current.kind === 'fies' ? 'checkin.fiesHint' : 'checkin.domainHint')}
        </p>
      </div>

      <div
        role="group"
        aria-label={t('checkin.answers')}
        className={`mt-6 grid gap-3 ${current.kind === 'fies' ? 'grid-cols-2' : 'grid-cols-1'}`}
      >
        {current.kind === 'fies' ? (
          <>
            <Pill icon={<ACTION_ICONS.yes />} label={t('checkin.yes')} selected={value === true} onSelect={() => answerFies(true)} />
            <Pill icon={<ACTION_ICONS.no />} label={t('checkin.no')} selected={value === false} onSelect={() => answerFies(false)} />
          </>
        ) : (
          [0, 1, 2, 3, 4].map((v) => (
            <Pill key={v} icon={<LevelIcon level={v} />} label={t(`freq.${v}` as MessageKey)} selected={value === v} onSelect={() => answerDomain(v)} />
          ))
        )}
      </div>

      <div className="mt-auto grid gap-2 pt-8">
        <div className="flex items-center justify-between">
          <PillButton variant="text" onClick={() => setStep(Math.max(0, step - 1))} className="-ms-3">
            {t('common.back')}
          </PillButton>
          <PillButton variant="text" onClick={onSkip} className="-me-3">
            {t('checkin.skip')}
          </PillButton>
        </div>
        <p className="text-center text-xs text-muted">{t('checkin.private')}</p>
      </div>
    </section>
  );
}
