import { useT } from '../i18n/I18nProvider';
import { PillButton } from './PillButton';

/** Loading, or a calm failure with Try again, for a place list. */
export function PlacesStatus({ loading, failed, onRetry }: { loading: boolean; failed: boolean; onRetry: () => void }) {
  const t = useT();
  if (failed) {
    return (
      <div role="alert" className="grid justify-items-start gap-3">
        <p className="text-base font-semibold text-pretty">{t('nearby.loadFail')}</p>
        <PillButton onClick={onRetry}>{t('nearby.retry')}</PillButton>
      </div>
    );
  }
  return loading ? <p role="status" className="text-base text-muted">{t('nearby.loading')}</p> : null;
}
