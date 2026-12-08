// Shared by export-place-text and import-place-text: the strings come from the same core functions the app uses.
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CORE = fileURLToPath(new URL('../../packages/core/src', import.meta.url));
export const TABLE_DIR = join(CORE, 'i18n/placeText');

/** { strings: every English string the places can show, codes: the languages, placeTextKey, lostFacts }. */
export async function loadPlaceCore() {
  const contents = `
    export { placeData } from './places/generated/places.generated';
    export { placeStrings, placeTextKey, lostFacts } from './places/text';
    export { LANGUAGES } from './i18n/languages';
  `;
  const out = await build({ stdin: { contents, resolveDir: CORE, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
  const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
  return {
    strings: [...new Set(mod.placeData.places.flatMap(mod.placeStrings))],
    codes: mod.LANGUAGES.map((l) => l.code).filter((c) => c !== 'en'),
    placeTextKey: mod.placeTextKey,
    lostFacts: mod.lostFacts,
  };
}

export const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

/** A language's committed table; empty when it has none yet. */
export async function readTable(dir, code) {
  try {
    return await readJson(join(dir, `${code}.json`));
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
}

export const option = (args, name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
