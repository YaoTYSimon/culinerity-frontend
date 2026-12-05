import { describe, expect, it } from 'vitest';
import { MAX_PAYDAY_DAYS, MAX_PAYDAY_CENTS, parsePaydayDays, parsePaydayMoney, perDayCents, planPayday, sanitizePaydayLast, type PlanOption } from './plan';

const opt = (id: string, kind: 'swap' | 'meal', costCents: number, name = id): PlanOption => ({ id, kind, name, costCents });

describe('parsePaydayDays', () => {
  it('accepts whole days 1 to 28', () => {
    expect(parsePaydayDays('1')).toBe(1);
    expect(parsePaydayDays(' 14 ')).toBe(14);
    expect(parsePaydayDays('28')).toBe(28);
  });
  it('refuses everything else, never clamps', () => {
    for (const bad of ['', '0', '29', '-3', '2.5', '1e1', 'abc', 'NaN', 'Infinity', '07x']) expect(parsePaydayDays(bad), bad).toBeNull();
    expect(MAX_PAYDAY_DAYS).toBe(28);
  });
});

describe('parsePaydayMoney', () => {
  it('returns whole cents, zero allowed', () => {
    expect(parsePaydayMoney('42')).toBe(4200);
    expect(parsePaydayMoney('$12.50')).toBe(1250);
    expect(parsePaydayMoney('0')).toBe(0);
    expect(parsePaydayMoney('1,200')).toBe(120000);
  });
  it('refuses blank, negative, over-precise and over the limit', () => {
    for (const bad of ['', '-5', '1.234', 'x', '100000.01']) expect(parsePaydayMoney(bad), bad).toBeNull();
    expect(parsePaydayMoney('100000')).toBe(MAX_PAYDAY_CENTS);
  });
});

describe('perDayCents', () => {
  it('rounds down so the plan never promises a missing cent', () => {
    expect(perDayCents(10000, 7)).toBe(1428);
    expect(perDayCents(10000, 1)).toBe(10000);
    expect(perDayCents(1, 28)).toBe(0);
    expect(perDayCents(0, 5)).toBe(0);
  });
  it('is safe for the largest inputs', () => {
    expect(perDayCents(MAX_PAYDAY_CENTS, 1)).toBe(10_000_000);
  });
  it('gives 0 for invalid input rather than NaN', () => {
    expect(perDayCents(Number.NaN, 3)).toBe(0);
    expect(perDayCents(500, 0)).toBe(0);
    expect(perDayCents(-500, 2)).toBe(0);
  });
});

describe('planPayday', () => {
  const options = [opt('a', 'swap', 150), opt('b', 'meal', 400), opt('c', 'swap', 900), opt('d', 'meal', 400, 'Aaa')];
  it('lists what fits under the daily amount, cheapest first then by name', () => {
    const p = planPayday({ cents: 7000, days: 14 }, options); // 500 a day
    expect(p.perDay).toBe(500);
    expect(p.status).toBe('ok');
    expect(p.fits.map((f) => f.id)).toEqual(['a', 'd', 'b']);
    expect(p.fits.map((f) => f.perDay)).toEqual([3, 1, 1]);
    expect(p.spareCents).toBe(0);
  });
  it('keeps the cents that do not divide evenly as a remainder', () => {
    const p = planPayday({ cents: 10000, days: 7 }, options);
    expect(p.perDay).toBe(1428);
    expect(p.spareCents).toBe(4);
    expect(p.perDay * 7 + p.spareCents).toBe(10000);
  });
  it('is short when even the cheapest option is above the daily amount', () => {
    const p = planPayday({ cents: 1000, days: 14 }, options); // 71 a day
    expect(p.status).toBe('short');
    expect(p.fits).toEqual([]);
    expect(p.cheapestCents).toBe(150);
  });
  it('is short at $0', () => {
    expect(planPayday({ cents: 0, days: 3 }, options).status).toBe('short');
  });
  it('with no options at all it says so instead of claiming short', () => {
    const p = planPayday({ cents: 5000, days: 5 }, []);
    expect(p.status).toBe('empty');
    expect(p.cheapestCents).toBeNull();
  });
  it('the exact daily amount still fits', () => {
    expect(planPayday({ cents: 150 * 2, days: 2 }, options).fits.map((f) => f.id)).toEqual(['a']);
  });
  it('does not mutate its input', () => {
    const copy = JSON.stringify(options);
    planPayday({ cents: 7000, days: 14 }, options);
    expect(JSON.stringify(options)).toBe(copy);
  });
});

describe('sanitizePaydayLast', () => {
  it('keeps valid numbers and rounds to a cent', () => {
    expect(sanitizePaydayLast({ days: 9, dollars: 42.504 })).toEqual({ days: 9, dollars: 42.5 });
  });
  it('drops anything else', () => {
    for (const bad of [null, 5, [], { days: 0, dollars: 5 }, { days: 29, dollars: 5 }, { days: 2.5, dollars: 5 }, { days: 3, dollars: -1 }, { days: 3, dollars: 100001 }, { days: 3 }, { days: '3', dollars: 5 }]) expect(sanitizePaydayLast(bad)).toBeUndefined();
  });
});
