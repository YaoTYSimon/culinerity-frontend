// Checks a reviewed CSV and prints a diff report. It never writes to the catalogue.
//   node scripts/import-translation-review.mjs <file.csv> [--lang code]   (the language defaults to the file name, e.g. vi.csv)
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogue } from './lib/loadCatalogue.mjs';
import { checkReview, formatReport } from './lib/translationReview.mjs';

/** Returns { lang, result, report } for a CSV text and a catalogue; throws a plain Error for an unknown language. */
export function reviewCsv(catalogue, csvText, code) {
  const l = catalogue.languages.find((x) => x.code === code);
  if (!l) throw new Error(`Unknown language "${code}". Known: ${catalogue.languages.map((x) => x.code).join(', ')}.`);
  const result = checkReview({ csvText, english: catalogue.en, messages: l.messages, tag: l.tag });
  return { lang: code, result, report: formatReport({ lang: code, result }) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--lang');
  if (!file) { console.error('Usage: node scripts/import-translation-review.mjs <file.csv> [--lang code]'); process.exit(2); }
  const code = args.includes('--lang') ? args[args.indexOf('--lang') + 1] : basename(file).replace(/\.csv$/i, '');
  try {
    const { result, report } = reviewCsv(await loadCatalogue(), await readFile(resolve(file), 'utf8'), code);
    console.log(report);
    process.exit(result.errors.length ? 1 : 0);
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
}
