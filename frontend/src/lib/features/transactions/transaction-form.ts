import type { Schemas } from '@billerizer/api-client';
import { isDate, today } from '#lib/shared/dates.ts';
import { parseAmount } from '#lib/shared/money.ts';

/** What the fields hold, as typed. */
export interface TransactionForm {
  /** '' while none is chosen. */
  accountId: string;
  direction: 'out' | 'in';
  /** Without a sign: `direction` has it. */
  amount: string;
  bookedOn: string;
  title: string;
  categoryId: string;
  description: string;
  // Only for the first transaction of a user without an account, which brings one along.
  currency: string;
  currentBalance: string;
}

export function initialTransactionForm(
  transaction?: Schemas['TransactionResponse'],
  accountId = '',
  bookedOn = today(),
): TransactionForm {
  const isIn = transaction !== undefined && !transaction.amount.startsWith('-');

  return {
    accountId: transaction?.accountId ?? accountId,
    direction: isIn ? 'in' : 'out',
    amount: transaction?.amount.replace('-', '') ?? '',
    bookedOn: transaction?.bookedOn ?? bookedOn,
    title: transaction?.title ?? '',
    categoryId: transaction?.categoryId ?? '',
    description: transaction?.description ?? '',
    currency: '',
    currentBalance: '',
  };
}

/** Why the API would refuse this, or null. */
export function transactionProblem(form: TransactionForm, hasAccounts: boolean): string | null {
  const amount = parseAmount(form.amount);
  if (amount === null || amount.startsWith('-') || !/[1-9]/.test(amount)) {
    return 'Enter an amount above zero, without a sign, such as 12.50.';
  }
  if (!isDate(form.bookedOn)) return 'Enter the date.';
  if (!form.title.trim()) return 'Enter a title.';
  if (hasAccounts) return form.accountId ? null : 'Choose an account.';
  if (!form.currency) return 'Choose a currency.';
  if (parseAmount(form.currentBalance) === null) return 'Enter the balance today, such as 1250.00.';

  return null;
}

/** What changing and creating a transaction both send, from a form without problems. */
export function toTransactionChanges(form: TransactionForm) {
  const amount = parseAmount(form.amount) ?? '';

  return {
    amount: form.direction === 'out' ? `-${amount}` : amount,
    bookedOn: form.bookedOn,
    title: form.title.trim(),
    categoryId: form.categoryId || null,
    description: form.description.trim() || null,
  };
}

export function toNewTransaction(
  form: TransactionForm,
  hasAccounts: boolean,
): Schemas['CreateTransactionDto'] {
  if (hasAccounts) return { ...toTransactionChanges(form), accountId: form.accountId };

  return {
    ...toTransactionChanges(form),
    defaultAccount: {
      currency: form.currency,
      currentBalance: parseAmount(form.currentBalance) ?? '',
      openingDate: today(),
    },
  };
}
