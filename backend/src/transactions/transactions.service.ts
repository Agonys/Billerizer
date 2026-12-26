import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq } from 'drizzle-orm';
import { AccountsService } from '../accounts/accounts.service.js';
import { CategoriesService } from '../categories/categories.service.js';
import type { Database, DatabaseTransaction } from '../database/database.js';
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
  source: transactions.source,
  importBatchId: transactions.importBatchId,
  createdAt: transactions.createdAt,
};

const owned = (userId: string, id: string) =>
  and(eq(transactions.id, id), eq(transactions.userId, userId));

@Injectable()
export class TransactionsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly accounts: AccountsService,
    private readonly categories: CategoriesService,
  ) {}

  async findPage(
    userId: string,
    query: ListTransactionsQuery,
  ): Promise<TransactionPageResponse> {
    const { page, pageSize, sort, order } = query;
    const where = transactionFilter(userId, query);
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

  async findOne(userId: string, id: string): Promise<TransactionResponse> {
    const [transaction] = await this.db
      .select(columns)
      .from(transactions)
      .where(owned(userId, id));
    return this.assertFound(transaction);
  }

  async create(
    userId: string,
    dto: CreateTransactionDto,
  ): Promise<TransactionResponse> {
    await this.assertReferencesOwned(userId, dto);

    // The account and its first transaction are saved together or not at all.
    return this.db.transaction(async (tx) => {
      const accountId = await this.receivingAccount(tx, userId, dto);
      const [transaction] = await tx
        .insert(transactions)
        .values({
          userId,
          accountId,
          categoryId: dto.categoryId,
          title: dto.title,
          description: dto.description,
          amount: dto.amount,
          bookedOn: dto.bookedOn,
        })
        .returning(columns);
      return transaction;
    });
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }

    await this.assertReferencesOwned(userId, dto);

    return this.db.transaction(async (tx) => {
      const [before] = await tx
        .select({ accountId: transactions.accountId })
        .from(transactions)
        .where(owned(userId, id))
        .for('update');
      const [updated] = await tx
        .update(transactions)
        .set(dto)
        .where(owned(userId, id))
        .returning(columns);
      const transaction = this.assertFound(updated);

      if (dto.accountId !== undefined || dto.bookedOn !== undefined) {
        const isNewToAccount = transaction.accountId !== before?.accountId;
        await this.accounts.moveStartBack(
          tx,
          userId,
          transaction.accountId,
          transaction.bookedOn,
          isNewToAccount ? transaction.amount : undefined,
        );
      }
      return transaction;
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    const [transaction] = await this.db
      .delete(transactions)
      .where(owned(userId, id))
      .returning(columns);
    this.assertFound(transaction);
  }

  /** The id of the account that a new transaction goes to. */
  private async receivingAccount(
    db: DatabaseTransaction,
    userId: string,
    { accountId, defaultAccount, amount, bookedOn }: CreateTransactionDto,
  ): Promise<string> {
    if (accountId && !defaultAccount) {
      await this.accounts.moveStartBack(
        db,
        userId,
        accountId,
        bookedOn,
        amount,
      );
      return accountId;
    }
    if (defaultAccount && !accountId) {
      return this.accounts.createDefault(db, userId, defaultAccount, {
        amount,
        bookedOn,
      });
    }
    throw new BadRequestException('Send either accountId or defaultAccount');
  }

  // The foreign keys alone would accept another user's ids.
  private async assertReferencesOwned(
    userId: string,
    { accountId, categoryId }: UpdateTransactionDto,
  ): Promise<void> {
    if (accountId) await this.accounts.assertOwned(userId, accountId);
    if (categoryId) await this.categories.assertOwned(userId, categoryId);
  }

  private assertFound(
    transaction: TransactionResponse | undefined,
  ): TransactionResponse {
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }
}
