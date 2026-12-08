import { lostFacts } from '../places/text';
import { KEEP_NAMES } from './contentStrings';

/** Phone numbers written with spaces, which must be copied exactly (the screen finds them to put its own number there). */
const phones = (s: string): string[] => s.match(/\b\d{2,4}(?: \d{2,4}){1,3}\b/g) ?? [];
const places = (s: string): string[] => (s.match(/\{[^{}]*\}/g) ?? []).sort();

/**
 * What a translation of screen text lost: everything `lostFacts` finds, a `{name}` place that is missing, added or
 * renamed, a phone number not copied exactly, and an official name that was not copied. Empty means safe to show.
 */
export function lostContent(english: string, translated: string): string[] {
  // A place used twice must still be there twice.
  const left = places(translated);
  const missing = places(english).filter((p) => {
    const i = left.indexOf(p);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
  const names = KEEP_NAMES.filter((n) => new RegExp(`\\b${n}\\b`).test(english) && !translated.includes(n));
  const changed = phones(english).filter((p) => !translated.includes(p));
  return [...new Set([...lostFacts(english, translated), ...changed, ...missing, ...left, ...names])];
}
