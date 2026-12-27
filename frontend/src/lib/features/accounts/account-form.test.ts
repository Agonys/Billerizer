import { describe, expect, it } from 'vitest';
import { formatDate } from '#lib/shared/dates.ts';
import {
  accountProblem,
  initialAccountForm,
  readableRefusal,
  toAccountBody,
} from './account-form.ts';

const form = { ...initialAccountForm(), name: ' Private ', currency: 'PLN' };

describe('accountProblem', () => {
  it('assumes no currency', () => {
    expect(accountProblem({ ...form, currency: '' })).toBe('Choose a currency.');
  });

  it('accepts a negative balance with a comma', () => {
    expect(accountProblem({ ...form, openingBalance: '-10,5' })).toBeNull();
  });
});

describe('toAccountBody', () => {
  it('tidies what was typed', () => {
    expect(toAccountBody({ ...form, openingBalance: '1 000,5' })).toMatchObject({
      name: 'Private',
      openingBalance: '1000.5',
    });
  });
});

describe('readableRefusal', () => {
  it('writes the date like the rest of the app', () => {
    expect(readableRefusal('Not after 2026-12-05')).toBe(`Not after ${formatDate('2026-12-05')}.`);
  });
});
