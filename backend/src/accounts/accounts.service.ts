import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import {
  AccountResponse,
  CreateAccountDto,
  UpdateAccountDto,
} from './account.dto.js';

const columns = {
  id: accounts.id,
  name: accounts.name,
  currency: accounts.currency,
  openingBalance: accounts.openingBalance,
  openingDate: accounts.openingDate,
  createdAt: accounts.createdAt,
};

@Injectable()
export class AccountsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(): Promise<AccountResponse[]> {
    return this.db.select(columns).from(accounts).orderBy(asc(accounts.name));
  }

  async create(dto: CreateAccountDto): Promise<AccountResponse> {
    const [account] = await this.db
      .insert(accounts)
      .values(dto)
      .returning(columns);
    return account;
  }

  async update(id: string, dto: UpdateAccountDto): Promise<AccountResponse> {
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Nothing to update');
    }

    const [account] = await this.db
      .update(accounts)
      .set(dto)
      .where(eq(accounts.id, id))
      .returning(columns);
    if (!account) throw new NotFoundException('Account not found');
    return account;
  }
}
