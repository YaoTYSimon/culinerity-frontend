import { CREDIT_LINK } from './creditLink';
import { culturalSources } from '@culinerity/core';
import { useT } from '../i18n/I18nProvider';

const link = `whitespace-nowrap ${CREDIT_LINK}`;
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';

/** CC BY 4.0 credit for the Jewish festival dates. The link comes from the generated source record. */
export function HebcalCredit({ className = 'mt-2' }: { className?: string }) {
  const t = useT();
  const hebcal = culturalSources().find((s) => s.id === 'hebcal-api');
  if (!hebcal) return null;
  return (
    <p className={className}>
      {t('credit.hebcal')}{' '}
      <a href={hebcal.url} target="_blank" rel="noopener noreferrer" className={link} aria-label={`Hebcal.com ${t('common.newTab')}`}>Hebcal.com</a>
      {', '}
      <a href={CC_BY} target="_blank" rel="noopener noreferrer" className={link} aria-label={`CC BY 4.0 ${t('common.newTab')}`}>CC BY 4.0</a>
      .
    </p>
  );
}
