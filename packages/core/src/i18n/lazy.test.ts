import { describe, expect, it, vi } from 'vitest';

const fresh = async () => {
  vi.resetModules();
  return import('./index');
};

describe('languages load on demand', () => {
  it('only English is in memory at the start, and an unloaded language reads as English', async () => {
    const { LANGUAGES, isLanguageLoaded, translate, en } = await fresh();
    expect(LANGUAGES.filter((l) => isLanguageLoaded(l.code)).map((l) => l.code)).toEqual(['en']);
    expect(translate('vi', 'welcome.find')).toBe(en['welcome.find']);
  });

  it('loading one language fills that one only', async () => {
    const { isLanguageLoaded, loadLanguage, translate, foodName, en } = await fresh();
    await loadLanguage('vi');
    expect(isLanguageLoaded('vi')).toBe(true);
    expect(isLanguageLoaded('ar')).toBe(false);
    expect(translate('vi', 'welcome.find')).not.toBe(en['welcome.find']);
    expect(foodName('vi', 'pizza', 'Pizza')).toBeTruthy();
  });

  it('loadAllLanguages loads every one', async () => {
    const { LANGUAGES, isLanguageLoaded, loadAllLanguages } = await fresh();
    await loadAllLanguages();
    for (const l of LANGUAGES) {
      expect(isLanguageLoaded(l.code), l.code).toBe(true);
      expect(Object.keys(l.messages).length, l.code).toBeGreaterThan(100);
    }
  });
});
