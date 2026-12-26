import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, sql } from 'drizzle-orm';
import { AccountsService } from '../accounts/accounts.service.js';
import type { PageQuery } from '../common/pagination.dto.js';
import type { Database, DatabaseTransaction } from '../database/database.js';
import { importBatches } from '../database/schema/import-batch.js';
import { transactions } from '../database/schema/transaction.js';
import {
  BANK_HAR_PARSERS,
  type BankHarParser,
  type ParsedTransaction,
} from './bank-har-parser.js';
import { externalHashes } from './external-hash.js';
import { Har } from './har.js';
import type {
  ImportDto,
  ImportPageResponse,
  ImportResponse,
} from './import.dto.js';
import { readJson } from './read-json.js';

export interface UploadedHar {
  originalname: string;
  buffer: Buffer;
}

interface Statement {
  bankSchema: string;
  transactions: ParsedTransaction[];
  skippedCount: number;
}

type Account = Awaited<ReturnType<AccountsService['lock']>>;

// Postgres takes at most 65535 values in one statement.
const INSERT_CHUNK = 1000;

const columns = {
  id: importBatches.id,
  accountId: importBatches.accountId,
  bankSchema: importBatches.bankSchema,
  fileName: importBatches.fileName,
  importedAt: importBatches.importedAt,
  importedCount: importBatches.importedCount,
  duplicateCount: importBatches.duplicateCount,
  skippedCount: importBatches.skippedCount,
};

const owned = (userId: string, id: string) =>
  and(eq(importBatches.id, id), eq(importBatches.userId, userId));

/** Today in the server's time zone, as YYYY-MM-DD. */
const today = () => new Intl.DateTimeFormat('en-CA').format(new Date());

@Injectable()
export class ImportsService {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @Inject(BANK_HAR_PARSERS) private readonly parsers: BankHarParser[],
    private readonly accounts: AccountsService,
  ) {}

  async create(
    userId: string,
    file: UploadedHar,
    dto: ImportDto,
  ): Promise<ImportResponse> {
    if (Boolean(dto.accountId) === Boolean(dto.currentBalance)) {
      throw new BadRequestException('Send either accountId or currentBalance');
    }
    const statement = this.read(file);

    // All of the file is imported, or none of it.
    return this.db.transaction(async (tx) => {
      const isNewAccount = !dto.accountId;
      const account = dto.accountId
        ? await this.accounts.lock(tx, userId, dto.accountId)
        : await this.createAccount(tx, userId, statement, dto);
      this.assertCurrency(statement, account.currency);

      const [{ id }] = await tx
        .insert(importBatches)
        .values({
          userId,
          accountId: account.id,
          bankSchema: statement.bankSchema,
          fileName: Array.from(file.originalname).slice(0, 255).join(''),
        })
        .returning({ id: importBatches.id });
      const added = await this.addTransactions(
        tx,
        userId,
        account.id,
        id,
        statement,
      );
      const absorbed = await this.moveStart(
        tx,
        userId,
        account,
        id,
        added,
        isNewAccount,
      );

      const [batch] = await tx
        .update(importBatches)
        .set({
          importedCount: added.length,
          duplicateCount: statement.transactions.length - added.length,
          skippedCount: statement.skippedCount,
          ...absorbed,
        })
        .where(owned(userId, id))
        .returning(columns);
      return batch;
    });
  }

  async findPage(
    userId: string,
    { page, pageSize }: PageQuery,
  ): Promise<ImportPageResponse> {
    const where = eq(importBatches.userId, userId);
    const [items, total] = await Promise.all([
      this.db
        .select(columns)
        .from(importBatches)
        .where(where)
        .orderBy(desc(importBatches.importedAt), desc(importBatches.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      this.db.$count(importBatches, where),
    ]);

    return { items, total, page, pageSize };
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [batch] = await tx
        .select()
        .from(importBatches)
        .where(owned(userId, id))
        .for('update');
      if (!batch) throw new NotFoundException('Import not found');
      await this.accounts.lock(tx, userId, batch.accountId);

      await tx
        .delete(transactions)
        .where(
          and(
            eq(transactions.importBatchId, id),
            eq(transactions.userId, userId),
          ),
        );
      const { absorbedAmount, openingDate, previousOpeningDate } = batch;
      if (absorbedAmount && openingDate && previousOpeningDate) {
        await this.accounts.release(tx, userId, batch.accountId, {
          amount: absorbedAmount,
          openingDate,
          previousOpeningDate,
        });
      }
      await tx.delete(importBatches).where(owned(userId, id));
    });
  }

  /** Reads the upload with the parser that knows the bank. */
  private read({ buffer }: UploadedHar): Statement {
    const har = readJson(
      Har,
      // Some tools start a file with a byte order mark.
      buffer.toString('utf8').replace(/^\uFEFF/, ''),
      'The file is not a HAR file',
    );
    const parser = this.parsers.find((candidate) => candidate.canParse(har));
    if (!parser) {
      throw new BadRequestException(
        'The file has no transaction history of a supported bank',
      );
    }

    const statement = parser.parse(har);
    if (!statement.transactions.length) {
      throw new BadRequestException('The file has no booked transactions');
    }
    const bankAccounts = new Set(
      statement.transactions.map(({ bankAccount }) => bankAccount),
    );
    if (bankAccounts.size > 1) {
      throw new BadRequestException(
        'The file mixes several bank accounts: export one account at a time',
      );
    }
    return { bankSchema: parser.schemaName, ...statement };
  }

  private createAccount(
    db: DatabaseTransaction,
    userId: string,
    statement: Statement,
    { currentBalance = '' }: ImportDto,
  ): Promise<Account> {
    return this.accounts.createForImport(db, userId, {
      currency: statement.transactions[0].currency,
      openingBalance: currentBalance,
      openingDate: today(),
    });
  }

  private assertCurrency(statement: Statement, currency: string): void {
    if (statement.transactions.some((item) => item.currency !== currency)) {
      throw new BadRequestException(
        `The file has transactions in another currency than the account's ${currency}`,
      );
    }
  }

  /** Inserts what the account does not have yet, and returns those rows. */
  private async addTransactions(
    db: DatabaseTransaction,
    userId: string,
    accountId: string,
    importBatchId: string,
    statement: Statement,
  ) {
    const hashes = externalHashes(statement.bankSchema, statement.transactions);
    const rows = statement.transactions.map((item, index) => ({
      userId,
      accountId,
      importBatchId,
      source: 'import' as const,
      externalHash: hashes[index],
      title: item.title,
      description: item.description,
      amount: item.amount,
      bookedOn: item.bookedOn,
    }));

    const added: { bookedOn: string }[] = [];
    for (let start = 0; start < rows.length; start += INSERT_CHUNK) {
      const inserted = await db
        .insert(transactions)
        .values(rows.slice(start, start + INSERT_CHUNK))
        .onConflictDoNothing({
          target: [
            transactions.userId,
            transactions.accountId,
            transactions.externalHash,
          ],
        })
        .returning({ bookedOn: transactions.bookedOn });
      added.push(...inserted);
    }
    return added;
  }

  /**
   * If the batch reaches back before the account's start, moves the start to
   * its oldest transaction, once for the whole batch. Returns what undo needs.
   * A new account holds today's balance, so its first batch is always part of
   * that balance.
   */
  private async moveStart(
    db: DatabaseTransaction,
    userId: string,
    account: Account,
    importBatchId: string,
    added: { bookedOn: string }[],
    isNewAccount: boolean,
  ) {
    if (!added.length) return;
    const oldest = added
      .map(({ bookedOn }) => bookedOn)
      .reduce((a, b) => (a < b ? a : b));
    if (!isNewAccount && oldest >= account.openingDate) return;

    // Money is added up in SQL, never as floats.
    const [{ amount }] = await db
      .select({ amount: sql<string>`sum(${transactions.amount})` })
      .from(transactions)
      .where(
        and(
          eq(transactions.importBatchId, importBatchId),
          eq(transactions.userId, userId),
        ),
      );
    // A new account with only newer transactions keeps its start.
    const openingDate =
      oldest < account.openingDate ? oldest : account.openingDate;
    await this.accounts.absorb(db, userId, account.id, { openingDate, amount });

    return {
      absorbedAmount: amount,
      previousOpeningDate: account.openingDate,
      openingDate,
    };
  }
}
