import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { IsCalendarDate } from '../common/validation.js';
import { RANGES, type Range } from './range.js';

export class DashboardQuery {
  /** Only this account. All of yours by default. */
  @IsOptional()
  @IsUUID()
  accountId?: string;
}

export class RangeQuery extends DashboardQuery {
  @ApiProperty({ enum: RANGES })
  @IsIn(RANGES)
  range: Range;
}

export class DaysQuery extends DashboardQuery {
  /** The first day to include. */
  @IsCalendarDate()
  from: string;

  /** The last day to include. */
  @IsCalendarDate()
  to: string;
}
