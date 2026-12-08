// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/*
 * What a first visit has to download before it can show a screen: the scripts and styles index.html names. People
 * here are often on cheap phones and small data plans, so a change that pulls a dataset or a language back into the
 * first load fails the run. Photos and fonts are not counted.
 */
const FIRST_LOAD_GZIP_BUDGET = 240_000;
const ROOT = fileURLToPath(new URL('..', import.meta.url));

describe('production build budget', () => {
  const out = mkdtempSync(join(tmpdir(), 'culinerity-budget-'));
  let first: string[] = [];
  const text = (f: string) => readFileSync(join(out, f), 'utf8');

  beforeAll(() => {
    const vite = join(dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin/vite.js');
    execFileSync(process.execPath, [vite, 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, env: { ...process.env, NODE_ENV: 'production' } });
    first = [...text('index.html').matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
  }, 120_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it(`keeps the first load under ${FIRST_LOAD_GZIP_BUDGET / 1000} kB gzipped`, () => {
    expect(first.length).toBeGreaterThan(1);
    const total = first.reduce((n, f) => n + gzipSync(readFileSync(join(out, f))).length, 0);
    expect(total).toBeLessThan(FIRST_LOAD_GZIP_BUDGET);
  });

  // One string that only that dataset or language holds, found in the build but never in the first load.
  it.each([
    ['the places dataset', 'src/places'],
    ['the postcode centroids', 'centroids'],
    ['the official register', 'register'],
    ['the recipes', 'recipes'],
    ['the Vietnamese text', 'vi'],
    ['the Arabic text', 'ar'],
  ])('leaves %s out of the first load', (_name, which) => {
    const marker = MARKERS[which]();
    const js = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);
    expect(js.some((f) => text(f).includes(marker)), 'the marker is in the build, so this check can fail').toBe(true);
    expect(first.filter((f) => f.endsWith('.js') && text(f).includes(marker))).toEqual([]);
  });

  // Nothing to look for until the translations have been imported.
  const translations = (folder: string, code: string) => Object.values(JSON.parse(readFileSync(join(ROOT, `packages/core/src/i18n/${folder}/${code}.json`), 'utf8')) as Record<string, string>);
  describe.each(['placeText', 'contentText'])('%s', (folder) => {
    it.skipIf(translations(folder, 'vi').length === 0)('stays out of the first load', () => {
      const marker = translations(folder, 'vi').find((v) => v.length > 30 && !/["'\\\n]/.test(v))!;
      const js = readdirSync(join(out, 'assets')).filter((f) => f.endsWith('.js')).map((f) => `assets/${f}`);
      expect(js.some((f) => text(f).includes(marker)), 'the marker is in the build, so this check can fail').toBe(true);
      expect(first.filter((f) => f.endsWith('.js') && text(f).includes(marker))).toEqual([]);
    });
  });

  const source = (p: string) => readFileSync(join(ROOT, 'packages/core/src', p), 'utf8');
  const found = (p: string, re: RegExp) => {
    const m = source(p).match(re);
    if (!m) throw new Error(`no marker in ${p}`);
    return m[1];
  };
  const MARKERS: Record<string, () => string> = {
    'src/places': () => found('places/generated/places.generated.ts', /"address": "([^"\\']{20,})"/),
    centroids: () => 'Mount Dandenong',
    register: () => found('places/generated/register.generated.ts', /"([A-Z][^"\\']{6,} (?:Street|Lane) [^"\\']{3,})"/),
    recipes: () => found('recipes/generated/recipes.generated.ts', /"steps": \[\s*"([^"\\']{30,})"/),
    vi: () => found('i18n/vi.ts', /'welcome\.find':\s*'([^'\\]+)'/),
    ar: () => found('i18n/ar.ts', /'welcome\.find':\s*'([^'\\]+)'/),
  };
});
