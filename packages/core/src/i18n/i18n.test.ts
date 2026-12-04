import { describe, expect, it } from 'vitest';
import { DEFAULT_LANG, LANGUAGES, detectLang, languageOf, parseLang, translate, en, type MessageKey } from './index';

const enKeys = Object.keys(en) as MessageKey[];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('catalogue completeness', () => {
  it('English is first, left to right, and the only language not marked as a draft', () => {
    expect(LANGUAGES[0].code).toBe('en');
    expect(LANGUAGES[0].dir).toBe('ltr');
    expect(LANGUAGES.filter((l) => !l.reviewed).map((l) => l.code)).toEqual(['zh-Hans', 'vi', 'ar', 'pa', 'el', 'hi', 'yue']);
  });

  it('no language is marked reviewed without a named reviewer', () => {
    for (const l of LANGUAGES.filter((l) => l.code !== 'en')) {
      expect(l.reviewed, l.code).toBe(false);
      expect(l.reviewedBy, l.code).toBeUndefined();
    }
  });

  it('English has no empty text', () => {
    for (const k of enKeys) expect(en[k].trim(), k).not.toBe('');
  });

  it.each(LANGUAGES.filter((l) => l.code !== 'en').map((l) => [l.code, l] as const))('%s: every key exists in English and none is empty', (_code, lang) => {
    const own = lang.messages as Record<string, string>;
    for (const [key, text] of Object.entries(own)) {
      expect(key in en, `unknown key ${key}`).toBe(true);
      expect(typeof text).toBe('string');
      expect(text.trim(), key).not.toBe('');
    }
  });

  it.each(LANGUAGES.filter((l) => l.code !== 'en').map((l) => [l.code, l] as const))('%s: keeps every {placeholder} the English text has', (_code, lang) => {
    for (const [key, text] of Object.entries(lang.messages) as [MessageKey, string][]) {
      // Compare per plural form: each form of a plural message may leave {n} out (zero and one forms), but never invent one.
      const allowed = new Set(holes(en[key]));
      for (const name of holes(text)) expect(allowed.has(name), `${key}: {${name}}`).toBe(true);
      for (const name of holes(en[key])) if (name !== 'n') expect(holes(text), key).toContain(name);
    }
  });

  it.each(LANGUAGES.filter((l) => l.code !== 'en').map((l) => [l.code, l] as const))('%s: covers the whole English catalogue (draft coverage)', (_code, lang) => {
    const missing = enKeys.filter((k) => !(k in lang.messages));
    expect(missing).toEqual([]);
  });

  it('plural messages have a form count the language can use', () => {
    for (const l of LANGUAGES) {
      const rules = new Intl.PluralRules(l.tag);
      const cats = rules.resolvedOptions().pluralCategories.length;
      for (const [key, text] of Object.entries(l.messages)) {
        const forms = text.split('|').length;
        expect([1, 2, cats], `${l.code} ${key}`).toContain(forms);
      }
    }
  });
});

describe('translate', () => {
  it('returns the language text, with placeholders filled', () => {
    expect(translate('vi', 'signin.hi', { name: 'An' })).toBe('Chào An.');
    expect(translate('en', 'signin.hi', { name: 'An' })).toBe('Hi, An.');
  });

  it('falls back to English for a key the language leaves out or empties', () => {
    const vi = languageOf('vi');
    const saved = vi.messages['welcome.find'];
    delete vi.messages['welcome.find'];
    expect(translate('vi', 'welcome.find')).toBe(en['welcome.find']);
    vi.messages['welcome.find'] = '   ';
    expect(translate('vi', 'welcome.find')).toBe(en['welcome.find']);
    vi.messages['welcome.find'] = saved;
    expect(translate('vi', 'welcome.find')).toBe(saved);
  });

  it('picks plural forms: English two, Arabic six, Chinese one', () => {
    expect(translate('en', 'nearby.count', { n: 1 })).toBe('1 place');
    expect(translate('en', 'nearby.count', { n: 3 })).toBe('3 places');
    expect(translate('ar', 'nearby.count', { n: 0 })).toBe('لا أماكن');
    expect(translate('ar', 'nearby.count', { n: 2 })).toBe('مكانان');
    expect(translate('ar', 'nearby.count', { n: 5 })).toBe('5 أماكن');
    expect(translate('ar', 'nearby.count', { n: 11 })).toBe('11 مكانًا');
    expect(translate('ar', 'nearby.count', { n: 100 })).toBe('100 مكان');
    expect(translate('zh-Hans', 'nearby.count', { n: 7 })).toBe('7 个地点');
  });
});

describe('language choice', () => {
  it('parses only languages we have', () => {
    expect(parseLang('ar')).toBe('ar');
    expect(parseLang('fr')).toBeNull();
    expect(parseLang(null)).toBeNull();
    expect(parseLang(5)).toBeNull();
  });

  it('detects from the browser list, first match wins, else English', () => {
    expect(detectLang(['vi-VN', 'en'])).toBe('vi');
    expect(detectLang(['zh-CN'])).toBe('zh-Hans');
    expect(detectLang(['zh-HK'])).toBe('yue');
    expect(detectLang(['zh-Hant-TW'])).toBe('yue');
    expect(detectLang(['yue'])).toBe('yue');
    expect(detectLang(['ar-EG'])).toBe('ar');
    expect(detectLang(['fr-FR', 'el'])).toBe('el');
    expect(detectLang(['fr-FR'])).toBe(DEFAULT_LANG);
    expect(detectLang(undefined)).toBe(DEFAULT_LANG);
  });

  it('only Arabic is right to left', () => {
    expect(LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code)).toEqual(['ar']);
  });
});
