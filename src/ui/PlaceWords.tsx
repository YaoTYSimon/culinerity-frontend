import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider';

/** Phone numbers (digit groups with spaces) and dollar amounts, which right-to-left text would otherwise reorder. */
const LEFT_TO_RIGHT = /(\+?\(?\d+\)?(?: \(?\d+\)?)+|\$\d+(?:\.\d+)?)/;

/** Keeps each of those reading left to right, so "03 8351 5336" is not shown as "5336 8351 03". */
const keepNumbers = (text: string): ReactNode => text.split(LEFT_TO_RIGHT).map((part, i) => (i % 2 ? <bdi key={i} dir="ltr">{part}</bdi> : part));

/**
 * A place's own words in their own language and direction. Without a translation it is the English from the
 * dataset, so that in a right-to-left page its dots and full stops stay at its end.
 */
export function PlaceWords({ english, translated }: { english: string; translated?: string }) {
  const { language } = useI18n();
  return translated === undefined
    ? <span lang="en" dir="auto">{english}</span>
    : <span lang={language.tag} dir={language.dir}>{language.dir === 'rtl' ? keepNumbers(translated) : translated}</span>;
}
