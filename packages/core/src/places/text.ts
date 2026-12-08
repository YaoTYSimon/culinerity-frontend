import { pricesText } from './prices';
import { hourLines, hoursSummary } from './rowSummary';
import type { Place } from './types';

/** Digits, "$" and punctuation read the same in every language, so only text with words is translated. */
export const hasWords = (text: string): boolean => /\p{L}{2,}/u.test(text);

/**
 * Every piece of dataset English a place can put on screen, exactly as the UI looks it up: the note, the one-line
 * and the line-by-line hours, each notice, the menu line and the amount asked. The translation scripts read this.
 */
export function placeStrings(place: Place): string[] {
  const all = [
    place.note,
    ...(place.hours ? [hoursSummary(place.hours), ...hourLines(place.hours)] : []),
    ...(place.notices ?? []).map((n) => n.text),
    place.prices && pricesText(place.prices),
    place.charge?.amount,
  ];
  return [...new Set(all.filter((s): s is string => !!s && hasWords(s)))];
}

/**
 * The key a translation is stored under: a 53-bit hash (cyrb53) of the exact English. Change one character of the
 * English and the key changes, so an old translation is never shown for new wording.
 */
export function placeTextKey(english: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < english.length; i++) {
    const c = english.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const digitRuns = (s: string): string[] => s.match(/\d+/g) ?? [];
/** Prices, web addresses and email addresses, which must be copied character for character. */
const verbatim = (s: string): string[] => (s.match(/(?:https?:\/\/|www\.)\S+|\S+@\S+\.\w+|\$\d+(?:[.,]\d+)*/g) ?? []).map((x) => x.replace(/[.,;:)]+$/, ''));

/**
 * What a translation dropped or rewrote that a person could act on: a run of digits (a time, date, price or phone
 * number) it holds fewer times than the English, or a price or address not copied exactly. Empty means safe to show.
 * A translation may add digits (Chinese writes "December" as 12月). It cannot tell am from pm.
 */
export function lostFacts(english: string, translated: string): string[] {
  const left = digitRuns(translated);
  const lost = digitRuns(english).filter((n) => {
    const i = left.indexOf(n);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
  return [...lost, ...verbatim(english).filter((x) => !translated.includes(x))];
}
