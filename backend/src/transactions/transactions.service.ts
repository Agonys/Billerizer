import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, desc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { transactions } from '../database/schema/transaction.js';
import { transactionFilter } from './transaction-filter.js';
import type { ListTransactionsQuery } from './transaction-query.dto.js';
import {
  CreateTransactionDto,
  TransactionPageResponse,
  TransactionResponse,
  UpdateTransactionDto,
} from './transaction.dto.js';

const columns = {
  id: transactions.id,
  accountId: transactions.accountId,
  categoryId: transactions.categoryId,
  title: transactions.title,
  description: transactions.description,
  amount: transactions.amount,
  bookedOn: transactions.bookedOn,
  createdAt: transactions.createdAt,
};

@Injectable()
export class TransactionsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findPage(
    query: ListTransactionsQuery,
  ): Promise<TransactionPageResponse> {
    const { page, pageSize, sort, order } = query;
    const where = transactionFilter(query);
    const direction = order === 'asc' ? asc : desc;

    const [items, total] = await Promise.all([
      this.db
        .select(columns)
        .from(transactions)
        .where(where)
        // The id breaks ties, so rows never jump between pages.
        .orderBy(direction(transactions[sort]), direction(transactions.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db.$count(transactions, where),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string): Promise<TransactionResponse> {
    const [transaction] = await this.db
      .select(columns)
      .from(transactions)
      .where(eq(transactions.id, id));
    return this.assertFound(transaction);
  }

  async create(dto: CreateTransactionDto): Promise<TransactionResponse> {
    const [transaction] = await this.db
      .insert(transactions)
      .values(dto)
      .returning(columns);
    return transaction;
  }

  async update(
    id: string,
    dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }

    const [transaction] = await this.db
      .update(transactions)
      .set(dto)
      .where(eq(transactions.id, id))
      .returning(columns);
    return this.assertFound(transaction);
  }

  async remove(id: string): Promise<void> {
    const [transaction] = await this.db
      .delete(transactions)
      .where(eq(transactions.id, id))
      .returning(columns);
    this.assertFound(transaction);
  }

  private assertFound(
    transaction: TransactionResponse | undefined,
  ): TransactionResponse {
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }
}
