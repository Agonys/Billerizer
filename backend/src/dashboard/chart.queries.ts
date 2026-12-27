import { sql, type SQL } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import { categories, type CategoryColor } from '../database/schema/category.js';
import { transactions } from '../database/schema/transaction.js';
import {
  ownAccounts,
  ownTransactions,
  rows,
  type Scope,
} from './query-scope.js';
import type { Bucket, Period } from './range.js';

const STEPS: Record<Bucket, string> = {
  day: '1 day',
  week: '1 week',
  month: '1 month',
};

/** The first day of the bucket that a date is in. */
const bucketOf = (bucket: Bucket, date: SQL) =>
  sql`date_trunc(${sql.raw(`'${bucket}'`)}, ${date}::timestamp)::date`;

/** Every bucket from the one of `first` to the one of `to`. */
const bucketsSince = ({ bucket, to }: Period, first: SQL) =>
  sql`generate_series(
    ${bucketOf(bucket, first)}::timestamp,
    ${to}::date::timestamp,
    ${sql.raw(`'${STEPS[bucket]}'`)}
  ) as series(day)`;

/**
 * The balance at the end of each bucket, per currency. An account counts from
 * its first day. Transactions dated after today go into the last bucket, so
 * that it always matches the current balance.
 */
export function balancePoints(db: Database, scope: Scope, period: Period) {
  const { from, to, bucket } = period;

  return rows<{ currency: string; date: string; balance: string }>(
    db,
    sql`
      with started as (
        select ${accounts.currency}, ${accounts.openingBalance} as amount,
          least(
            ${accounts.openingDate}, min(${transactions.bookedOn}), ${to}::date
          ) as day
        from ${accounts}
        left join ${transactions} on ${ownTransactions(scope)}
        where ${ownAccounts(scope)}
        group by ${accounts.id}
      ),
      changes as (
        select currency, day, amount from started
        union all
        select ${accounts.currency},
          least(${transactions.bookedOn}, ${to}::date), ${transactions.amount}
        from ${accounts}
        join ${transactions} on ${ownTransactions(scope)}
        where ${ownAccounts(scope)}
        union all
        -- A zero for every bucket, so that quiet ones get a point too.
        select currency, series.day::date, 0
        from (
          select currency, min(day) as first from started group by currency
        ) as currencies
        cross join lateral ${bucketsSince(period, sql`first`)}
      ),
      running as (
        select currency, ${bucketOf(bucket, sql`day`)} as date,
          sum(sum(amount)) over (
            partition by currency order by ${bucketOf(bucket, sql`day`)}
          ) as balance
        from changes
        group by currency, date
      )
      select currency, date::text, balance::text
      from running
      where date >= ${from}
      order by currency, running.date`,
  );
}

const TOP_CATEGORIES = 5;

/**
 * Spending in the period: per currency the total and each bucket's total, per
 * category the sum and its share, and per category and bucket the sum. The five biggest categories keep their name, the
 * others are added up as "rest". Uncategorised is always on its own.
 */
export function categorySpending(db: Database, scope: Scope, period: Period) {
  const { from, to, bucket } = period;

  return rows<{
    currency: string;
    /** null on the rows with a total. */
    key: string | null;
    name: string | null;
    color: CategoryColor | null;
    /** null on the rows for the whole period. */
    date: string | null;
    amount: string;
    /** Only on a category's row for the whole period. */
    percent: string | null;
  }>(
    db,
    sql`
      with spending as (
        select ${accounts.currency}, ${transactions.categoryId},
          ${transactions.amount},
          ${bucketOf(bucket, sql`${transactions.bookedOn}`)} as date
        from ${accounts}
        join ${transactions} on ${ownTransactions(scope)}
        where ${ownAccounts(scope)}
          and ${transactions.amount} < 0
          and ${transactions.bookedOn} between ${from} and ${to}
      ),
      ranked as (
        select currency, category_id,
          row_number() over (
            partition by currency, category_id is null
            order by sum(amount), category_id
          ) as place
        from spending
        group by currency, category_id
      ),
      keyed as (
        select spending.currency, spending.date, spending.amount,
          case
            when spending.category_id is null then 'uncategorised'
            when place <= ${TOP_CATEGORIES} then spending.category_id::text
            else 'rest'
          end as key,
          case when place <= ${TOP_CATEGORIES} then ${categories.name}
          end as name,
          case when place <= ${TOP_CATEGORIES} then ${categories.color}
          end as color
        from spending
        join ranked on ranked.currency = spending.currency
          and ranked.category_id is not distinct from spending.category_id
        left join ${categories} on ${categories.id} = spending.category_id
          and ${categories.userId} = ${scope.userId}
      ),
      sums as (
        select currency, key, name, color, date, sum(amount) as amount
        from keyed
        group by grouping sets (
          (currency),
          (currency, date),
          (currency, key, name, color),
          (currency, key, name, color, date)
        )
      )
      select currency, key, name, color, date::text, amount::text,
        case when key is not null and date is null then round(
          100 * amount / max(amount) filter (where key is null and date is null)
            over (partition by currency), 1)::text
        end as percent
      from sums
      -- Money out is negative, so ascending is biggest first. Over the whole
      -- period "rest" comes last; within a bucket it is sorted like the others.
      order by currency, sums.date, (sums.date is null and key = 'rest'),
        sums.amount, key`,
  );
}
