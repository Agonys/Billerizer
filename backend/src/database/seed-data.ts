import type { Database } from './database.js';
import { accounts } from './schema/account.js';
import { categories } from './schema/category.js';
import { transactions } from './schema/transaction.js';

const MONTHS = 12;

const EXPENSES = [
  { category: 'Rent', color: 'violet', title: 'Rent', day: 1, amount: 950 },
  { category: 'Utilities', color: 'amber', title: 'Power', day: 8, amount: 70 },
  {
    category: 'Groceries',
    color: 'green',
    title: 'Market',
    day: 4,
    amount: 85,
  },
  {
    category: 'Groceries',
    color: 'green',
    title: 'Bakery',
    day: 17,
    amount: 22,
  },
  { category: 'Fun', color: 'pink', title: 'Cinema', day: 21, amount: 18 },
] as const;

/** Fills an empty database with made-up data. Returns false if it has data. */
export async function seedDatabase(db: Database, today = new Date()) {
  if ((await db.$count(accounts)) || (await db.$count(categories))) {
    return false;
  }

  const date = (monthsAgo: number, day: number) =>
    new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsAgo, day),
    )
      .toISOString()
      .slice(0, 10);

  await db.transaction(async (tx) => {
    const [account] = await tx
      .insert(accounts)
      .values({
        name: 'Main',
        currency: 'EUR',
        openingBalance: '2500.00',
        openingDate: date(MONTHS, 1),
      })
      .returning();

    const categoryRows = await tx
      .insert(categories)
      .values(
        [...new Map(EXPENSES.map((e) => [e.category, e.color]))].map(
          ([name, color]) => ({ name, color }),
        ),
      )
      .returning();
    const categoryIds = new Map(categoryRows.map((c) => [c.name, c.id]));

    const rows = Array.from({ length: MONTHS }, (_, index) => {
      const monthsAgo = index + 1;
      return [
        {
          accountId: account.id,
          title: 'Salary',
          amount: '2100.00',
          bookedOn: date(monthsAgo, 25),
        },
        ...EXPENSES.map((expense) => ({
          accountId: account.id,
          categoryId: categoryIds.get(expense.category),
          title: expense.title,
          // Vary a little by month so charts aren't flat.
          amount: (-(expense.amount + (monthsAgo % 4) * 3)).toFixed(2),
          bookedOn: date(monthsAgo, expense.day),
        })),
      ];
    }).flat();

    await tx.insert(transactions).values(rows);
  });

  return true;
}
