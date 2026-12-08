import { useI18n } from '../i18n/I18nProvider';

/**
 * A place's own words in their own language and direction. Without a translation it is the English from the
 * dataset, so that in a right-to-left page its dots and full stops stay at its end.
 */
export function PlaceWords({ english, translated }: { english: string; translated?: string }) {
  const { language } = useI18n();
  return translated === undefined
    ? <span lang="en" dir="auto">{english}</span>
    : <span lang={language.tag} dir={language.dir}>{translated}</span>;
}
