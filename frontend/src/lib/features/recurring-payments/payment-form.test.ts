import { describe, expect, it } from 'vitest';
import { initialPaymentForm, paymentProblem, toPaymentBody } from './payment-form.ts';

const form = {
  name: ' Rent ',
  amount: '1 200,50',
  currency: 'EUR',
  categoryId: 'home',
  dayOfMonth: '31',
};

describe('paymentProblem', () => {
  it('accepts a filled form', () => {
    expect(paymentProblem(form)).toBeNull();
  });

  it.each([
    { name: ' ' },
    { amount: '-5' },
    { amount: '0' },
    { currency: '' },
    { categoryId: '' },
    { dayOfMonth: '0' },
    { dayOfMonth: '32' },
    { dayOfMonth: '1.5' },
  ])('refuses %o', (fields) => {
    expect(paymentProblem({ ...form, ...fields })).not.toBeNull();
  });
});

describe('toPaymentBody', () => {
  it('sends the amount as money out', () => {
    expect(toPaymentBody(form)).toEqual({
      name: 'Rent',
      expectedAmount: '-1200.50',
      currency: 'EUR',
      categoryId: 'home',
      dayOfMonth: 31,
    });
  });
});

describe('initialPaymentForm', () => {
  it('starts a new payment on the chosen day', () => {
    expect(initialPaymentForm(undefined, 'PLN', 5)).toMatchObject({
      currency: 'PLN',
      dayOfMonth: '5',
    });
  });
});
