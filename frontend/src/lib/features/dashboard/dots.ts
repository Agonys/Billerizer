import type { Schemas } from '@billerizer/api-client';
import { describeCategory } from './categories.ts';

/** How one transaction is marked: all money in alike, money out by its category. */
export function dotOf(
  { amount, categoryId }: Schemas['TransactionResponse'],
  categories: Schemas['CategoryResponse'][],
) {
  if (!amount.startsWith('-')) return { label: 'Money in', fill: 'bg-money-in' };
  const category = categories.find(({ id }) => id === categoryId);

  return describeCategory({
    key: category?.id ?? 'uncategorised',
    name: category?.name ?? null,
    color: category?.color ?? null,
  });
}

/** The different marks of some transactions. */
export function dotsOf(
  transactions: Schemas['TransactionResponse'][],
  categories: Schemas['CategoryResponse'][],
) {
  const dots = transactions.map((transaction) => dotOf(transaction, categories));

  return [...new Map(dots.map((dot) => [dot.label, dot])).values()];
}
