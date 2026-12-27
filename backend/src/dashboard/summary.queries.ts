import { sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import { transactions } from '../database/schema/transaction.js';
import {
  ownAccounts,
  ownTransactions,
  rows,
  type Scope,
} from './query-scope.js';

/**
 * The opening balance plus every transaction. No date filter: adding an older
 * transaction lowers the opening balance by its amount, so it belongs here.
 */
export function accountBalances(db: Database, scope: Scope) {
  return rows<{
    id: string;
    name: string;
    currency: string;
    balance: string;
    currencyBalance: string;
  }>(
    db,
    sql`
      with balances as (
        select ${accounts.id}, ${accounts.name}, ${accounts.currency},
          ${accounts.openingBalance}
            + coalesce(sum(${transactions.amount}), 0) as balance
        from ${accounts}
        left join ${transactions} on ${ownTransactions(scope)}
        where ${ownAccounts(scope)}
        group by ${accounts.id}
      )
      select id, name, currency, balance::text,
        (sum(balance) over (partition by currency))::text as "currencyBalance"
      from balances
      order by name`,
  );
}

/** Money in and out per currency, and the figures that follow from them. */
export function monthlyFigures(
  db: Database,
  scope: Scope,
  dates: {
    today: string;
    monthStart: string;
    lastMonth: { from: string; to: string };
    yearStart: string;
  },
) {
  const { today, monthStart, lastMonth, yearStart } = dates;
  // In January, last month is older than this year.
  const from = lastMonth.from < yearStart ? lastMonth.from : yearStart;

  return rows<{
    currency: string;
    moneyIn: string;
    moneyOut: string;
    net: string;
    lastMoneyIn: string;
    lastMoneyOut: string;
    lastNet: string;
    changeIn: string;
    changeOut: string;
    changeNet: string;
    changeInPercent: string | null;
    changeOutPercent: string | null;
    transactionsThisYear: number;
    averageDailySpend: string;
    savingsRate: string | null;
  }>(
    db,
    sql`
      with booked as (
        select ${accounts.currency}, ${transactions.amount},
          ${transactions.bookedOn}
        from ${accounts}
        left join ${transactions} on ${ownTransactions(scope)}
          and ${transactions.bookedOn} between ${from} and ${today}
        where ${ownAccounts(scope)}
      ),
      totals as (
        select currency,
          coalesce(sum(amount) filter (
            where booked_on >= ${monthStart} and amount > 0), 0.00) as money_in,
          coalesce(sum(amount) filter (
            where booked_on >= ${monthStart} and amount < 0), 0.00) as money_out,
          coalesce(sum(amount) filter (
            where booked_on between ${lastMonth.from} and ${lastMonth.to}
              and amount > 0), 0.00) as last_in,
          coalesce(sum(amount) filter (
            where booked_on between ${lastMonth.from} and ${lastMonth.to}
              and amount < 0), 0.00) as last_out,
          (count(amount) filter (where booked_on >= ${yearStart}))::int
            as year_count
        from booked
        group by currency
      )
      select currency,
        money_in::text as "moneyIn",
        money_out::text as "moneyOut",
        (money_in + money_out)::text as net,
        last_in::text as "lastMoneyIn",
        last_out::text as "lastMoneyOut",
        (last_in + last_out)::text as "lastNet",
        (money_in - last_in)::text as "changeIn",
        (money_out - last_out)::text as "changeOut",
        (money_in + money_out - last_in - last_out)::text as "changeNet",
        round(100 * abs(money_in - last_in) / nullif(last_in, 0), 1)::text
          as "changeInPercent",
        round(100 * abs(money_out - last_out) / nullif(abs(last_out), 0), 1)
          ::text as "changeOutPercent",
        year_count as "transactionsThisYear",
        round(money_out / (${today}::date - ${monthStart}::date + 1), 2)::text
          as "averageDailySpend",
        round(100 * (money_in + money_out) / nullif(money_in, 0), 1)::text
          as "savingsRate"
      from totals
      order by currency`,
  );
}

export function biggestExpenses(
  db: Database,
  scope: Scope,
  { from, to }: { from: string; to: string },
) {
  return rows<{
    currency: string;
    id: string;
    title: string;
    amount: string;
    bookedOn: string;
  }>(
    db,
    sql`
      select distinct on (${accounts.currency})
        ${accounts.currency}, ${transactions.id}, ${transactions.title},
        ${transactions.amount}::text,
        ${transactions.bookedOn}::text as "bookedOn"
      from ${accounts}
      join ${transactions} on ${ownTransactions(scope)}
      where ${ownAccounts(scope)}
        and ${transactions.amount} < 0
        and ${transactions.bookedOn} between ${from} and ${to}
      order by ${accounts.currency}, ${transactions.amount},
        ${transactions.bookedOn} desc, ${transactions.id}`,
  );
}

/** The first day there is data for. Undefined without accounts. */
export async function oldestDay(
  db: Database,
  scope: Scope,
): Promise<string | undefined> {
  // Accounts edited before that was refused can start after a transaction.
  // least() ignores the null of an empty account.
  const [row] = await rows<{ day: string | null }>(
    db,
    sql`
      select min(least(${accounts.openingDate}, ${transactions.bookedOn}))::text
        as day
      from ${accounts}
      left join ${transactions} on ${ownTransactions(scope)}
      where ${ownAccounts(scope)}`,
  );
  return row.day ?? undefined;
}
