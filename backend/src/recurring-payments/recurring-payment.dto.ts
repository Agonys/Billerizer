import { applyDecorators } from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { IsOmittable, IsTrimmedString } from '../common/validation.js';

/** Money out above zero, in numeric(14,2). */
const IsExpense = () =>
  applyDecorators(
    IsString(),
    Matches(/^-(?=[\d.]*[1-9])\d{1,12}(\.\d{1,2})?$/, {
      message: '$property must be money out, such as "-65.00"',
    }),
  );

const IsDayOfMonth = () => applyDecorators(IsInt(), Min(1), Max(31));

export class CreateRecurringPaymentDto {
  @IsTrimmedString(1, 50)
  name: string;

  @IsUUID()
  categoryId: string;

  /** ISO 4217 code, e.g. "EUR". */
  @Matches(/^[A-Z]{3}$/)
  currency: string;

  /** Negative, as money out is. */
  @IsExpense()
  expectedAmount: string;

  /** A month without this day uses its last one. */
  @IsDayOfMonth()
  dayOfMonth: number;
}

export class UpdateRecurringPaymentDto {
  @IsOmittable()
  @IsTrimmedString(1, 50)
  name?: string;

  @IsOmittable()
  @IsUUID()
  categoryId?: string;

  @IsOmittable()
  @Matches(/^[A-Z]{3}$/)
  currency?: string;

  @IsOmittable()
  @IsExpense()
  expectedAmount?: string;

  @IsOmittable()
  @IsDayOfMonth()
  dayOfMonth?: number;

  /** An inactive payment is left out of the calendar. */
  @IsOmittable()
  @IsBoolean()
  isActive?: boolean;
}

export class RecurringPaymentResponse {
  id: string;
  name: string;
  /** null once its category is deleted. */
  categoryId: string | null;
  currency: string;
  expectedAmount: string;
  dayOfMonth: number;
  isActive: boolean;
  createdAt: Date;
}
