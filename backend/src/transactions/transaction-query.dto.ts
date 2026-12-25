import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { PageQuery } from '../common/pagination.dto.js';
import { IsCalendarDate } from '../common/validation.js';

export const DIRECTIONS = ['in', 'out'] as const;
export const SORT_FIELDS = ['bookedOn', 'amount'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export class ListTransactionsQuery extends PageQuery {
  /** First booking date to include. */
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  /** Last booking date to include. */
  @IsOptional()
  @IsCalendarDate()
  to?: string;

  @IsOptional()
  @IsUUID()
  accountId?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsIn(DIRECTIONS)
  direction?: (typeof DIRECTIONS)[number];

  /** Matches title or description. */
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: SORT_FIELDS })
  @IsIn(SORT_FIELDS)
  sort: (typeof SORT_FIELDS)[number] = 'bookedOn';

  @ApiPropertyOptional({ enum: SORT_ORDERS })
  @IsIn(SORT_ORDERS)
  order: (typeof SORT_ORDERS)[number] = 'desc';
}
