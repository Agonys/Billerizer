import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { CalendarService } from './calendar.service.js';
import { RecurringPaymentsController } from './recurring-payments.controller.js';
import { RecurringPaymentsService } from './recurring-payments.service.js';

@Module({
  imports: [CategoriesModule],
  controllers: [RecurringPaymentsController],
  providers: [RecurringPaymentsService, CalendarService],
  exports: [CalendarService],
})
export class RecurringPaymentsModule {}
