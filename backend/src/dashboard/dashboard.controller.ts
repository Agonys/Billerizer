import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator.js';
import {
  CalendarQuery,
  CalendarResponse,
} from '../recurring-payments/calendar.dto.js';
import { CalendarService } from '../recurring-payments/calendar.service.js';
import {
  DashboardQuery,
  DaysQuery,
  RangeQuery,
} from './dashboard-query.dto.js';
import {
  BalanceHistoryResponse,
  CategoryDistributionResponse,
  CategoryHistoryResponse,
  DailyTotalsResponse,
  MonthlyFlowsResponse,
  SummaryResponse,
} from './dashboard.dto.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly dashboard: DashboardService,
    private readonly payments: CalendarService,
  ) {}

  /** The recurring payments of one month, from all accounts. */
  @Get('calendar')
  calendar(
    @CurrentUserId() userId: string,
    @Query() query: CalendarQuery,
  ): Promise<CalendarResponse> {
    return this.payments.month(userId, query.month);
  }

  @Get('summary')
  summary(
    @CurrentUserId() userId: string,
    @Query() query: DashboardQuery,
  ): Promise<SummaryResponse> {
    return this.dashboard.summary(userId, query.accountId);
  }

  @Get('monthly-flows')
  monthlyFlows(
    @CurrentUserId() userId: string,
    @Query() query: DashboardQuery,
  ): Promise<MonthlyFlowsResponse> {
    return this.dashboard.monthlyFlows(userId, query.accountId);
  }

  @Get('daily-totals')
  dailyTotals(
    @CurrentUserId() userId: string,
    @Query() query: DaysQuery,
  ): Promise<DailyTotalsResponse> {
    return this.dashboard.dailyTotals(userId, query);
  }

  @Get('balance-history')
  balanceHistory(
    @CurrentUserId() userId: string,
    @Query() query: RangeQuery,
  ): Promise<BalanceHistoryResponse> {
    return this.dashboard.balanceHistory(userId, query);
  }

  @Get('category-distribution')
  categoryDistribution(
    @CurrentUserId() userId: string,
    @Query() query: RangeQuery,
  ): Promise<CategoryDistributionResponse> {
    return this.dashboard.categoryDistribution(userId, query);
  }

  @Get('category-history')
  categoryHistory(
    @CurrentUserId() userId: string,
    @Query() query: RangeQuery,
  ): Promise<CategoryHistoryResponse> {
    return this.dashboard.categoryHistory(userId, query);
  }
}
