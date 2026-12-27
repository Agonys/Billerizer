import type { Schemas } from '@billerizer/api-client';
import { formatDate, isDate, today } from '#lib/shared/dates.ts';
import { parseAmount } from '#lib/shared/money.ts';

/** What the fields hold, as typed. */
export interface AccountForm {
  name: string;
  currency: string;
  openingBalance: string;
  openingDate: string;
}

export function initialAccountForm(account?: Schemas['AccountResponse']): AccountForm {
  return {
    name: account?.name ?? '',
    currency: account?.currency ?? '',
    openingBalance: account?.openingBalance ?? '0.00',
    openingDate: account?.openingDate ?? today(),
  };
}

/** Why the API would refuse this, or null. */
export function accountProblem(form: AccountForm): string | null {
  if (!form.name.trim()) return 'Enter a name.';
  if (!form.currency) return 'Choose a currency.';
  if (parseAmount(form.openingBalance) === null) return 'Enter a balance, such as 1250.00.';
  if (!isDate(form.openingDate)) return 'Enter the opening date.';

  return null;
}

/** The request body of a form without problems. */
export function toAccountBody(form: AccountForm): Schemas['CreateAccountDto'] {
  return {
    name: form.name.trim(),
    currency: form.currency,
    openingBalance: parseAmount(form.openingBalance) ?? '',
    openingDate: form.openingDate,
  };
}

/** The API names days as YYYY-MM-DD, such as in why an opening date is too late. */
export function readableRefusal(message: string): string {
  return `${message.replace(/\d{4}-\d{2}-\d{2}/g, formatDate)}.`;
}
