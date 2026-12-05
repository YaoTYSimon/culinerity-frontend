import { describe, expect, it } from 'vitest';
import { traditions } from '../cultural/source';
import { homeCuisines } from './homeDishes';
import { recipeCostPerServeCents } from '../pantry/match';
import { allRecipes, priceTable, recipesData } from './source';

describe('home dishes', () => {
  it('lists only cuisines that have at least one priced recipe, in label order', () => {
    const cuisines = homeCuisines();
    expect(cuisines.length).toBeGreaterThanOrEqual(8);
    const labels = traditions().map((t) => t.id);
    const ids = cuisines.map((c) => c.tradition);
    expect(ids).toEqual(labels.filter((id) => ids.includes(id)));
    for (const c of cuisines) expect(c.recipeIds.length).toBeGreaterThan(0);
  });
  it('puts every tradition recipe under its cuisine and leaves everyday basics out', () => {
    const cuisines = homeCuisines();
    const listed = new Set(cuisines.flatMap((c) => c.recipeIds));
    for (const r of allRecipes()) expect(listed.has(r.id), r.id).toBe(r.traditions.length > 0);
  });
  it('lists the African and Australian cuisines now that they have priced recipes, but not Pacific and Maori, which still has none', () => {
    const ids = homeCuisines().map((c) => c.tradition);
    for (const id of ['west-african', 'east-african', 'australian']) expect(ids).toContain(id);
    expect(ids).not.toContain('pacific-maori');
  });
  it('includes the three dishes added from credited sources', () => {
    const ids = homeCuisines().flatMap((c) => c.recipeIds);
    for (const id of ['shakshuka', 'congee', 'egg-and-veg-fried-rice']) expect(ids).toContain(id);
    for (const id of ['shakshuka', 'congee', 'egg-and-veg-fried-rice']) expect(allRecipes().find((r) => r.id === id)?.credit).toMatch(/CC BY-SA 4\.0\. Method written by us\.$/);
  });
  it('adds pho, laksa, dolmades, jollof, githeri and damper, each credited, priced and under the right cuisine', () => {
    const want: Record<string, string> = { 'pho-ga': 'vietnamese', 'laksa-home': 'indonesian-malaysian', dolmades: 'greek', 'jollof-rice': 'west-african', githeri: 'east-african', 'drovers-damper': 'australian' };
    const cuisines = homeCuisines();
    const prices = priceTable();
    for (const [id, trad] of Object.entries(want)) {
      expect(cuisines.find((c) => c.tradition === trad)?.recipeIds, id).toContain(id);
      const r = allRecipes().find((x) => x.id === id)!;
      expect(r.credit, id).toMatch(/CC BY-SA 4\.0\. Method written by us\.$/);
      const cents = recipeCostPerServeCents(r, prices);
      expect(cents, id).not.toBeNull();
      expect(cents!, id).toBeLessThanOrEqual(400);
    }
  });
  it('records each new source with an https URL, a CC BY-SA 4.0 licence and the 2026-12-06 check date', () => {
    const ids = ['wikibooks-pho-ga', 'wikibooks-stuffed-grape-leaves', 'wikibooks-jollof-rice', 'wikibooks-githeri', 'wikibooks-drovers-damper', 'wikipedia-laksa'];
    for (const id of ids) {
      const s = recipesData.sources.find((x) => x.id === id)!;
      expect(s, id).toBeDefined();
      expect(s.url, id).toMatch(/^https:\/\/en\.wik(ibooks|ipedia)\.org\//);
      expect(s.licence, id).toMatch(/CC BY-SA 4\.0/);
      expect(s.accessed, id).toBe('2026-12-06');
    }
  });
  it('keeps vine leaves to a sample estimate from the AFCD row F009491', () => {
    const row = recipesData.ingredients.find((i) => i.id === 'vine-leaf-canned')!;
    expect(row.nutritionCode).toBe('F009491');
    expect(row.nutritionSourceId).toBe('afcd-r3');
    expect(priceTable().get('vine-leaf-canned')).toBeGreaterThan(0);
  });
  it('returns copies', () => {
    homeCuisines()[0].recipeIds.push('x');
    expect(homeCuisines()[0].recipeIds).not.toContain('x');
  });
});
