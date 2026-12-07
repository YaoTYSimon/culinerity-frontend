import { describe, expect, it } from 'vitest';
import { DOMAINS, FIES_QUESTIONS } from '../domain/scoring/questionnaire';
import { SEED_DATA } from '../sources/mock/seedData';
import { culturalData } from '../cultural/generated/cultural.generated';
import { DIET_RULES } from '../food/types';
import { TRADEOFF_CATEGORIES } from '../tradeoffs/types';
import { EQUIPMENT } from '../recipes/equipment';
import { allRecipes } from '../recipes/source';
import { loadAllLanguages } from './load';
import { DEFAULT_LANG, LANGUAGES, detectLang, foodName, languageOf, parseLang, translate, en, type MessageKey } from './index';

await loadAllLanguages();

const enKeys = Object.keys(en) as MessageKey[];
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('catalogue completeness', () => {
  it('English is first, left to right, and the only language not marked as a draft', () => {
    expect(LANGUAGES[0].code).toBe('en');
    expect(LANGUAGES[0].dir).toBe('ltr');
    expect(LANGUAGES.filter((l) => !l.reviewed).map((l) => l.code)).toEqual(['zh-Hans', 'vi', 'ar', 'pa', 'el', 'hi', 'yue', 'it', 'es', 'si', 'ur', 'tr', 'ta']);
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

  it('the check-in wording in the catalogue is the wording core scores', () => {
    FIES_QUESTIONS.forEach((q, i) => expect(en[`q.fies.${i}` as MessageKey], `fies ${i}`).toBe(q));
    for (const [id, list] of Object.entries(DOMAINS)) list.forEach((q, i) => expect(en[`q.${id}.${i}` as MessageKey], `${id}.${i}`).toBe(q));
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

const foodIds = [...new Set([...SEED_DATA.swaps.flatMap((s) => [s.cravingId, s.alternativeId]), ...allRecipes().map((r) => r.id)])];

describe('food names', () => {
  it.each(LANGUAGES.filter((l) => l.code !== 'en').map((l) => [l.code, l] as const))('%s: has a name for every craving, swap food and Cook recipe, none empty, none unknown', (_code, lang) => {
    const names = lang.names ?? {};
    expect(foodIds.filter((id) => !(id in names))).toEqual([]);
    for (const [id, text] of Object.entries(names)) {
      expect(foodIds.includes(id), `unknown id ${id}`).toBe(true);
      expect(text.trim(), id).not.toBe('');
    }
  });

  it('falls back to the English name for an id the language lacks or empties', () => {
    expect(foodName('en', 'burger', 'Takeaway burger')).toBe('Takeaway burger');
    expect(foodName('vi', 'no-such-food', 'Mystery')).toBe('Mystery');
    const vi = languageOf('vi');
    const names = vi.names as Record<string, string>;
    const saved = names['burger'];
    names['burger'] = ' ';
    expect(foodName('vi', 'burger', 'Takeaway burger')).toBe('Takeaway burger');
    names['burger'] = saved;
    expect(foodName('vi', 'burger', 'Takeaway burger')).toBe(saved);
  });
});

/** Every id the data can hold has a message, so a new tradition, rule, occasion or category cannot ship untranslated. */
describe('id-keyed message families', () => {
  const families: [string, string[]][] = [
    ['tradition', [...culturalData.traditions.map((t) => t.id), 'other']],
    ['occasion', culturalData.occasions.map((o) => o.id)],
    ['rule.label', DIET_RULES.map((r) => `${r}.label`)],
    ['rule.meaning', DIET_RULES.map((r) => `${r}.meaning`)],
    ['tradeoff.cat', [...TRADEOFF_CATEGORIES]],
    ['equip', EQUIPMENT.map((e) => e.id)],
    ['equip.need', EQUIPMENT.map((e) => e.id)],
    ['day', [0, 1, 2, 3, 4, 5, 6].map(String)],
    ['day.initial', [0, 1, 2, 3, 4, 5, 6].map(String)],
  ];
  it.each(LANGUAGES.map((l) => [l.code, l] as const))('%s: has every id', (_code, lang) => {
    const own = lang.code === 'en' ? en : lang.messages;
    const missing: string[] = [];
    for (const [prefix, ids] of families) {
      for (const id of ids) {
        const key = prefix === 'rule.label' || prefix === 'rule.meaning' ? `rule.${id}` : `${prefix}.${id}`;
        if (!(key in own)) missing.push(key);
      }
    }
    expect(missing).toEqual([]);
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
    expect(detectLang(['ur-PK'])).toBe('ur');
    expect(detectLang(['si-LK', 'en'])).toBe('si');
    expect(detectLang(['ta-LK'])).toBe('ta');
    expect(detectLang(['tr', 'es'])).toBe('tr');
    expect(detectLang(['fr-FR'])).toBe(DEFAULT_LANG);
    expect(detectLang(undefined)).toBe(DEFAULT_LANG);
  });

  it('only Arabic and Urdu are right to left', () => {
    expect(LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code)).toEqual(['ar', 'ur']);
  });
});
