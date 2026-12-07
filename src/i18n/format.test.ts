import { afterEach, describe, expect, it, vi } from 'vitest';
import { setDateLocale } from './dateLocale';
import { numberText } from './format';

afterEach(() => setDateLocale('en'));

describe('numberText', () => {
  it('builds one formatter per language and precision, not one per distance on the page', () => {
    const made = vi.spyOn(Intl, 'NumberFormat');
    setDateLocale('en');
    const a = [1.25, 2.5, 3].map((n) => numberText(n));
    setDateLocale('vi');
    const b = numberText(2.5);
    expect(a).toEqual(['1.3', '2.5', '3']);
    expect(b).toBe('2,5');
    expect(made.mock.calls.length).toBeLessThanOrEqual(2);
    made.mockRestore();
  });
});
