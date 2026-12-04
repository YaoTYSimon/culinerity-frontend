import { translate, type BaselineField, type MessageKey } from '@culinerity/core';
import type { TFunction } from '../i18n/I18nProvider';
import { listNames } from '../i18n/labels';

/** The one banned-word list: the same array the core explanation tests scan with. */
export { BANNED_WORDS } from '@culinerity/core';

const englishT: TFunction = (key, params) => translate('en', key, params);

/**
 * The notice stays in English in every language: it is the lawyer-facing wording and carries a phone number, so it is
 * not machine translated. A translated one-line note says so (`wi.englishNote`).
 */
export const WHATIF_NOTICE =
  "General information, not financial advice. Simple sums on your numbers. Free help: National Debt Helpline 1800 007 007.";

/** "To work this out we need your weekly rent. Add it above, or choose a change in dollars instead." */
export function needsSentence(missing: BaselineField[], offerDollars: boolean, t: TFunction = englishT, lang = 'en'): string {
  const list = listNames(missing.map((f) => t(`wi.need.${f}` as MessageKey)), lang);
  const key = `wi.needs.${missing.length > 1 ? 'many' : 'one'}${offerDollars ? 'Dollars' : ''}` as MessageKey;
  return t(key, { list });
}

/** Every fixed string of the What if screen, read from the catalogue so each language has its own. Tone: kind, no verdicts. */
export function whatIfCopy(t: TFunction = englishT, lang = 'en') {
  const k = (key: string, params?: Record<string, string | number>) => t(`wi.${key}` as MessageKey, params);
  return {
    title: t('dest.whatif'),
    notice: WHATIF_NOTICE,
    englishNote: k('englishNote'),
    privacy: k('privacy'),
    numbersHeading: k('numbersHeading'),
    numbersIntro: k('numbersIntro'),
    numbersHint: k('numbersHint'),
    saveNumbers: k('saveNumbers'),
    numbersSaved: k('numbersSaved'),
    pickHeading: k('pickHeading'),
    pickTwo: k('pickTwo'),
    whichChanges: k('whichChanges'),
    tryNumber: k('tryNumber'),
    show: k('show'),
    startAgain: k('startAgain'),
    resultsReady: k('resultsReady'),
    resultsHeading: k('resultsHeading'),
    howHeading: k('howHeading'),
    assumedHeading: k('assumedHeading'),
    unknownHeading: k('unknownHeading'),
    contextHeading: k('contextHeading'),
    contextIntro: k('contextIntro'),
    noBillContext: k('noBillContext'),
    addIncome: k('addIncome'),
    shortfall: k('shortfall'),
    helpHeading: k('helpHeading'),
    empty: k('empty'),
    savedHeading: k('savedHeading'),
    savedIntro: k('savedIntro'),
    nameLabel: k('nameLabel'),
    saveThis: k('saveThis'),
    newName: k('newName'),
    saveName: k('saveName'),
    cancel: t('common.cancel'),
    clearAll: k('clearAll'),
    nameEmpty: k('nameEmpty'),
    nameTooLong: k('nameTooLong'),
    listFull: k('listFull'),
    savedStatus: (name: string): string => k('savedStatus', { name }),
    renamedStatus: (name: string): string => k('renamedStatus', { name }),
    removedStatus: (name: string): string => k('removedStatus', { name }),
    clearedStatus: (n: number): string => k('clearedStatus', { n }),
    restoredStatus: t('common.putBack'),
    openedStatus: (name: string): string => k('openedStatus', { name }),
    compareHeading: k('compareHeading'),
    compareResultHeading: k('compareResultHeading'),
    compareIntro: k('compareIntro'),
    comparePick: k('comparePick'),
    compareFirst: k('compareFirst'),
    compareSecond: k('compareSecond'),
    compareDraft: k('compareDraft'),
    compareCaption: k('compareCaption'),
    compareLine: k('compareLine'),
    compareDifference: k('compareDifference'),
    compareSame: k('same'),
    compareNeeds: (name: string, sentence: string): string => `${name}: ${sentence}`,
    invalidMoney: k('invalidMoney'),
    invalidPercent: k('invalidPercent'),
    invalidCount: k('invalidCount'),
    invalidForm: k('invalidForm'),
    needsRent: needsSentence(['housingWeekly'], true, t, lang),
    tooBig: (limit: string): string => k('tooBig', { limit }),
    countRange: (min: number, max: number): string => k('countRange', { min, max }),
    swapsCover: (saved: string, covered: string, gap: string): string => k('swapsCover', { saved, covered, gap }),
  } as const;
}

export type WhatIfCopy = ReturnType<typeof whatIfCopy>;

/** English, for tests and anything outside the React tree. */
export const WHATIF_COPY = whatIfCopy();

/** Text with the spec's notice removed: the notice is the lawyer-facing wording and may hold words the list bans. */
export const scannable = (text: string): string => text.split(WHATIF_COPY.notice).join('');
