import { en, type MessageKey, type RemoveLeftover } from '@culinerity/core';
import type { TFunction } from './I18nProvider';

/** The English wording core and the services use for each failure, and the catalogue key that says the same in any language. */
const KNOWN: [string, MessageKey][] = [
  ['Please enter a name.', 'auth.err.name'],
  ['Please remove any hidden or control characters.', 'auth.err.control'],
  ['That one is easy to guess. Try another.', 'auth.err.weak'],
  ["We couldn't save to this browser. Check that storage is allowed and try again.", 'auth.err.storage'],
  ['Please choose a colour.', 'auth.err.colour'],
  ["This browser can't protect profiles with a password.", 'auth.err.noLock'],
  ["This browser can't create profiles safely.", 'auth.err.noId'],
  [en['auth.err.corrupt'], 'auth.err.corrupt'],
];

/**
 * A message from core or the auth service, shown in the current language. Core and the services build their
 * messages in English (they are platform-free); a known one is swapped for its catalogue text, and an unknown one
 * is shown as it came, so nothing is ever blank.
 */
export function authText(t: TFunction, text: string): string {
  const hit = KNOWN.find(([english]) => english === text);
  if (hit) return t(hit[1]);
  const long = /^Keep it to (\d+) characters or fewer\.$/.exec(text);
  if (long) return t('auth.err.nameLong', { max: Number(long[1]) });
  const len = /^Use (\d+) to (\d+) characters\.$/.exec(text);
  if (len) return t('auth.err.passLen', { min: Number(len[1]), max: Number(len[2]) });
  return text;
}

/** A calm sentence naming what a failed delete left behind. */
export function leftoversText(t: TFunction, remaining: RemoveLeftover[]): string {
  return t('auth.leftovers', { list: remaining.map((k) => t(`auth.left.${k}` as MessageKey)).join(', ') });
}
