import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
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
