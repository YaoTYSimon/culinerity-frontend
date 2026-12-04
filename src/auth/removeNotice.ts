import { translate, type RemoveLeftover } from '@culinerity/core';
import { leftoversText } from '../i18n/authText';

/** A calm sentence naming what a failed delete left behind (English; the screens use `leftoversText` with their own language). */
export function describeLeftovers(remaining: RemoveLeftover[]): string {
  return leftoversText((key, params) => translate('en', key, params), remaining);
}
