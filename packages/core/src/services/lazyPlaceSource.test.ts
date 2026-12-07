import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LazyPlaceSource } from './lazyPlaceSource';
import { StaticPlaceSource } from '../places/source';

describe('LazyPlaceSource', () => {
  it('gives the same places and sources as the bundled source', async () => {
    const lazy = new LazyPlaceSource();
    const direct = new StaticPlaceSource();
    expect(await lazy.list()).toEqual(await direct.list());
    expect(await lazy.sources()).toEqual(await direct.sources());
  });

  it('its one dynamic import is a fixed file name, so the request can never carry anything about the person', () => {
    const code = readFileSync(new URL('./lazyPlaceSource.ts', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code.match(/\bimport\([^)]*\)/g)).toEqual(["import('../places/source')"]);
  });

  it('gives copies, so a caller cannot change the data', async () => {
    const lazy = new LazyPlaceSource();
    (await lazy.list())[0].name = 'changed';
    expect((await lazy.list())[0].name).not.toBe('changed');
  });
});
