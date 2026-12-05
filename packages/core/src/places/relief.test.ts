import { describe, expect, it } from 'vitest';
import { placeData } from './source';
import { DIET_TAGS } from './types';

/*
 * Diet and ID facts come only from the operator's own page. Each recorded value must (a) cite a primary source that is the
 * place's own source, (b) carry a checked date, and (c) be backed by the operator's own words in the source title or the
 * place's note. Names are never evidence.
 */
const EVIDENCE: Record<string, RegExp> = {
  halal: /halal/i,
  vegetarian: /vegetarian/i,
  vegan: /vegan/i,
  'gluten-free': /gluten/i,
  kosher: /kosher/i,
};
const ID_WORDS = /\bID\b|identification/i;
const sourceTitle = (id: string) => placeData.sources.find((s) => s.id === id)?.title ?? '';

describe('diet data', () => {
  const withDiet = placeData.places.filter((p) => p.diet);
  it('has some places and every tag is a known diet', () => {
    expect(withDiet.length).toBeGreaterThan(0);
    for (const p of withDiet) {
      expect(p.diet!.tags.length).toBeGreaterThan(0);
      for (const tag of p.diet!.tags) expect(DIET_TAGS).toContain(tag);
    }
  });
  it.each(withDiet.map((p) => [p.id, p] as const))('%s cites its own primary source with a date', (_id, p) => {
    expect(p.verification).toBe('primary');
    expect(p.diet!.sourceId).toBe(p.sourceId);
    expect(p.diet!.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it.each(withDiet.map((p) => [p.id, p] as const))('%s: every tag is in the operator words', (_id, p) => {
    const words = `${sourceTitle(p.diet!.sourceId)} ${p.note ?? ''}`;
    for (const tag of p.diet!.tags) expect(words).toMatch(EVIDENCE[tag]);
  });
});

describe('ID data', () => {
  const withId = placeData.places.filter((p) => p.idNeeded);
  it('has some places, each citing its own primary source with a date and the operator words', () => {
    expect(withId.length).toBeGreaterThan(0);
    for (const p of withId) {
      expect(p.verification).toBe('primary');
      expect(p.idNeeded!.sourceId).toBe(p.sourceId);
      expect(p.idNeeded!.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(`${sourceTitle(p.sourceId)} ${p.note ?? ''}`).toMatch(ID_WORDS);
    }
  });
});
