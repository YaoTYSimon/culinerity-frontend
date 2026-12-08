import { Foreign } from './Words';

/**
 * A place's own words in their own language and direction. Without a translation it is the English from the
 * dataset, marked so even on an English page: the page may be right to left while its data is not.
 */
export function PlaceWords({ english, translated }: { english: string; translated?: string }) {
  return translated === undefined ? <span lang="en" dir="auto">{english}</span> : <Foreign translated>{translated}</Foreign>;
}
