// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { pickSeifa, renderSeifa } from './build-seifa.mjs';

const codes = { BANYULE: '20660', 'MERRI-BEK': '25250' };
const head = 'DATAFLOW,LGA_2021,SEIFAINDEXTYPE,SEIFA_MEASURE,TIME_PERIOD,OBS_VALUE,UNIT_MEASURE,OBS_STATUS,OBS_COMMENT';
const row = (lga: string, m: string, v: number, idx = 'IRSD') => `X,${lga},${idx},${m},2021,${v},U,,`;
const csv = [head, row('20660', 'RWAD', 10), row('20660', 'SCORE', 1058), row('25250', 'RWAD', 6), row('25250', 'SCORE', 980), row('99999', 'RWAD', 1), row('20660', 'RWAD', 1, 'IER')].join('\r\n');

describe('build-seifa', () => {
  it('picks decile and score by LGA code for the IRSD only', () => {
    expect(pickSeifa(csv, codes)).toEqual({ BANYULE: { decile: 10, score: 1058 }, 'MERRI-BEK': { decile: 6, score: 980 } });
  });
  it('fails loudly when a council or a measure is missing', () => {
    expect(() => pickSeifa(csv, { ...codes, CASEY: '21610' })).toThrow(/CASEY/);
    expect(() => pickSeifa([head, row('20660', 'RWAD', 10)].join('\n'), { BANYULE: '20660' })).toThrow(/BANYULE/);
  });
  it('rejects a decile outside 1 to 10', () => {
    expect(() => pickSeifa([head, row('20660', 'RWAD', 11), row('20660', 'SCORE', 1)].join('\n'), { BANYULE: '20660' })).toThrow(/decile/);
  });
  it('renders the licence and figures', () => {
    const out = renderSeifa({ BANYULE: { decile: 10, score: 1058 } });
    expect(out).toContain('Creative Commons Attribution 4.0');
    expect(out).toContain('"BANYULE": { decile: 10, score: 1058 }');
  });
});
