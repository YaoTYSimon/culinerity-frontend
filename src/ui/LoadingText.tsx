import { useT } from '../i18n/I18nProvider';

/** Plain-text Suspense fallback while a view's code chunk loads (plate design: no card, chip or shadow). */
export function LoadingText() {
  const t = useT();
  return (
    <p role="status" data-lazy-fallback className="text-base text-muted">
      {t('common.loading')}
    </p>
  );
}
