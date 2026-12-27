import { ApiProperty } from '@nestjs/swagger';
import {
  CATEGORY_COLORS,
  type CategoryColor,
} from '../database/schema/category.js';
import { BUCKETS, RANGES, type Bucket, type Range } from './range.js';

// Money follows the sign of transactions: money out is negative.

export class AccountBalanceResponse {
  id: string;
  name: string;
  currency: string;
  balance: string;
}

export class FlowResponse {
  moneyIn: string;
  moneyOut: string;
  /** moneyIn plus moneyOut. */
  net: string;
}

export class BiggestExpenseResponse {
  id: string;
  title: string;
  amount: string;
  bookedOn: string;
}

export class CategoryAmountResponse {
  /** The category id, "uncategorised" or "rest". */
  key: string;
  /** null for "uncategorised" and "rest". */
  name: string | null;
  @ApiProperty({ enum: CATEGORY_COLORS, nullable: true })
  color: CategoryColor | null;
  amount: string;
}

export class CategoryShareResponse extends CategoryAmountResponse {
  /** Percent of all spending in the period, to one decimal. */
  percent: string;
}

/** The size of a change in percent, without a sign. Null without a before. */
export class ChangePercentResponse {
  @ApiProperty({ type: String, nullable: true })
  moneyIn: string | null;
  @ApiProperty({ type: String, nullable: true })
  moneyOut: string | null;
}

/** "This month" runs from the 1st to today. */
export class CurrencySummaryResponse {
  currency: string;
  balance: string;
  thisMonth: FlowResponse;
  /** Last month over `comparedPeriod`, not the whole of it. */
  lastMonthToDate: FlowResponse;
  /** thisMonth minus lastMonthToDate. */
  change: FlowResponse;
  /** `change` in percent of `lastMonthToDate`. */
  changePercent: ChangePercentResponse;
  transactionsThisYear: number;
  /** This month's, null without expenses. */
  @ApiProperty({ type: BiggestExpenseResponse, nullable: true })
  biggestExpense: BiggestExpenseResponse | null;
  /** This month's expenses divided by the days so far. */
  averageDailySpend: string;
  /** This month's, null without expenses. */
  @ApiProperty({ type: CategoryShareResponse, nullable: true })
  topCategory: CategoryShareResponse | null;
  /** Percent of this month's income that was kept, null without income. */
  savingsRate: string | null;
}

/** Dates of last month, both included. */
export class ComparedPeriodResponse {
  from: string;
  /**
   * The same day of the month as today, or the last one if that month is
   * shorter. The end of the month when today ends its own.
   */
  to: string;
}

export class SummaryResponse {
  comparedPeriod: ComparedPeriodResponse;
  accounts: AccountBalanceResponse[];
  currencies: CurrencySummaryResponse[];
}

/** The days a chart covers. Buckets are named by their first day. */
export class PeriodResponse {
  @ApiProperty({ enum: RANGES })
  range: Range;
  @ApiProperty({ enum: BUCKETS })
  bucket: Bucket;
  from: string;
  to: string;
}

export class BalancePointResponse {
  date: string;
  /** At the end of the bucket. */
  balance: string;
}

export class CurrencyBalanceHistoryResponse {
  currency: string;
  /** Starts later than `from` if the currency has no account that old. */
  points: BalancePointResponse[];
}

export class BalanceHistoryResponse extends PeriodResponse {
  currencies: CurrencyBalanceHistoryResponse[];
}

export class CurrencyDistributionResponse {
  currency: string;
  /** All spending in the period. */
  total: string;
  /** Biggest first, "rest" last. */
  categories: CategoryShareResponse[];
}

export class CategoryDistributionResponse extends PeriodResponse {
  /** Only currencies with spending in the period. */
  currencies: CurrencyDistributionResponse[];
}

export class BucketAmountResponse {
  /** Matches a `key` in `categories`. */
  key: string;
  amount: string;
}

export class CategoryBucketResponse {
  date: string;
  /** All spending in the bucket. */
  total: string;
  /** Biggest first. Categories without spending are left out. */
  amounts: BucketAmountResponse[];
}

export class CurrencyCategoryHistoryResponse extends CurrencyDistributionResponse {
  /** Every bucket of the period, the empty ones too. */
  buckets: CategoryBucketResponse[];
}

export class CategoryHistoryResponse extends PeriodResponse {
  currencies: CurrencyCategoryHistoryResponse[];
}

export class MonthFlowResponse {
  /** The first day of the month. */
  month: string;
  moneyIn: string;
  moneyOut: string;
  transactions: number;
}

export class CurrencyMonthsResponse {
  currency: string;
  /** Twelve, oldest first, this one up to today. The quiet ones too. */
  months: MonthFlowResponse[];
}

export class MonthlyFlowsResponse {
  currencies: CurrencyMonthsResponse[];
}

export class DayTotalResponse {
  date: string;
  currency: string;
  /** Money in and out together. */
  net: string;
}

export class DailyTotalsResponse {
  /** Only days with transactions, one entry for each currency. */
  days: DayTotalResponse[];
}
