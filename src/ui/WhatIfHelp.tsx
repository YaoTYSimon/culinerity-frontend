import { WHATIF_HELP, type HelpLine } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';
import { ExternalLink } from './ExternalLink';
import { PillButton } from './PillButton';
import { TelLink } from './SupportCard';
import { BothWords } from './Words';

interface Props {
  /** One sentence of the person's own swap arithmetic, or null. */
  swapsLine: string | null;
  onSeeSwaps: () => void;
  onOpenBudget: () => void;
  onOpenSupport: () => void;
  onOpenNearby: () => void;
}

const telOf = (phone: string): string => phone.replace(/\s/g, '');
const hostOf = (url: string): string => new URL(url).host;

/** A help service: its words translated with the English under them; the number and address come from the data. */
function Contact({ line }: { line: HelpLine }) {
  return (
    <li className="grid justify-items-start gap-0.5 py-1">
      {line.phone && <p className="text-base font-semibold text-pretty"><BothWords of={line.label} /></p>}
      {line.phone && <p className="text-base"><TelLink tel={telOf(line.phone)}>{line.phone}</TelLink>{line.hours && <>, <BothWords of={line.hours} /></>}</p>}
      <ExternalLink href={line.url}><span lang="en">{line.phone ? hostOf(line.url) : line.label}</span></ExternalLink>
    </li>
  );
}

/** Plain links to what the app can honestly offer, then the two verified contacts. Never instructions. */
export function WhatIfHelp({ swapsLine, onSeeSwaps, onOpenBudget, onOpenSupport, onOpenNearby }: Props) {
  const t = useT();
  const button = (label: string, onClick: () => void) => (
    <li><PillButton variant="text" className="-ms-3" onClick={onClick}>{label}</PillButton></li>
  );
  return (
    <ul aria-label={t('wi.helpHeading')} className="grid">
      {button(t('wi.help.swaps'), onSeeSwaps)}
      {swapsLine && <li className="text-base text-pretty text-muted">{swapsLine}</li>}
      {button(t('dest.budget'), onOpenBudget)}
      {button(t('dest.support'), onOpenSupport)}
      {button(t('dest.nearby'), onOpenNearby)}
      {WHATIF_HELP.map((l) => <Contact key={l.id} line={l} />)}
    </ul>
  );
}
