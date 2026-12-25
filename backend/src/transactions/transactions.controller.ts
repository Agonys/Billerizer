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
    @Query() query: ListTransactionsQuery,
  ): Promise<TransactionPageResponse> {
    return this.transactions.findPage(query);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TransactionResponse> {
    return this.transactions.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTransactionDto): Promise<TransactionResponse> {
    return this.transactions.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    return this.transactions.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.transactions.remove(id);
  }
}
