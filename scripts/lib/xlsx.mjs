// A small reader for the one thing we need from an .xlsx: the cells of the first sheet as text. No dependency.
// An .xlsx is a zip of XML; the sizes come from the zip's central directory, and shared strings are looked up by index.
import { inflateRawSync } from 'node:zlib';

/** No entry of the register is near this; a bigger one is not the file we expect. */
const MAX_ENTRY = 200 * 1024 * 1024;

function entries(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip file');
  const out = new Map();
  let at = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    const method = buf.readUInt16LE(at + 10);
    const size = buf.readUInt32LE(at + 20);
    const nameLength = buf.readUInt16LE(at + 28);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLength);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    out.set(name, () => {
      const data = buf.subarray(start, start + size);
      return (method === 8 ? inflateRawSync(data, { maxOutputLength: MAX_ENTRY }) : data).toString('utf8');
    });
    at += 46 + nameLength + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  return out;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e] ?? all;
  return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
});
const textOf = (xml) => decode([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));

/** The first sheet as rows of `{ [column letters]: text }`, in sheet order. Empty cells are absent. */
export function readSheet(buf) {
  const files = entries(buf);
  const sheet = files.get('xl/worksheets/sheet1.xml');
  if (!sheet) throw new Error('no first sheet');
  const shared = [...(files.get('xl/sharedStrings.xml')?.() ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  return [...sheet().matchAll(/<row[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map((row) => {
    const cells = {};
    for (const c of (row[1] ?? '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const [, column, attrs, inner = ''] = c;
      const value = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
      const text = / t="s"/.test(attrs) ? shared[Number(value)] ?? '' : / t="inlineStr"/.test(attrs) ? textOf(inner) : decode(value ?? '');
      if (text !== '') cells[column] = text;
    }
    return cells;
  });
}
