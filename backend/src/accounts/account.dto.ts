import { Matches } from 'class-validator';
import {
  IsCalendarDate,
  IsMoney,
  IsOmittable,
  IsTrimmedString,
} from '../common/validation.js';

export class CreateAccountDto {
  @IsTrimmedString(1, 50)
  name: string;

  /** ISO 4217 code, e.g. "EUR". */
  @Matches(/^[A-Z]{3}$/)
  currency: string;

  @IsMoney()
  openingBalance: string;

  @IsCalendarDate()
  openingDate: string;
}

// Currency is fixed: changing it would silently relabel every transaction.
export class UpdateAccountDto {
  @IsOmittable()
  @IsTrimmedString(1, 50)
  name?: string;

  @IsOmittable()
  @IsMoney()
  openingBalance?: string;

  @IsOmittable()
  @IsCalendarDate()
  openingDate?: string;
}

export class AccountResponse {
  id: string;
  name: string;
  currency: string;
  openingBalance: string;
  openingDate: string;
  createdAt: Date;
}
