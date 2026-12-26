import { describe, expect, it } from 'vitest';
import { accountProblem, initialAccountForm, toAccountBody } from './account-form.ts';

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
