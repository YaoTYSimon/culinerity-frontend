import { useContentText } from '../i18n/contentText';
import { useI18n } from '../i18n/I18nProvider';
import { ExternalLink } from './ExternalLink';
import type { MessageKey } from '@culinerity/core';

/**
 * Health Translations, the Victorian Government's directory of official translated health information, filed by
 * language. Reachable and public when checked on 2026-12-05 (HTTP 200); the pages inside it were not read one by one.
 */
export const HEALTH_TRANSLATIONS_URL = 'https://www.healthtranslations.vic.gov.au/search-by-language';

/**
 * The top of the food safety and policy pages in another language. While there is no translation it gives a heading in
 * that language and says the rest is English. Food safety always links to the official translated Victorian directory,
 * translated or not, because machine drafts have not been checked by a speaker.
 */
export function EnglishPageNote({ heading, official = false }: { heading: MessageKey; official?: boolean }) {
  const { language, t } = useI18n();
  const { available } = useContentText();
  if (language.code === 'en' || (available && !official)) return null;
  return (
    <div lang={language.tag} dir={language.dir} className="grid justify-items-start gap-1">
      {!available && <p className="font-display text-xl text-balance">{t(heading)}</p>}
      {!available && <p className="text-sm text-pretty text-muted">{t('official.english')}</p>}
      {official && <ExternalLink href={HEALTH_TRANSLATIONS_URL}>{t('official.link')}</ExternalLink>}
    </div>
  );
}
