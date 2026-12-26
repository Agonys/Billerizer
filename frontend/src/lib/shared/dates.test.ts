import { describe, expect, it } from 'vitest';
import { isDate, today } from './dates.ts';

describe('today', () => {
  it('is the local day', () => {
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});

describe('isDate', () => {
  it('accepts only real calendar days', () => {
    expect(isDate('2028-02-29')).toBe(true);
    for (const value of ['2026-02-29', '2026-13-01', '2026-1-1', 'yesterday', '']) {
      expect(isDate(value), value).toBe(false);
    }
  });
});
