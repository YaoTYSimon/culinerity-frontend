// Pure helpers for the translation review kit: CSV reading and writing, the priority marker, and the checks and
// diff for a reviewed CSV. No network and no writes here; the two scripts decide what to print or save.

export const COLUMNS = ['key', 'priority', 'english', 'draft', 'reviewer_comment', 'status'];
export const STATUSES = ['draft', 'ok', 'changed', 'unsure'];

/** Keys a reviewer should look at first: the check-in questions and anything about food safety, allergens, raw food or medicine. */
const PRIORITY_KEY = /^q\.|foodsafety/i;
const PRIORITY_TEXT = /food safety|allerg|\braw\b|undercook|poison|unsafe|pregnan|medic|fever|listeria|salmonella|e\. ?coli|leftover|fridge/i;

export function isPriority(key, english) {
  return PRIORITY_KEY.test(key) || PRIORITY_TEXT.test(english ?? '');
}

/** The {name} holes in a string, sorted, so two strings can be compared as multisets. Plural "|" forms are left unchanged. */
export function placeholders(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function quote(cell) {
  const s = String(cell ?? '');
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows (arrays of cells) to CSV text with CRLF line ends and a UTF-8 byte order mark so spreadsheets read the scripts correctly. */
export function toCsv(rows) {
  return '﻿' + rows.map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n';
}

/** RFC 4180 reader: quoted cells, doubled quotes, newlines inside quotes. Drops a leading byte order mark and blank lines. */
export function parseCsv(text) {
  const src = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += c;
  }
  if (inQuotes) throw new Error('CSV ends inside a quoted cell (a quote mark is not closed).');
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

/**
 * One review sheet for a language: a header and a row per English key, priority rows first (catalogue order otherwise).
 * `english` and `messages` are key to string maps; a key the language lacks gets an empty draft and the status "missing".
 */
export function reviewRows(english, messages) {
  const rows = Object.keys(english).map((key) => {
    const draft = messages[key];
    const has = typeof draft === 'string' && draft !== '';
    return { key, priority: isPriority(key, english[key]), cells: [key, isPriority(key, english[key]) ? 'priority' : '', english[key], has ? draft : '', '', has ? 'draft' : 'missing'] };
  });
  const ordered = [...rows.filter((r) => r.priority), ...rows.filter((r) => !r.priority)];
  return [COLUMNS, ...ordered.map((r) => r.cells)];
}

/** Number of plural forms a language uses, from its own rules; 2 when the tag is unknown to Intl. */
export function pluralFormCount(tag) {
  try {
    return new Intl.PluralRules(tag).resolvedOptions().pluralCategories.length;
  } catch {
    return 2;
  }
}

/**
 * Checks a reviewed CSV against the English catalogue and the current draft. Returns { errors, warnings, changes, summary }.
 * It reads only; the caller prints. Errors: wrong columns, duplicate/missing/unknown keys, empty text, changed
 * placeholders, plural form count wrong. Warnings: English source cell edited, unknown status, a changed priority
 * row with no comment.
 */
export function checkReview({ csvText, english, messages, tag }) {
  const errors = [];
  const warnings = [];
  const changes = [];
  let table;
  try {
    table = parseCsv(csvText);
  } catch (e) {
    return { errors: [e.message], warnings, changes, summary: null };
  }
  const [header = [], ...body] = table;
  if (header.join('|') !== COLUMNS.join('|')) {
    return { errors: [`Header must be exactly: ${COLUMNS.join(',')} (found: ${header.join(',') || 'nothing'}).`], warnings, changes, summary: null };
  }
  const seen = new Set();
  const forms = pluralFormCount(tag);
  body.forEach((cells, i) => {
    const line = i + 2;
    if (cells.length !== COLUMNS.length) { errors.push(`Line ${line}: expected ${COLUMNS.length} columns, found ${cells.length}.`); return; }
    const [key, priority, source, text, comment, status] = cells;
    if (seen.has(key)) { errors.push(`Line ${line}: key "${key}" appears more than once.`); return; }
    seen.add(key);
    if (!(key in english)) { errors.push(`Line ${line}: unknown key "${key}".`); return; }
    if (text.trim() === '') { errors.push(`${key}: the text is empty. Leave the original draft or write a translation; never blank.`); return; }
    if (source !== english[key]) warnings.push(`${key}: the English source cell was edited; the catalogue's English is used.`);
    if (status && !STATUSES.includes(status)) warnings.push(`${key}: status "${status}" is not one of ${STATUSES.join(', ')}.`);
    if (!samePlaceholders(english[key], text)) {
      errors.push(`${key}: placeholders changed. English has ${fmt(placeholders(english[key]))}, the text has ${fmt(placeholders(text))}. Keep every {name} exactly, unchanged.`);
    }
    const enForms = english[key].split('|').length;
    const textForms = text.split('|').length;
    if (enForms > 1 && ![1, 2, forms].includes(textForms)) errors.push(`${key}: plural forms are split by "|" and ${tag} uses 1, 2 or ${forms}; found ${textForms}.`);
    if (enForms === 1 && textForms > 1) errors.push(`${key}: contains "|" but the English has no plural forms.`);
    const draft = messages[key] ?? '';
    if (text !== draft) {
      changes.push({ key, priority: priority === 'priority' || isPriority(key, english[key]), before: draft, after: text, comment, status });
      if ((priority === 'priority' || isPriority(key, english[key])) && comment.trim() === '') warnings.push(`${key}: a priority line was changed without a reviewer comment.`);
    }
  });
  for (const key of Object.keys(english)) if (!seen.has(key)) errors.push(`Missing key "${key}".`);
  const summary = { rows: body.length, keys: Object.keys(english).length, changed: changes.length, priorityChanged: changes.filter((c) => c.priority).length, unchanged: body.length - changes.length };
  return { errors, warnings, changes, summary };
}

const fmt = (list) => (list.length ? list.map((n) => `{${n}}`).join(' ') : 'none');

// Same names; and, outside plural messages (where forms may legitimately repeat or drop a name), the same count of each.
function samePlaceholders(a, b) {
  if (a.includes('|') || b.includes('|')) return [...new Set(placeholders(a))].join(',') === [...new Set(placeholders(b))].join(',');
  return placeholders(a).join(',') === placeholders(b).join(',');
}

/** The printed diff report for the result of checkReview. */
export function formatReport({ lang, result }) {
  const out = [];
  out.push(`Review check for ${lang} (nothing is written to the catalogue)`);
  if (result.summary) {
    const s = result.summary;
    out.push(`Rows: ${s.rows} of ${s.keys}. Changed: ${s.changed} (${s.priorityChanged} priority). Unchanged: ${s.unchanged}.`);
  }
  if (result.errors.length) out.push('', `ERRORS (${result.errors.length}), fix these before the sheet can be accepted:`, ...result.errors.map((e) => `  - ${e}`));
  if (result.warnings.length) out.push('', `Warnings (${result.warnings.length}):`, ...result.warnings.map((w) => `  - ${w}`));
  if (result.changes.length) {
    out.push('', 'Changes (priority first):');
    for (const c of [...result.changes.filter((c) => c.priority), ...result.changes.filter((c) => !c.priority)]) {
      out.push(`  ${c.priority ? '[priority] ' : ''}${c.key}${c.status ? ` (${c.status})` : ''}`, `    - ${c.before}`, `    + ${c.after}`);
      if (c.comment) out.push(`    note: ${c.comment}`);
    }
  }
  out.push('', result.errors.length ? 'Result: NOT valid.' : 'Result: valid. To apply it, a maintainer edits the catalogue file by hand and records the reviewer role and date.');
  return out.join('\n');
}
