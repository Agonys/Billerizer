import { eq } from 'drizzle-orm';
import type { Database } from './database.js';
import { accounts } from './schema/account.js';
import { categories } from './schema/category.js';
import { transactions } from './schema/transaction.js';
import { users } from './schema/user.js';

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

/**
 * The user to seed: the one with `email`, or the only one there is. Users only
 * come from signing in with Google, so the seeder never creates one.
 */
export async function findSeedUser(db: Database, email?: string) {
  const found = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(email ? eq(users.email, email.toLowerCase()) : undefined)
    .limit(2);
  const [user] = found;

  if (!user) {
    throw new Error('No such user: sign in once, then seed.');
  }
  if (found.length > 1) {
    throw new Error('Several users: run `pnpm db:seed <email>`.');
  }
  return user;
}

/** Gives a user made-up data. Returns false if the user already has data. */
export async function seedDatabase(
  db: Database,
  userId: string,
  today = new Date(),
) {
  if (
    (await db.$count(accounts, eq(accounts.userId, userId))) ||
    (await db.$count(categories, eq(categories.userId, userId)))
  ) {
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
        userId,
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
          ([name, color]) => ({ userId, name, color }),
        ),
      )
      .returning();
    const categoryIds = new Map(categoryRows.map((c) => [c.name, c.id]));

    const rows = Array.from({ length: MONTHS }, (_, index) => {
      const monthsAgo = index + 1;
      return [
        {
          userId,
          accountId: account.id,
          title: 'Salary',
          amount: '2100.00',
          bookedOn: date(monthsAgo, 25),
        },
        ...EXPENSES.map((expense) => ({
          userId,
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
