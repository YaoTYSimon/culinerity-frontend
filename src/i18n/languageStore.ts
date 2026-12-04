import { parseLang, type LangCode } from '@culinerity/core';

/** Same key as the inline no-flash script in index.html. */
export const LANG_KEY = 'culinerity.lang.v1';

export interface LanguageStore {
  /** The saved choice, or null when nothing valid is saved. */
  load(): LangCode | null;
  save(code: LangCode): void;
}

/** localStorage-backed language choice. Device only; never throws (storage can be blocked, full or corrupt). */
export class LocalLanguageStore implements LanguageStore {
  load(): LangCode | null {
    try {
      return parseLang(localStorage.getItem(LANG_KEY));
    } catch {
      return null;
    }
  }

  save(code: LangCode): void {
    try {
      localStorage.setItem(LANG_KEY, code);
    } catch {
      // Storage unavailable or full: the choice lasts for this visit only.
    }
  }
}
