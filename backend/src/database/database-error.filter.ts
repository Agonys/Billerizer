import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { DrizzleQueryError } from 'drizzle-orm/errors';

// Postgres error codes
const FOREIGN_KEY_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';

@Catch(DrizzleQueryError)
export class DatabaseErrorFilter extends BaseExceptionFilter {
  override catch(error: DrizzleQueryError, host: ArgumentsHost) {
    super.catch(toHttpException(error) ?? error, host);
  }
}

function toHttpException(error: DrizzleQueryError): HttpException | undefined {
  const cause = error.cause as { code?: string } | undefined;

  if (cause?.code === UNIQUE_VIOLATION) {
    return new ConflictException('A record with these values already exists');
  }
  if (cause?.code === FOREIGN_KEY_VIOLATION) {
    return new BadRequestException('A referenced record does not exist');
  }
  return undefined;
}
