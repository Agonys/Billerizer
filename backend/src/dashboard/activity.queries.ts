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

interface Dates {
  from: string;
  to: string;
}

/**
 * Money in, money out and the number of transactions, for every month from the
 * one that starts at `from` and every currency of the user.
 */
export function monthlyFlows(db: Database, scope: Scope, { from, to }: Dates) {
  return rows<{
    currency: string;
    month: string;
    moneyIn: string;
    moneyOut: string;
    transactions: number;
  }>(
    db,
    sql`
      with booked as (
        -- An account without transactions still brings its currency along.
        select ${accounts.currency}, ${transactions.amount},
          date_trunc('month', ${transactions.bookedOn}::timestamp)::date as month
        from ${accounts}
        left join ${transactions} on ${ownTransactions(scope)}
          and ${transactions.bookedOn} between ${from} and ${to}
        where ${ownAccounts(scope)}
      )
      select currency, series.month::date::text as month,
        coalesce(sum(amount) filter (where amount > 0), 0.00)::text
          as "moneyIn",
        coalesce(sum(amount) filter (where amount < 0), 0.00)::text
          as "moneyOut",
        count(amount)::int as transactions
      from (select distinct currency from booked) as currencies
      cross join generate_series(
        ${from}::date::timestamp, ${to}::date::timestamp, '1 month'
      ) as series(month)
      left join booked using (currency, month)
      group by currency, series.month
      order by currency, series.month`,
  );
}

/** What each day came to, per currency. Days without transactions are left out. */
export function dailyTotals(db: Database, scope: Scope, { from, to }: Dates) {
  return rows<{ date: string; currency: string; net: string }>(
    db,
    sql`
      select ${transactions.bookedOn}::text as date, ${accounts.currency},
        sum(${transactions.amount})::text as net
      from ${accounts}
      join ${transactions} on ${ownTransactions(scope)}
      where ${ownAccounts(scope)}
        and ${transactions.bookedOn} between ${from} and ${to}
      group by ${transactions.bookedOn}, ${accounts.currency}
      order by ${transactions.bookedOn}, ${accounts.currency}`,
  );
}
