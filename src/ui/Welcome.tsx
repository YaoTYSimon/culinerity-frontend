import { photoUrl } from '../assets/photos';
import { useT } from '../i18n/I18nProvider';
import { ActionPill } from './ActionPill';
import { DEST_ICONS } from './destinationIcons';
import { SpeakButton } from './SpeakButton';
import { PillButton } from './PillButton';
import { Plate } from './Plate';
import { RoundPhoto } from './RoundPhoto';

interface Props {
  onFindNumber: () => void;
  onSkip: () => void;
  onFood: () => void;
}

const PHOTOS = ['welcome-curry', 'welcome-soup', 'welcome-pancakes'] as const;

/** Shown once to a first-time visitor. Never a gate: "Skip" goes straight to the swaps. */
export function Welcome({ onFindNumber, onSkip, onFood }: Props) {
  const t = useT();
  const Check = DEST_ICONS.checkin;
  const Swaps = DEST_ICONS.swaps;
  return (
    <div className="grid gap-6 pb-4 pt-2">
      <div className="grid gap-3">
        <div className="flex items-start justify-between gap-3">
          <h1 tabIndex={-1} className="font-display text-[30px] text-balance outline-none">{t('welcome.title')}</h1>
          <SpeakButton text={`${t('welcome.title')} ${t('welcome.body')}`} />
        </div>
        <p className="text-base text-pretty text-muted">
          {t('welcome.body')}
        </p>
      </div>
      <Plate score={null} className="mx-auto max-w-[220px]" />
      <div className="flex justify-center -space-x-3" aria-hidden="true">
        {PHOTOS.map((name) => (
          <RoundPhoto key={name} src={photoUrl(name)} size={88} eager className="ring-4 ring-bg" />
        ))}
      </div>
      <div className="grid gap-2">
        <ActionPill tone="primary" icon={<Check />} onClick={onFindNumber}>{t('welcome.find')}</ActionPill>
        <ActionPill icon={<Swaps />} onClick={onSkip}>{t('welcome.skip')}</ActionPill>
        <PillButton variant="text" onClick={onFood} className="mt-2 justify-self-center">{t('welcome.food')}</PillButton>
      </div>
    </div>
  );
}
