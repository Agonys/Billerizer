import { BadRequestException } from '@nestjs/common';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';

/**
 * Parses JSON from an uploaded file and checks its shape. The error says
 * nothing about the content, which holds private banking data.
 */
export function readJson<T extends object>(
  shape: ClassConstructor<T>,
  json: string,
  error: string,
): T {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    // The parser's own message quotes the text, so it is dropped.
    throw new BadRequestException(error);
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadRequestException(error);
  }
  const instance = plainToInstance(shape, value);
  if (validateSync(instance).length) throw new BadRequestException(error);
  return instance;
}
