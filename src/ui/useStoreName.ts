import { MISC_TEXT } from '../content/uiText';
import { useContentText } from '../i18n/contentText';

/** A store as shown: shop names are their own; only the "Other" choice is a word to translate. */
export function useStoreName(): (store: string) => string {
  const { tx } = useContentText();
  return (store) => (store === 'Other' ? tx(MISC_TEXT.otherStore) : store);
}
