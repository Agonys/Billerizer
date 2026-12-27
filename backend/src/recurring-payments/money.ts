// Whole cents, so that amounts compare and add up without rounding. The largest
// numeric(14,2) is far within what a number holds exactly.

/** `amount` as the database gives it, always with two decimals. */
export const toCents = (amount: string) => Number(amount.replace('.', ''));

export function fromCents(cents: number): string {
  const digits = String(Math.abs(cents)).padStart(3, '0');
  const sign = cents < 0 ? '-' : '';
  return `${sign}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
