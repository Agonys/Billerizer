import { describe, expect, it } from 'vitest';
import {
  initialTransactionForm,
  toNewTransaction,
  transactionProblem,
} from './transaction-form.ts';

const form = { ...initialTransactionForm(), title: 'Rent', amount: '1200,50', accountId: 'a' };

describe('transactionProblem', () => {
  it('refuses zero and a typed sign', () => {
    expect(transactionProblem({ ...form, amount: '0,00' }, true)).toContain('above zero');
    expect(transactionProblem({ ...form, amount: '-5' }, true)).toContain('without a sign');
  });

  it('wants an account, or what a new one needs', () => {
    expect(transactionProblem(form, true)).toBeNull();
    expect(transactionProblem({ ...form, accountId: '' }, true)).toBe('Choose an account.');
    expect(transactionProblem(form, false)).toBe('Choose a currency.');
  });
});

describe('toNewTransaction', () => {
  it('signs the amount by the direction', () => {
    expect(toNewTransaction(form, true).amount).toBe('-1200.50');
    expect(toNewTransaction({ ...form, direction: 'in' }, true).amount).toBe('1200.50');
  });

  it('brings an account along when there is none', () => {
    const body = toNewTransaction({ ...form, currency: 'PLN', currentBalance: '10' }, false);

    expect(body.accountId).toBeUndefined();
    expect(body.defaultAccount).toMatchObject({ currency: 'PLN', currentBalance: '10' });
  });
});

describe('initialTransactionForm', () => {
  it('splits a saved amount into direction and number', () => {
    const transaction = { amount: '-9.99', categoryId: null, description: null };

    expect(initialTransactionForm(transaction as never)).toMatchObject({
      direction: 'out',
      amount: '9.99',
    });
  });
});
