import { useI18n } from '../i18n/I18nProvider';
import { ExternalLink } from './ExternalLink';
import type { MessageKey } from '@culinerity/core';

/**
 * Health Translations, the Victorian Government's directory of official translated health information, filed by
 * language. Reachable and public when checked on 2026-12-05 (HTTP 200); the pages inside it were not read one by one.
 */
export const HEALTH_TRANSLATIONS_URL = 'https://www.healthtranslations.vic.gov.au/search-by-language';

/**
 * Food safety and policy text stays in English by design (safety-critical text is not machine translated). In another
 * language this shows a one-line heading in that language, says the rest is English, and, for food safety, links to the
 * official translated Victorian directory.
 */
export function EnglishPageNote({ heading, official = false }: { heading: MessageKey; official?: boolean }) {
  const { language, t } = useI18n();
  if (language.code === 'en') return null;
  return (
    <div lang={language.tag} dir={language.dir} className="grid justify-items-start gap-1">
      <p className="font-display text-xl text-balance">{t(heading)}</p>
      <p className="text-sm text-pretty text-muted">{t('official.english')}</p>
      {official && <ExternalLink href={HEALTH_TRANSLATIONS_URL}>{t('official.link')}</ExternalLink>}
    </div>
  );
}
