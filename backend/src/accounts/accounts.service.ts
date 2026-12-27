import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt, min, sql } from 'drizzle-orm';
import { transactions } from '../database/schema/transaction.js';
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
    await this.assertHasNoAccount(db, userId);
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

  /**
   * Creates the account for a user's first import, as of the day the balance
   * was given. The import then moves its start back like any other.
   */
  async createForImport(
    db: DatabaseTransaction,
    userId: string,
    account: { currency: string; openingBalance: string; openingDate: string },
  ) {
    await this.assertHasNoAccount(db, userId);

    const [created] = await db
      .insert(accounts)
      .values({ userId, name: DEFAULT_NAME, ...account })
      .returning(columns);
    return created;
  }

  /** The account, locked so that nothing else imports into it meanwhile. */
  async lock(db: DatabaseTransaction, userId: string, id: string) {
    const [account] = await db
      .select(columns)
      .from(accounts)
      .where(owned(userId, id))
      .for('update');
    // The id comes in a request body, like in assertOwned.
    if (!account) {
      throw new BadRequestException('A referenced record does not exist');
    }
    return account;
  }

  /**
   * Moves the start of an account for a whole batch of new transactions. The
   * opening balance absorbs their sum, so today's balance stays the same.
   */
  async absorb(
    db: DatabaseTransaction,
    userId: string,
    id: string,
    { openingDate, amount }: { openingDate: string; amount: string },
  ): Promise<void> {
    await db
      .update(accounts)
      .set({
        openingDate,
        openingBalance: sql`${accounts.openingBalance} - ${amount}`,
      })
      .where(owned(userId, id));
  }

  /**
   * Takes back `absorb`, after its transactions are gone. The start date is
   * restored only if nothing changed it since, and never to a day after a
   * transaction that is still there.
   */
  async release(
    db: DatabaseTransaction,
    userId: string,
    id: string,
    batch: {
      amount: string;
      openingDate: string;
      previousOpeningDate: string;
    },
  ): Promise<void> {
    const oldestLeft = db
      .select({ bookedOn: sql`min(${transactions.bookedOn})` })
      .from(transactions)
      .where(
        and(eq(transactions.accountId, id), eq(transactions.userId, userId)),
      );

    await db
      .update(accounts)
      .set({
        openingBalance: sql`${accounts.openingBalance} + ${batch.amount}`,
        // least() ignores the null of an account without transactions.
        openingDate: sql`case when ${accounts.openingDate} = ${batch.openingDate}
          then least(${batch.previousOpeningDate}::date, (${oldestLeft}))
          else ${accounts.openingDate} end`,
      })
      .where(owned(userId, id));
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateAccountDto,
  ): Promise<AccountResponse> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }
    if (dto.openingDate) {
      await this.assertNotAfterTransactions(userId, id, dto.openingDate);
    }

    const [account] = await this.db
      .update(accounts)
      .set(dto)
      .where(owned(userId, id))
      .returning(columns);
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }

  private async assertNotAfterTransactions(
    userId: string,
    id: string,
    openingDate: string,
  ): Promise<void> {
    // Another user's account has no rows here, and then answers 404.
    const [{ first }] = await this.db
      .select({ first: min(transactions.bookedOn) })
      .from(transactions)
      .where(
        and(eq(transactions.accountId, id), eq(transactions.userId, userId)),
      );
    if (first && openingDate > first) {
      throw new BadRequestException(
        `The opening date can't be later than ${first}, the date of the account's first transaction`,
      );
    }
  }

  private async assertHasNoAccount(
    db: DatabaseTransaction,
    userId: string,
  ): Promise<void> {
    if (await db.$count(accounts, eq(accounts.userId, userId))) {
      throw new BadRequestException(
        'You already have an account: send accountId instead',
      );
    }
  }
}
