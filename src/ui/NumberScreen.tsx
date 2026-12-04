import { rankNudge, scoreBand, SUPPORT_BELOW, trendSummary, type Profile, type RankNudge } from '@culinerity/core';
import { useT, keyOf, type TFunction } from '../i18n/I18nProvider';
import { ActionPill } from './ActionPill';
import { BudgetDisclosure } from './BudgetDisclosure';
import { DEST_ICONS } from './destinationIcons';
import { Plate } from './Plate';
import { SpeakButton } from './SpeakButton';
import { RoundPhoto } from './RoundPhoto';

interface Props {
  /** A profile that has a score. */
  profile: Profile;
  onSeeSwaps: () => void;
  onCheckIn: () => void;
  onOpenSupport: () => void;
  /** Opens the weekly spending tracker. */
  onOpenBudget?: () => void;
  /** Called with the whole updated profile when the budget changes. */
  onChange: (next: Profile) => void;
}

const NUDGE_PHOTO: Record<RankNudge, string> = { cheapest: 'burger', balanced: 'pizza', healthiest: 'hot-chips' };

/** "Up 9 since your first check-in: 33, 35, 36, 40, 42"; never "Up 0". */
function trendLine(profile: Profile, t: TFunction): string | null {
  const trend = trendSummary(profile.scoreHistory);
  if (!trend) return null;
  const scores = trend.scores.join(', ');
  if (trend.delta > 0) return t('number.up', { n: trend.delta, scores });
  if (trend.delta < 0) return t('number.down', { n: -trend.delta, scores });
  return t('number.steady', { scores });
}

/** Home once there is a score: the number, where it has been, and one clear next step. */
export function NumberScreen({ profile, onSeeSwaps, onCheckIn, onOpenSupport, onOpenBudget, onChange }: Props) {
  const score = profile.score as number;
  const t = useT();
  const kind = rankNudge(score);
  const trend = trendLine(profile, t);
  const SwapsIcon = DEST_ICONS.swaps;
  const CheckIcon = DEST_ICONS.checkin;
  const SupportIcon = DEST_ICONS.support;
  const SpendIcon = DEST_ICONS.budget;

  return (
    <div className="grid gap-6 pb-2">
      <div className="flex items-start justify-between gap-3">
        <h1 tabIndex={-1} className="font-display text-[30px] text-balance outline-none">{t(keyOf('band', scoreBand(score)))}</h1>
        <SpeakButton text={`${score} ${t('plate.outOf')}. ${t(keyOf('band', scoreBand(score)))}`} />
      </div>
      <Plate score={score} band={scoreBand(score)} animate className="mx-auto" />
      <div className="grid gap-1 text-sm text-pretty text-muted">
        <p>{t('number.scale')}</p>
        {trend && <p>{trend}</p>}
      </div>

      <div className="flex items-center gap-3">
        <RoundPhoto itemId={NUDGE_PHOTO[kind]} size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{t(keyOf('number', `${kind}.title`))}</p>
          <p className="text-sm text-muted">{t(keyOf('number', `${kind}.reason`))}</p>
        </div>
      </div>

      <div className="grid gap-2">
        <ActionPill tone="primary" icon={<SwapsIcon />} onClick={onSeeSwaps}>{t(keyOf('number', `${kind}.button`))}</ActionPill>
        <ActionPill icon={<CheckIcon />} onClick={onCheckIn}>{t('number.again')}</ActionPill>
      </div>

      {score < SUPPORT_BELOW && (
        <div className="grid gap-2">
          <p className="text-sm text-muted">{t('number.supportLine')}</p>
          <ActionPill icon={<SupportIcon />} onClick={onOpenSupport}>{t('number.supportButton')}</ActionPill>
        </div>
      )}

      <div className="grid gap-1">
        <BudgetDisclosure value={profile} onChange={onChange} />
        {onOpenBudget && <ActionPill icon={<SpendIcon />} onClick={onOpenBudget}>{t('number.spending')}</ActionPill>}
      </div>
    </div>
  );
}
