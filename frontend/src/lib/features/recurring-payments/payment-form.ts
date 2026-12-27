import type { Schemas } from '@billerizer/api-client';
import { parseAmount, withoutSign } from '#lib/shared/money.ts';

/** What the fields hold, as typed. */
export interface PaymentForm {
  name: string;
  /** Without a sign: a payment is always money out. */
  amount: string;
  currency: string;
  /** '' while none is chosen. */
  categoryId: string;
  dayOfMonth: string;
}

export function initialPaymentForm(
  payment?: Schemas['RecurringPaymentResponse'],
  currency = '',
  dayOfMonth?: number,
): PaymentForm {
  return {
    name: payment?.name ?? '',
    amount: payment ? withoutSign(payment.expectedAmount) : '',
    currency: payment?.currency ?? currency,
    categoryId: payment?.categoryId ?? '',
    dayOfMonth: String(payment?.dayOfMonth ?? dayOfMonth ?? ''),
  };
}

/** Why the API would refuse this, or null. */
export function paymentProblem(form: PaymentForm): string | null {
  if (!form.name.trim()) return 'Enter a name.';
  const amount = parseAmount(form.amount);
  if (amount === null || amount.startsWith('-') || !/[1-9]/.test(amount)) {
    return 'Enter an amount above zero, without a sign, such as 12.50.';
  }
  if (!form.currency) return 'Choose a currency.';
  if (!form.categoryId) return 'Choose a category.';
  if (!/^([1-9]|[12]\d|3[01])$/.test(form.dayOfMonth.trim())) {
    return 'Enter a day of the month, from 1 to 31.';
  }

  return null;
}

/** The request body of a form without problems. */
export function toPaymentBody(form: PaymentForm): Schemas['CreateRecurringPaymentDto'] {
  return {
    name: form.name.trim(),
    expectedAmount: `-${parseAmount(form.amount) ?? ''}`,
    currency: form.currency,
    categoryId: form.categoryId,
    dayOfMonth: Number(form.dayOfMonth),
  };
}
