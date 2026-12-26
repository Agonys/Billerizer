import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt, sql } from 'drizzle-orm';
import type { Database, DatabaseTransaction } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import {
  AccountResponse,
  CreateAccountDto,
  DefaultAccountDto,
  UpdateAccountDto,
} from './account.dto.js';

const DEFAULT_NAME = 'Main';

const columns = {
  id: accounts.id,
  name: accounts.name,
  currency: accounts.currency,
  openingBalance: accounts.openingBalance,
  openingDate: accounts.openingDate,
  createdAt: accounts.createdAt,
};

const owned = (userId: string, id: string) =>
  and(eq(accounts.id, id), eq(accounts.userId, userId));

@Injectable()
export class AccountsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(userId: string): Promise<AccountResponse[]> {
    return this.db
      .select(columns)
      .from(accounts)
      .where(eq(accounts.userId, userId))
      .orderBy(asc(accounts.name));
  }

  /** For ids that come in a request body: another user's counts as missing. */
  async assertOwned(userId: string, id: string): Promise<void> {
    if (!(await this.db.$count(accounts, owned(userId, id)))) {
      throw new BadRequestException('A referenced record does not exist');
    }
  }

  async create(
    userId: string,
    dto: CreateAccountDto,
  ): Promise<AccountResponse> {
    const [account] = await this.db
      .insert(accounts)
      .values({
        userId,
        name: dto.name,
        currency: dto.currency,
        openingBalance: dto.openingBalance,
        openingDate: dto.openingDate,
      })
      .returning(columns);
    return account;
  }

  /**
   * Creates the account for a user's first transaction. The opening balance is
   * calculated backwards from the current one.
   */
  async createDefault(
    db: DatabaseTransaction,
    userId: string,
    { currency, currentBalance, openingDate }: DefaultAccountDto,
    first: { amount: string; bookedOn: string },
  ): Promise<string> {
    if (await db.$count(accounts, eq(accounts.userId, userId))) {
      throw new BadRequestException(
        'You already have an account: send accountId instead',
      );
    }

    const [account] = await db
      .insert(accounts)
      .values({
        userId,
        name: DEFAULT_NAME,
        currency,
        openingBalance: sql`${currentBalance}::numeric - ${first.amount}::numeric`,
        openingDate:
          first.bookedOn < openingDate ? first.bookedOn : openingDate,
      })
      .returning({ id: accounts.id });
    return account.id;
  }

  /**
   * Keeps an account from starting after one of its transactions. For a
   * transaction that is new to the account, pass its amount: the opening balance
   * absorbs it, so today's balance stays the same.
   */
  async moveStartBack(
    db: DatabaseTransaction,
    userId: string,
    id: string,
    bookedOn: string,
    newAmount?: string,
  ): Promise<void> {
    await db
      .update(accounts)
      .set({
        openingDate: bookedOn,
        openingBalance: newAmount
          ? sql`${accounts.openingBalance} - ${newAmount}`
          : undefined,
      })
      .where(and(owned(userId, id), gt(accounts.openingDate, bookedOn)));
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateAccountDto,
  ): Promise<AccountResponse> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }

    const [account] = await this.db
      .update(accounts)
      .set(dto)
      .where(owned(userId, id))
      .returning(columns);
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }
}
