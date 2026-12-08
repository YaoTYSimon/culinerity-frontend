import { FOODBANK_FIND_FOOD, HELPLINES, supportFor, type Helpline, type Support, type TradeoffCategory } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { Disclosure } from './Disclosure';
import { ExternalLink } from './ExternalLink';
import { PillButton } from './PillButton';
import { HELP_TEXT as H } from '../content/uiText';
import { BothWords, WithEnglish } from './Words';

/** Inside a sentence the link stays inline, so the lines keep their rhythm. */
const linkClass = 'focus-ring rounded-sm font-semibold text-ink underline underline-offset-4';

/** A phone number that dials when tapped. */
export function TelLink({ tel, children }: { tel: string; children: string }) {
  return <a href={`tel:${tel}`} dir="ltr" className={`${linkClass} whitespace-nowrap`}>{children}</a>;
}

/** One help line: translated with the English under it. Every number is filled from the data, never from a translation. */
function Line({ of, id, emergency = false }: { of: string; id: Helpline['id']; emergency?: boolean }) {
  const { tel, display } = HELPLINES[id];
  return (
    <p className="text-base leading-7 text-pretty">
      <BothWords
        of={of}
        values={{ phone: <TelLink tel={tel}>{display}</TelLink>, ...(emergency ? { emergency: <TelLink tel="000">000</TelLink> } : {}) }}
        plain={{ phone: display, emergency: '000' }}
      />
    </p>
  );
}

/** The help lines for a support set, in the card's order. `parent` words the Kids Helpline line for a parent. */
function HelpLines({ support: s, onOpenSupport, parent = false }: { support: Support; onOpenSupport?: () => void; parent?: boolean }) {
  const t = useT();
  return (
    <WithEnglish>
      {s.findFood && <div><ExternalLink href={FOODBANK_FIND_FOOD}>{t('tradeoff.findFood')}</ExternalLink></div>}
      {s.foodSupportView && onOpenSupport && (
        <div><PillButton variant="text" className="-ms-3" onClick={onOpenSupport}>{t('tradeoff.foodSupportBtn')}</PillButton></div>
      )}
      {s.helplines.includes('national-debt-helpline') && <Line of={H.debt} id="national-debt-helpline" />}
      {s.helplines.includes('lifeline') && <Line of={H.lifeline} id="lifeline" emergency />}
      {s.helplines.includes('safe-steps') && <Line of={H.safeSteps} id="safe-steps" emergency />}
      {s.helplines.includes('kids-helpline') && <Line of={parent ? H.kidsParent : H.kids} id="kids-helpline" />}
    </WithEnglish>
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
