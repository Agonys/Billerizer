import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator.js';
import {
  CreateRecurringPaymentDto,
  RecurringPaymentResponse,
  UpdateRecurringPaymentDto,
} from './recurring-payment.dto.js';
import { RecurringPaymentsService } from './recurring-payments.service.js';

@Controller('recurring-payments')
export class RecurringPaymentsController {
  constructor(private readonly payments: RecurringPaymentsService) {}

  @Get()
  findAll(
    @CurrentUserId() userId: string,
  ): Promise<RecurringPaymentResponse[]> {
    return this.payments.findAll(userId);
  }

  @Get(':id')
  findOne(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<RecurringPaymentResponse> {
    return this.payments.findOne(userId, id);
  }

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateRecurringPaymentDto,
  ): Promise<RecurringPaymentResponse> {
    return this.payments.create(userId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecurringPaymentDto,
  ): Promise<RecurringPaymentResponse> {
    return this.payments.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.payments.remove(userId, id);
  }
}
