import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { DashboardQuery, RangeQuery } from './dashboard-query.dto.js';
import {
  BalanceHistoryResponse,
  CategoryDistributionResponse,
  CategoryHistoryResponse,
  SummaryResponse,
} from './dashboard.dto.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  summary(
    @CurrentUserId() userId: string,
    @Query() query: DashboardQuery,
  ): Promise<SummaryResponse> {
    return this.dashboard.summary(userId, query.accountId);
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
