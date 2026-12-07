import type { FollowStatus } from '../location/useFollow';
import { useT } from '../i18n/I18nProvider';
import { PillButton } from './PillButton';

/**
 * What "Follow me" is doing, above the map and the list, with its Stop button. The region is always there so a change
 * is announced; it is said once per change, not at every step.
 */
export function NearbyFollowStatus({ status, onStop, farFromStart }: { status: FollowStatus; onStop: () => void; farFromStart: boolean }) {
  const t = useT();
  const active = status === 'waiting' || status === 'on';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
      <div aria-live="polite" className="grid min-w-0 gap-1 text-base font-semibold text-pretty empty:hidden">
        {status === 'waiting' && <p>{t('origin.finding')}</p>}
        {status === 'on' && <p>{t('follow.on')} {t('nearby.private')}</p>}
        {status === 'denied' && <p>{t('follow.denied')}</p>}
        {status === 'unavailable' && <p>{t('follow.unavailable')}</p>}
        {farFromStart && <p className="text-sm font-normal text-muted">{t('follow.far')}</p>}
      </div>
      {active && <PillButton variant="surface" onClick={onStop}>{t('follow.stop')}</PillButton>}
    </div>
  );
}
