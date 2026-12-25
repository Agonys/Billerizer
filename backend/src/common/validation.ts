import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsISO8601,
  IsString,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';

/** Optional in a PATCH body, but an explicit null is still rejected. */
export const IsOmittable = () => ValidateIf((_, value) => value !== undefined);

export const IsTrimmedString = (min: number, max: number) =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim() : value,
    ),
    IsString(),
    Length(min, max),
  );

/** Matches numeric(14,2). */
export const IsMoney = () =>
  applyDecorators(
    IsString(),
    Matches(/^-?\d{1,12}(\.\d{1,2})?$/, {
      message: '$property must be a decimal string such as "-12.50"',
    }),
  );

/** A real calendar date as YYYY-MM-DD. */
export const IsCalendarDate = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, {
      message: '$property must be a date as YYYY-MM-DD',
    }),
    IsISO8601({ strict: true }),
  );
