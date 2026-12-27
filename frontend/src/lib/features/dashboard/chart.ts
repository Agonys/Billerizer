// The arithmetic of the charts. Numbers made from amounts here only size things on screen, what is
// written next to them stays the API's decimal string.
import type { Schemas } from '@billerizer/api-client';

type History = Schemas['CurrencyCategoryHistoryResponse'];

/** How tall or wide an amount is drawn, without its sign. */
export const size = (amount: string) => Math.abs(Number(amount));

/** Round steps from zero to at least `max`, about three of them. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = power * ([1, 2, 2.5, 5].find((factor) => factor * power >= rough) ?? 10);

  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

/** The categories of one bar, highest first, "Others" always last. */
export function bucketRows(history: History, bucket: History['buckets'][number]) {
  const rows = bucket.amounts.flatMap(({ key, amount }) => {
    const category = history.categories.find((item) => item.key === key);
    return category ? [{ ...category, amount }] : [];
  });
  // The API sends them biggest first.
  return rows.toSorted((a, b) => Number(a.key === 'rest') - Number(b.key === 'rest'));
}
