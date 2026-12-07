import type { ReactNode } from 'react';
import { FOODBANK_FIND_FOOD, HELPLINES, supportFor, type Helpline, type Support, type TradeoffCategory } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';
import { PillButton } from './PillButton';
import {
  DEBT_HOURS, DEBT_LEAD, KIDS_LEAD, KIDS_LEAD_PARENT, LIFELINE_LEAD, LIFELINE_TAIL, SAFE_STEPS_LEAD, SAFE_STEPS_TAIL,
} from './tradeoffCopy';

/** Inside a sentence the link stays inline, so the lines keep their rhythm. */
const linkClass = 'focus-ring rounded-sm font-semibold text-ink underline underline-offset-4';

/** A phone number that dials when tapped. */
export function TelLink({ tel, children }: { tel: string; children: string }) {
  return <a href={`tel:${tel}`} className={linkClass}>{children}</a>;
}

/** Helpline names and numbers stay English (official services, not machine translated); the lang attribute keeps screen readers right. */
const Line = ({ children }: { children: ReactNode }) => <p lang="en" dir="ltr" className="text-base leading-7 text-pretty text-start">{children}</p>;
const call = (id: Helpline['id']) => <TelLink tel={HELPLINES[id].tel}>{HELPLINES[id].display}</TelLink>;

const debtLine = <Line>{DEBT_LEAD} {call('national-debt-helpline')} {DEBT_HOURS}</Line>;
const lifelineLine = (
  <Line>{LIFELINE_LEAD} {call('lifeline')}{LIFELINE_TAIL} <TelLink tel="000">000</TelLink>.</Line>
);

/** The help lines for a support set, in the card's order. `parent` words the Kids Helpline line for a parent. */
function HelpLines({ support: s, onOpenSupport, parent = false }: { support: Support; onOpenSupport?: () => void; parent?: boolean }) {
  const t = useT();
  return (
    <>
      {s.findFood && <div><ExternalLink href={FOODBANK_FIND_FOOD}>{t('tradeoff.findFood')}</ExternalLink></div>}
      {s.foodSupportView && onOpenSupport && (
        <div><PillButton variant="text" className="-ms-3" onClick={onOpenSupport}>{t('tradeoff.foodSupportBtn')}</PillButton></div>
      )}
      {s.helplines.includes('national-debt-helpline') && debtLine}
      {s.helplines.includes('lifeline') && lifelineLine}
      {s.helplines.includes('safe-steps') && (
        <Line>{SAFE_STEPS_LEAD} {call('safe-steps')}{SAFE_STEPS_TAIL} <TelLink tel="000">000</TelLink>.</Line>
      )}
      {s.helplines.includes('kids-helpline') && (
        <Line>{parent ? KIDS_LEAD_PARENT : KIDS_LEAD} {call('kids-helpline')}{parent ? '' : '.'}</Line>
      )}
    </>
  );
}

const EVERYTHING: Support = {
  tier: 'food+child', findFood: true, foodSupportView: true, helplines: ['national-debt-helpline', 'lifeline', 'kids-helpline', 'safe-steps'],
};

/**
 * Always on the view, so help is reachable without logging anything. Without `onOpenSupport` (on the food support
 * screen itself) there is no button to that screen, and no Foodbank link: the screen has its own.
 */
export function HelpDisclosure({ onOpenSupport }: { onOpenSupport?: () => void }) {
  const t = useT();
  return (
    <Disclosure summary={t('tradeoff.help')}>
      <div className="grid justify-items-start gap-2 pt-2">
        <HelpLines support={onOpenSupport ? EVERYTHING : { ...EVERYTHING, findFood: false }} onOpenSupport={onOpenSupport} parent />
      </div>
    </Disclosure>
  );
}

/** A quiet, closable note under the status line. Not an alert or a dialog; never stored. */
export function SupportCard({ category, onOpenSupport, onClose }: { category: TradeoffCategory; onOpenSupport: () => void; onClose: () => void }) {
  const t = useT();
  if (supportFor(category).tier === 'none') return null;
  return (
    <section aria-labelledby="support-card-title" className="grid justify-items-start gap-2">
      <h2 id="support-card-title" className="font-display text-[24px]">{t('tradeoff.supportHeading')}</h2>
      <p className="text-base leading-7 text-pretty">{t('tradeoff.supportBody')}</p>
      <HelpLines support={supportFor(category)} onOpenSupport={onOpenSupport} />
      <PillButton variant="text" className="-ms-3" onClick={onClose}>{t('common.close')}</PillButton>
    </section>
  );
}
