// Amounts are decimal strings ("-12.50") from end to end. Never turn one into a number to show it:
// floats cannot hold money exactly. Intl formats the string itself, and the API does the adding up.

interface Format {
  /** Shows + on money in, as well as − on money out. */
  isSigned?: boolean;
  /** Only for tests: the browser's own is used otherwise. */
  locale?: string;
}

export function formatMoney(
  amount: string,
  currency: string,
  { isSigned = false, locale }: Format = {},
): string {
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    signDisplay: isSigned ? 'exceptZero' : 'auto',
  });

  return formatter.format(amount as Intl.StringNumericLiteral);
}

/** What was typed as the API wants it, or null. Takes "1 234,5" as well as "1234.50". */
export function parseAmount(input: string): string | null {
  const amount = input.replace(/\s/g, '').replace(',', '.');

  return /^-?\d{1,12}(\.\d{1,2})?$/.test(amount) ? amount : null;
}

/** `percent` is a decimal string of the API. */
export function formatPercent(percent: string, locale?: string): string {
  const options = { style: 'unit', unit: 'percent', maximumFractionDigits: 0 } as const;

  return new Intl.NumberFormat(locale, options).format(percent as Intl.StringNumericLiteral);
}

export const withoutSign = (amount: string) => amount.replace(/^-/, '');

/** Whether it is anything but zero. */
export const hasAmount = (amount: string) => /[1-9]/.test(amount);
