import { Module } from '@nestjs/common';
import { RecurringPaymentsModule } from '../recurring-payments/recurring-payments.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [RecurringPaymentsModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
