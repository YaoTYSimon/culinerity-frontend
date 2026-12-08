// Merges translated chunks into packages/core/src/i18n/placeText/<lang>.json. Run by hand: no network.
//   node scripts/import-place-text.mjs --from <dir> [--content] [--lang code]
// --content writes packages/core/src/i18n/contentText/ instead, and also drops a translation that lost a {name}
// place or an official name.
// <dir> is what export-place-text.mjs wrote, plus out/<lang>/chunk-NN.json. A translation that dropped or changed a
// number, price or address is left out (the app then shows the English). Entries for wording the data no longer has
// are removed.
import { readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TABLE_DIR, loadContentCore, loadPlaceCore, option, readJson, readTable } from './lib/placeText.mjs';

async function chunksIn(dir) {
  try {
    return (await readdir(dir)).filter((f) => /^chunk-\d+\.json$/.test(f)).sort();
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

/** One table per line-per-entry file, sorted by key so a later pass gives a small diff. */
const serialise = (table) => `${JSON.stringify(Object.fromEntries(Object.keys(table).sort().map((k) => [k, table[k]])), null, 0).replace(/","/g, '",\n"')}\n`;

export async function importPlaceText(core, from, { lang, tables = core.tables ?? TABLE_DIR } = {}) {
  const english = await readJson(join(from, 'src', 'all.json'));
  const current = new Map(core.strings.map((s) => [core.placeTextKey(s), s]));
  const report = [];
  for (const code of lang ? [lang] : core.codes) {
    const table = await readTable(tables, code);
    const rejected = [];
    for (const file of await chunksIn(join(from, 'out', code))) {
      let chunk;
      try {
        chunk = await readJson(join(from, 'out', code, file));
      } catch {
        rejected.push({ file, why: 'not valid JSON' });
        continue;
      }
      for (const [index, value] of Object.entries(chunk)) {
        const source = english[Number(index)];
        const text = typeof value === 'string' ? value.trim() : '';
        if (source === undefined || !text) { rejected.push({ file, index, why: source === undefined ? 'unknown index' : 'empty' }); continue; }
        const lost = core.lostFacts(source, text);
        if (lost.length) rejected.push({ file, index, why: `lost ${lost.join(' ')}`, english: source });
        else table[core.placeTextKey(source)] = text;
      }
    }
    // Only wording the data still has, and only translations that still pass the check.
    const kept = Object.fromEntries(Object.entries(table).filter(([k, v]) => current.has(k) && !core.lostFacts(current.get(k), v).length));
    await writeFile(join(tables, `${code}.json`), serialise(kept));
    report.push({ code, translated: Object.keys(kept).length, missing: current.size - Object.keys(kept).length, rejected });
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const from = option(args, '--from');
  if (!from) { console.error('Give --from <dir>.'); process.exit(1); }
  const core = await (args.includes('--content') ? loadContentCore() : loadPlaceCore());
  const lang = option(args, '--lang');
  if (lang && !core.codes.includes(lang)) { console.error('No such language.'); process.exit(1); }
  for (const r of await importPlaceText(core, resolve(from), { lang })) {
    console.log(`${r.code}: ${r.translated} translated, ${r.missing} still English, ${r.rejected.length} rejected`);
    for (const x of r.rejected) console.log(`  ${x.file} ${x.index ?? ''} ${x.why}${x.english ? ` | ${x.english.slice(0, 90)}` : ''}`);
  }
}
