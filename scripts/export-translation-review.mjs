// Writes one review sheet (CSV) per draft language into dist-review/ (git-ignored). Run by hand: no network.
//   node scripts/export-translation-review.mjs [--out dir] [--lang code]
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogue } from './lib/loadCatalogue.mjs';
import { reviewRows, toCsv } from './lib/translationReview.mjs';

/** Writes the sheets for a catalogue ({ en, languages }) into `out`; returns [{ code, file, rows, priority }]. */
export async function exportReviewSheets(catalogue, out, only) {
  await mkdir(out, { recursive: true });
  const written = [];
  for (const l of catalogue.languages) {
    if (only && l.code !== only) continue;
    const rows = reviewRows(catalogue.en, l.messages);
    const file = join(out, `${l.code}.csv`);
    await writeFile(file, toCsv(rows), 'utf8');
    written.push({ code: l.code, file, rows: rows.length - 1, priority: rows.filter((r) => r[1] === 'priority').length });
  }
  return written;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const arg = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const out = resolve(arg('--out') ?? 'dist-review');
  const written = await exportReviewSheets(await loadCatalogue(), out, arg('--lang'));
  if (!written.length) { console.error('No such language.'); process.exit(1); }
  for (const w of written) console.log(`${w.code}: ${w.rows} rows (${w.priority} priority) -> ${w.file}`);
  console.log('\nGive a reviewer one CSV. They edit the "draft" column, add a reviewer_comment and set status (ok, changed or unsure).');
}
