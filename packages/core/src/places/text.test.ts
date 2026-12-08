import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../i18n/languages';
import { loadPlaceText } from '../i18n/placeText';
import { placeData } from './generated/places.generated';
import { hasWords, lostFacts, placeStrings, placeTextKey } from './text';
import type { Place } from './types';

const strings = [...new Set((placeData.places as Place[]).flatMap(placeStrings))];
const byKey = new Map(strings.map((s) => [placeTextKey(s), s]));

describe('place strings', () => {
  it('lists the note, both forms of the hours, notices, the menu line and a worded amount', () => {
    const place = {
      note: 'Bring a bag.',
      hours: 'Monday 9am to 1pm; Friday (not in January; ring first) 2pm to 4pm',
      notices: [{ text: 'Closed 25 December.', until: '2026-12-26' }],
      prices: { items: [{ name: 'Chips', price: '$6' }], sourceId: 's', checked: '2026-01-01' },
      charge: { amount: '$4' },
    } as Place;
    expect(placeStrings(place)).toEqual([
      'Bring a bag.',
      'Monday 9am to 1pm; Friday (not in January; ring first) 2pm…',
      'Monday 9am to 1pm',
      'Friday (not in January; ring first) 2pm to 4pm',
      'Closed 25 December.',
      'Chips $6',
    ]);
    expect(hasWords('$4')).toBe(false);
  });
});

describe('translation keys', () => {
  it('have no collision across the whole dataset', () => {
    expect(strings.length).toBeGreaterThan(1000);
    expect(byKey.size).toBe(strings.length);
  });

  it('are stable, and change with any change to the English', () => {
    expect(placeTextKey('Monday 9am to 1pm')).toBe(placeTextKey('Monday 9am to 1pm'));
    expect(placeTextKey('Monday 9am to 1pm')).not.toBe(placeTextKey('Monday 9am to 2pm'));
    expect(placeTextKey('Closed')).not.toBe(placeTextKey('Closed.'));
  });
});

describe('lostFacts', () => {
  it('accepts a translation that keeps every number, even with more of its own', () => {
    expect(lostFacts('Closed 25 December. Phone (03) 9347 7077.', '12月25日关闭。电话 (03) 9347 7077。')).toEqual([]);
  });

  it('finds a changed time, a dropped repeat, a rewritten price and an altered address', () => {
    expect(lostFacts('Open to 6:30pm', 'Mở đến 18:30')).toEqual(['6']);
    expect(lostFacts('9am Monday and 9am Friday', 'T2 9h và T6')).toEqual(['9']);
    expect(lostFacts('Chips $6.60', 'Patatine $6,60')).toEqual(['$6.60']);
    expect(lostFacts('See www.example.org/food.', 'www.example.org 参阅')).toEqual(['www.example.org/food']);
  });
});

describe.each(LANGUAGES.filter((l) => l.code !== 'en').map((l) => l.code))('the committed %s translations', (code) => {
  // Entries for wording the data no longer has are never looked up, so only current wording is checked.
  it('keep every number, price and address of the English', async () => {
    const bad = Object.entries(await loadPlaceText(code)).flatMap(([key, translated]) => {
      const english = byKey.get(key);
      const lost = english ? lostFacts(english, translated) : [];
      return lost.length ? [{ english, translated, lost }] : [];
    });
    expect(bad).toEqual([]);
  });
});
