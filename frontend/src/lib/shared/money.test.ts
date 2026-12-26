import { describe, expect, it } from 'vitest';
import { formatMoney, parseAmount } from './money.ts';

describe('formatMoney', () => {
  it('keeps every digit of a large amount', () => {
    expect(formatMoney('999999999999.99', 'USD', { locale: 'en-US' })).toBe('$999,999,999,999.99');
  });

  it('can show the sign of money in', () => {
    expect(formatMoney('12.50', 'EUR', { locale: 'en-US', isSigned: true })).toBe('+€12.50');
    expect(formatMoney('-12.50', 'EUR', { locale: 'en-US', isSigned: true })).toBe('-€12.50');
  });
});

describe('parseAmount', () => {
  it('takes a comma and spaces', () => {
    expect(parseAmount(' 1 234,5 ')).toBe('1234.5');
    expect(parseAmount('-10')).toBe('-10');
  });

  it('refuses what the API would refuse', () => {
    for (const input of ['', 'abc', '1.234,50', '1.234', '1e3', '1234567890123']) {
      expect(parseAmount(input), input).toBeNull();
    }
  });
});
