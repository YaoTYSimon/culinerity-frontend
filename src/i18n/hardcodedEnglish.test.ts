import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Scans the main-flow components for visible English written straight into the JSX: text between tags, and the
 * text attributes a screen reader or the eye meets (aria-label, placeholder, title, alt, summary, label).
 * Anything visible must come from the catalogue (`t('key')`). A string that is not catalogue copy goes in ALLOWED
 * with the reason.
 */
const ROOTS = ['src/ui', 'src/auth', 'src'];
/** Pages that stay in English by design (long official or legal text, with a translated note), and data-sourced text. */
const ENGLISH_BY_DESIGN = new Set([
  'src/ui/PolicyView.tsx', // data and policy: English page, one-line translated note
  'src/ui/FoodSafetyView.tsx', // food safety: English by design
  'src/ui/LazyErrorBoundary.tsx', // shown when the app code itself failed to load
  'src/main.tsx',
]);
const ATTRS = new Set(['aria-label', 'placeholder', 'title', 'alt', 'summary', 'label', 'aria-description']);
/** Exact strings that are not translatable copy: brand names, symbols, units, the one-letter or numeric glyphs. */
const ALLOWED = new Set(['Food Standards Australia New Zealand, Australian Food Composition Database Release 3', 'Culinerity', 'Hebcal.com', 'CC BY 4.0', 'AUD', 'kg', 'g', 'min', 'Wikimedia Commons', 'Pixabay']);

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'illustrations' ? [] : files(join(dir, e.name))) : /\.tsx$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : [],
  );
}

/** A capital letter, then a lower-case word, then more words: copy, not a class name or an id. */
const SENTENCE = /^[A-Z][a-z]+( [A-Za-z']+)+/;
const hasWords = (s: string) => /[A-Za-z]{2,}/.test(s);

export function findHardcoded(source: string, fileName = 'x.tsx'): string[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: string[] = [];
  /** Inside an element marked lang="en" the text is English on purpose (an official or long page kept in English). */
  const visit = (n: ts.Node) => {
    if (ts.isJsxElement(n) && n.openingElement.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.name.getText() === 'lang' && a.initializer && ts.isStringLiteral(a.initializer) && a.initializer.text === 'en')) return;
    if (ts.isJsxText(n)) {
      const text = n.getText().replace(/\s+/g, ' ').trim();
      if (text && hasWords(text) && !ALLOWED.has(text)) out.push(text);
    }
    if (ts.isJsxAttribute(n) && ATTRS.has(n.name.getText()) && n.initializer && ts.isStringLiteral(n.initializer)) {
      const text = n.initializer.text.trim();
      if (hasWords(text) && !ALLOWED.has(text)) out.push(`${n.name.getText()}="${text}"`);
    }
    // English sentences written as strings inside {expressions}: a capital, then lower-case words ("Not known").
    if (ts.isJsxExpression(n) && !(ts.isJsxAttribute(n.parent) && !ATTRS.has(n.parent.name.getText()))) {
      const lit = (x: ts.Node) => {
        if (ts.isJsxAttribute(x) && !ATTRS.has(x.name.getText())) return;
        const text = ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x) ? x.text : ts.isTemplateExpression(x) ? x.head.text : null;
        if (text !== null && SENTENCE.test(text.trim()) && !ALLOWED.has(text.trim())) out.push(`{${JSON.stringify(text.trim())}}`);
        ts.forEachChild(x, lit);
      };
      if (n.expression) lit(n.expression);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

describe('no hard-coded English in the main flow', () => {
  it('the scanner sees text and attributes', () => {
    expect(findHardcoded('const a = <p aria-label="Close menu">Hello there</p>;')).toEqual(['aria-label="Close menu"', 'Hello there']);
    expect(findHardcoded("const a = <p aria-label={t('x')}>{t('y')}</p>;")).toEqual([]);
    expect(findHardcoded("const a = <p>{ok ? 'Not known' : t('y')}</p>;")).toEqual(['{"Not known"}']);
    expect(findHardcoded('const a = <p className={on ? "grid gap-1" : "Flex x"}>{t("y")}</p>;')).toEqual([]);
  });

  const all = [...new Set(ROOTS.flatMap((r) => (r === 'src' ? readdirSync('src').filter((f) => f.endsWith('.tsx') && !f.includes('.test.')).map((f) => join('src', f)) : files(r))))];
  it.each(all.filter((f) => !ENGLISH_BY_DESIGN.has(f)))('%s', (file) => {
    expect(findHardcoded(readFileSync(file, 'utf8'), file)).toEqual([]);
  });
});
