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

/** "This month" runs from the 1st to today. */
export class CurrencySummaryResponse {
  currency: string;
  balance: string;
  thisMonth: FlowResponse;
  /** Last month over `comparedPeriod`, not the whole of it. */
  lastMonthToDate: FlowResponse;
  /** thisMonth minus lastMonthToDate. */
  change: FlowResponse;
  transactionsThisYear: number;
  /** This month's, null without expenses. */
  @ApiProperty({ type: BiggestExpenseResponse, nullable: true })
  biggestExpense: BiggestExpenseResponse | null;
  /** This month's expenses divided by the days so far. */
  averageDailySpend: string;
  /** This month's, null without expenses. */
  @ApiProperty({ type: CategoryAmountResponse, nullable: true })
  topCategory: CategoryAmountResponse | null;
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
  categories: CategoryAmountResponse[];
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
