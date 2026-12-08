// Writes the place strings that still need translating, for a translator to work through. Run by hand: no network.
//   node scripts/export-place-text.mjs --out <dir> [--content] [--lang code] [--all]
// --content lists the screens' own text (long pages, recipes, safety and help lines) instead of the places'.
// Translators keep every {name} place, number, price, address and official name.
// Writes <dir>/src/all.json (array of English) and <dir>/src/chunk-NN.json ({ index: english }). A translator writes
// <dir>/out/<lang>/chunk-NN.json ({ index: translation }); then run import-place-text.mjs --from <dir>.
// A string is listed when a language (or --lang) has no translation of its exact wording; --all lists every one.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TABLE_DIR, loadContentCore, loadPlaceCore, option, readTable } from './lib/placeText.mjs';

const CHUNK_CHARS = 12_000;

export async function exportPlaceText(core, out, { lang, all = false, tables = core.tables ?? TABLE_DIR } = {}) {
  const have = all ? [] : await Promise.all((lang ? [lang] : core.codes).map((c) => readTable(tables, c)));
  const todo = all ? core.strings : core.strings.filter((s) => have.some((t) => t[core.placeTextKey(s)] === undefined));
  const dir = join(out, 'src');
  await mkdir(dir, { recursive: true });
  // Chunks from an earlier run would no longer match all.json.
  for (const f of await readdir(dir)) if (/^chunk-\d+\.json$/.test(f)) await rm(join(dir, f));
  await writeFile(join(dir, 'all.json'), JSON.stringify(todo));
  let chunk = [];
  let size = 0;
  let chunks = 0;
  const flush = async () => {
    if (!chunk.length) return;
    await writeFile(join(dir, `chunk-${String(chunks++).padStart(2, '0')}.json`), JSON.stringify(Object.fromEntries(chunk), null, 1));
    chunk = [];
    size = 0;
  };
  for (const [i, s] of todo.entries()) {
    // The strings set apart start a chunk of their own.
    if (i > 0 && core.apart?.has(s) && !core.apart.has(todo[i - 1])) await flush();
    chunk.push([i, s]);
    size += s.length;
    if (size > CHUNK_CHARS) await flush();
  }
  await flush();
  return { strings: todo.length, chars: todo.join('').length, chunks };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const out = option(args, '--out');
  if (!out) { console.error('Give --out <dir>.'); process.exit(1); }
  const core = await (args.includes('--content') ? loadContentCore() : loadPlaceCore());
  const lang = option(args, '--lang');
  if (lang && !core.codes.includes(lang)) { console.error('No such language.'); process.exit(1); }
  const r = await exportPlaceText(core, resolve(out), { lang, all: args.includes('--all') });
  console.log(`${r.strings} of ${core.strings.length} strings to translate (${r.chars} characters, ${r.chunks} chunks) -> ${join(resolve(out), 'src')}`);
}
