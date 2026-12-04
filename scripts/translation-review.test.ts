// @vitest-environment node
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportReviewSheets } from './export-translation-review.mjs';
import { reviewCsv } from './import-translation-review.mjs';
import { isPriority, parseCsv, toCsv } from './lib/translationReview.mjs';
import { loadCatalogue } from './lib/loadCatalogue.mjs';

const catalogue = {
  en: {
    'q.fies.0': 'Were you worried about food, "really"?',
    'swaps.count': '{n} craving|{n} cravings',
    'swaps.heading': '{n} swap for {name}|{n} swaps for {name}',
    'nav.home': 'Home',
    'tips.raw': 'Keep raw chicken apart.',
  },
  languages: [
    {
      code: 'xx',
      tag: 'en',
      messages: {
        'q.fies.0': 'Worried, line one\nline two, "q"',
        'swaps.count': '{n} thing|{n} things',
        'swaps.heading': '{n} for {name}|{n} for {name}s',
        'nav.home': 'Casa',
        'tips.raw': 'Raw apart.',
      },
    },
  ],
};

const sheet = async () => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'));
  await exportReviewSheets(catalogue, dir);
  return { dir, text: await readFile(join(dir, 'xx.csv'), 'utf8') };
};
const edit = (text: string, fn: (rows: string[][]) => void) => {
  const rows = parseCsv(text);
  fn(rows);
  return toCsv(rows);
};
const row = (rows: string[][], key: string) => rows.find((r) => r[0] === key)!;

describe('export', () => {
  it('writes one CSV per language with priority first and plurals, placeholders and quotes unchanged', async () => {
    const { dir, text } = await sheet();
    expect(await readdir(dir)).toEqual(['xx.csv']);
    const rows = parseCsv(text);
    expect(rows[0]).toEqual(['key', 'priority', 'english', 'draft', 'reviewer_comment', 'status']);
    expect(rows.slice(1, 3).map((r) => r[0])).toEqual(['q.fies.0', 'tips.raw']);
    expect(row(rows, 'q.fies.0')).toEqual(['q.fies.0', 'priority', catalogue.en['q.fies.0'], catalogue.languages[0].messages['q.fies.0'], '', 'draft']);
    expect(row(rows, 'swaps.heading')[2]).toBe('{n} swap for {name}|{n} swaps for {name}');
    expect(row(rows, 'swaps.heading')[3]).toBe('{n} for {name}|{n} for {name}s');
    expect(row(rows, 'nav.home')[1]).toBe('');
    expect(text.startsWith('﻿')).toBe(true);
  });
  it('marks check-in, food-safety, allergen and raw-food keys as priority', () => {
    expect(isPriority('q.B.2', 'x')).toBe(true);
    expect(isPriority('dest.foodsafety', 'Food safety')).toBe(true);
    expect(isPriority('a.b', 'Contains allergens')).toBe(true);
    expect(isPriority('a.b', 'Cook raw chicken')).toBe(true);
    expect(isPriority('nav.home', 'Home')).toBe(false);
  });
  it('writes every real language with the whole catalogue', async () => {
    const real = await loadCatalogue();
    const dir = await mkdtemp(join(tmpdir(), 'review-real-'));
    const written = await exportReviewSheets(real, dir);
    expect(written).toHaveLength(13);
    for (const w of written) {
      expect(w.rows).toBe(Object.keys(real.en).length);
      expect(w.priority).toBeGreaterThan(20);
    }
  });
});

describe('import (check only)', () => {
  it('accepts an untouched sheet with no changes', async () => {
    const { text } = await sheet();
    const r = reviewCsv(catalogue, text, 'xx');
    expect(r.result.errors).toEqual([]);
    expect(r.result.summary).toMatchObject({ changed: 0, unchanged: 5 });
    expect(r.report).toContain('Result: valid');
  });
  it('reports a reviewed change, with priority first and a note', async () => {
    const { text } = await sheet();
    const changed = edit(text, (rows) => {
      row(rows, 'nav.home')[3] = 'Inicio';
      const q = row(rows, 'q.fies.0');
      q[3] = 'Better wording';
      q[4] = 'More natural';
      q[5] = 'changed';
    });
    const r = reviewCsv(catalogue, changed, 'xx');
    expect(r.result.errors).toEqual([]);
    expect(r.result.summary).toMatchObject({ changed: 2, priorityChanged: 1 });
    expect(r.report.indexOf('[priority] q.fies.0')).toBeLessThan(r.report.indexOf('nav.home'));
    expect(r.report).toContain('- Casa');
    expect(r.report).toContain('+ Inicio');
    expect(r.report).toContain('note: More natural');
  });
  it('warns when a priority line changes with no comment', async () => {
    const { text } = await sheet();
    const r = reviewCsv(catalogue, edit(text, (rows) => { row(rows, 'tips.raw')[3] = 'Keep raw apart.'; }), 'xx');
    expect(r.result.warnings.join('\n')).toContain('tips.raw: a priority line was changed without a reviewer comment');
  });
  it('rejects empty text, changed placeholders, wrong plural count, missing, unknown and duplicate keys', async () => {
    const { text } = await sheet();
    const bad = edit(text, (rows) => {
      row(rows, 'nav.home')[3] = '  ';
      row(rows, 'swaps.heading')[3] = '{n} for {who}|{n} for {who}s';
      row(rows, 'swaps.count')[3] = 'a|b|c';
      rows.splice(rows.findIndex((r) => r[0] === 'tips.raw'), 1);
      rows.push(['nope', '', 'x', 'y', '', 'draft']);
      rows.push([...row(rows, 'q.fies.0')]);
    });
    const { errors } = reviewCsv(catalogue, bad, 'xx').result;
    const all = errors.join('\n');
    expect(all).toContain('nav.home: the text is empty');
    expect(all).toContain('swaps.heading: placeholders changed');
    expect(all).toContain('swaps.count: plural forms');
    expect(all).toContain('Missing key "tips.raw"');
    expect(all).toContain('unknown key "nope"');
    expect(all).toContain('key "q.fies.0" appears more than once');
    expect(reviewCsv(catalogue, bad, 'xx').report).toContain('Result: NOT valid');
  });
  it('rejects a wrong header, an unknown language and an unclosed quote', async () => {
    expect(reviewCsv(catalogue, 'a,b\n1,2\n', 'xx').result.errors[0]).toContain('Header must be exactly');
    expect(() => reviewCsv(catalogue, '', 'zz')).toThrow('Unknown language');
    const { text } = await sheet();
    expect(reviewCsv(catalogue, text + '"open', 'xx').result.errors[0]).toContain('quoted cell');
  });
  it('does not touch the catalogue it checks', async () => {
    const { text } = await sheet();
    const before = JSON.stringify(catalogue);
    reviewCsv(catalogue, edit(text, (rows) => { row(rows, 'nav.home')[3] = 'Inicio'; }), 'xx');
    expect(JSON.stringify(catalogue)).toBe(before);
  });
  it('a real exported sheet checks as valid for every language', async () => {
    const real = await loadCatalogue();
    const dir = await mkdtemp(join(tmpdir(), 'review-rt-'));
    for (const w of await exportReviewSheets(real, dir)) {
      const r = reviewCsv(real, await readFile(w.file, 'utf8'), w.code);
      expect(r.result.errors, w.code).toEqual([]);
      expect(r.result.summary?.changed, w.code).toBe(0);
    }
  });
});
