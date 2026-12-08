// Shared by export-place-text and import-place-text (places, or the screens' text with --content): the strings come from the same core functions the app uses.
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CORE = fileURLToPath(new URL('../../packages/core/src', import.meta.url));
export const TABLE_DIR = join(CORE, 'i18n/placeText');

export const CONTENT_TABLE_DIR = join(CORE, 'i18n/contentText');
const UI_TEXT = fileURLToPath(new URL('../../src/content/uiText', import.meta.url));

async function bundle(contents) {
  const out = await build({ stdin: { contents, resolveDir: CORE, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
  return import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
}
const codesOf = (languages) => languages.map((l) => l.code).filter((c) => c !== 'en');

/** { strings: every English string the places can show, codes: the languages, placeTextKey, lostFacts }. */
export async function loadPlaceCore() {
  const mod = await bundle(`
    export { placeData } from './places/generated/places.generated';
    export { placeStrings, placeTextKey, lostFacts } from './places/text';
    export { LANGUAGES } from './i18n/languages';
  `);
  return {
    strings: [...new Set(mod.placeData.places.flatMap(mod.placeStrings))],
    codes: codesOf(mod.LANGUAGES),
    placeTextKey: mod.placeTextKey,
    lostFacts: mod.lostFacts,
  };
}

/**
 * The same for the screens' own text (`--content`): the data and core sentences plus every export of
 * src/content/uiText.ts. `apart` is the safety and money wording, put in its own chunks at the end.
 * The check also holds on to `{name}` places and official names.
 */
export async function loadContentCore() {
  const mod = await bundle(`
    export { contentStrings } from './i18n/contentStrings';
    export { lostContent } from './i18n/contentCheck';
    export { placeTextKey, hasWords } from './places/text';
    export { LANGUAGES } from './i18n/languages';
    export * as ui from ${JSON.stringify(UI_TEXT)};
  `);
  const { general, safety } = mod.contentStrings();
  const { HELP_TEXT, FOOD_SAFETY_TEXT, WHATIF_NOTICE, ...rest } = mod.ui;
  const text = (v) => (typeof v === 'string' ? [v] : Object.values(v));
  const apart = new Set([...[HELP_TEXT, FOOD_SAFETY_TEXT, WHATIF_NOTICE].flatMap(text), ...safety]);
  const open = [...Object.values(rest).flatMap(text), ...general].filter((s) => mod.hasWords(s) && !apart.has(s));
  return {
    strings: [...new Set([...open, ...apart])],
    apart,
    tables: CONTENT_TABLE_DIR,
    codes: codesOf(mod.LANGUAGES),
    placeTextKey: mod.placeTextKey,
    lostFacts: mod.lostContent,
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
