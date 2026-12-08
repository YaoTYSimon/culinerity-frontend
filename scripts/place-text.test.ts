// @vitest-environment node
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportPlaceText, type PlaceCore } from './export-place-text.mjs';
import { importPlaceText } from './import-place-text.mjs';
import { loadContentCore, loadPlaceCore } from './lib/placeText.mjs';
import { lostFacts, placeTextKey } from '../packages/core/src/places/text';

const core = (strings: string[]): PlaceCore => ({ strings, codes: ['xx'], placeTextKey, lostFacts });
const json = async (file: string) => JSON.parse(await readFile(file, 'utf8'));

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), 'place-text-'));
  const tables = join(dir, 'tables');
  await mkdir(tables);
  const translate = async (map: Record<string, string>) => {
    await mkdir(join(dir, 'out', 'xx'), { recursive: true });
    await writeFile(join(dir, 'out', 'xx', 'chunk-00.json'), JSON.stringify(map));
  };
  return { dir, tables, translate };
}

describe('export and import of place text', () => {
  it('imports good translations by the hash of the English, and leaves out one that lost a number', async () => {
    const { dir, tables, translate } = await setup();
    const data = core(['Open 9am', 'Closed 25 December', 'Bring a bag']);
    expect(await exportPlaceText(data, dir, { tables })).toMatchObject({ strings: 3, chunks: 1 });
    expect(await json(join(dir, 'src', 'chunk-00.json'))).toEqual({ 0: 'Open 9am', 1: 'Closed 25 December', 2: 'Bring a bag' });
    await translate({ 0: 'Abre 9', 1: 'Cerrado en Navidad', 2: 'Trae una bolsa' });
    const [report] = await importPlaceText(data, dir, { tables });
    expect(report).toMatchObject({ code: 'xx', translated: 2, missing: 1 });
    expect(report.rejected).toMatchObject([{ index: '1', why: 'lost 25' }]);
    expect(await json(join(tables, 'xx.json'))).toEqual({ [placeTextKey('Open 9am')]: 'Abre 9', [placeTextKey('Bring a bag')]: 'Trae una bolsa' });
  });

  it('on a later pass asks only for new or changed wording, and drops what the data no longer has', async () => {
    const { dir, tables, translate } = await setup();
    await writeFile(join(tables, 'xx.json'), JSON.stringify({ [placeTextKey('Open 9am')]: 'Abre 9', [placeTextKey('Bring a bag')]: 'Trae una bolsa' }));
    const data = core(['Open 10am', 'Bring a bag']);
    await exportPlaceText(data, dir, { tables });
    expect(await json(join(dir, 'src', 'all.json'))).toEqual(['Open 10am']);
    await translate({ 0: 'Abre 10' });
    await importPlaceText(data, dir, { tables });
    expect(await json(join(tables, 'xx.json'))).toEqual({ [placeTextKey('Open 10am')]: 'Abre 10', [placeTextKey('Bring a bag')]: 'Trae una bolsa' });
  });

  it('reads the strings from the real places through core', async () => {
    const real = await loadPlaceCore();
    expect(real.codes).toHaveLength(13);
    expect(real.strings.length).toBeGreaterThan(1000);
  });
});

describe('export and import of the screens’ own text', () => {
  it('lists it with the safety wording last, and refuses a lost place, number, phone or official name', async () => {
    const real = await loadContentCore();
    expect(real.strings.length).toBeGreaterThan(900);
    const first = real.strings.findIndex((s) => real.apart!.has(s));
    expect(real.strings.slice(first).every((s) => real.apart!.has(s))).toBe(true);
    const lost = real.lostFacts;
    expect(lost('Eat by {day}', 'Comer antes del {día}')).toEqual(['{day}', '{día}']);
    expect(lost('{pct} of {pct} is {delta}', '{pct} es {delta}')).toEqual(['{pct}']);
    expect(lost('Lifeline {phone}, any time.', 'Línea de vida {phone}')).toEqual(['Lifeline']);
    expect(lost('Helpline 1800 007 007.', 'Línea 007 007 1800')).toContain('1800 007 007');
    expect(lost('Chicken needs 74°C.', 'El pollo necesita 74°C.')).toEqual([]);
  });
});
