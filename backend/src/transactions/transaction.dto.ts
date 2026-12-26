import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsObject,
  IsOptional,
  IsUUID,
  Matches,
  ValidateNested,
} from 'class-validator';
import { DefaultAccountDto } from '../accounts/account.dto.js';
import {
  IsCalendarDate,
  IsMoney,
  IsOmittable,
  IsTrimmedString,
} from '../common/validation.js';
import {
  TRANSACTION_SOURCES,
  type TransactionSource,
} from '../database/schema/transaction.js';

// A movement of zero is always a mistake.
const HAS_NON_ZERO_DIGIT = /[1-9]/;

export class CreateTransactionDto {
  /** Required, except with `defaultAccount`. */
  @IsOptional()
  @IsUUID()
  accountId?: string;

  /** Instead of `accountId` while you have no account: creates one. */
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => DefaultAccountDto)
  defaultAccount?: DefaultAccountDto;

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsTrimmedString(1, 200)
  title: string;

  @IsOptional()
  @IsTrimmedString(0, 1000)
  description?: string | null;

  @IsMoney()
  @Matches(HAS_NON_ZERO_DIGIT, { message: 'amount must not be zero' })
  amount: string;

  @IsCalendarDate()
  bookedOn: string;
}

export class UpdateTransactionDto {
  @IsOmittable()
  @IsUUID()
  accountId?: string;

  /** null removes the category. */
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOmittable()
  @IsTrimmedString(1, 200)
  title?: string;

  @IsOptional()
  @IsTrimmedString(0, 1000)
  description?: string | null;

  @IsOmittable()
  @IsMoney()
  @Matches(HAS_NON_ZERO_DIGIT, { message: 'amount must not be zero' })
  amount?: string;

  @IsOmittable()
  @IsCalendarDate()
  bookedOn?: string;
}

export class TransactionResponse {
  id: string;
  accountId: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  amount: string;
  bookedOn: string;
  @ApiProperty({ enum: TRANSACTION_SOURCES })
  source: TransactionSource;
  /** The import that added it. */
  importBatchId: string | null;
  createdAt: Date;
}

export class TransactionPageResponse {
  items: TransactionResponse[];
  total: number;
  page: number;
  pageSize: number;
}
