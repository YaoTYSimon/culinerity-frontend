// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { pickPopulation, renderPopulation } from './build-lga-population.mjs';

const codelist = { data: { codelists: [{ id: 'CL_LGA_2025', codes: [
  { id: '10050', name: 'Albury' },
  { id: '20660', name: 'Banyule' },
  { id: '20570', name: 'Bayside (Vic.)' },
  { id: '10100', name: 'Bayside (NSW)' },
] }] } };
const csv = 'DATAFLOW,MEASURE,SEX_ABS,AGE,LGA_2025,REGION_TYPE,FREQUENCY,TIME_PERIOD,OBS_VALUE\r\nX,ERP,3,TOT,10050,LGA2025,A,2025,50000\r\nX,ERP,3,TOT,20660,LGA2025,A,2025,132770\r\nX,ERP,3,TOT,20570,LGA2025,A,2025,107164\r\nX,ERP,3,TOT,10100,LGA2025,A,2025,999\r\n';

describe('build-lga-population', () => {
  it('picks Victorian councils by code and strips the state tag', () => {
    expect(pickPopulation(csv, codelist, ['BANYULE', 'BAYSIDE'])).toEqual({ BANYULE: 132770, BAYSIDE: 107164 });
  });
  it('fails loudly when a council has no figure', () => {
    expect(() => pickPopulation(csv, codelist, ['BANYULE', 'CASEY'])).toThrow(/CASEY/);
  });
  it('renders the licence, period and figures', () => {
    const out = renderPopulation({ BANYULE: 132770 });
    expect(out).toContain('Creative Commons Attribution 4.0');
    expect(out).toContain('"BANYULE": 132770');
  });
});
