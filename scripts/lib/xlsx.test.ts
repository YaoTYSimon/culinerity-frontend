// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { readSheet } from './xlsx.mjs';

/** TEST DATA ONLY: a minimal zip with one deflated entry per file (no checksums; the reader does not read them). */
function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text));
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(8, 8);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(head, Buffer.from(name), data);
    central.push(entry, Buffer.from(name));
    offset += head.length + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...central, end]);
}

describe('readSheet', () => {
  it('reads shared, inline and number cells by column, keeping empty rows', () => {
    const rows = readSheet(zip({
      'xl/sharedStrings.xml': '<sst><si><t>Trading As</t></si><si><r><t xml:space="preserve">Fish &amp; </t></r><r><t>Chips&#x2019;</t></r></si></sst>',
      'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" s="4"/><c r="C1" t="s"><v>1</v></c></row><row r="2"/><row r="3"><c r="Q3"><v>-37.8</v></c><c r="AA3" t="inlineStr"><is><t>x</t></is></c></row></sheetData></worksheet>',
    }));
    expect(rows).toEqual([{ A: 'Trading As', C: 'Fish & Chips’' }, {}, { Q: '-37.8', AA: 'x' }]);
  });
  it('refuses a file that is not a zip', () => {
    expect(() => readSheet(Buffer.from('<html>'.repeat(20)))).toThrow(/not a zip/);
  });
});
