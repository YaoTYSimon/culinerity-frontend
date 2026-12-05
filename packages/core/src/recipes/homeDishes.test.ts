import { describe, expect, it } from 'vitest';
import { traditions } from '../cultural/source';
import { homeCuisines } from './homeDishes';
import { allRecipes } from './source';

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
  it('does not list a cuisine the data does not cover', () => {
    const ids = homeCuisines().map((c) => c.tradition);
    for (const none of ['east-african', 'pacific-maori', 'australian']) expect(ids).not.toContain(none);
  });
  it('includes the three dishes added from credited sources', () => {
    const ids = homeCuisines().flatMap((c) => c.recipeIds);
    for (const id of ['shakshuka', 'congee', 'egg-and-veg-fried-rice']) expect(ids).toContain(id);
    for (const id of ['shakshuka', 'congee', 'egg-and-veg-fried-rice']) expect(allRecipes().find((r) => r.id === id)?.credit).toMatch(/CC BY-SA 4\.0\. Method written by us\.$/);
  });
  it('returns copies', () => {
    homeCuisines()[0].recipeIds.push('x');
    expect(homeCuisines()[0].recipeIds).not.toContain('x');
  });
});
