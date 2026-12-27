import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { monthsBefore } from '../common/dates.js';
import { today } from '../common/today.js';
import type { Database } from '../database/database.js';
import { dailyTotals, monthlyFlows } from './activity.queries.js';
import type { DaysQuery, RangeQuery } from './dashboard-query.dto.js';
import {
  BalanceHistoryResponse,
  CategoryDistributionResponse,
  CategoryHistoryResponse,
  CurrencyCategoryHistoryResponse,
  DailyTotalsResponse,
  MonthlyFlowsResponse,
  SummaryResponse,
} from './dashboard.dto.js';
import { balancePoints, categorySpending } from './chart.queries.js';
import type { Scope } from './query-scope.js';
import {
  bucketDates,
  lastMonthToDate,
  periodOf,
  startOfMonth,
  startOfYear,
  type Period,
} from './range.js';
import {
  accountBalances,
  biggestExpenses,
  monthlyFigures,
  oldestDay,
} from './summary.queries.js';

/** Keeps the order of the rows. */
function byCurrency<T extends { currency: string }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.currency);
    if (group) group.push(row);
    else groups.set(row.currency, [row]);
  }
  return groups;
}

@Injectable()
export class DashboardService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async summary(userId: string, accountId?: string): Promise<SummaryResponse> {
    const scope = { userId, accountId };
    const now = today();
    const monthStart = startOfMonth(now);
    const thisMonth: Period = { from: monthStart, to: now, bucket: 'month' };
    const comparedPeriod = lastMonthToDate(now);

    const [balances, figures, expenses, spending] = await Promise.all([
      accountBalances(this.db, scope),
      monthlyFigures(this.db, scope, {
        today: now,
        monthStart,
        lastMonth: comparedPeriod,
        yearStart: startOfYear(now),
      }),
      biggestExpenses(this.db, scope, thisMonth),
      this.spendingByCurrency(scope, thisMonth),
    ]);

    const currencies = figures.map((row) => {
      const { currency } = row;
      const account = balances.find((item) => item.currency === currency);
      const expense = expenses.find((item) => item.currency === currency);
      const categories = spending.find(
        (item) => item.currency === currency,
      )?.categories;

      return {
        currency,
        balance: account?.currencyBalance ?? '0.00',
        thisMonth: {
          moneyIn: row.moneyIn,
          moneyOut: row.moneyOut,
          net: row.net,
        },
        lastMonthToDate: {
          moneyIn: row.lastMoneyIn,
          moneyOut: row.lastMoneyOut,
          net: row.lastNet,
        },
        change: {
          moneyIn: row.changeIn,
          moneyOut: row.changeOut,
          net: row.changeNet,
        },
        changePercent: {
          moneyIn: row.changeInPercent,
          moneyOut: row.changeOutPercent,
        },
        transactionsThisYear: row.transactionsThisYear,
        biggestExpense: expense
          ? {
              id: expense.id,
              title: expense.title,
              amount: expense.amount,
              bookedOn: expense.bookedOn,
            }
          : null,
        averageDailySpend: row.averageDailySpend,
        topCategory: categories?.find(({ key }) => key !== 'rest') ?? null,
        savingsRate: row.savingsRate,
      };
    });

    return {
      comparedPeriod,
      accounts: balances.map(({ id, name, currency, balance }) => ({
        id,
        name,
        currency,
        balance,
      })),
      currencies,
    };
  }

  async balanceHistory(
    userId: string,
    { range, accountId }: RangeQuery,
  ): Promise<BalanceHistoryResponse> {
    const scope = { userId, accountId };
    const period = await this.period(scope, range);
    const rows = await balancePoints(this.db, scope, period);

    const currencies = [...byCurrency(rows)].map(([currency, points]) => ({
      currency,
      points: points.map(({ date, balance }) => ({ date, balance })),
    }));
    return { range, ...period, currencies };
  }

  async categoryDistribution(
    userId: string,
    query: RangeQuery,
  ): Promise<CategoryDistributionResponse> {
    const { range, bucket, from, to, currencies } = await this.categoryHistory(
      userId,
      query,
    );
    return {
      range,
      bucket,
      from,
      to,
      currencies: currencies.map(({ currency, total, categories }) => ({
        currency,
        total,
        categories,
      })),
    };
  }

  async categoryHistory(
    userId: string,
    { range, accountId }: RangeQuery,
  ): Promise<CategoryHistoryResponse> {
    const scope = { userId, accountId };
    const period = await this.period(scope, range);
    const currencies = await this.spendingByCurrency(scope, period);
    return { range, ...period, currencies };
  }

  async monthlyFlows(
    userId: string,
    accountId?: string,
  ): Promise<MonthlyFlowsResponse> {
    const now = today();
    const from = monthsBefore(startOfMonth(now), 11);
    const rows = await monthlyFlows(
      this.db,
      { userId, accountId },
      { from, to: now },
    );

    const currencies = [...byCurrency(rows)].map(([currency, months]) => ({
      currency,
      months: months.map(({ month, moneyIn, moneyOut, transactions }) => ({
        month,
        moneyIn,
        moneyOut,
        transactions,
      })),
    }));
    return { currencies };
  }

  async dailyTotals(
    userId: string,
    { from, to, accountId }: DaysQuery,
  ): Promise<DailyTotalsResponse> {
    const days = await dailyTotals(
      this.db,
      { userId, accountId },
      { from, to },
    );
    return { days };
  }

  private async period(
    scope: Scope,
    range: RangeQuery['range'],
  ): Promise<Period> {
    const oldest =
      range === 'all' ? await oldestDay(this.db, scope) : undefined;
    return periodOf(range, today(), oldest);
  }

  private async spendingByCurrency(
    scope: Scope,
    period: Period,
  ): Promise<CurrencyCategoryHistoryResponse[]> {
    const rows = await categorySpending(this.db, scope, period);
    const dates = bucketDates(period);

    return [...byCurrency(rows)].map(([currency, own]) => ({
      currency,
      total:
        own.find(({ key, date }) => key === null && date === null)?.amount ??
        '0.00',
      categories: own.flatMap(({ key, name, color, date, amount, percent }) =>
        key !== null && date === null && percent !== null
          ? [{ key, name, color, amount, percent }]
          : [],
      ),
      // The rows are sorted by amount, so each bucket's are too.
      buckets: dates.map((day) => ({
        date: day,
        total:
          own.find(({ key, date }) => key === null && date === day)?.amount ??
          '0.00',
        amounts: own.flatMap(({ key, date, amount }) =>
          key !== null && date === day ? [{ key, amount }] : [],
        ),
      })),
    }));
  }
}
