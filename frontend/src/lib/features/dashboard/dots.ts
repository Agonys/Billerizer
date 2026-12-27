import type { Schemas } from '@billerizer/api-client';
import { CATEGORY_BORDERS } from '#lib/shared/category-colors.ts';
import { describeCategory } from './categories.ts';

export interface Dot {
  label: string;
  /** Classes of the dot: filled for what happened, a ring for a payment still open. */
  fill: string;
  /** The ring, as it looks on the chosen day. Absent on a filled dot. */
  isRing?: boolean;
}

function findCategoryMark(categoryId: string | null, categories: Schemas['CategoryResponse'][]) {
  const category = categories.find(({ id }) => id === categoryId);

  return describeCategory({
    key: category?.id ?? 'uncategorised',
    name: category?.name ?? null,
    color: category?.color ?? null,
  });
}

/** How one transaction is marked: all money in alike, money out by its category. */
export function dotOf(
  { amount, categoryId }: Schemas['TransactionResponse'],
  categories: Schemas['CategoryResponse'][],
): Dot {
  if (!amount.startsWith('-')) return { label: 'Money in', fill: 'bg-money-in' };

  return findCategoryMark(categoryId, categories);
}

/**
 * How a recurring payment is marked on its due date: by its category, as a ring
 * while it is upcoming, and as a red ring once it is overdue.
 */
export function paymentDotOf(
  { status, categoryId }: Schemas['CalendarPaymentResponse'],
  categories: Schemas['CategoryResponse'][],
): Dot {
  if (status === 'overdue') {
    return { label: 'Overdue', fill: 'border-money-out', isRing: true };
  }
  const mark = findCategoryMark(categoryId, categories);
  if (status === 'paid') return mark;

  const category = categories.find(({ id }) => id === categoryId);
  const border = category ? CATEGORY_BORDERS[category.color] : 'border-neutral-300';
  return { label: `${mark.label}, upcoming`, fill: border, isRing: true };
}

/** Each kind of mark once. */
export const uniqueDots = (dots: Dot[]) => [
  ...new Map(dots.map((dot) => [dot.label, dot])).values(),
];
