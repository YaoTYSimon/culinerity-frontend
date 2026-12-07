// Loads the TypeScript i18n catalogue from source (no build step, no network) by bundling it in memory with esbuild.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const ENTRY = fileURLToPath(new URL('../../packages/core/src/i18n/index.ts', import.meta.url));

/** { en: {key: text}, languages: [{ code, tag, native, dir, reviewed, messages }] } for the real catalogue, English excluded from languages. */
export async function loadCatalogue() {
  const out = await build({ entryPoints: [ENTRY], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' });
  const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
  await mod.loadAllLanguages();
  return {
    en: { ...mod.en },
    languages: mod.LANGUAGES.filter((l) => l.code !== 'en').map((l) => ({ code: l.code, tag: l.tag, native: l.native, dir: l.dir, reviewed: l.reviewed, messages: { ...l.messages } })),
  };
}
