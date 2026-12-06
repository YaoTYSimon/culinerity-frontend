import { describe, expect, it } from 'vitest';
import { allRecipes, SEED_DATA } from '@culinerity/core';
import { DISH_PHOTO, photoFor, photoUrl, PHOTO_CREDITS, PHOTO_IDS } from './index';

const IDS = ['burger', 'hot-chips', 'bubble-tea', 'instant-noodles', 'pizza', 'fried-chicken', 'kebab', 'pastry', 'soft-drink', 'chocolate'];

describe('photoFor', () => {
  it('resolves every photographed craving', () => {
    for (const id of IDS) expect(photoFor(id), id).toMatch(/\.jpg/);
  });
  it('resolves swaps and recipes through their dish photo', () => {
    expect(photoFor('smash-burger')).toBe(photoFor('burger'));
    expect(photoFor('scrambled-eggs-toast')).toBe(photoFor('eggs-on-toast'));
  });
  it('returns undefined for unknown ids', () => {
    expect(photoFor('nope')).toBeUndefined();
    expect(photoFor('toString')).toBeUndefined();
  });
});

describe('dish photos', () => {
  const ids = [...new Set([...SEED_DATA.allCravingIds, ...SEED_DATA.swaps.map((s) => s.alternativeId), ...allRecipes().map((r) => r.id)])];
  // No honest photo exists (Pixabay only has spring rolls for a Chiko Roll, a woman at a stall for a gozleme, no vanilla slice at all, no jam-and-cream sandwich biscuit, no chocolate milk, no Vegemite toast, no spaghetti on toast, no Weet-Bix, no sticky date pudding, no plain congee: the only Pixabay hit was a dark sweet porridge, no cheese and bacon roll, no canned fruit and custard and, in batch 11, no Cherry Ripe, chocolate-coated peanuts or sultanas or cola float; batch 10 also re-searched the older drawing-only ones and found no plain, honest match, since the only hot dog photos were an AI-looking street shot and a Costco-wrapped one, the chicken wraps came from a rejected contributor, and the Vegemite hit was a jar), so these show the drawing, never a different food.
  const DRAWING_ONLY = ['chiko-roll', 'gozleme', 'vanilla-slice', 'jam-cream-biscuits', 'flavoured-milk', 'hot-dog', 'chicken-wrap', 'vegemite-toast', 'spaghetti-on-toast', 'weetbix', 'sticky-date-pudding', 'congee', 'cheese-bacon-roll', 'fruit-custard', 'damper', 'sultana-bran', 'githeri', 'drovers-damper', 'cherry-ripe', 'choc-peanuts', 'choc-sultanas', 'cola-float', 'wafer-bar'];
  it('gives every craving, swap food and recipe a photo, except the drawing-only ones', () => {
    const missing = ids.filter((id) => !photoFor(id) && !DRAWING_ONLY.includes(id));
    expect(missing, `add a row to DISH_PHOTO for: ${missing.join(', ')}`).toEqual([]);
  });
  it('points every row at a photo file', () => {
    const bad = Object.entries(DISH_PHOTO).filter(([, dish]) => !PHOTO_IDS.includes(dish));
    expect(bad).toEqual([]);
  });
  it('has no stale ids and no row that hides an id own photo', () => {
    expect(Object.keys(DISH_PHOTO).filter((id) => !ids.includes(id))).toEqual([]);
    expect(Object.keys(DISH_PHOTO).filter((id) => PHOTO_IDS.includes(id))).toEqual([]);
  });
});

const WELCOME = ['welcome-curry', 'welcome-soup', 'welcome-pancakes'] as const;

describe('photoUrl', () => {
  it('resolves the three welcome photos', () => {
    for (const name of WELCOME) expect(photoUrl(name), name).toMatch(/\.jpg/);
  });
});

const HEADERS = ['budget-harvest', 'policy-shared-meal', 'signin-cups', 'nearby-market'] as const;

describe('photoUrl (screen headers)', () => {
  it('resolves the four header photos', () => {
    for (const name of HEADERS) expect(photoUrl(name), name).toMatch(/\.jpg/);
  });
});

describe('PHOTO_CREDITS', () => {
  it('has one complete entry per photo', () => {
    expect(PHOTO_CREDITS).toHaveLength(PHOTO_IDS.length);
    expect(PHOTO_CREDITS.map((c) => c.itemId).sort()).toEqual([...PHOTO_IDS].sort());
    for (const c of PHOTO_CREDITS) {
      expect(c.title, c.itemId).toBeTruthy();
      expect(['CC0', 'Pixabay Content Licence'], c.itemId).toContain(c.licence);
      expect(c.creator, c.itemId).toBeTruthy();
      expect(c.licenceUrl, c.itemId).toMatch(/^https:\/\//);
      expect(c.sourceUrl, c.itemId).toMatch(c.licence === 'CC0' ? /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/ : /^https:\/\/pixabay\.com\/photos\//);
    }
  });
});
