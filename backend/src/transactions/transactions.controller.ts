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
  Query,
} from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { ListTransactionsQuery } from './transaction-query.dto.js';
import {
  CreateTransactionDto,
  TransactionPageResponse,
  TransactionResponse,
  UpdateTransactionDto,
} from './transaction.dto.js';
import { TransactionsService } from './transactions.service.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get()
  findPage(
    @CurrentUserId() userId: string,
    @Query() query: ListTransactionsQuery,
  ): Promise<TransactionPageResponse> {
    return this.transactions.findPage(userId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionResponse> {
    return this.transactions.findOne(userId, id);
  }

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTransactionDto,
  ): Promise<TransactionResponse> {
    return this.transactions.create(userId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    return this.transactions.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.transactions.remove(userId, id);
  }
}
